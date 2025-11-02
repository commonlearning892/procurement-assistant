import { WebSocketServer } from 'ws';
import { logger, logHelper } from './logger.js';

export class WebSocketService {
  constructor(port = 8080, path = "/ws") {
    this.port = port;
    this.path = path;
    this.server = null;
    this.clients = new Set();
    this.isRunning = false;
  }

  start() {
    return new Promise((resolve, reject) => {
      try {
        this.server = new WebSocketServer({
          port: this.port,
          path: this.path
        });

        this.server.on('connection', (ws, request) => {
          this.handleConnection(ws, request);
        });

        this.server.on('error', (error) => {
          logHelper.error(error, 'WebSocketServer');
          reject(error);
        });

        this.server.on('listening', () => {
          this.isRunning = true;
          logger.info(`WebSocket server started on port ${this.port}${this.path}`);
          resolve();
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  handleConnection(ws, request) {
    const clientId = this.generateClientId();
    const clientInfo = {
      id: clientId,
      ws: ws,
      connectedAt: new Date(),
      request: request
    };

    this.clients.add(clientInfo);
    logHelper.websocketMessage('connection', `Client ${clientId} connected`);

    // Send welcome message
    this.sendToClient(clientInfo, {
      type: 'welcome',
      clientId: clientId,
      timestamp: new Date().toISOString(),
      message: 'Connected to Playwright coordination service'
    });

    // Handle client messages
    ws.on('message', (data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleClientMessage(clientInfo, message);
      } catch (error) {
        logHelper.error(error, 'WebSocket message parsing');
        this.sendToClient(clientInfo, {
          type: 'error',
          message: 'Invalid message format',
          error: error.message
        });
      }
    });

    // Handle client disconnect
    ws.on('close', () => {
      this.handleDisconnection(clientInfo);
    });

    // Handle errors
    ws.on('error', (error) => {
      logHelper.error(error, 'WebSocket client error');
      this.handleDisconnection(clientInfo);
    });
  }

  handleClientMessage(clientInfo, message) {
    logHelper.websocketMessage('client_message', message);

    switch (message.type) {
      case 'get_status':
        this.sendToClient(clientInfo, {
          type: 'status_response',
          data: this.getStatus()
        });
        break;

      case 'kill_switch':
        this.emit('kill_switch', {
          reason: message.reason || 'Manual kill switch triggered',
          triggeredBy: clientInfo.id
        });
        break;

      case 'ping':
        this.sendToClient(clientInfo, {
          type: 'pong',
          timestamp: new Date().toISOString()
        });
        break;

      default:
        this.sendToClient(clientInfo, {
          type: 'error',
          message: `Unknown message type: ${message.type}`
        });
    }
  }

  handleDisconnection(clientInfo) {
    this.clients.delete(clientInfo);
    logHelper.websocketMessage('disconnection', `Client ${clientInfo.id} disconnected`);
  }

  generateClientId() {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Broadcast message to all connected clients
  broadcast(message) {
    const messageStr = JSON.stringify(message);
    const disconnectedClients = [];

    for (const client of this.clients) {
      try {
        if (client.ws.readyState === 1) { // WebSocket.OPEN
          client.ws.send(messageStr);
        } else {
          disconnectedClients.push(client);
        }
      } catch (error) {
        logHelper.error(error, 'WebSocket broadcast');
        disconnectedClients.push(client);
      }
    }

    // Clean up disconnected clients
    for (const client of disconnectedClients) {
      this.clients.delete(client);
    }
  }

  // Send message to specific client
  sendToClient(clientInfo, message) {
    try {
      if (clientInfo.ws.readyState === 1) {
        clientInfo.ws.send(JSON.stringify(message));
        return true;
      }
      return false;
    } catch (error) {
      logHelper.error(error, 'WebSocket send to client');
      return false;
    }
  }

  // Send automation logs to frontend
  sendAutomationLog(supplierId, action, data) {
    const message = {
      type: 'automation_log',
      supplierId: supplierId,
      action: action,
      data: data,
      timestamp: new Date().toISOString()
    };

    this.broadcast(message);
    logHelper.automationEvent(action, { supplierId, ...data });
  }

  // Send browser status updates
  sendBrowserStatus(browserId, status, data = {}) {
    const message = {
      type: 'browser_status',
      browserId: browserId,
      status: status,
      data: data,
      timestamp: new Date().toISOString()
    };

    this.broadcast(message);
  }

  // Send error notifications
  sendError(error, context = {}) {
    const message = {
      type: 'error',
      error: error.message || error,
      context: context,
      timestamp: new Date().toISOString()
    };

    this.broadcast(message);
    logHelper.error(error, context);
  }

  // Send kill switch notification
  sendKillSwitchNotification(action, reason) {
    const message = {
      type: 'kill_switch_notification',
      action: action,
      reason: reason,
      timestamp: new Date().toISOString()
    };

    this.broadcast(message);
  }

  // Get current service status
  getStatus() {
    return {
      isRunning: this.isRunning,
      connectedClients: this.clients.size,
      serverPort: this.port,
      serverPath: this.path,
      uptime: this.server ? process.uptime() : 0
    };
  }

  // Event emitter pattern
  on(event, callback) {
    if (!this.eventListeners) {
      this.eventListeners = new Map();
    }
    
    if (!this.eventListeners.has(event)) {
      this.eventListeners.set(event, []);
    }
    
    this.eventListeners.get(event).push(callback);
  }

  emit(event, data) {
    if (this.eventListeners && this.eventListeners.has(event)) {
      this.eventListeners.get(event).forEach(callback => callback(data));
    }
  }

  // Stop the WebSocket server
  stop() {
    return new Promise((resolve) => {
      if (this.server) {
        this.server.close(() => {
          this.isRunning = false;
          this.clients.clear();
          logger.info('WebSocket server stopped');
          resolve();
        });
      } else {
        resolve();
      }
    });
  }
}
