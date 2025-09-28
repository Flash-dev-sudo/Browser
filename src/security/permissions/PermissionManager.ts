/**
 * Permission Manager System for AI Browser
 *
 * Core component for managing user permissions with privacy-by-design principles:
 * - Explicit consent for all data access
 * - Granular permission scopes
 * - Easy revocation and transparency
 * - Just-in-time permission requests
 */

export enum PermissionScope {
  // Browser data access
  PAGE_CONTENT = 'page_content',
  BROWSING_HISTORY = 'browsing_history',
  BOOKMARKS = 'bookmarks',
  TABS = 'tabs',

  // External integrations
  CALENDAR_READ = 'calendar_read',
  CALENDAR_WRITE = 'calendar_write',
  EMAIL_READ = 'email_read',
  EMAIL_SEND = 'email_send',
  CONTACTS = 'contacts',

  // System permissions
  NOTIFICATIONS = 'notifications',
  LOCATION = 'location',
  MICROPHONE = 'microphone',

  // AI specific
  AI_PROCESSING = 'ai_processing',
  DATA_EXPORT = 'data_export',
  CROSS_SITE_TRACKING = 'cross_site_tracking'
}

export interface PermissionRequest {
  id: string;
  scope: PermissionScope;
  purpose: string;
  dataTypes: string[];
  retention?: string;
  thirdParties?: string[];
  requestedAt: Date;
  requestedBy: string; // Feature/component making the request
}

export interface PermissionGrant {
  id: string;
  scope: PermissionScope;
  granted: boolean;
  grantedAt: Date;
  expiresAt?: Date;
  conditions?: PermissionCondition[];
  revokedAt?: Date;
  usageCount?: number;
  lastUsed?: Date;
}

export interface PermissionCondition {
  type: 'time_limit' | 'usage_limit' | 'domain_restriction' | 'feature_restriction';
  value: any;
  description: string;
}

export interface PermissionPromptConfig {
  title: string;
  description: string;
  benefits: string[];
  risks: string[];
  dataUsage: string;
  alternatives?: string;
  learnMoreUrl?: string;
}

export class PermissionManager {
  private grants: Map<string, PermissionGrant> = new Map();
  private pendingRequests: Map<string, PermissionRequest> = new Map();
  private promptConfigs: Map<PermissionScope, PermissionPromptConfig> = new Map();
  private eventListeners: Map<string, Function[]> = new Map();

  constructor() {
    this.initializePromptConfigs();
    this.loadPersistedGrants();
  }

  /**
   * Request permission with clear user prompting
   * Implements just-in-time permission model
   */
  async requestPermission(
    scope: PermissionScope,
    purpose: string,
    options: {
      dataTypes?: string[];
      retention?: string;
      thirdParties?: string[];
      requestedBy: string;
      urgent?: boolean;
    }
  ): Promise<PermissionGrant | null> {
    // Check if already granted and not expired
    const existing = this.getPermission(scope);
    if (existing && existing.granted && !this.isExpired(existing)) {
      this.updateUsage(existing);
      return existing;
    }

    // Create permission request
    const request: PermissionRequest = {
      id: this.generateId(),
      scope,
      purpose,
      dataTypes: options.dataTypes || [],
      retention: options.retention,
      thirdParties: options.thirdParties,
      requestedAt: new Date(),
      requestedBy: options.requestedBy
    };

    this.pendingRequests.set(request.id, request);

    // Show permission prompt to user
    const grant = await this.showPermissionPrompt(request, options.urgent);

    if (grant) {
      this.grants.set(this.getGrantKey(scope), grant);
      this.persistGrants();
      this.emitEvent('permission_granted', { scope, grant });
    } else {
      this.emitEvent('permission_denied', { scope, request });
    }

    this.pendingRequests.delete(request.id);
    return grant;
  }

  /**
   * Check if permission is currently granted and valid
   */
  hasPermission(scope: PermissionScope): boolean {
    const grant = this.getPermission(scope);
    return grant ? grant.granted && !this.isExpired(grant) && !grant.revokedAt : false;
  }

  /**
   * Revoke a specific permission
   */
  revokePermission(scope: PermissionScope): boolean {
    const grant = this.getPermission(scope);
    if (!grant) return false;

    grant.revokedAt = new Date();
    this.persistGrants();
    this.emitEvent('permission_revoked', { scope, grant });
    return true;
  }

  /**
   * Get all user permissions for transparency dashboard
   */
  getAllPermissions(): PermissionGrant[] {
    return Array.from(this.grants.values());
  }

  /**
   * Get permission usage statistics
   */
  getUsageStats(scope?: PermissionScope): any {
    const grants = scope ?
      [this.getPermission(scope)].filter(Boolean) :
      this.getAllPermissions();

    return {
      totalPermissions: grants.length,
      activePermissions: grants.filter(g => g.granted && !g.revokedAt).length,
      mostUsedPermissions: grants
        .sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0))
        .slice(0, 5)
        .map(g => ({ scope: g.scope, usageCount: g.usageCount })),
      recentActivity: grants
        .filter(g => g.lastUsed)
        .sort((a, b) => (b.lastUsed!.getTime() - a.lastUsed!.getTime()))
        .slice(0, 10)
    };
  }

  /**
   * Privacy-focused data export for user
   */
  exportUserData(): any {
    return {
      permissions: this.getAllPermissions().map(grant => ({
        scope: grant.scope,
        granted: grant.granted,
        grantedAt: grant.grantedAt,
        expiresAt: grant.expiresAt,
        revokedAt: grant.revokedAt,
        usageCount: grant.usageCount,
        lastUsed: grant.lastUsed
      })),
      metadata: {
        exportedAt: new Date(),
        version: '1.0'
      }
    };
  }

  private async showPermissionPrompt(
    request: PermissionRequest,
    urgent = false
  ): Promise<PermissionGrant | null> {
    const config = this.promptConfigs.get(request.scope);
    if (!config) {
      throw new Error(`No prompt configuration for scope: ${request.scope}`);
    }

    // In real implementation, this would show a UI modal
    // For now, return a mock grant for demonstration
    const userResponse = await this.simulateUserResponse(request, config);

    if (userResponse.granted) {
      return {
        id: this.generateId(),
        scope: request.scope,
        granted: true,
        grantedAt: new Date(),
        expiresAt: userResponse.expiresAt,
        conditions: userResponse.conditions,
        usageCount: 0
      };
    }

    return null;
  }

  private async simulateUserResponse(
    request: PermissionRequest,
    config: PermissionPromptConfig
  ): Promise<{
    granted: boolean;
    expiresAt?: Date;
    conditions?: PermissionCondition[];
  }> {
    // This would be replaced with actual UI interaction
    // For critical permissions, default to granted for demo
    const isCritical = [
      PermissionScope.AI_PROCESSING,
      PermissionScope.PAGE_CONTENT,
      PermissionScope.NOTIFICATIONS
    ].includes(request.scope);

    return {
      granted: isCritical,
      expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      conditions: []
    };
  }

  private initializePromptConfigs(): void {
    this.promptConfigs.set(PermissionScope.AI_PROCESSING, {
      title: 'Enable AI Processing',
      description: 'Allow the AI assistant to analyze your browsing data to provide helpful insights and automation.',
      benefits: [
        'Personalized web summaries and insights',
        'Smart tab organization',
        'Automated task detection and suggestions'
      ],
      risks: [
        'Your browsing data will be processed by AI',
        'Some data may be temporarily stored for processing'
      ],
      dataUsage: 'Page content, titles, and URLs will be analyzed locally when possible',
      alternatives: 'You can use the browser without AI features enabled',
      learnMoreUrl: '/privacy/ai-processing'
    });

    this.promptConfigs.set(PermissionScope.PAGE_CONTENT, {
      title: 'Access Page Content',
      description: 'Allow reading the content of web pages you visit to provide summaries and insights.',
      benefits: [
        'Automatic page summaries',
        'Content-aware suggestions',
        'Smart bookmarking and organization'
      ],
      risks: [
        'All page content will be accessible to AI features',
        'Sensitive information on pages may be processed'
      ],
      dataUsage: 'Text content from web pages, excluding passwords and private forms',
      learnMoreUrl: '/privacy/page-access'
    });

    this.promptConfigs.set(PermissionScope.CALENDAR_READ, {
      title: 'Read Calendar Events',
      description: 'Access your calendar to provide scheduling assistance and meeting preparation.',
      benefits: [
        'Smart meeting reminders',
        'Schedule conflict detection',
        'Automatic meeting preparation'
      ],
      risks: [
        'All calendar events and details will be accessible',
        'Meeting participants and content may be processed'
      ],
      dataUsage: 'Event titles, times, participants, and descriptions',
      thirdParties: ['Google Calendar', 'Outlook Calendar'],
      learnMoreUrl: '/privacy/calendar-access'
    });

    // Add more prompt configurations for other scopes...
  }

  private getPermission(scope: PermissionScope): PermissionGrant | undefined {
    return this.grants.get(this.getGrantKey(scope));
  }

  private getGrantKey(scope: PermissionScope): string {
    return `permission_${scope}`;
  }

  private isExpired(grant: PermissionGrant): boolean {
    return grant.expiresAt ? grant.expiresAt < new Date() : false;
  }

  private updateUsage(grant: PermissionGrant): void {
    grant.usageCount = (grant.usageCount || 0) + 1;
    grant.lastUsed = new Date();
    this.persistGrants();
  }

  private persistGrants(): void {
    // In real implementation, this would persist to secure storage
    const grantsData = Array.from(this.grants.entries()).map(([key, grant]) => ({
      key,
      grant: {
        ...grant,
        grantedAt: grant.grantedAt.toISOString(),
        expiresAt: grant.expiresAt?.toISOString(),
        revokedAt: grant.revokedAt?.toISOString(),
        lastUsed: grant.lastUsed?.toISOString()
      }
    }));

    localStorage.setItem('ai_browser_permissions', JSON.stringify(grantsData));
  }

  private loadPersistedGrants(): void {
    try {
      const stored = localStorage.getItem('ai_browser_permissions');
      if (!stored) return;

      const grantsData = JSON.parse(stored);
      for (const { key, grant } of grantsData) {
        this.grants.set(key, {
          ...grant,
          grantedAt: new Date(grant.grantedAt),
          expiresAt: grant.expiresAt ? new Date(grant.expiresAt) : undefined,
          revokedAt: grant.revokedAt ? new Date(grant.revokedAt) : undefined,
          lastUsed: grant.lastUsed ? new Date(grant.lastUsed) : undefined
        });
      }
    } catch (error) {
      console.error('Failed to load persisted permissions:', error);
    }
  }

  private generateId(): string {
    return `perm_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private emitEvent(eventType: string, data: any): void {
    const listeners = this.eventListeners.get(eventType) || [];
    listeners.forEach(listener => listener(data));
  }

  addEventListener(eventType: string, listener: Function): void {
    const listeners = this.eventListeners.get(eventType) || [];
    listeners.push(listener);
    this.eventListeners.set(eventType, listeners);
  }

  removeEventListener(eventType: string, listener: Function): void {
    const listeners = this.eventListeners.get(eventType) || [];
    const index = listeners.indexOf(listener);
    if (index > -1) {
      listeners.splice(index, 1);
      this.eventListeners.set(eventType, listeners);
    }
  }
}

// Global instance for the application
export const permissionManager = new PermissionManager();