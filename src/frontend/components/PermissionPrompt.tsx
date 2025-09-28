/**
 * Permission Prompt UI Component
 *
 * Provides clear, user-friendly permission requests with:
 * - Clear benefit/risk communication
 * - Granular control options
 * - Educational context
 * - Easy revocation path
 */

import React, { useState, useCallback } from 'react';
import { PermissionScope, PermissionRequest, PermissionPromptConfig, PermissionCondition } from '../../security/permissions/PermissionManager';

interface PermissionPromptProps {
  request: PermissionRequest;
  config: PermissionPromptConfig;
  onResponse: (granted: boolean, conditions?: PermissionCondition[], duration?: number) => void;
  onClose: () => void;
}

export const PermissionPrompt: React.FC<PermissionPromptProps> = ({
  request,
  config,
  onResponse,
  onClose
}) => {
  const [selectedDuration, setSelectedDuration] = useState<number>(30); // days
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [customConditions, setCustomConditions] = useState<PermissionCondition[]>([]);

  const handleAllow = useCallback(() => {
    const conditions: PermissionCondition[] = [...customConditions];

    if (selectedDuration > 0) {
      conditions.push({
        type: 'time_limit',
        value: selectedDuration,
        description: `Expires after ${selectedDuration} days`
      });
    }

    onResponse(true, conditions, selectedDuration);
  }, [selectedDuration, customConditions, onResponse]);

  const handleDeny = useCallback(() => {
    onResponse(false);
  }, [onResponse]);

  const addUsageLimit = useCallback(() => {
    const limit = parseInt(prompt('Enter usage limit:') || '0');
    if (limit > 0) {
      setCustomConditions(prev => [...prev, {
        type: 'usage_limit',
        value: limit,
        description: `Limited to ${limit} uses`
      }]);
    }
  }, []);

  const getScopeIcon = (scope: PermissionScope): string => {
    const iconMap: Record<PermissionScope, string> = {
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
    return iconMap[scope] || '🔒';
  };

  return (
    <div className="permission-prompt-overlay">
      <div className="permission-prompt">
        <div className="permission-header">
          <div className="permission-icon">
            {getScopeIcon(request.scope)}
          </div>
          <h2 className="permission-title">{config.title}</h2>
          <button
            className="close-button"
            onClick={onClose}
            aria-label="Close permission prompt"
          >
            ✕
          </button>
        </div>

        <div className="permission-content">
          <p className="permission-description">
            {config.description}
          </p>

          <div className="permission-purpose">
            <strong>Purpose:</strong> {request.purpose}
          </div>

          {request.dataTypes.length > 0 && (
            <div className="permission-data-types">
              <strong>Data involved:</strong>
              <ul>
                {request.dataTypes.map(dataType => (
                  <li key={dataType}>{dataType}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="permission-benefits-risks">
            <div className="benefits">
              <h4>✅ Benefits</h4>
              <ul>
                {config.benefits.map((benefit, index) => (
                  <li key={index}>{benefit}</li>
                ))}
              </ul>
            </div>

            <div className="risks">
              <h4>⚠️ Privacy Considerations</h4>
              <ul>
                {config.risks.map((risk, index) => (
                  <li key={index}>{risk}</li>
                ))}
              </ul>
            </div>
          </div>

          <div className="data-usage">
            <h4>Data Usage</h4>
            <p>{config.dataUsage}</p>
            {request.retention && (
              <p><strong>Retention:</strong> {request.retention}</p>
            )}
            {request.thirdParties && request.thirdParties.length > 0 && (
              <p><strong>Third parties:</strong> {request.thirdParties.join(', ')}</p>
            )}
          </div>

          {config.alternatives && (
            <div className="alternatives">
              <h4>Alternative Options</h4>
              <p>{config.alternatives}</p>
            </div>
          )}

          <div className="permission-controls">
            <div className="duration-control">
              <label htmlFor="duration">Grant permission for:</label>
              <select
                id="duration"
                value={selectedDuration}
                onChange={(e) => setSelectedDuration(parseInt(e.target.value))}
              >
                <option value={1}>1 day</option>
                <option value={7}>1 week</option>
                <option value={30}>1 month</option>
                <option value={90}>3 months</option>
                <option value={365}>1 year</option>
                <option value={-1}>Until revoked</option>
              </select>
            </div>

            <button
              className="advanced-toggle"
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              Advanced Options {showAdvanced ? '▲' : '▼'}
            </button>

            {showAdvanced && (
              <div className="advanced-options">
                <button onClick={addUsageLimit}>
                  Add Usage Limit
                </button>

                {customConditions.length > 0 && (
                  <div className="custom-conditions">
                    <h5>Custom Conditions:</h5>
                    <ul>
                      {customConditions.map((condition, index) => (
                        <li key={index}>{condition.description}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="permission-actions">
          <button
            className="deny-button"
            onClick={handleDeny}
          >
            Deny
          </button>
          <button
            className="allow-button"
            onClick={handleAllow}
          >
            Allow
          </button>
        </div>

        {config.learnMoreUrl && (
          <div className="learn-more">
            <a href={config.learnMoreUrl} target="_blank" rel="noopener noreferrer">
              Learn more about this permission
            </a>
          </div>
        )}
      </div>

      <style jsx>{`
        .permission-prompt-overlay {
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

        .permission-prompt {
          background: white;
          border-radius: 12px;
          box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
          max-width: 500px;
          width: 90%;
          max-height: 80vh;
          overflow-y: auto;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }

        .permission-header {
          display: flex;
          align-items: center;
          padding: 20px;
          border-bottom: 1px solid #eee;
        }

        .permission-icon {
          font-size: 24px;
          margin-right: 12px;
        }

        .permission-title {
          flex: 1;
          margin: 0;
          font-size: 20px;
          font-weight: 600;
        }

        .close-button {
          background: none;
          border: none;
          font-size: 18px;
          cursor: pointer;
          color: #666;
          padding: 4px;
        }

        .permission-content {
          padding: 20px;
        }

        .permission-description {
          margin-bottom: 16px;
          line-height: 1.5;
          color: #333;
        }

        .permission-purpose {
          margin-bottom: 16px;
          padding: 12px;
          background: #f8f9fa;
          border-radius: 6px;
        }

        .permission-data-types {
          margin-bottom: 16px;
        }

        .permission-data-types ul {
          margin: 8px 0 0 20px;
          padding: 0;
        }

        .permission-benefits-risks {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          margin-bottom: 20px;
        }

        .benefits h4 {
          color: #22c55e;
          margin: 0 0 8px 0;
        }

        .risks h4 {
          color: #f59e0b;
          margin: 0 0 8px 0;
        }

        .benefits ul, .risks ul {
          margin: 0;
          padding-left: 16px;
          font-size: 14px;
        }

        .data-usage {
          margin-bottom: 20px;
          padding: 12px;
          background: #f1f5f9;
          border-radius: 6px;
        }

        .data-usage h4 {
          margin: 0 0 8px 0;
        }

        .alternatives {
          margin-bottom: 20px;
          padding: 12px;
          background: #fef3c7;
          border-radius: 6px;
        }

        .permission-controls {
          margin-bottom: 20px;
        }

        .duration-control {
          margin-bottom: 12px;
        }

        .duration-control label {
          display: block;
          margin-bottom: 4px;
          font-weight: 500;
        }

        .duration-control select {
          padding: 8px;
          border: 1px solid #ddd;
          border-radius: 4px;
          font-size: 14px;
        }

        .advanced-toggle {
          background: none;
          border: none;
          color: #3b82f6;
          cursor: pointer;
          font-size: 14px;
          padding: 4px 0;
        }

        .advanced-options {
          margin-top: 12px;
          padding: 12px;
          background: #f8f9fa;
          border-radius: 6px;
        }

        .custom-conditions {
          margin-top: 8px;
        }

        .permission-actions {
          padding: 20px;
          border-top: 1px solid #eee;
          display: flex;
          gap: 12px;
          justify-content: flex-end;
        }

        .deny-button {
          padding: 10px 20px;
          border: 1px solid #ddd;
          background: white;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
        }

        .allow-button {
          padding: 10px 20px;
          border: none;
          background: #3b82f6;
          color: white;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 500;
        }

        .allow-button:hover {
          background: #2563eb;
        }

        .learn-more {
          padding: 0 20px 20px;
          text-align: center;
        }

        .learn-more a {
          color: #3b82f6;
          text-decoration: none;
          font-size: 14px;
        }
      `}</style>
    </div>
  );
};