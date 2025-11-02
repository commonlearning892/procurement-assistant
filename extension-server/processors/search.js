/**
 * Search command processor
 * Handles search commands for different suppliers
 */

async function execute(command, connections, authStates) {
    console.log('[SearchProcessor] Executing search command:', command.action);
    
    const { query, filters = {}, maxResults = 50 } = command.data;
    
    if (!query) {
        return {
            success: false,
            error: 'Search query is required',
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
    
    // Send search command to extension
    const searchMessage = {
        type: 'search',
        commandId: command.id,
        data: {
            query,
            filters,
            maxResults
        }
    };
    
    await sendToExtension(suitableConnection.ws, searchMessage);
    
    return {
        success: true,
        commandId: command.id,
        message: 'Search command sent to extension',
        data: {
            query,
            supplier: command.supplier,
            connectionId: suitableConnection.connectionId,
            filters,
            maxResults
        }
    };
}

function findSuitableExtension(supplier, connections, authStates) {
    const supplierLower = supplier.toLowerCase();
    
    for (const [connectionId, connection] of connections.entries()) {
        const authState = authStates.get(connectionId);
        
        if (connection.ws.readyState === connection.ws.OPEN) {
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