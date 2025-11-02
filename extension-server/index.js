const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const cors = require('cors');
const path = require('path');
const { setupWebSocket } = require('./websocket');
const { processCommand } = require('./commands');
const { logAction, setupLogger } = require('./utils');
const { PlaywrightServiceClient } = require('./playwright-client');

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
    origin: ['http://localhost:3000', 'http://localhost:5173', 'http://127.0.0.1:3000', 'http://127.0.0.1:5173'],
    credentials: true
}));

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Store active connections and states
const connections = new Map();
const authStates = new Map();
const commandHistory = [];
const tabTracker = new Map();
const activePlaywrightSessions = new Map();

// Setup logger
setupLogger();

// Initialize Playwright service client
const playwrightClient = new PlaywrightServiceClient({
    baseUrl: process.env.PLAYWRIGHT_SERVICE_URL || 'http://localhost:3002',
    apiKey: process.env.PLAYWRIGHT_API_KEY
});

// WebSocket server setup
const wss = new WebSocket.Server({ 
    server,
    path: '/ws',
    perMessageDeflate: {
        zlibDeflateOptions: { level: 3 }
    }
});

// Store reference to WebSocket server
app.locals.wss = wss;
app.locals.connections = connections;
app.locals.authStates = authStates;
app.locals.commandHistory = commandHistory;
app.locals.tabTracker = tabTracker;
app.locals.playwrightClient = playwrightClient;
app.locals.playwrightSessions = activePlaywrightSessions;

// Setup WebSocket handling
setupWebSocket(wss, connections, authStates, commandHistory, tabTracker, playwrightClient);

// API Routes

// Health check endpoint
app.get('/api/health', (req, res) => {
    res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        connections: connections.size,
        activeCommands: commandHistory.filter(cmd => cmd.status === 'pending').length
    });
});

// Get command history
app.get('/api/commands', (req, res) => {
    const { status, supplier, limit = 50 } = req.query;
    let filteredHistory = [...commandHistory];
    
    if (status) {
        filteredHistory = filteredHistory.filter(cmd => cmd.status === status);
    }
    
    if (supplier) {
        filteredHistory = filteredHistory.filter(cmd => cmd.supplier === supplier);
    }
    
    filteredHistory = filteredHistory
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, parseInt(limit));
    
    res.json({
        commands: filteredHistory,
        total: commandHistory.length,
        filtered: filteredHistory.length
    });
});

// Get active tabs
app.get('/api/tabs', (req, res) => {
    const tabs = Array.from(tabTracker.entries()).map(([tabId, tabInfo]) => ({
        tabId,
        ...tabInfo
    }));
    
    res.json({
        tabs,
        total: tabs.length,
        timestamp: new Date().toISOString()
    });
});

// Playwright automation endpoints
app.post('/api/playwright/search', async (req, res) => {
    try {
        const { suppliers, query, sessionId } = req.body;
        
        if (!suppliers || !query) {
            return res.status(400).json({
                error: 'suppliers and query are required'
            });
        }
        
        const searchSessionId = sessionId || `search_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        // Store session
        activePlaywrightSessions.set(searchSessionId, {
            id: searchSessionId,
            type: 'search',
            suppliers,
            query,
            startedAt: new Date().toISOString(),
            status: 'running'
        });
        
        // Execute search via Playwright service
        const results = await playwrightClient.executeSearch({
            sessionId: searchSessionId,
            suppliers,
            query
        });
        
        // Broadcast results to connected clients
        const searchCompleteMessage = JSON.stringify({
            type: 'playwright_search_complete',
            sessionId: searchSessionId,
            results,
            timestamp: new Date().toISOString()
        });
        
        connections.forEach((ws, connectionId) => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(searchCompleteMessage);
            }
        });
        
        // Update session status
        const session = activePlaywrightSessions.get(searchSessionId);
        if (session) {
            session.status = 'completed';
            session.completedAt = new Date().toISOString();
            session.results = results;
        }
        
        res.json({
            success: true,
            sessionId: searchSessionId,
            results,
            message: 'Search executed successfully'
        });
        
    } catch (error) {
        console.error('Playwright search error:', error);
        
        // Update session status to failed
        const { sessionId } = req.body;
        if (sessionId && activePlaywrightSessions.has(sessionId)) {
            const session = activePlaywrightSessions.get(sessionId);
            session.status = 'failed';
            session.error = error.message;
            session.completedAt = new Date().toISOString();
        }
        
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get active Playwright sessions
app.get('/api/playwright/sessions', (req, res) => {
    const sessions = Array.from(activePlaywrightSessions.values());
    
    res.json({
        sessions,
        total: sessions.length
    });
});

// Get Playwright service status
app.get('/api/playwright/status', async (req, res) => {
    try {
        const status = await playwrightClient.getStatus();
        res.json({
            status: 'connected',
            service: status,
            activeSessions: activePlaywrightSessions.size
        });
    } catch (error) {
        res.json({
            status: 'disconnected',
            error: error.message
        });
    }
});

// Send command to extension
app.post('/api/commands', async (req, res) => {
    try {
        const { type, supplier, action, data, priority = 'normal' } = req.body;
        
        if (!type || !action) {
            return res.status(400).json({
                error: 'Missing required fields: type, action'
            });
        }
        
        const command = {
            id: `cmd_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type,
            supplier: supplier || 'general',
            action,
            data: data || {},
            priority,
            status: 'pending',
            timestamp: new Date().toISOString(),
            source: 'ai_assistant'
        };
        
        // Add to history
        commandHistory.push(command);
        
        // Process command
        const result = await processCommand(command, connections, authStates);
        
        if (result.success) {
            // Broadcast to all connected extensions
            const message = JSON.stringify({
                type: 'command',
                command: command
            });
            
            connections.forEach((ws, connectionId) => {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(message);
                }
            });
            
            logAction('command_sent', {
                commandId: command.id,
                type: command.type,
                supplier: command.supplier,
                action: command.action
            });
            
            res.json({
                success: true,
                commandId: command.id,
                message: 'Command sent to extension'
            });
        } else {
            command.status = 'failed';
            res.status(500).json({
                success: false,
                error: result.error,
                commandId: command.id
            });
        }
        
    } catch (error) {
        console.error('Command processing error:', error);
        res.status(500).json({
            success: false,
            error: 'Internal server error'
        });
    }
});

// Kill switch - stop all operations
app.post('/api/kill-switch', async (req, res) => {
    const { reason = 'Manual kill switch activated' } = req.body;
    
    try {
        // Update all pending commands
        commandHistory.forEach(cmd => {
            if (cmd.status === 'pending' || cmd.status === 'running') {
                cmd.status = 'cancelled';
                cmd.cancelledAt = new Date().toISOString();
                cmd.cancellationReason = reason;
            }
        });
        
        // Kill Playwright sessions
        for (const [sessionId, session] of activePlaywrightSessions.entries()) {
            try {
                await playwrightClient.emergencyStop(sessionId);
                activePlaywrightSessions.delete(sessionId);
            } catch (error) {
                console.error(`Failed to stop Playwright session ${sessionId}:`, error);
            }
        }
        
        // Send kill signal to all extensions
        const killMessage = JSON.stringify({
            type: 'kill_switch',
            reason: reason,
            timestamp: new Date().toISOString(),
            alsoPlaywright: true
        });
        
        connections.forEach((ws, connectionId) => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.send(killMessage);
            }
        });
        
        // Also call Playwright service kill switch
        try {
            await playwrightClient.emergencyStop();
        } catch (error) {
            console.error('Failed to call Playwright kill switch:', error);
        }
        
        logAction('kill_switch_activated', {
            reason,
            affectedCommands: commandHistory.filter(cmd => cmd.status === 'cancelled').length,
            stoppedPlaywrightSessions: activePlaywrightSessions.size
        });
        
        res.json({
            success: true,
            message: 'Kill switch activated',
            affectedCommands: commandHistory.filter(cmd => cmd.status === 'cancelled').length,
            stoppedPlaywrightSessions: activePlaywrightSessions.size
        });
    } catch (error) {
        console.error('Kill switch error:', error);
        res.status(500).json({
            success: false,
            error: error.message
        });
    }
});

// Get authentication states
app.get('/api/auth-states', (req, res) => {
    const authData = Array.from(authStates.entries()).map(([key, state]) => ({
        connectionId: key,
        ...state
    }));
    
    res.json({
        authenticationStates: authData,
        total: authStates.size
    });
});

// Get supplier connection status
app.get('/api/suppliers', async (req, res) => {
    const suppliers = {
        'hdsupply.com': {
            status: 'available',
            connectionId: null,
            authenticated: false,
            playwrightReady: false,
            activeTabs: 0
        },
        'grainger.com': {
            status: 'available', 
            connectionId: null,
            authenticated: false,
            playwrightReady: false,
            activeTabs: 0
        },
        'lowes.com': {
            status: 'available',
            connectionId: null,
            authenticated: false,
            playwrightReady: false,
            activeTabs: 0
        }
    };
    
    // Update status based on active connections
    connections.forEach((ws, connectionId) => {
        const authState = authStates.get(connectionId);
        if (authState && authState.activeSupplier) {
            if (suppliers[authState.activeSupplier]) {
                suppliers[authState.activeSupplier].status = 'connected';
                suppliers[authState.activeSupplier].connectionId = connectionId;
                suppliers[authState.activeSupplier].authenticated = authState.authenticated;
            }
        }
    });
    
    // Check Playwright service status
    try {
        const serviceStatus = await playwrightClient.getStatus();
        const supportedSuppliers = await playwrightClient.getSuppliers();
        
        supportedSuppliers.suppliers.forEach(supplier => {
            if (suppliers[supplier.domain]) {
                suppliers[supplier.domain].playwrightReady = true;
            }
        });
    } catch (error) {
        console.warn('Playwright service unavailable:', error.message);
    }
    
    // Count active tabs for each supplier
    tabTracker.forEach((tabInfo, tabId) => {
        const supplier = tabInfo.supplier;
        if (suppliers[supplier]) {
            suppliers[supplier].activeTabs++;
        }
    });
    
    res.json({
        suppliers,
        timestamp: new Date().toISOString()
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    logAction('server_error', {
        error: err.message,
        stack: err.stack
    });
    
    res.status(500).json({
        error: 'Internal server error'
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({
        error: 'Not found'
    });
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nReceived SIGINT. Shutting down gracefully...');
    
    // Close WebSocket connections
    wss.clients.forEach(ws => {
        ws.close(1001, 'Server shutting down');
    });
    
    // Close HTTP server
    server.close(() => {
        console.log('Server closed');
        process.exit(0);
    });
});

// Start server
server.listen(PORT, () => {
    console.log(`Extension Server running on port ${PORT}`);
    console.log(`WebSocket server ready on ws://localhost:${PORT}/ws`);
    console.log(`Health check: http://localhost:${PORT}/api/health`);
    
    logAction('server_started', {
        port: PORT,
        timestamp: new Date().toISOString()
    });
});

module.exports = app;