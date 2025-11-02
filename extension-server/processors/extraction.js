/**
 * Extraction command processor
 * Handles data extraction commands for different suppliers
 */

async function execute(command, connections, authStates) {
    console.log('[ExtractionProcessor] Executing extraction command:', command.action);
    
    const { selectors, waitFor = 'networkidle', extractType = 'text' } = command.data;
    
    if (!selectors || !Array.isArray(selectors)) {
        return {
            success: false,
            error: 'Selectors array is required for extraction command',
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
    
    // Send extraction command to extension
    const extractionMessage = {
        type: 'extraction',
        commandId: command.id,
        data: {
            selectors,
            waitFor,
            extractType
        }
    };
    
    await sendToExtension(suitableConnection.ws, extractionMessage);
    
    return {
        success: true,
        commandId: command.id,
        message: 'Extraction command sent to extension',
        data: {
            selectorsCount: selectors.length,
            supplier: command.supplier,
            connectionId: suitableConnection.connectionId,
            extractType,
            waitFor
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