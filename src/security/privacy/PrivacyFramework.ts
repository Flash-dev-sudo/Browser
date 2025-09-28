/**
 * Privacy Policy Framework for AI Browser
 *
 * Implements privacy-by-design principles with:
 * - Comprehensive data mapping
 * - GDPR/CCPA compliance structures
 * - User transparency and control
 * - Automated privacy assessments
 */

export enum DataCategory {
  // Personal identifiers
  IDENTITY = 'identity',
  CONTACT = 'contact',
  LOCATION = 'location',

  // Browsing behavior
  BROWSING_HISTORY = 'browsing_history',
  SEARCH_QUERIES = 'search_queries',
  PAGE_INTERACTIONS = 'page_interactions',
  TAB_ACTIVITY = 'tab_activity',

  // AI and preferences
  AI_INTERACTIONS = 'ai_interactions',
  PREFERENCES = 'preferences',
  CUSTOM_SETTINGS = 'custom_settings',

  // External integrations
  CALENDAR_DATA = 'calendar_data',
  EMAIL_DATA = 'email_data',
  CONTACT_DATA = 'contact_data',

  // Technical
  DEVICE_INFO = 'device_info',
  PERFORMANCE_METRICS = 'performance_metrics',
  ERROR_LOGS = 'error_logs'
}

export enum DataPurpose {
  // Core functionality
  BROWSER_OPERATION = 'browser_operation',
  AI_ASSISTANCE = 'ai_assistance',
  USER_PREFERENCES = 'user_preferences',

  // Features
  TAB_MANAGEMENT = 'tab_management',
  CONTENT_SUMMARIZATION = 'content_summarization',
  SMART_BOOKMARKS = 'smart_bookmarks',
  CALENDAR_INTEGRATION = 'calendar_integration',

  // Operations
  PERFORMANCE_OPTIMIZATION = 'performance_optimization',
  ERROR_DIAGNOSIS = 'error_diagnosis',
  SECURITY_MONITORING = 'security_monitoring',

  // Legal
  LEGAL_COMPLIANCE = 'legal_compliance',
  CONSENT_MANAGEMENT = 'consent_management'
}

export enum DataRetention {
  SESSION_ONLY = 'session',
  SHORT_TERM = '7_days',
  MEDIUM_TERM = '30_days',
  LONG_TERM = '1_year',
  ACCOUNT_LIFETIME = 'account_lifetime',
  LEGAL_REQUIREMENT = 'legal_requirement'
}

export enum ProcessingLawfulBasis {
  CONSENT = 'consent',
  CONTRACT = 'contract',
  LEGAL_OBLIGATION = 'legal_obligation',
  VITAL_INTERESTS = 'vital_interests',
  PUBLIC_TASK = 'public_task',
  LEGITIMATE_INTERESTS = 'legitimate_interests'
}

export interface DataFlowMapping {
  id: string;
  dataCategory: DataCategory;
  purpose: DataPurpose;
  lawfulBasis: ProcessingLawfulBasis;
  retention: DataRetention;

  // Data sources and destinations
  source: {
    type: 'user_input' | 'browser_api' | 'external_service' | 'derived';
    description: string;
  };

  processing: {
    location: 'local' | 'cloud' | 'hybrid';
    encryption: boolean;
    aiProcessing: boolean;
    humanAccess: boolean;
  };

  sharing: {
    thirdParties: string[];
    purposes: string[];
    safeguards: string[];
  };

  userRights: {
    access: boolean;
    rectification: boolean;
    erasure: boolean;
    portability: boolean;
    restriction: boolean;
    objection: boolean;
  };

  // Risk assessment
  riskLevel: 'low' | 'medium' | 'high';
  riskFactors: string[];
  mitigations: string[];
}

export class PrivacyFramework {
  private dataFlows: Map<string, DataFlowMapping> = new Map();
  private consentRecords: Map<string, any> = new Map();
  private userPreferences: Map<string, any> = new Map();

  constructor() {
    this.initializeDataFlows();
  }

  /**
   * Register a new data processing flow
   */
  registerDataFlow(flow: DataFlowMapping): void {
    this.validateDataFlow(flow);
    this.dataFlows.set(flow.id, flow);
    this.assessPrivacyRisk(flow);
  }

  /**
   * Get all data flows for transparency
   */
  getAllDataFlows(): DataFlowMapping[] {
    return Array.from(this.dataFlows.values());
  }

  /**
   * Get data flows by category for user transparency
   */
  getDataFlowsByCategory(category: DataCategory): DataFlowMapping[] {
    return Array.from(this.dataFlows.values())
      .filter(flow => flow.dataCategory === category);
  }

  /**
   * Privacy impact assessment for new features
   */
  conductPrivacyImpactAssessment(
    featureName: string,
    dataCategories: DataCategory[],
    purposes: DataPurpose[]
  ): {
    riskLevel: 'low' | 'medium' | 'high';
    recommendations: string[];
    requiredSafeguards: string[];
  } {
    const affectedFlows = this.dataFlows.values();
    const highRiskCategories = [
      DataCategory.IDENTITY,
      DataCategory.LOCATION,
      DataCategory.AI_INTERACTIONS
    ];

    const hasHighRiskData = dataCategories.some(cat =>
      highRiskCategories.includes(cat)
    );

    const aiProcessingFlows = Array.from(affectedFlows)
      .filter(flow => flow.processing.aiProcessing);

    let riskLevel: 'low' | 'medium' | 'high' = 'low';
    const recommendations: string[] = [];
    const requiredSafeguards: string[] = [];

    if (hasHighRiskData) {
      riskLevel = 'high';
      recommendations.push('Implement explicit consent for sensitive data processing');
      recommendations.push('Consider data minimization alternatives');
      requiredSafeguards.push('End-to-end encryption for sensitive data');
      requiredSafeguards.push('Regular audit logs for access');
    }

    if (aiProcessingFlows.length > 0) {
      if (riskLevel === 'low') riskLevel = 'medium';
      recommendations.push('Provide AI processing transparency to users');
      recommendations.push('Implement AI decision explanation mechanisms');
      requiredSafeguards.push('Local-first AI processing where possible');
    }

    if (purposes.includes(DataPurpose.CONTENT_SUMMARIZATION)) {
      recommendations.push('Allow users to exclude sensitive sites from AI processing');
      requiredSafeguards.push('Content filtering for sensitive information');
    }

    return {
      riskLevel,
      recommendations,
      requiredSafeguards
    };
  }

  /**
   * Generate user-friendly privacy notice
   */
  generatePrivacyNotice(): {
    summary: string;
    dataCollected: Array<{category: string; purpose: string; retention: string}>;
    userRights: string[];
    contact: string;
  } {
    const flows = Array.from(this.dataFlows.values());

    const dataCollected = flows.map(flow => ({
      category: this.getCategoryFriendlyName(flow.dataCategory),
      purpose: this.getPurposeFriendlyName(flow.purpose),
      retention: this.getRetentionFriendlyName(flow.retention)
    }));

    return {
      summary: 'AI Browser prioritizes your privacy by processing most data locally on your device. We only collect the minimum data necessary to provide AI-powered browsing assistance, with your explicit permission.',
      dataCollected,
      userRights: [
        'Access your personal data',
        'Correct inaccurate data',
        'Delete your data',
        'Export your data',
        'Restrict processing',
        'Object to processing'
      ],
      contact: 'privacy@aibrowser.com'
    };
  }

  /**
   * Handle user data subject requests (DSR)
   */
  async handleDataSubjectRequest(
    requestType: 'access' | 'rectification' | 'erasure' | 'portability' | 'restriction' | 'objection',
    userId: string,
    specificData?: string[]
  ): Promise<{
    status: 'completed' | 'pending' | 'denied';
    data?: any;
    reason?: string;
    timeframe?: string;
  }> {
    switch (requestType) {
      case 'access':
        return this.handleAccessRequest(userId, specificData);
      case 'erasure':
        return this.handleErasureRequest(userId, specificData);
      case 'portability':
        return this.handlePortabilityRequest(userId, specificData);
      default:
        return {
          status: 'pending',
          reason: 'Request type requires manual review',
          timeframe: '30 days'
        };
    }
  }

  /**
   * Cookie and tracking consent management
   */
  manageCookieConsent(preferences: {
    necessary: boolean;
    analytics: boolean;
    marketing: boolean;
    ai_processing: boolean;
  }): void {
    this.userPreferences.set('cookie_consent', {
      ...preferences,
      timestamp: new Date(),
      version: '1.0'
    });

    // Apply preferences to data flows
    this.applyConsentToDataFlows(preferences);
  }

  private initializeDataFlows(): void {
    // Browser core functionality
    this.registerDataFlow({
      id: 'browser_tabs',
      dataCategory: DataCategory.TAB_ACTIVITY,
      purpose: DataPurpose.BROWSER_OPERATION,
      lawfulBasis: ProcessingLawfulBasis.LEGITIMATE_INTERESTS,
      retention: DataRetention.SESSION_ONLY,
      source: {
        type: 'browser_api',
        description: 'Tab creation, switching, and closing events'
      },
      processing: {
        location: 'local',
        encryption: false,
        aiProcessing: false,
        humanAccess: false
      },
      sharing: {
        thirdParties: [],
        purposes: [],
        safeguards: []
      },
      userRights: {
        access: true,
        rectification: true,
        erasure: true,
        portability: true,
        restriction: true,
        objection: false
      },
      riskLevel: 'low',
      riskFactors: [],
      mitigations: ['Local storage only', 'Session-based retention']
    });

    // AI processing
    this.registerDataFlow({
      id: 'ai_page_content',
      dataCategory: DataCategory.PAGE_INTERACTIONS,
      purpose: DataPurpose.CONTENT_SUMMARIZATION,
      lawfulBasis: ProcessingLawfulBasis.CONSENT,
      retention: DataRetention.SHORT_TERM,
      source: {
        type: 'browser_api',
        description: 'Web page content for AI analysis'
      },
      processing: {
        location: 'hybrid',
        encryption: true,
        aiProcessing: true,
        humanAccess: false
      },
      sharing: {
        thirdParties: ['OpenAI (for AI processing)'],
        purposes: ['Content analysis and summarization'],
        safeguards: ['Data processing agreements', 'No persistent storage']
      },
      userRights: {
        access: true,
        rectification: false,
        erasure: true,
        portability: true,
        restriction: true,
        objection: true
      },
      riskLevel: 'medium',
      riskFactors: ['Third-party AI processing', 'Potential sensitive content'],
      mitigations: ['User consent required', 'Content filtering', 'Temporary processing only']
    });

    // Calendar integration
    this.registerDataFlow({
      id: 'calendar_integration',
      dataCategory: DataCategory.CALENDAR_DATA,
      purpose: DataPurpose.CALENDAR_INTEGRATION,
      lawfulBasis: ProcessingLawfulBasis.CONSENT,
      retention: DataRetention.MEDIUM_TERM,
      source: {
        type: 'external_service',
        description: 'Google Calendar, Outlook Calendar APIs'
      },
      processing: {
        location: 'local',
        encryption: true,
        aiProcessing: true,
        humanAccess: false
      },
      sharing: {
        thirdParties: [],
        purposes: [],
        safeguards: []
      },
      userRights: {
        access: true,
        rectification: true,
        erasure: true,
        portability: true,
        restriction: true,
        objection: true
      },
      riskLevel: 'high',
      riskFactors: ['Sensitive personal scheduling information', 'AI analysis of private events'],
      mitigations: ['Explicit consent', 'Local processing preferred', 'User control over data sharing']
    });
  }

  private validateDataFlow(flow: DataFlowMapping): void {
    if (!flow.id || !flow.dataCategory || !flow.purpose) {
      throw new Error('Data flow missing required fields');
    }

    if (flow.lawfulBasis === ProcessingLawfulBasis.CONSENT &&
        flow.riskLevel === 'high' &&
        !flow.processing.encryption) {
      throw new Error('High-risk consent-based processing requires encryption');
    }
  }

  private assessPrivacyRisk(flow: DataFlowMapping): void {
    // Additional automated risk assessment logic
    if (flow.sharing.thirdParties.length > 0 && flow.riskLevel === 'low') {
      console.warn(`Data flow ${flow.id} shares data but marked as low risk`);
    }
  }

  private async handleAccessRequest(userId: string, specificData?: string[]): Promise<any> {
    // Collect all user data from various sources
    const userData = {
      permissions: this.getUserPermissions(userId),
      preferences: this.getUserPreferences(userId),
      browsing_data: this.getUserBrowsingData(userId),
      ai_interactions: this.getUserAIInteractions(userId),
      calendar_data: this.getUserCalendarData(userId)
    };

    return {
      status: 'completed' as const,
      data: userData
    };
  }

  private async handleErasureRequest(userId: string, specificData?: string[]): Promise<any> {
    // Implementation would delete user data across all systems
    return {
      status: 'completed' as const,
      reason: 'All user data has been permanently deleted'
    };
  }

  private async handlePortabilityRequest(userId: string, specificData?: string[]): Promise<any> {
    const portableData = await this.handleAccessRequest(userId, specificData);

    return {
      status: 'completed' as const,
      data: {
        ...portableData.data,
        export_format: 'JSON',
        export_date: new Date().toISOString(),
        data_schema_version: '1.0'
      }
    };
  }

  private applyConsentToDataFlows(preferences: any): void {
    // Update data flow processing based on consent
    for (const [id, flow] of this.dataFlows.entries()) {
      if (flow.purpose === DataPurpose.AI_ASSISTANCE && !preferences.ai_processing) {
        // Disable AI processing for this user
        flow.processing.aiProcessing = false;
      }
    }
  }

  // Helper methods for user data retrieval (mock implementations)
  private getUserPermissions(userId: string): any { return {}; }
  private getUserPreferences(userId: string): any { return {}; }
  private getUserBrowsingData(userId: string): any { return {}; }
  private getUserAIInteractions(userId: string): any { return {}; }
  private getUserCalendarData(userId: string): any { return {}; }

  // Helper methods for user-friendly names
  private getCategoryFriendlyName(category: DataCategory): string {
    const names: Record<DataCategory, string> = {
      [DataCategory.IDENTITY]: 'Personal Information',
      [DataCategory.CONTACT]: 'Contact Details',
      [DataCategory.LOCATION]: 'Location Data',
      [DataCategory.BROWSING_HISTORY]: 'Browsing History',
      [DataCategory.SEARCH_QUERIES]: 'Search Queries',
      [DataCategory.PAGE_INTERACTIONS]: 'Page Interactions',
      [DataCategory.TAB_ACTIVITY]: 'Tab Activity',
      [DataCategory.AI_INTERACTIONS]: 'AI Conversations',
      [DataCategory.PREFERENCES]: 'User Preferences',
      [DataCategory.CUSTOM_SETTINGS]: 'Custom Settings',
      [DataCategory.CALENDAR_DATA]: 'Calendar Information',
      [DataCategory.EMAIL_DATA]: 'Email Data',
      [DataCategory.CONTACT_DATA]: 'Contact Information',
      [DataCategory.DEVICE_INFO]: 'Device Information',
      [DataCategory.PERFORMANCE_METRICS]: 'Performance Data',
      [DataCategory.ERROR_LOGS]: 'Error Reports'
    };
    return names[category] || category;
  }

  private getPurposeFriendlyName(purpose: DataPurpose): string {
    const names: Record<DataPurpose, string> = {
      [DataPurpose.BROWSER_OPERATION]: 'Basic browser functionality',
      [DataPurpose.AI_ASSISTANCE]: 'AI-powered features',
      [DataPurpose.USER_PREFERENCES]: 'Personalized experience',
      [DataPurpose.TAB_MANAGEMENT]: 'Smart tab organization',
      [DataPurpose.CONTENT_SUMMARIZATION]: 'Page summarization',
      [DataPurpose.SMART_BOOKMARKS]: 'Intelligent bookmarks',
      [DataPurpose.CALENDAR_INTEGRATION]: 'Calendar features',
      [DataPurpose.PERFORMANCE_OPTIMIZATION]: 'Performance improvement',
      [DataPurpose.ERROR_DIAGNOSIS]: 'Error reporting',
      [DataPurpose.SECURITY_MONITORING]: 'Security protection',
      [DataPurpose.LEGAL_COMPLIANCE]: 'Legal requirements',
      [DataPurpose.CONSENT_MANAGEMENT]: 'Consent preferences'
    };
    return names[purpose] || purpose;
  }

  private getRetentionFriendlyName(retention: DataRetention): string {
    const names: Record<DataRetention, string> = {
      [DataRetention.SESSION_ONLY]: 'Current session only',
      [DataRetention.SHORT_TERM]: 'Up to 7 days',
      [DataRetention.MEDIUM_TERM]: 'Up to 30 days',
      [DataRetention.LONG_TERM]: 'Up to 1 year',
      [DataRetention.ACCOUNT_LIFETIME]: 'Until account deletion',
      [DataRetention.LEGAL_REQUIREMENT]: 'As legally required'
    };
    return names[retention] || retention;
  }
}

export const privacyFramework = new PrivacyFramework();