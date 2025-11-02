import winston from 'winston';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Configure logger
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.colorize(),
    winston.format.printf(({ timestamp, level, message, stack }) => {
      return `${timestamp} [${level}]: ${stack || message}`;
    })
  ),
  transports: [
    // Console transport
    new winston.transports.Console(),
    
    // File transport for all logs
    new winston.transports.File({
      filename: join(__dirname, '../logs/combined.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 5
    }),
    
    // File transport for errors only
    new winston.transports.File({
      filename: join(__dirname, '../logs/error.log'),
      level: 'error',
      maxsize: 10485760,
      maxFiles: 5
    })
  ]
});

// Export log levels for reference
export const LOG_LEVELS = {
  ERROR: 'error',
  WARN: 'warn',
  INFO: 'info',
  HTTP: 'http',
  VERBOSE: 'verbose',
  DEBUG: 'debug',
  SILLY: 'silly'
};

// Helper functions for structured logging
export const logHelper = {
  automationEvent: (event, data) => {
    logger.info('AUTOMATION_EVENT', { event, data, category: 'automation' });
  },
  
  browserAction: (action, page, data) => {
    logger.info('BROWSER_ACTION', { action, page: page.url(), data, category: 'browser' });
  },
  
  websocketMessage: (type, message) => {
    logger.info('WEBSOCKET_MESSAGE', { type, message, category: 'websocket' });
  },
  
  error: (error, context) => {
    logger.error('ERROR', { error: error.message, stack: error.stack, context, category: 'error' });
  },
  
  killSwitch: (action, reason) => {
    logger.warn('KILL_SWITCH', { action, reason, category: 'kill_switch' });
  }
};
