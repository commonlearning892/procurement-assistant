const fs = require('fs');
const path = require('path');
const { createWriteStream } = require('fs');

let logger = null;
let logDirectory = null;

function setupLogger() {
    try {
        // Create logs directory
        logDirectory = path.join(__dirname, 'logs');
        if (!fs.existsSync(logDirectory)) {
            fs.mkdirSync(logDirectory, { recursive: true });
        }
        
        // Create daily log file
        const today = new Date().toISOString().split('T')[0];
        const logFile = path.join(logDirectory, `extension-server-${today}.log`);
        
        logger = createWriteStream(logFile, { flags: 'a' });
        
        console.log(`[Utils] Logger initialized: ${logFile}`);
        
        // Log server start
        logAction('logger_initialized', {
            logFile,
            timestamp: new Date().toISOString()
        });
        
        // Handle process termination
        process.on('SIGINT', () => {
            if (logger) {
                logger.end();
            }
        });
        
    } catch (error) {
        console.error('[Utils] Failed to setup logger:', error);
        logger = null;
    }
}

function logAction(action, data = {}) {
    const logEntry = {
        timestamp: new Date().toISOString(),
        action,
        data,
        pid: process.pid
    };
    
    const logString = JSON.stringify(logEntry);
    
    // Console output
    if (action === 'server_started' || action.includes('error') || action.includes('failed')) {
        console.log(`[Log] ${action}:`, JSON.stringify(data, null, 2));
    }
    
    // File output
    if (logger) {
        try {
            logger.write(logString + '\n');
        } catch (error) {
            console.error('[Utils] Failed to write log entry:', error);
        }
    }
}

function getCurrentLogFile() {
    const today = new Date().toISOString().split('T')[0];
    return path.join(logDirectory, `extension-server-${today}.log`);
}

function readLogFile(fileName = null) {
    try {
        const logFile = fileName || getCurrentLogFile();
        
        if (!fs.existsSync(logFile)) {
            return [];
        }
        
        const logContent = fs.readFileSync(logFile, 'utf8');
        const logLines = logContent.trim().split('\n');
        
        return logLines.map(line => {
            try {
                return JSON.parse(line);
            } catch (error) {
                return { 
                    raw: line, 
                    error: 'Failed to parse log entry',
                    timestamp: new Date().toISOString()
                };
            }
        }).reverse(); // Return newest first
        
    } catch (error) {
        console.error('[Utils] Failed to read log file:', error);
        return [];
    }
}

function getAuditTrail(startDate = null, endDate = null, action = null) {
    const logs = readLogFile();
    
    let filteredLogs = logs;
    
    // Filter by date range
    if (startDate) {
        const start = new Date(startDate);
        filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) >= start);
    }
    
    if (endDate) {
        const end = new Date(endDate);
        filteredLogs = filteredLogs.filter(log => new Date(log.timestamp) <= end);
    }
    
    // Filter by action
    if (action) {
        filteredLogs = filteredLogs.filter(log => log.action === action);
    }
    
    return filteredLogs;
}

function getConnectionStats() {
    const auditLogs = getAuditTrail();
    
    const stats = {
        totalConnections: 0,
        activeConnections: 0,
        failedConnections: 0,
        averageSessionDuration: 0,
        supplierConnections: {
            'hd_supply': 0,
            'grainger': 0,
            'lowes': 0
        }
    };
    
    const sessionDurations = [];
    const connectionEvents = auditLogs.filter(log => 
        log.action === 'websocket_connected' || log.action === 'websocket_disconnected'
    );
    
    const connections = new Map();
    
    connectionEvents.forEach(log => {
        const connectionId = log.data.connectionId;
        if (!connections.has(connectionId)) {
            connections.set(connectionId, {
                connected: false,
                connectedAt: null,
                disconnectedAt: null,
                supplier: log.data.extensionInfo?.activeSupplier || 'unknown'
            });
        }
        
        const conn = connections.get(connectionId);
        
        if (log.action === 'websocket_connected') {
            conn.connected = true;
            conn.connectedAt = new Date(log.timestamp);
            stats.totalConnections++;
        } else if (log.action === 'websocket_disconnected') {
            conn.connected = false;
            conn.disconnectedAt = new Date(log.timestamp);
            
            // Calculate session duration
            if (conn.connectedAt) {
                const duration = conn.disconnectedAt - conn.connectedAt;
                sessionDurations.push(duration);
            }
            
            // Count supplier connections
            const supplier = conn.supplier.toLowerCase();
            if (stats.supplierConnections.hasOwnProperty(supplier)) {
                stats.supplierConnections[supplier]++;
            }
        }
    });
    
    // Calculate average session duration
    if (sessionDurations.length > 0) {
        const totalDuration = sessionDurations.reduce((sum, duration) => sum + duration, 0);
        stats.averageSessionDuration = totalDuration / sessionDurations.length;
    }
    
    // Count active connections
    stats.activeConnections = Array.from(connections.values())
        .filter(conn => conn.connected).length;
    
    return stats;
}

function sanitizeLogData(data) {
    // Remove or mask sensitive information from logs
    const sanitized = { ...data };
    
    const sensitiveFields = ['password', 'credentials', 'token', 'secret', 'key'];
    
    function scanObject(obj) {
        if (typeof obj === 'object' && obj !== null) {
            Object.keys(obj).forEach(key => {
                const lowerKey = key.toLowerCase();
                if (sensitiveFields.some(field => lowerKey.includes(field))) {
                    obj[key] = '[REDACTED]';
                } else if (typeof obj[key] === 'object') {
                    scanObject(obj[key]);
                }
            });
        }
    }
    
    scanObject(sanitized);
    return sanitized;
}

function formatDuration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    
    if (hours > 0) {
        return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
    } else if (minutes > 0) {
        return `${minutes}m ${seconds % 60}s`;
    } else {
        return `${seconds}s`;
    }
}

function generateCommandId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 9);
    return `cmd_${timestamp}_${random}`;
}

function validateSupplier(supplier) {
    const validSuppliers = ['hd_supply', 'grainger', 'lowes', 'general'];
    return validSuppliers.includes(supplier.toLowerCase());
}

function getSupplierDisplayName(supplier) {
    const displayNames = {
        'hd_supply': 'HD Supply',
        'grainger': 'Grainger',
        'lowes': 'Lowe\'s',
        'general': 'General'
    };
    
    return displayNames[supplier.toLowerCase()] || supplier;
}

function createErrorResponse(message, code = 'GENERIC_ERROR', details = null) {
    return {
        success: false,
        error: message,
        code,
        details,
        timestamp: new Date().toISOString()
    };
}

function createSuccessResponse(data, message = 'Success') {
    return {
        success: true,
        message,
        data,
        timestamp: new Date().toISOString()
    };
}

function throttle(fn, delay) {
    let lastCall = 0;
    
    return function (...args) {
        const now = Date.now();
        
        if (now - lastCall >= delay) {
            lastCall = now;
            return fn.apply(this, args);
        }
    };
}

function retry(fn, maxRetries = 3, delay = 1000) {
    return async function (...args) {
        let lastError;
        
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                return await fn.apply(this, args);
            } catch (error) {
                lastError = error;
                
                if (attempt === maxRetries) {
                    break;
                }
                
                await new Promise(resolve => setTimeout(resolve, delay * attempt));
            }
        }
        
        throw lastError;
    };
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function isValidUrl(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function sanitizeHtml(html) {
    // Basic HTML sanitization (in production, use a proper library like DOMPurify)
    return html
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;');
}

function parseUserAgent(userAgent) {
    // Simple user agent parsing
    const browser = {
        name: 'Unknown',
        version: 'Unknown',
        os: 'Unknown',
        isMobile: false
    };
    
    if (!userAgent) return browser;
    
    // Detect mobile
    browser.isMobile = /Mobile|Android|iPhone|iPad/.test(userAgent);
    
    // Detect OS
    if (/Windows/.test(userAgent)) browser.os = 'Windows';
    else if (/Mac/.test(userAgent)) browser.os = 'macOS';
    else if (/Linux/.test(userAgent)) browser.os = 'Linux';
    else if (/Android/.test(userAgent)) browser.os = 'Android';
    else if (/iPhone|iPad/.test(userAgent)) browser.os = 'iOS';
    
    // Detect browser (simplified)
    if (/Chrome/.test(userAgent) && !/Edge/.test(userAgent)) {
        browser.name = 'Chrome';
        const match = userAgent.match(/Chrome\/(\d+)/);
        if (match) browser.version = match[1];
    } else if (/Firefox/.test(userAgent)) {
        browser.name = 'Firefox';
        const match = userAgent.match(/Firefox\/(\d+)/);
        if (match) browser.version = match[1];
    } else if (/Safari/.test(userAgent) && !/Chrome/.test(userAgent)) {
        browser.name = 'Safari';
        const match = userAgent.match(/Version\/(\d+)/);
        if (match) browser.version = match[1];
    } else if (/Edge/.test(userAgent)) {
        browser.name = 'Edge';
        const match = userAgent.match(/Edge\/(\d+)/);
        if (match) browser.version = match[1];
    }
    
    return browser;
}

module.exports = {
    // Logger functions
    setupLogger,
    logAction,
    getCurrentLogFile,
    readLogFile,
    getAuditTrail,
    getConnectionStats,
    sanitizeLogData,
    
    // Utility functions
    formatDuration,
    generateCommandId,
    validateSupplier,
    getSupplierDisplayName,
    createErrorResponse,
    createSuccessResponse,
    throttle,
    retry,
    sleep,
    
    // Validation functions
    isValidUrl,
    sanitizeHtml,
    parseUserAgent
};