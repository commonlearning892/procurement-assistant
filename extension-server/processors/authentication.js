/**
 * Authentication command processor
 * Handles authentication commands for different suppliers
 */

async function execute(command, connections, authStates) {
    console.log('[AuthenticationProcessor] Executing authentication command:', command.action);
    
    const { supplier, credentials, action: authAction = 'login' } = command.data;
    
    if (!supplier) {
        return {
            success: false,
            error: 'Supplier is required for authentication command',
            commandId: command.id
        };
    }
    
    // Find suitable extension for this supplier
    const suitableConnection = findSuitableExtension(supplier, connections, authStates);
    
    if (!suitableConnection) {
        return {
            success: false,
            error: `No connected extension available for supplier: ${supplier}`,
            commandId: command.id
        };
    }
    
    // Send authentication command to extension
    const authMessage = {
        type: 'authentication',
        commandId: command.id,
        data: {
            supplier,
            action: authAction,
            credentials: credentials ? '[REDACTED]' : null
        }
    };
    
    await sendToExtension(suitableConnection.ws, authMessage);
    
    return {
        success: true,
        commandId: command.id,
        message: 'Authentication command sent to extension',
        data: {
            supplier,
            action: authAction,
            connectionId: suitableConnection.connectionId
        }
    };
}

function findSuitableExtension(supplier, connections, authStates) {
    const supplierLower = supplier.toLowerCase();
    
    for (const [connectionId, connection] of connections.entries()) {
        const authState = authStates.get(connectionId);
        
        if (connection.ws.readyState === connection.ws.OPEN) {
            // For authentication, we don't require prior authentication
            // This allows extensions to be authenticated for the first time
            return connection;
        }
    }
    
    return null;
}

async function sendToExtension(ws, message) {
    return new Promise((resolve, reject) => {
        const messageStr = JSON.stringify(message);
        
        try {
            ws.send(messageStr);
            resolve();
        } catch (error) {
            reject(error);
        }
    });
}

module.exports = {
    execute
};