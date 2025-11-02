/**
 * Interaction command processor
 * Handles user interaction commands (click, input, scroll, etc.)
 */

async function execute(command, connections, authStates) {
    console.log('[InteractionProcessor] Executing interaction command:', command.action);
    
    const { action, selector, value, options = {} } = command.data;
    
    if (!action) {
        return {
            success: false,
            error: 'Action is required for interaction command',
            commandId: command.id
        };
    }
    
    if (!selector && ['click', 'input', 'hover', 'scroll'].includes(action)) {
        return {
            success: false,
            error: 'Selector is required for this interaction action',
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
    
    // Send interaction command to extension
    const interactionMessage = {
        type: 'interaction',
        commandId: command.id,
        data: {
            action,
            selector,
            value,
            options: {
                timeout: 5000,
                waitForElement: true,
                ...options
            }
        }
    };
    
    await sendToExtension(suitableConnection.ws, interactionMessage);
    
    return {
        success: true,
        commandId: command.id,
        message: 'Interaction command sent to extension',
        data: {
            action,
            supplier: command.supplier,
            connectionId: suitableConnection.connectionId,
            selector,
            value: value ? '[REDACTED]' : null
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