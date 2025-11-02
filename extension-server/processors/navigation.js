/**
 * Navigation command processor
 * Handles navigation commands for different suppliers
 */

async function execute(command, connections, authStates) {
    console.log('[NavigationProcessor] Executing navigation command:', command.action);
    
    const { url, waitFor, timeout = 10000 } = command.data;
    
    // Validate URL
    if (!url) {
        return {
            success: false,
            error: 'URL is required for navigation command',
            commandId: command.id
        };
    }
    
    // Find suitable extension for this supplier
    const suitableConnection = findSuitableExtension(command.supplier, connections, authStates);
    
    if (!suitableConnection) {
        return {
            success: false,
            error: `No connected extension available for supplier: ${command.supplier}`,
            commandId: command.id
        };
    }
    
    // Send navigation command to extension
    const navigationMessage = {
        type: 'navigation',
        commandId: command.id,
        data: {
            url,
            waitFor: waitFor || 'networkidle',
            timeout
        }
    };
    
    await sendToExtension(suitableConnection.ws, navigationMessage);
    
    return {
        success: true,
        commandId: command.id,
        message: 'Navigation command sent to extension',
        data: {
            url,
            supplier: command.supplier,
            connectionId: suitableConnection.connectionId
        }
    };
}

function findSuitableExtension(supplier, connections, authStates) {
    const supplierLower = supplier.toLowerCase();
    
    for (const [connectionId, connection] of connections.entries()) {
        const authState = authStates.get(connectionId);
        
        if (connection.ws.readyState === connection.ws.OPEN) {
            // Check if extension is authenticated for this supplier
            if (authState && 
                authState.authenticated && 
                (authState.activeSupplier === supplierLower || authState.activeSupplier === 'general')) {
                return connection;
            }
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