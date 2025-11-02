import express from 'express';
import cors from 'cors';
import { WebSocketService } from './websocket-service.js';
import { BrowserManager } from './browser-manager.js';
import { logger, logHelper } from './logger.js';
import { supplierConfig } from '../config/suppliers.js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Main coordination service class
export class PlaywrightCoordinator {
  constructor() {
    this.websocketService = null;
    this.browserManager = null;
    this.app = null;
    this.server = null;
    this.isRunning = false;
    this.isShuttingDown = false;
  }

  // Initialize the coordination service
  async initialize() {
    try {
      logger.info('Initializing Playwright Coordination Service...');

      // Initialize WebSocket service
      this.websocketService = new WebSocketService(
        supplierConfig.automation.websocket.port,
        supplierConfig.automation.websocket.path
      );
      
      await this.websocketService.start();
      this.setupWebSocketEventHandlers();

      // Initialize browser manager
      this.browserManager = new BrowserManager(this.websocketService);
      this.setupBrowserEventHandlers();

      // Initialize Express server for REST API
      this.app = express();
      this.setupExpressMiddleware();
      this.setupExpressRoutes();

      // Start server
      await this.startServer();

      this.isRunning = true;
      logger.info('✅ Playwright Coordination Service initialized successfully');

      // Send initial status
      this.websocketService.broadcast({
        type: 'service_initialized',
        timestamp: new Date().toISOString(),
        status: 'running'
      });

    } catch (error) {
      logHelper.error(error, 'Service initialization');
      throw error;
    }
  }

  // Set up WebSocket event handlers
  setupWebSocketEventHandlers() {
    this.websocketService.on('kill_switch', async (data) => {
      logHelper.killSwitch('triggered', data.reason);
      await this.emergencyStop(data.reason);
    });
  }

  // Set up browser manager event handlers
  setupBrowserEventHandlers() {
    this.browserManager.on('all_browsers_killed', (data) => {
      logger.warn('All browsers killed:', data.reason);
      this.websocketService.broadcast({
        type: 'kill_switch_completed',
        data: data,
        timestamp: new Date().toISOString()
      });
    });
  }

  // Set up Express middleware
  setupExpressMiddleware() {
    this.app.use(cors({
      origin: supplierConfig.automation.service.corsOrigin,
      credentials: true
    }));
    
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  }

  // Set up Express routes
  setupExpressRoutes() {
    // Health check endpoint
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        service: 'Playwright Coordination Service',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        isRunning: this.isRunning
      });
    });

    // Status endpoint
    this.app.get('/status', (req, res) => {
      const status = {
        service: {
          isRunning: this.isRunning,
          uptime: process.uptime(),
          memory: process.memoryUsage()
        },
        websocket: this.websocketService?.getStatus(),
        browsers: this.browserManager?.getStatus(),
        suppliers: Object.keys(supplierConfig.suppliers)
      };
      
      res.json(status);
    });

    // Start browser for supplier
    this.app.post('/browsers/start', async (req, res) => {
      try {
        if (!this.isRunning) {
          return res.status(503).json({
            error: 'Service is not running',
            code: 'SERVICE_NOT_RUNNING'
          });
        }

        const { supplierId } = req.body;
        
        if (!supplierId || !supplierConfig.suppliers[supplierId]) {
          return res.status(400).json({
            error: 'Invalid supplier ID',
            validSuppliers: Object.keys(supplierConfig.suppliers)
          });
        }

        const browserId = await this.browserManager.startBrowser(supplierId);
        
        res.json({
          success: true,
          browserId: browserId,
          supplierId: supplierId,
          supplier: supplierConfig.suppliers[supplierId]
        });

      } catch (error) {
        logHelper.error(error, 'Starting browser via API');
        res.status(500).json({
          error: error.message,
          code: 'BROWSER_START_ERROR'
        });
      }
    });

    // Get active sessions
    this.app.get('/browsers/sessions', (req, res) => {
      try {
        const sessions = this.browserManager?.getActiveSessions() || [];
        res.json({ sessions });
      } catch (error) {
        logHelper.error(error, 'Getting browser sessions');
        res.status(500).json({
          error: error.message,
          code: 'SESSION_ERROR'
        });
      }
    });

    // Close specific browser
    this.app.delete('/browsers/:browserId', async (req, res) => {
      try {
        const { browserId } = req.params;
        await this.browserManager.closeBrowser(browserId, 'API request');
        
        res.json({
          success: true,
          browserId: browserId,
          message: 'Browser closed'
        });

      } catch (error) {
        logHelper.error(error, 'Closing browser via API');
        res.status(500).json({
          error: error.message,
          code: 'BROWSER_CLOSE_ERROR'
        });
      }
    });

    // Emergency stop / Kill switch
    this.app.post('/emergency-stop', async (req, res) => {
      try {
        const { reason } = req.body;
        await this.emergencyStop(reason || 'API emergency stop');
        
        res.json({
          success: true,
          message: 'Emergency stop activated',
          reason: reason || 'API emergency stop'
        });

      } catch (error) {
        logHelper.error(error, 'Emergency stop via API');
        res.status(500).json({
          error: error.message,
          code: 'EMERGENCY_STOP_ERROR'
        });
      }
    });

    // Get supplier configurations
    this.app.get('/suppliers', (req, res) => {
      res.json({
        suppliers: supplierConfig.suppliers,
        totalSuppliers: Object.keys(supplierConfig.suppliers).length
      });
    });

    // Service logs (last 100 lines)
    this.app.get('/logs', async (req, res) => {
      try {
        const fs = await import('fs');
        const logPath = join(__dirname, '../logs/combined.log');
        
        if (fs.existsSync(logPath)) {
          const logContent = fs.readFileSync(logPath, 'utf-8');
          const lines = logContent.split('\n').slice(-100);
          res.json({
            logs: lines.filter(line => line.trim()),
            total: lines.length
          });
        } else {
          res.json({
            logs: [],
            total: 0,
            message: 'No log file found'
          });
        }
      } catch (error) {
        logHelper.error(error, 'Getting logs');
        res.status(500).json({
          error: error.message,
          code: 'LOG_READ_ERROR'
        });
      }
    });
  }

  // Start Express server
  async startServer() {
    return new Promise((resolve, reject) => {
      const port = supplierConfig.automation.service.port;
      
      this.server = this.app.listen(port, (error) => {
        if (error) {
          reject(error);
        } else {
          logger.info(`🌐 REST API server started on port ${port}`);
          resolve();
        }
      });
    });
  }

  // Emergency stop all automation
  async emergencyStop(reason = 'Emergency stop') {
    if (this.isShuttingDown) {
      logger.warn('Emergency stop already in progress');
      return;
    }

    this.isShuttingDown = true;
    logHelper.killSwitch('activate', reason);

    logger.warn('🛑 EMERGENCY STOP ACTIVATED:', reason);

    try {
      // Kill all browsers
      await this.browserManager.killAllBrowsers(reason);

      // Send notifications
      this.websocketService.sendKillSwitchNotification('activated', reason);

      // Update status
      this.isRunning = false;

      logger.info('✅ Emergency stop completed');

    } catch (error) {
      logHelper.error(error, 'Emergency stop');
    } finally {
      this.isShuttingDown = false;
    }
  }

  // Graceful shutdown
  async shutdown() {
    logger.info('Shutting down Playwright Coordination Service...');

    this.isShuttingDown = true;

    try {
      // Close all browsers
      if (this.browserManager) {
        await this.browserManager.cleanup();
      }

      // Stop WebSocket server
      if (this.websocketService) {
        await this.websocketService.stop();
      }

      // Close Express server
      if (this.server) {
        await new Promise((resolve) => {
          this.server.close(resolve);
        });
      }

      this.isRunning = false;
      logger.info('✅ Playwright Coordination Service shut down successfully');

    } catch (error) {
      logHelper.error(error, 'Service shutdown');
    }
  }

  // Get service status
  getStatus() {
    return {
      isRunning: this.isRunning,
      isShuttingDown: this.isShuttingDown,
      uptime: process.uptime(),
      websocket: this.websocketService?.getStatus(),
      browsers: this.browserManager?.getStatus()
    };
  }
}

// Create and start service if this file is run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const coordinator = new PlaywrightCoordinator();

  // Handle process signals
  process.on('SIGTERM', async () => {
    logger.info('Received SIGTERM, shutting down gracefully...');
    await coordinator.shutdown();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    logger.info('Received SIGINT, shutting down gracefully...');
    await coordinator.shutdown();
    process.exit(0);
  });

  process.on('uncaughtException', async (error) => {
    logHelper.error(error, 'Uncaught exception');
    await coordinator.shutdown();
    process.exit(1);
  });

  process.on('unhandledRejection', async (reason, promise) => {
    logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
    logHelper.error(reason, 'Unhandled rejection');
  });

  // Start the service
  coordinator.initialize().catch((error) => {
    logHelper.error(error, 'Failed to start service');
    process.exit(1);
  });
}
