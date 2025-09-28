/**
 * Utility functions for AI Browser extension
 */

class Utils {
  /**
   * Debounce function calls
   */
  static debounce(func, wait, immediate = false) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        timeout = null;
        if (!immediate) func(...args);
      };
      const callNow = immediate && !timeout;
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
      if (callNow) func(...args);
    };
  }

  /**
   * Throttle function calls
   */
  static throttle(func, limit) {
    let inThrottle;
    return function(...args) {
      if (!inThrottle) {
        func.apply(this, args);
        inThrottle = true;
        setTimeout(() => inThrottle = false, limit);
      }
    };
  }

  /**
   * Generate unique ID
   */
  static generateId() {
    return `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Format time ago
   */
  static timeAgo(timestamp) {
    const now = Date.now();
    const diff = now - timestamp;

    const minute = 60 * 1000;
    const hour = 60 * minute;
    const day = 24 * hour;

    if (diff < minute) return 'just now';
    if (diff < hour) return `${Math.floor(diff / minute)}m ago`;
    if (diff < day) return `${Math.floor(diff / hour)}h ago`;
    return `${Math.floor(diff / day)}d ago`;
  }

  /**
   * Validate URL
   */
  static isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch (_) {
      return false;
    }
  }

  /**
   * Extract domain from URL
   */
  static getDomain(url) {
    try {
      return new URL(url).hostname;
    } catch (_) {
      return '';
    }
  }

  /**
   * Sanitize HTML
   */
  static sanitizeHtml(html) {
    const div = document.createElement('div');
    div.textContent = html;
    return div.innerHTML;
  }

  /**
   * Copy text to clipboard
   */
  static async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.error('Failed to copy text:', err);
      return false;
    }
  }

  /**
   * Download content as file
   */
  static downloadAsFile(content, filename, contentType = 'text/plain') {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();

    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Format file size
   */
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Parse time expressions to milliseconds
   */
  static parseTimeExpression(timeStr) {
    const now = new Date();
    const timeString = timeStr.toLowerCase().trim();

    // Handle "in X" format
    if (timeString.startsWith('in ')) {
      const duration = timeString.substring(3);
      const match = duration.match(/(\d+)\s*(minute|hour|day|week)s?/);

      if (match) {
        const amount = parseInt(match[1]);
        const unit = match[2];

        switch (unit) {
          case 'minute': return now.getTime() + (amount * 60 * 1000);
          case 'hour': return now.getTime() + (amount * 60 * 60 * 1000);
          case 'day': return now.getTime() + (amount * 24 * 60 * 60 * 1000);
          case 'week': return now.getTime() + (amount * 7 * 24 * 60 * 60 * 1000);
        }
      }
    }

    // Handle specific times
    if (timeString === 'tomorrow') {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(9, 0, 0, 0); // 9 AM
      return tomorrow.getTime();
    }

    if (timeString === 'tonight') {
      const tonight = new Date(now);
      tonight.setHours(18, 0, 0, 0); // 6 PM
      return tonight.getTime();
    }

    // Default to 1 hour from now
    return now.getTime() + (60 * 60 * 1000);
  }

  /**
   * Storage helpers
   */
  static async storageGet(keys) {
    return new Promise((resolve) => {
      chrome.storage.local.get(keys, resolve);
    });
  }

  static async storageSet(items) {
    return new Promise((resolve) => {
      chrome.storage.local.set(items, resolve);
    });
  }

  /**
   * Check if extension context is valid
   */
  static isExtensionContextValid() {
    return !!(chrome && chrome.runtime && chrome.runtime.id);
  }

  /**
   * Retry function with exponential backoff
   */
  static async retry(fn, maxAttempts = 3, baseDelay = 1000) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        return await fn();
      } catch (error) {
        if (attempt === maxAttempts) throw error;

        const delay = baseDelay * Math.pow(2, attempt - 1);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  /**
   * Deep merge objects
   */
  static deepMerge(target, source) {
    const result = { ...target };

    for (const key in source) {
      if (source[key] instanceof Object && key in result) {
        result[key] = this.deepMerge(result[key], source[key]);
      } else {
        result[key] = source[key];
      }
    }

    return result;
  }
}

// Make available globally
window.Utils = Utils;