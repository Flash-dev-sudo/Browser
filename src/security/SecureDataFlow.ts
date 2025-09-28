/**
 * Secure Data Flow Management for AI Browser
 *
 * Implements secure communication patterns between frontend/backend with:
 * - End-to-end encryption for sensitive data
 * - Request validation and sanitization
 * - Permission enforcement at data flow level
 * - Audit logging for compliance
 */

import { PermissionScope, permissionManager } from './permissions/PermissionManager';

export enum DataSensitivity {
  PUBLIC = 'public',
  INTERNAL = 'internal',
  CONFIDENTIAL = 'confidential',
  RESTRICTED = 'restricted'
}

export interface SecureDataRequest {
  id: string;
  type: string;
  payload: any;
  requiredPermissions: PermissionScope[];
  sensitivityLevel: DataSensitivity;
  encryption?: {
    algorithm: string;
    keyId: string;
  };
  audit: {
    userId?: string;
    sessionId: string;
    timestamp: Date;
    clientInfo: string;
  };
}

export interface SecureDataResponse {
  id: string;
  status: 'success' | 'error' | 'permission_denied';
  data?: any;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  metadata: {
    processingTime: number;
    dataSize: number;
    encryptionUsed: boolean;
    permissionsChecked: PermissionScope[];
  };
}

export class SecureDataFlowManager {
  private pendingRequests: Map<string, SecureDataRequest> = new Map();
  private auditLog: any[] = [];
  private encryptionKeys: Map<string, CryptoKey> = new Map();

  constructor() {
    this.initializeEncryption();
  }

  /**
   * Secure API request with permission validation
   */
  async secureRequest(request: Omit<SecureDataRequest, 'id' | 'audit'>): Promise<SecureDataResponse> {
    const secureRequest: SecureDataRequest = {
      ...request,
      id: this.generateRequestId(),
      audit: {
        sessionId: this.getSessionId(),
        timestamp: new Date(),
        clientInfo: this.getClientInfo()
      }
    };

    // Log request initiation
    this.auditLog.push({
      type: 'request_initiated',
      requestId: secureRequest.id,
      requestType: secureRequest.type,
      timestamp: secureRequest.audit.timestamp,
      sensitivityLevel: secureRequest.sensitivityLevel
    });

    try {
      // 1. Validate permissions
      const permissionCheck = await this.validatePermissions(secureRequest);
      if (!permissionCheck.granted) {
        return this.createErrorResponse(secureRequest.id, 'permission_denied',
          'Required permissions not granted', {
            missingPermissions: permissionCheck.missing,
            processingTime: 0,
            dataSize: 0,
            encryptionUsed: false,
            permissionsChecked: secureRequest.requiredPermissions
          });
      }

      // 2. Sanitize and validate payload
      const sanitizedPayload = await this.sanitizePayload(secureRequest);

      // 3. Apply encryption if required
      const processedRequest = await this.applyEncryption(
        { ...secureRequest, payload: sanitizedPayload }
      );

      // 4. Execute request
      this.pendingRequests.set(processedRequest.id, processedRequest);
      const response = await this.executeRequest(processedRequest);

      // 5. Log completion
      this.auditLog.push({
        type: 'request_completed',
        requestId: processedRequest.id,
        status: response.status,
        timestamp: new Date(),
        processingTime: response.metadata.processingTime
      });

      return response;

    } catch (error) {
      const errorResponse = this.createErrorResponse(secureRequest.id, 'internal_error',
        'Request processing failed', {
          error: error instanceof Error ? error.message : 'Unknown error',
          processingTime: Date.now() - secureRequest.audit.timestamp.getTime(),
          dataSize: 0,
          encryptionUsed: false,
          permissionsChecked: secureRequest.requiredPermissions
        });

      this.auditLog.push({
        type: 'request_failed',
        requestId: secureRequest.id,
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date()
      });

      return errorResponse;
    } finally {
      this.pendingRequests.delete(secureRequest.id);
    }
  }

  /**
   * Secure WebSocket connection for real-time AI features
   */
  async establishSecureWebSocket(
    endpoint: string,
    requiredPermissions: PermissionScope[]
  ): Promise<SecureWebSocketWrapper> {
    // Validate permissions before establishing connection
    for (const permission of requiredPermissions) {
      if (!permissionManager.hasPermission(permission)) {
        throw new Error(`Permission ${permission} required for WebSocket connection`);
      }
    }

    const ws = new WebSocket(endpoint);
    return new SecureWebSocketWrapper(ws, requiredPermissions, this);
  }

  /**
   * Data export with security validation
   */
  async secureDataExport(
    dataTypes: string[],
    format: 'json' | 'csv' | 'xml' = 'json'
  ): Promise<{
    data: any;
    metadata: {
      exportId: string;
      timestamp: Date;
      dataTypes: string[];
      recordCount: number;
      checksums: { [key: string]: string };
    };
  }> {
    // Validate data export permission
    if (!permissionManager.hasPermission(PermissionScope.DATA_EXPORT)) {
      throw new Error('Data export permission required');
    }

    const exportId = this.generateRequestId();
    const exportData: any = {};
    const checksums: { [key: string]: string } = {};

    // Collect requested data types securely
    for (const dataType of dataTypes) {
      const data = await this.getSecureDataByType(dataType);
      exportData[dataType] = data;
      checksums[dataType] = await this.calculateChecksum(data);
    }

    // Audit the export
    this.auditLog.push({
      type: 'data_exported',
      exportId,
      dataTypes,
      recordCount: Object.keys(exportData).length,
      timestamp: new Date()
    });

    return {
      data: exportData,
      metadata: {
        exportId,
        timestamp: new Date(),
        dataTypes,
        recordCount: Object.keys(exportData).length,
        checksums
      }
    };
  }

  /**
   * Get audit trail for compliance
   */
  getAuditTrail(filters?: {
    startDate?: Date;
    endDate?: Date;
    userId?: string;
    requestType?: string;
  }): any[] {
    let filtered = this.auditLog;

    if (filters) {
      filtered = filtered.filter(entry => {
        if (filters.startDate && entry.timestamp < filters.startDate) return false;
        if (filters.endDate && entry.timestamp > filters.endDate) return false;
        if (filters.userId && entry.userId !== filters.userId) return false;
        if (filters.requestType && entry.requestType !== filters.requestType) return false;
        return true;
      });
    }

    return filtered.map(entry => ({
      ...entry,
      // Remove sensitive data from audit trail
      payload: entry.payload ? '[REDACTED]' : undefined
    }));
  }

  private async validatePermissions(request: SecureDataRequest): Promise<{
    granted: boolean;
    missing: PermissionScope[];
  }> {
    const missing: PermissionScope[] = [];

    for (const permission of request.requiredPermissions) {
      if (!permissionManager.hasPermission(permission)) {
        missing.push(permission);
      }
    }

    return {
      granted: missing.length === 0,
      missing
    };
  }

  private async sanitizePayload(request: SecureDataRequest): Promise<any> {
    // Deep sanitization based on request type and sensitivity
    switch (request.type) {
      case 'ai_chat_message':
        return this.sanitizeChatMessage(request.payload);
      case 'page_content_analysis':
        return this.sanitizePageContent(request.payload);
      case 'calendar_event_access':
        return this.sanitizeCalendarData(request.payload);
      default:
        return this.sanitizeGeneric(request.payload);
    }
  }

  private sanitizeChatMessage(payload: any): any {
    if (typeof payload !== 'object') return {};

    return {
      message: typeof payload.message === 'string' ?
        payload.message.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') : '',
      context: payload.context ? this.sanitizeGeneric(payload.context) : {},
      timestamp: new Date()
    };
  }

  private sanitizePageContent(payload: any): any {
    if (typeof payload !== 'object') return {};

    return {
      url: typeof payload.url === 'string' ? payload.url : '',
      title: typeof payload.title === 'string' ? payload.title.substring(0, 200) : '',
      content: typeof payload.content === 'string' ?
        payload.content.substring(0, 10000).replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '') : ''
    };
  }

  private sanitizeCalendarData(payload: any): any {
    if (typeof payload !== 'object') return {};

    return {
      eventId: typeof payload.eventId === 'string' ? payload.eventId : '',
      title: typeof payload.title === 'string' ? payload.title.substring(0, 100) : '',
      startTime: payload.startTime instanceof Date ? payload.startTime : new Date(),
      endTime: payload.endTime instanceof Date ? payload.endTime : new Date()
    };
  }

  private sanitizeGeneric(payload: any): any {
    if (payload === null || payload === undefined) return null;
    if (typeof payload === 'string') {
      // Remove potential XSS vectors
      return payload.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
    }
    if (typeof payload === 'object') {
      const sanitized: any = {};
      for (const [key, value] of Object.entries(payload)) {
        if (typeof key === 'string' && key.length < 100) {
          sanitized[key] = this.sanitizeGeneric(value);
        }
      }
      return sanitized;
    }
    return payload;
  }

  private async applyEncryption(request: SecureDataRequest): Promise<SecureDataRequest> {
    if (request.sensitivityLevel === DataSensitivity.PUBLIC ||
        request.sensitivityLevel === DataSensitivity.INTERNAL) {
      return request;
    }

    // Apply encryption for confidential and restricted data
    const keyId = `encrypt_key_${request.sensitivityLevel}`;
    const key = await this.getOrCreateEncryptionKey(keyId);

    const encryptedPayload = await this.encryptData(JSON.stringify(request.payload), key);

    return {
      ...request,
      payload: encryptedPayload,
      encryption: {
        algorithm: 'AES-GCM',
        keyId
      }
    };
  }

  private async executeRequest(request: SecureDataRequest): Promise<SecureDataResponse> {
    const startTime = Date.now();

    try {
      // Route to appropriate handler based on request type
      let responseData: any;

      switch (request.type) {
        case 'ai_chat_message':
          responseData = await this.handleAIChatMessage(request);
          break;
        case 'page_content_analysis':
          responseData = await this.handlePageContentAnalysis(request);
          break;
        case 'calendar_event_access':
          responseData = await this.handleCalendarEventAccess(request);
          break;
        default:
          throw new Error(`Unknown request type: ${request.type}`);
      }

      const processingTime = Date.now() - startTime;
      const dataSize = JSON.stringify(responseData).length;

      return {
        id: request.id,
        status: 'success',
        data: responseData,
        metadata: {
          processingTime,
          dataSize,
          encryptionUsed: !!request.encryption,
          permissionsChecked: request.requiredPermissions
        }
      };

    } catch (error) {
      return this.createErrorResponse(request.id, 'execution_error',
        error instanceof Error ? error.message : 'Unknown execution error',
        {
          processingTime: Date.now() - startTime,
          dataSize: 0,
          encryptionUsed: !!request.encryption,
          permissionsChecked: request.requiredPermissions
        });
    }
  }

  // Request handlers (mock implementations)
  private async handleAIChatMessage(request: SecureDataRequest): Promise<any> {
    // This would integrate with AI service
    return {
      response: "AI response to: " + request.payload.message,
      timestamp: new Date(),
      model: "local-ai-v1"
    };
  }

  private async handlePageContentAnalysis(request: SecureDataRequest): Promise<any> {
    // This would analyze page content
    return {
      summary: "Summary of: " + request.payload.title,
      keyPoints: ["Key point 1", "Key point 2"],
      sentiment: "neutral"
    };
  }

  private async handleCalendarEventAccess(request: SecureDataRequest): Promise<any> {
    // This would access calendar data
    return {
      eventDetails: {
        title: request.payload.title,
        participants: ["user@example.com"],
        duration: "1 hour"
      }
    };
  }

  private createErrorResponse(
    id: string,
    code: string,
    message: string,
    metadata: SecureDataResponse['metadata']
  ): SecureDataResponse {
    return {
      id,
      status: 'error',
      error: { code, message },
      metadata
    };
  }

  private async initializeEncryption(): Promise<void> {
    // Initialize encryption keys for different sensitivity levels
    await this.getOrCreateEncryptionKey('encrypt_key_confidential');
    await this.getOrCreateEncryptionKey('encrypt_key_restricted');
  }

  private async getOrCreateEncryptionKey(keyId: string): Promise<CryptoKey> {
    if (this.encryptionKeys.has(keyId)) {
      return this.encryptionKeys.get(keyId)!;
    }

    const key = await crypto.subtle.generateKey(
      {
        name: 'AES-GCM',
        length: 256
      },
      true,
      ['encrypt', 'decrypt']
    );

    this.encryptionKeys.set(keyId, key);
    return key;
  }

  private async encryptData(data: string, key: CryptoKey): Promise<string> {
    const encoder = new TextEncoder();
    const iv = crypto.getRandomValues(new Uint8Array(12));

    const encryptedData = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      encoder.encode(data)
    );

    // Combine IV and encrypted data
    const combined = new Uint8Array(iv.length + encryptedData.byteLength);
    combined.set(iv);
    combined.set(new Uint8Array(encryptedData), iv.length);

    return btoa(String.fromCharCode(...combined));
  }

  private async getSecureDataByType(dataType: string): Promise<any> {
    // Mock implementation - would retrieve actual data
    return { dataType, sampleData: "encrypted_data_placeholder" };
  }

  private async calculateChecksum(data: any): Promise<string> {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(JSON.stringify(data));
    const hashBuffer = await crypto.subtle.digest('SHA-256', dataBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getSessionId(): string {
    return sessionStorage.getItem('ai_browser_session_id') || 'anonymous';
  }

  private getClientInfo(): string {
    return `${navigator.userAgent.substring(0, 100)} | ${window.location.origin}`;
  }
}

/**
 * Secure WebSocket wrapper with permission validation
 */
class SecureWebSocketWrapper {
  private ws: WebSocket;
  private requiredPermissions: PermissionScope[];
  private dataFlowManager: SecureDataFlowManager;

  constructor(
    ws: WebSocket,
    requiredPermissions: PermissionScope[],
    dataFlowManager: SecureDataFlowManager
  ) {
    this.ws = ws;
    this.requiredPermissions = requiredPermissions;
    this.dataFlowManager = dataFlowManager;

    // Wrap WebSocket events with permission checks
    this.setupSecureEventHandlers();
  }

  send(data: any): void {
    // Validate permissions before sending
    for (const permission of this.requiredPermissions) {
      if (!permissionManager.hasPermission(permission)) {
        throw new Error(`Permission ${permission} required for WebSocket communication`);
      }
    }

    this.ws.send(JSON.stringify({
      data,
      timestamp: new Date(),
      sessionId: sessionStorage.getItem('ai_browser_session_id')
    }));
  }

  onMessage(callback: (data: any) => void): void {
    this.ws.onmessage = (event) => {
      try {
        const parsedData = JSON.parse(event.data);
        callback(parsedData);
      } catch (error) {
        console.error('Failed to parse WebSocket message:', error);
      }
    };
  }

  close(): void {
    this.ws.close();
  }

  private setupSecureEventHandlers(): void {
    this.ws.onopen = () => {
      console.log('Secure WebSocket connection established');
    };

    this.ws.onerror = (error) => {
      console.error('Secure WebSocket error:', error);
    };

    this.ws.onclose = () => {
      console.log('Secure WebSocket connection closed');
    };
  }
}

export const secureDataFlowManager = new SecureDataFlowManager();