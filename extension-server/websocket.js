const { logAction } = require('./utils');

function setupWebSocket(wss, connections, authStates, commandHistory, tabTracker, playwrightClient) {
    let connectionCounter = 0;

    wss.on('connection', (ws, req) => {
        const connectionId = `conn_${++connectionCounter}_${Date.now()}`;
        
        // Store connection
        connections.set(connectionId, {
            ws,
            connectionId,
            connectedAt: new Date().toISOString(),
            lastActivity: new Date().toISOString(),
            extensionInfo: null,
            activeSupplier: null
        });

        // Initialize auth state
        authStates.set(connectionId, {
            authenticated: false,
            extensionId: null,
            activeSupplier: null,
            permissions: [],
            sessionStart: new Date().toISOString()
        });

        console.log(`[WebSocket] New connection: ${connectionId}`);
        logAction('websocket_connected', { connectionId });

        // Send welcome message
        ws.send(JSON.stringify({
            type: 'welcome',
            connectionId,
            timestamp: new Date().toISOString(),
            serverVersion: '1.0.0'
        }));

        // Handle messages from extension
        ws.on('message', (message) => {
            try {
                const data = JSON.parse(message.toString());
                handleMessage(data, connectionId, connections, authStates, commandHistory, wss, tabTracker, playwrightClient);
            } catch (error) {
                console.error(`[WebSocket] Message parse error from ${connectionId}:`, error);
                ws.send(JSON.stringify({
                    type: 'error',
                    error: 'Invalid JSON message',
                    timestamp: new Date().toISOString()
                }));
            }
        });

        // Handle connection close
        ws.on('close', (code, reason) => {
            console.log(`[WebSocket] Connection closed: ${connectionId}, code: ${code}, reason: ${reason}`);
            
            // Clean up
            const connection = connections.get(connectionId);
            const authState = authStates.get(connectionId);
            
            if (connection) {
                logAction('websocket_disconnected', {
                    connectionId,
                    code,
                    reason: reason.toString(),
                    duration: connection.connectedAt,
                    extensionInfo: connection.extensionInfo
                });
            }
            
            if (authState) {
                logAction('auth_session_ended', {
                    connectionId,
                    extensionId: authState.extensionId,
                    authenticated: authState.authenticated,
                    activeSupplier: authState.activeSupplier,
                    sessionDuration: authState.sessionStart
                });
            }
            
            connections.delete(connectionId);
            authStates.delete(connectionId);
        });

        // Handle errors
        ws.on('error', (error) => {
            console.error(`[WebSocket] Connection error ${connectionId}:`, error);
            logAction('websocket_error', {
                connectionId,
                error: error.message
            });
        });

        // Send ping every 30 seconds
        const pingInterval = setInterval(() => {
            if (ws.readyState === ws.OPEN) {
                ws.send(JSON.stringify({
                    type: 'ping',
                    timestamp: new Date().toISOString()
                }));
                
                // Update last activity
                const connection = connections.get(connectionId);
                if (connection) {
                    connection.lastActivity = new Date().toISOString();
                }
            } else {
                clearInterval(pingInterval);
            }
        }, 30000);

        // Handle pong responses
        ws.on('pong', () => {
            const connection = connections.get(connectionId);
            if (connection) {
                connection.lastActivity = new Date().toISOString();
            }
        });
    });

    // Periodic cleanup of stale connections
    setInterval(() => {
        const now = new Date();
        connections.forEach((connection, connectionId) => {
            const lastActivity = new Date(connection.lastActivity);
            const timeDiff = now - lastActivity;
            
            // Remove connections inactive for more than 5 minutes
            if (timeDiff > 5 * 60 * 1000) {
                console.log(`[WebSocket] Cleaning up stale connection: ${connectionId}`);
                connection.ws.close(1000, 'Connection timeout');
                connections.delete(connectionId);
                authStates.delete(connectionId);
            }
        });
    }, 60000); // Check every minute
}

function handleMessage(data, connectionId, connections, authStates, commandHistory, wss, tabTracker, playwrightClient) {
    const connection = connections.get(connectionId);
    const authState = authStates.get(connectionId);
    
    if (!connection || !authState) {
        console.error(`[WebSocket] Invalid connection or auth state: ${connectionId}`);
        return;
    }

    // Update last activity
    connection.lastActivity = new Date().toISOString();

    switch (data.type) {
        case 'hello':
            handleHello(data, connectionId, connections, authStates);
            break;
            
        case 'authenticate':
            handleAuthenticate(data, connectionId, authStates, connections);
            break;
            
        case 'command_result':
            handleCommandResult(data, connectionId, commandHistory, wss);
            break;
            
        case 'status_update':
            handleStatusUpdate(data, connectionId, connections);
            break;
            
        case 'auth_state_change':
            handleAuthStateChange(data, connectionId, authStates);
            break;
            
        case 'tab_update':
            handleTabUpdate(data, connectionId, tabTracker, wss);
            break;
            
        case 'playwright_action':
            handlePlaywrightAction(data, connectionId, playwrightClient, wss);
            break;
            
        case 'playwright_result':
            handlePlaywrightResult(data, connectionId, wss);
            break;
            
        case 'automation_log':
            handleAutomationLog(data, connectionId, wss);
            break;
            
        case 'real_time_update':
            handleRealTimeUpdate(data, connectionId, wss);
            break;
            
        case 'pong':
            // Already handled in ping interval
            break;
            
        case 'error':
            console.log(`[WebSocket] Extension error from ${connectionId}:`, data.error);
            logAction('extension_error', {
                connectionId,
                error: data.error,
                context: data.context
            });
            break;
            
        default:
            console.log(`[WebSocket] Unknown message type from ${connectionId}:`, data.type);
            connection.ws.send(JSON.stringify({
                type: 'error',
                error: `Unknown message type: ${data.type}`,
                timestamp: new Date().toISOString()
            }));
    }
}

function handleHello(data, connectionId, connections, authStates) {
    const { extensionInfo } = data;
    
    // Update connection info
    const connection = connections.get(connectionId);
    const authState = authStates.get(connectionId);
    
    if (connection) {
        connection.extensionInfo = extensionInfo || {};
        connection.extensionInfo.connectedAt = new Date().toISOString();
    }
    
    if (authState) {
        authState.extensionId = extensionInfo?.id || `ext_${connectionId}`;
    }
    
    console.log(`[WebSocket] Extension hello from ${connectionId}:`, extensionInfo);
    
    logAction('extension_hello', {
        connectionId,
        extensionInfo: extensionInfo || {}
    });
    
    // Send acknowledgment
    const ws = connections.get(connectionId)?.ws;
    if (ws && ws.readyState === ws.OPEN) {
        ws.send(JSON.stringify({
            type: 'hello_ack',
            connectionId,
            timestamp: new Date().toISOString()
        }));
    }
}

function handleAuthenticate(data, connectionId, authStates, connections) {
    const { supplier, credentials, permissions = [] } = data;
    
    const authState = authStates.get(connectionId);
    const connection = connections.get(connectionId);
    
    if (authState && connection) {
        // Update auth state
        authState.authenticated = true;
        authState.activeSupplier = supplier;
        authState.permissions = permissions;
        authState.authenticatedAt = new Date().toISOString();
        
        // Update connection info
        connection.activeSupplier = supplier;
        
        console.log(`[WebSocket] Authentication successful for ${connectionId} on ${supplier}`);
        
        logAction('authentication_success', {
            connectionId,
            supplier,
            extensionId: authState.extensionId,
            permissions
        });
        
        // Send success response
        const ws = connection.ws;
        if (ws && ws.readyState === ws.OPEN) {
            ws.send(JSON.stringify({
                type: 'auth_success',
                supplier,
                permissions,
                timestamp: new Date().toISOString()
            }));
        }
    }
}

function handleCommandResult(data, connectionId, commandHistory, wss) {
    const { commandId, result, status, error, supplier, metadata = {} } = data;
    
    // Find and update command in history
    const command = commandHistory.find(cmd => cmd.id === commandId);
    
    if (command) {
        command.status = status;
        command.result = result;
        command.error = error;
        command.completedAt = new Date().toISOString();
        command.executionTime = new Date(command.completedAt) - new Date(command.timestamp);
        
        if (metadata) {
            command.metadata = { ...command.metadata, ...metadata };
        }
        
        console.log(`[WebSocket] Command result for ${commandId}: ${status}`);
        
        logAction('command_completed', {
            commandId,
            status,
            supplier,
            connectionId,
            executionTime: command.executionTime,
            error: error || null
        });
        
        // Broadcast result to all other connections (for monitoring)
        const broadcastMessage = JSON.stringify({
            type: 'command_status',
            commandId,
            status,
            supplier,
            timestamp: new Date().toISOString()
        });
        
        wss.clients.forEach(client => {
            if (client.readyState === client.OPEN && client !== wss) {
                // Check if this is a different connection
                const clientConnectionId = Array.from(wss.clients).indexOf(client);
                if (clientConnectionId !== connectionId) {
                    client.send(broadcastMessage);
                }
            }
        });
    } else {
        console.warn(`[WebSocket] Command not found in history: ${commandId}`);
    }
}

function handleStatusUpdate(data, connectionId, connections) {
    const { supplier, status, details = {} } = data;
    
    const connection = connections.get(connectionId);
    
    if (connection) {
        connection.lastStatusUpdate = {
            supplier,
            status,
            details,
            timestamp: new Date().toISOString()
        };
        
        console.log(`[WebSocket] Status update from ${connectionId}: ${supplier} - ${status}`);
        
        logAction('status_update', {
            connectionId,
            supplier,
            status,
            details
        });
    }
}

function handleAuthStateChange(data, connectionId, authStates) {
    const { supplier, authenticated, reason, permissions = [] } = data;
    
    const authState = authStates.get(connectionId);
    
    if (authState) {
        const previousSupplier = authState.activeSupplier;
        const wasAuthenticated = authState.authenticated;
        
        authState.authenticated = authenticated;
        authState.activeSupplier = authenticated ? supplier : null;
        authState.permissions = authenticated ? permissions : [];
        authState.lastAuthChange = {
            supplier,
            authenticated,
            reason,
            timestamp: new Date().toISOString()
        };
        
        console.log(`[WebSocket] Auth state change for ${connectionId}: ${previousSupplier} -> ${supplier} (${authenticated ? 'authenticated' : 'not authenticated'})`);
        
        logAction('auth_state_change', {
            connectionId,
            supplier,
            authenticated,
            previousSupplier,
            reason,
            wasAuthenticated
        });
    }
}

function handleTabUpdate(data, connectionId, tabTracker, wss) {
    const { tabId, action, tabInfo } = data;
    
    switch (action) {
        case 'created':
            tabTracker.set(tabId, {
                ...tabInfo,
                connectionId,
                createdAt: new Date().toISOString(),
                lastActivity: new Date().toISOString()
            });
            
            console.log(`[WebSocket] Tab created: ${tabId} for ${tabInfo.url}`);
            
            logAction('tab_created', {
                tabId,
                connectionId,
                url: tabInfo.url,
                supplier: tabInfo.supplier
            });
            
            // Broadcast to other connections
            broadcastToOthers(wss, connectionId, {
                type: 'tab_update',
                action: 'created',
                tabId,
                tabInfo
            });
            break;
            
        case 'updated':
            if (tabTracker.has(tabId)) {
                const existing = tabTracker.get(tabId);
                tabTracker.set(tabId, {
                    ...existing,
                    ...tabInfo,
                    lastActivity: new Date().toISOString()
                });
                
                console.log(`[WebSocket] Tab updated: ${tabId} - ${tabInfo.url}`);
                
                logAction('tab_updated', {
                    tabId,
                    connectionId,
                    url: tabInfo.url,
                    changes: Object.keys(tabInfo)
                });
                
                // Broadcast to other connections
                broadcastToOthers(wss, connectionId, {
                    type: 'tab_update',
                    action: 'updated',
                    tabId,
                    tabInfo
                });
            }
            break;
            
        case 'closed':
            if (tabTracker.has(tabId)) {
                const tabInfo = tabTracker.get(tabId);
                tabTracker.delete(tabId);
                
                console.log(`[WebSocket] Tab closed: ${tabId}`);
                
                logAction('tab_closed', {
                    tabId,
                    connectionId,
                    url: tabInfo.url,
                    supplier: tabInfo.supplier
                });
                
                // Broadcast to other connections
                broadcastToOthers(wss, connectionId, {
                    type: 'tab_update',
                    action: 'closed',
                    tabId
                });
            }
            break;
    }
}

function handlePlaywrightAction(data, connectionId, playwrightClient, wss) {
    const { action, sessionId, parameters } = data;
    
    console.log(`[WebSocket] Playwright action from ${connectionId}: ${action}`);
    
    logAction('playwright_action', {
        connectionId,
        action,
        sessionId,
        parameters
    });
    
    // Broadcast to other connections for real-time monitoring
    broadcastToOthers(wss, connectionId, {
        type: 'playwright_action',
        action,
        sessionId,
        parameters,
        source: connectionId,
        timestamp: new Date().toISOString()
    });
}

function handlePlaywrightResult(data, connectionId, wss) {
    const { sessionId, result, success, error } = data;
    
    console.log(`[WebSocket] Playwright result from ${connectionId}: ${success ? 'success' : 'failed'}`);
    
    logAction('playwright_result', {
        connectionId,
        sessionId,
        success,
        error,
        resultSummary: result ? Object.keys(result) : null
    });
    
    // Broadcast result to other connections
    broadcastToOthers(wss, connectionId, {
        type: 'playwright_result',
        sessionId,
        success,
        error,
        result,
        source: connectionId,
        timestamp: new Date().toISOString()
    });
}

function handleAutomationLog(data, connectionId, wss) {
    const { action, details, supplier } = data;
    
    console.log(`[WebSocket] Automation log from ${connectionId}: ${action}`);
    
    logAction('automation_log', {
        connectionId,
        action,
        supplier,
        details
    });
    
    // Broadcast to other connections for real-time updates
    broadcastToOthers(wss, connectionId, {
        type: 'automation_log',
        action,
        supplier,
        details,
        source: connectionId,
        timestamp: new Date().toISOString()
    });
}

function handleRealTimeUpdate(data, connectionId, wss) {
    const { updateType, data: updateData } = data;
    
    console.log(`[WebSocket] Real-time update from ${connectionId}: ${updateType}`);
    
    logAction('real_time_update', {
        connectionId,
        updateType,
        dataKeys: Object.keys(updateData)
    });
    
    // Broadcast to other connections
    broadcastToOthers(wss, connectionId, {
        type: 'real_time_update',
        updateType,
        data: updateData,
        source: connectionId,
        timestamp: new Date().toISOString()
    });
}

function broadcastToOthers(wss, excludeConnectionId, message) {
    const messageStr = JSON.stringify(message);
    
    wss.clients.forEach(client => {
        if (client.readyState === client.OPEN) {
            // We need to identify the connection
            // This is a simplified approach - in production, you'd maintain a mapping
            client.send(messageStr);
        }
    });
}

module.exports = {
    setupWebSocket
};