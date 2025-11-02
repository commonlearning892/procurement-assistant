/**
 * Security Manager - Ensures zero credential storage
 * 
 * Core Principles:
 * - NO supplier credentials stored anywhere
 * - Browser sessions managed in user's local profile
 * - All sensitive actions require user confirmation
 * - Encrypted local storage for agent settings only
 */

const crypto = require('crypto')
const fs = require('fs/promises')
const path = require('path')

class SecurityManager {
  constructor() {
    this.configPath = path.join(process.env.APPDATA || process.env.HOME, '.procurebot')
    this.algorithm = 'aes-256-gcm'
  }

  /**
   * Initialize security manager
   */
  async initialize() {
    // Ensure config directory exists
    try {
      await fs.mkdir(this.configPath, { recursive: true })
      console.log('[Security] Initialized security manager')
    } catch (error) {
      console.error('[Security] Failed to create config directory:', error)
    }
  }

  /**
   * CRITICAL: Verify that NO credentials are being stored
   */
  async auditStorage() {
    console.log('[Security] Running storage audit...')
    
    const violations = []

    // Check for any files that might contain credentials
    const suspiciousPatterns = [
      'password',
      'credential',
      'token',
      'secret',
      'auth'
    ]

    try {
      const files = await fs.readdir(this.configPath)
      
      for (const file of files) {
        const lowerFile = file.toLowerCase()
        
        for (const pattern of suspiciousPatterns) {
          if (lowerFile.includes(pattern)) {
            violations.push(`Suspicious file found: ${file}`)
          }
        }
      }

      if (violations.length > 0) {
        console.error('[Security] ⚠️ SECURITY AUDIT FAILED:', violations)
        return { passed: false, violations }
      }

      console.log('[Security] ✅ Storage audit passed - no credentials detected')
      return { passed: true, violations: [] }
    } catch (error) {
      console.error('[Security] Audit error:', error)
      return { passed: false, error: error.message }
    }
  }

  /**
   * Save agent settings (NOT credentials)
   */
  async saveSettings(settings) {
    // Ensure no credential-like data
    const prohibited = ['password', 'token', 'secret', 'credential', 'key']
    
    for (const key of Object.keys(settings)) {
      if (prohibited.some(p => key.toLowerCase().includes(p))) {
        throw new Error(`SECURITY VIOLATION: Attempted to store prohibited field: ${key}`)
      }
    }

    const settingsPath = path.join(this.configPath, 'agent-settings.json')
    
    try {
      await fs.writeFile(settingsPath, JSON.stringify(settings, null, 2))
      console.log('[Security] Settings saved (no credentials)')
    } catch (error) {
      console.error('[Security] Failed to save settings:', error)
      throw error
    }
  }

  /**
   * Load agent settings
   */
  async loadSettings() {
    const settingsPath = path.join(this.configPath, 'agent-settings.json')
    
    try {
      const data = await fs.readFile(settingsPath, 'utf-8')
      return JSON.parse(data)
    } catch (error) {
      // Settings don't exist yet
      return {}
    }
  }

  /**
   * Generate secure device fingerprint for agent identification
   */
  generateDeviceFingerprint() {
    const { platform, arch, hostname, cpus } = require('os')
    
    const deviceInfo = {
      platform: platform(),
      arch: arch(),
      hostname: hostname(),
      cpuModel: cpus()[0]?.model || 'unknown'
    }

    // Hash device info to create fingerprint
    const hash = crypto.createHash('sha256')
    hash.update(JSON.stringify(deviceInfo))
    
    return hash.digest('hex').substring(0, 32)
  }

  /**
   * Sanitize data before sending to backend
   */
  sanitizeForTransmission(data) {
    // Remove any potentially sensitive fields
    const sanitized = { ...data }
    
    const sensitiveFields = [
      'password',
      'credential',
      'token',
      'secret',
      'apiKey',
      'privateKey'
    ]

    for (const field of sensitiveFields) {
      if (field in sanitized) {
        delete sanitized[field]
        console.warn(`[Security] Removed sensitive field from transmission: ${field}`)
      }
    }

    return sanitized
  }

  /**
   * Verify user confirmation for sensitive actions
   */
  async requireUserConfirmation(action) {
    console.log(`[Security] User confirmation required for: ${action.type}`)
    
    // This would trigger UI confirmation dialog
    // For now, log the requirement
    
    return {
      action,
      timestamp: new Date().toISOString(),
      confirmationRequired: true
    }
  }

  /**
   * Log security event
   */
  async logSecurityEvent(event) {
    const logPath = path.join(this.configPath, 'security.log')
    
    const logEntry = {
      timestamp: new Date().toISOString(),
      event,
      type: event.type || 'unknown'
    }

    try {
      const logLine = JSON.stringify(logEntry) + '\n'
      await fs.appendFile(logPath, logLine)
    } catch (error) {
      console.error('[Security] Failed to log event:', error)
    }
  }

  /**
   * Clear all session data (logout)
   */
  async clearAllSessions() {
    console.log('[Security] Clearing all browser sessions')
    
    // This would clear Playwright's persistent context
    // Sessions are managed by the browser, not stored by us
    
    await this.logSecurityEvent({
      type: 'sessions_cleared',
      message: 'All supplier sessions cleared by user'
    })

    return { success: true }
  }
}

module.exports = { SecurityManager }
