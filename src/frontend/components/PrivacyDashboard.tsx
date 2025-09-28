/**
 * Privacy Dashboard Component
 *
 * Provides comprehensive privacy transparency and control including:
 * - Permission management and usage statistics
 * - Data flow visualization
 * - Privacy settings and controls
 * - Data export and deletion tools
 */

import React, { useState, useEffect, useCallback } from 'react';
import { PermissionScope, PermissionGrant, permissionManager } from '../../security/permissions/PermissionManager';
import { privacyFramework, DataCategory, DataFlowMapping } from '../../security/privacy/PrivacyFramework';
import { secureDataFlowManager } from '../../security/SecureDataFlow';

interface PrivacyDashboardProps {
  onClose?: () => void;
}

export const PrivacyDashboard: React.FC<PrivacyDashboardProps> = ({ onClose }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'permissions' | 'data' | 'export' | 'settings'>('overview');
  const [permissions, setPermissions] = useState<PermissionGrant[]>([]);
  const [dataFlows, setDataFlows] = useState<DataFlowMapping[]>([]);
  const [usageStats, setUsageStats] = useState<any>(null);
  const [auditTrail, setAuditTrail] = useState<any[]>([]);

  useEffect(() => {
    loadPrivacyData();
  }, []);

  const loadPrivacyData = useCallback(async () => {
    setPermissions(permissionManager.getAllPermissions());
    setDataFlows(privacyFramework.getAllDataFlows());
    setUsageStats(permissionManager.getUsageStats());
    setAuditTrail(secureDataFlowManager.getAuditTrail({
      startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
    }));
  }, []);

  const handleRevokePermission = useCallback((scope: PermissionScope) => {
    if (confirm(`Are you sure you want to revoke ${scope} permission? Some features may stop working.`)) {
      permissionManager.revokePermission(scope);
      loadPrivacyData();
    }
  }, [loadPrivacyData]);

  const handleDataExport = useCallback(async () => {
    try {
      const exportData = await secureDataFlowManager.secureDataExport([
        'permissions',
        'preferences',
        'browsing_history',
        'ai_interactions'
      ], 'json');

      // Create download link
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-browser-data-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      alert('Data exported successfully!');
    } catch (error) {
      alert('Failed to export data: ' + (error instanceof Error ? error.message : 'Unknown error'));
    }
  }, []);

  const renderOverviewTab = () => (
    <div className="privacy-overview">
      <div className="privacy-summary-cards">
        <div className="summary-card">
          <h3>Active Permissions</h3>
          <div className="metric-value">
            {permissions.filter(p => p.granted && !p.revokedAt).length}
          </div>
          <div className="metric-detail">
            Out of {permissions.length} total
          </div>
        </div>

        <div className="summary-card">
          <h3>Data Categories</h3>
          <div className="metric-value">
            {new Set(dataFlows.map(flow => flow.dataCategory)).size}
          </div>
          <div className="metric-detail">
            Types of data processed
          </div>
        </div>

        <div className="summary-card">
          <h3>Local Processing</h3>
          <div className="metric-value">
            {Math.round(
              (dataFlows.filter(flow => flow.processing.location === 'local').length /
               dataFlows.length) * 100
            )}%
          </div>
          <div className="metric-detail">
            Of data stays on your device
          </div>
        </div>

        <div className="summary-card">
          <h3>Recent Activity</h3>
          <div className="metric-value">
            {auditTrail.filter(entry =>
              entry.timestamp > new Date(Date.now() - 24 * 60 * 60 * 1000)
            ).length}
          </div>
          <div className="metric-detail">
            Actions in last 24 hours
          </div>
        </div>
      </div>

      <div className="recent-activity">
        <h3>Recent Privacy Events</h3>
        <div className="activity-timeline">
          {auditTrail.slice(0, 5).map((event, index) => (
            <div key={index} className="activity-item">
              <div className="activity-icon">
                {getActivityIcon(event.type)}
              </div>
              <div className="activity-content">
                <div className="activity-description">
                  {getActivityDescription(event)}
                </div>
                <div className="activity-time">
                  {new Date(event.timestamp).toLocaleString()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="privacy-alerts">
        <h3>Privacy Insights</h3>
        <div className="alert-item success">
          <span className="alert-icon">✅</span>
          <span>Most of your data is processed locally on your device</span>
        </div>
        <div className="alert-item info">
          <span className="alert-icon">ℹ️</span>
          <span>You have granted {permissions.filter(p => p.granted).length} permissions</span>
        </div>
        {permissions.some(p => p.usageCount && p.usageCount > 100) && (
          <div className="alert-item warning">
            <span className="alert-icon">⚠️</span>
            <span>Some permissions are used frequently. Review if needed.</span>
          </div>
        )}
      </div>
    </div>
  );

  const renderPermissionsTab = () => (
    <div className="permissions-tab">
      <div className="permissions-header">
        <h3>Permission Management</h3>
        <p>Control what data AI Browser can access to provide features.</p>
      </div>

      <div className="permissions-list">
        {permissions.map(permission => (
          <div key={permission.id} className="permission-item">
            <div className="permission-info">
              <div className="permission-scope">
                <span className="permission-icon">
                  {getPermissionIcon(permission.scope)}
                </span>
                <span className="permission-name">
                  {getPermissionFriendlyName(permission.scope)}
                </span>
              </div>
              <div className="permission-details">
                <div className="permission-status">
                  <span className={`status-badge ${permission.granted && !permission.revokedAt ? 'granted' : 'revoked'}`}>
                    {permission.granted && !permission.revokedAt ? 'Granted' : 'Revoked'}
                  </span>
                  {permission.expiresAt && (
                    <span className="expiry-info">
                      Expires: {new Date(permission.expiresAt).toLocaleDateString()}
                    </span>
                  )}
                </div>
                <div className="permission-usage">
                  Used {permission.usageCount || 0} times
                  {permission.lastUsed && (
                    <span> • Last used: {new Date(permission.lastUsed).toLocaleDateString()}</span>
                  )}
                </div>
              </div>
            </div>

            <div className="permission-actions">
              {permission.granted && !permission.revokedAt && (
                <button
                  className="revoke-button"
                  onClick={() => handleRevokePermission(permission.scope)}
                >
                  Revoke
                </button>
              )}
              <button className="details-button">
                View Details
              </button>
            </div>
          </div>
        ))}
      </div>

      {permissions.length === 0 && (
        <div className="empty-state">
          <p>No permissions granted yet. Permissions will appear here when you start using AI features.</p>
        </div>
      )}
    </div>
  );

  const renderDataTab = () => (
    <div className="data-tab">
      <div className="data-header">
        <h3>Your Data</h3>
        <p>See what data is collected and how it's used.</p>
      </div>

      <div className="data-flows">
        {dataFlows.map(flow => (
          <div key={flow.id} className="data-flow-item">
            <div className="data-flow-header">
              <h4>{getCategoryFriendlyName(flow.dataCategory)}</h4>
              <div className="data-flow-badges">
                <span className={`location-badge ${flow.processing.location}`}>
                  {flow.processing.location}
                </span>
                <span className={`risk-badge ${flow.riskLevel}`}>
                  {flow.riskLevel} risk
                </span>
                {flow.processing.encryption && (
                  <span className="encryption-badge">encrypted</span>
                )}
              </div>
            </div>

            <div className="data-flow-details">
              <div className="detail-item">
                <strong>Purpose:</strong> {getPurposeFriendlyName(flow.purpose)}
              </div>
              <div className="detail-item">
                <strong>Retention:</strong> {getRetentionFriendlyName(flow.retention)}
              </div>
              {flow.sharing.thirdParties.length > 0 && (
                <div className="detail-item">
                  <strong>Shared with:</strong> {flow.sharing.thirdParties.join(', ')}
                </div>
              )}
              <div className="detail-item">
                <strong>Your rights:</strong>
                <span className="rights-list">
                  {Object.entries(flow.userRights)
                    .filter(([_, granted]) => granted)
                    .map(([right]) => right.replace('_', ' '))
                    .join(', ')}
                </span>
              </div>
            </div>

            {flow.riskFactors.length > 0 && (
              <div className="risk-factors">
                <strong>Privacy considerations:</strong>
                <ul>
                  {flow.riskFactors.map((factor, index) => (
                    <li key={index}>{factor}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderExportTab = () => (
    <div className="export-tab">
      <div className="export-header">
        <h3>Data Export & Control</h3>
        <p>Download your data or delete your account.</p>
      </div>

      <div className="export-actions">
        <div className="action-card">
          <h4>Export Your Data</h4>
          <p>Download all your data in a portable format.</p>
          <button className="export-button" onClick={handleDataExport}>
            Export Data
          </button>
        </div>

        <div className="action-card">
          <h4>Delete Specific Data</h4>
          <p>Remove specific types of data while keeping your account.</p>
          <button className="delete-data-button">
            Manage Data Deletion
          </button>
        </div>

        <div className="action-card danger">
          <h4>Delete Account</h4>
          <p>Permanently delete your account and all associated data.</p>
          <button className="delete-account-button">
            Delete Account
          </button>
        </div>
      </div>

      <div className="data-portability-info">
        <h4>Data Portability</h4>
        <p>Your exported data includes:</p>
        <ul>
          <li>Permission settings and usage history</li>
          <li>Browser preferences and settings</li>
          <li>AI conversation history (if enabled)</li>
          <li>Bookmarks and saved content</li>
          <li>Integration data (calendar, email metadata)</li>
        </ul>
        <p>Data is exported in standard JSON format for easy import to other services.</p>
      </div>
    </div>
  );

  const renderSettingsTab = () => (
    <div className="settings-tab">
      <div className="settings-header">
        <h3>Privacy Settings</h3>
        <p>Configure your privacy preferences.</p>
      </div>

      <div className="privacy-settings">
        <div className="setting-group">
          <h4>Data Processing</h4>
          <div className="setting-item">
            <label>
              <input type="checkbox" defaultChecked />
              Allow local AI processing
            </label>
          </div>
          <div className="setting-item">
            <label>
              <input type="checkbox" />
              Allow cloud AI processing for advanced features
            </label>
          </div>
          <div className="setting-item">
            <label>
              <input type="checkbox" defaultChecked />
              Encrypt sensitive data
            </label>
          </div>
        </div>

        <div className="setting-group">
          <h4>Data Collection</h4>
          <div className="setting-item">
            <label>
              <input type="checkbox" />
              Collect anonymous usage statistics
            </label>
          </div>
          <div className="setting-item">
            <label>
              <input type="checkbox" />
              Share crash reports for debugging
            </label>
          </div>
        </div>

        <div className="setting-group">
          <h4>Notifications</h4>
          <div className="setting-item">
            <label>
              <input type="checkbox" defaultChecked />
              Notify about privacy policy changes
            </label>
          </div>
          <div className="setting-item">
            <label>
              <input type="checkbox" defaultChecked />
              Alert about new permission requests
            </label>
          </div>
        </div>
      </div>
    </div>
  );

  // Helper functions
  const getActivityIcon = (type: string): string => {
    const icons: { [key: string]: string } = {
      'permission_granted': '✅',
      'permission_revoked': '❌',
      'data_exported': '📦',
      'request_completed': '🔄',
      'request_failed': '⚠️'
    };
    return icons[type] || '📝';
  };

  const getActivityDescription = (event: any): string => {
    switch (event.type) {
      case 'permission_granted':
        return `Permission granted for ${event.scope}`;
      case 'permission_revoked':
        return `Permission revoked for ${event.scope}`;
      case 'data_exported':
        return `Data exported: ${event.dataTypes?.join(', ') || 'multiple types'}`;
      case 'request_completed':
        return `API request completed: ${event.requestType}`;
      case 'request_failed':
        return `API request failed: ${event.error}`;
      default:
        return `${event.type}: ${event.description || 'Activity recorded'}`;
    }
  };

  const getPermissionIcon = (scope: PermissionScope): string => {
    const icons: Record<PermissionScope, string> = {
      [PermissionScope.PAGE_CONTENT]: '📄',
      [PermissionScope.BROWSING_HISTORY]: '🕒',
      [PermissionScope.BOOKMARKS]: '⭐',
      [PermissionScope.TABS]: '📑',
      [PermissionScope.CALENDAR_READ]: '📅',
      [PermissionScope.CALENDAR_WRITE]: '✏️📅',
      [PermissionScope.EMAIL_READ]: '📧',
      [PermissionScope.EMAIL_SEND]: '📤',
      [PermissionScope.CONTACTS]: '👥',
      [PermissionScope.NOTIFICATIONS]: '🔔',
      [PermissionScope.LOCATION]: '📍',
      [PermissionScope.MICROPHONE]: '🎤',
      [PermissionScope.AI_PROCESSING]: '🤖',
      [PermissionScope.DATA_EXPORT]: '📦',
      [PermissionScope.CROSS_SITE_TRACKING]: '🔗'
    };
    return icons[scope] || '🔒';
  };

  const getPermissionFriendlyName = (scope: PermissionScope): string => {
    return scope.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getCategoryFriendlyName = (category: DataCategory): string => {
    return category.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getPurposeFriendlyName = (purpose: string): string => {
    return purpose.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getRetentionFriendlyName = (retention: string): string => {
    const friendlyNames: { [key: string]: string } = {
      'session': 'Current session only',
      '7_days': 'Up to 7 days',
      '30_days': 'Up to 30 days',
      '1_year': 'Up to 1 year',
      'account_lifetime': 'Until account deletion',
      'legal_requirement': 'As legally required'
    };
    return friendlyNames[retention] || retention.replace(/_/g, ' ');
  };

  return (
    <div className="privacy-dashboard-overlay">
      <div className="privacy-dashboard">
        <div className="dashboard-header">
          <h2>Privacy Dashboard</h2>
          {onClose && (
            <button className="close-button" onClick={onClose}>
              ✕
            </button>
          )}
        </div>

        <div className="dashboard-tabs">
          <button
            className={`tab-button ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview
          </button>
          <button
            className={`tab-button ${activeTab === 'permissions' ? 'active' : ''}`}
            onClick={() => setActiveTab('permissions')}
          >
            Permissions
          </button>
          <button
            className={`tab-button ${activeTab === 'data' ? 'active' : ''}`}
            onClick={() => setActiveTab('data')}
          >
            Your Data
          </button>
          <button
            className={`tab-button ${activeTab === 'export' ? 'active' : ''}`}
            onClick={() => setActiveTab('export')}
          >
            Export & Control
          </button>
          <button
            className={`tab-button ${activeTab === 'settings' ? 'active' : ''}`}
            onClick={() => setActiveTab('settings')}
          >
            Settings
          </button>
        </div>

        <div className="dashboard-content">
          {activeTab === 'overview' && renderOverviewTab()}
          {activeTab === 'permissions' && renderPermissionsTab()}
          {activeTab === 'data' && renderDataTab()}
          {activeTab === 'export' && renderExportTab()}
          {activeTab === 'settings' && renderSettingsTab()}
        </div>
      </div>

      <style jsx>{`
        .privacy-dashboard-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 10000;
        }

        .privacy-dashboard {
          background: white;
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
          width: 90%;
          max-width: 800px;
          height: 80vh;
          overflow: hidden;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          display: flex;
          flex-direction: column;
        }

        .dashboard-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px;
          border-bottom: 1px solid #eee;
        }

        .dashboard-header h2 {
          margin: 0;
          font-size: 24px;
          font-weight: 600;
        }

        .close-button {
          background: none;
          border: none;
          font-size: 20px;
          cursor: pointer;
          color: #666;
          padding: 4px;
        }

        .dashboard-tabs {
          display: flex;
          border-bottom: 1px solid #eee;
          background: #f8f9fa;
        }

        .tab-button {
          flex: 1;
          padding: 12px 16px;
          border: none;
          background: none;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          color: #666;
        }

        .tab-button.active {
          color: #3b82f6;
          border-bottom: 2px solid #3b82f6;
          background: white;
        }

        .dashboard-content {
          flex: 1;
          padding: 20px;
          overflow-y: auto;
        }

        .privacy-summary-cards {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .summary-card {
          background: #f8f9fa;
          padding: 20px;
          border-radius: 8px;
          text-align: center;
        }

        .summary-card h3 {
          margin: 0 0 8px 0;
          font-size: 14px;
          color: #666;
          font-weight: 500;
        }

        .metric-value {
          font-size: 32px;
          font-weight: bold;
          color: #333;
          margin-bottom: 4px;
        }

        .metric-detail {
          font-size: 12px;
          color: #666;
        }

        .recent-activity {
          margin-bottom: 24px;
        }

        .activity-timeline {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 16px;
        }

        .activity-item {
          display: flex;
          align-items: flex-start;
          padding: 8px 0;
          border-bottom: 1px solid #e5e7eb;
        }

        .activity-item:last-child {
          border-bottom: none;
        }

        .activity-icon {
          font-size: 16px;
          margin-right: 12px;
          margin-top: 2px;
        }

        .activity-content {
          flex: 1;
        }

        .activity-description {
          font-weight: 500;
          margin-bottom: 2px;
        }

        .activity-time {
          font-size: 12px;
          color: #666;
        }

        .privacy-alerts {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 16px;
        }

        .alert-item {
          display: flex;
          align-items: center;
          padding: 8px 0;
          font-size: 14px;
        }

        .alert-icon {
          margin-right: 8px;
        }

        .alert-item.success {
          color: #059669;
        }

        .alert-item.info {
          color: #0284c7;
        }

        .alert-item.warning {
          color: #d97706;
        }

        .permissions-list {
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .permission-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 16px;
          background: #f8f9fa;
          border-radius: 8px;
        }

        .permission-scope {
          display: flex;
          align-items: center;
          margin-bottom: 8px;
        }

        .permission-icon {
          font-size: 18px;
          margin-right: 8px;
        }

        .permission-name {
          font-weight: 500;
          font-size: 16px;
        }

        .permission-details {
          font-size: 14px;
          color: #666;
        }

        .permission-status {
          margin-bottom: 4px;
        }

        .status-badge {
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 12px;
          font-weight: 500;
          margin-right: 8px;
        }

        .status-badge.granted {
          background: #dcfce7;
          color: #166534;
        }

        .status-badge.revoked {
          background: #fee2e2;
          color: #991b1b;
        }

        .permission-actions {
          display: flex;
          gap: 8px;
        }

        .revoke-button, .details-button {
          padding: 6px 12px;
          border: 1px solid #ddd;
          border-radius: 4px;
          background: white;
          cursor: pointer;
          font-size: 12px;
        }

        .revoke-button {
          color: #dc2626;
          border-color: #dc2626;
        }

        .data-flows {
          display: flex;
          flex-direction: column;
          gap: 16px;
        }

        .data-flow-item {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 16px;
        }

        .data-flow-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 12px;
        }

        .data-flow-badges {
          display: flex;
          gap: 6px;
        }

        .location-badge, .risk-badge, .encryption-badge {
          padding: 2px 6px;
          border-radius: 10px;
          font-size: 10px;
          font-weight: 500;
          text-transform: uppercase;
        }

        .location-badge.local {
          background: #dcfce7;
          color: #166534;
        }

        .location-badge.cloud {
          background: #dbeafe;
          color: #1e40af;
        }

        .risk-badge.low {
          background: #dcfce7;
          color: #166534;
        }

        .risk-badge.medium {
          background: #fef3c7;
          color: #92400e;
        }

        .risk-badge.high {
          background: #fee2e2;
          color: #991b1b;
        }

        .encryption-badge {
          background: #f3e8ff;
          color: #7c2d12;
        }

        .detail-item {
          margin-bottom: 6px;
          font-size: 14px;
        }

        .rights-list {
          margin-left: 8px;
          font-style: italic;
        }

        .export-actions {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .action-card {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 20px;
          text-align: center;
        }

        .action-card.danger {
          background: #fee2e2;
          border: 1px solid #fca5a5;
        }

        .action-card h4 {
          margin: 0 0 8px 0;
          font-size: 16px;
        }

        .action-card p {
          margin: 0 0 16px 0;
          font-size: 14px;
          color: #666;
        }

        .export-button, .delete-data-button, .delete-account-button {
          padding: 8px 16px;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
        }

        .export-button {
          background: #3b82f6;
          color: white;
        }

        .delete-data-button {
          background: #f59e0b;
          color: white;
        }

        .delete-account-button {
          background: #dc2626;
          color: white;
        }

        .data-portability-info {
          background: #f0f9ff;
          border-radius: 8px;
          padding: 16px;
        }

        .privacy-settings {
          display: flex;
          flex-direction: column;
          gap: 24px;
        }

        .setting-group h4 {
          margin: 0 0 12px 0;
          font-size: 16px;
          color: #333;
        }

        .setting-item {
          margin-bottom: 8px;
        }

        .setting-item label {
          display: flex;
          align-items: center;
          font-size: 14px;
          cursor: pointer;
        }

        .setting-item input[type="checkbox"] {
          margin-right: 8px;
        }

        .empty-state {
          text-align: center;
          padding: 40px 20px;
          color: #666;
        }
      `}</style>
    </div>
  );
};