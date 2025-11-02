const { logAction } = require('./utils');

// Command processors for different types
const processors = {
    navigation: require('./processors/navigation'),
    search: require('./processors/search'),
    extraction: require('./processors/extraction'),
    interaction: require('./processors/interaction'),
    authentication: require('./processors/authentication')
};

async function processCommand(command, connections, authStates) {
    try {
        console.log(`[Commands] Processing command: ${command.action} for ${command.supplier}`);
        
        logAction('command_processing_started', {
            commandId: command.id,
            type: command.type,
            action: command.action,
            supplier: command.supplier
        });
        
        // Validate command
        const validationResult = validateCommand(command);
        if (!validationResult.valid) {
            throw new Error(`Command validation failed: ${validationResult.error}`);
        }
        
        // Check if there are any connected extensions
        if (connections.size === 0) {
            throw new Error('No extensions connected to process command');
        }
        
        // Route command to appropriate processor
        const processor = processors[command.type];
        if (!processor) {
            throw new Error(`No processor found for command type: ${command.type}`);
        }
        
        // Pre-process command
        const preprocessedCommand = await preprocessCommand(command);
        
        // Execute command through processor
        const result = await processor.execute(preprocessedCommand, connections, authStates);
        
        // Post-process result
        const finalResult = await postprocessResult(result, command);
        
        if (finalResult.success) {
            logAction('command_processing_completed', {
                commandId: command.id,
                type: command.type,
                action: command.action,
                supplier: command.supplier,
                success: true
            });
        } else {
            logAction('command_processing_failed', {
                commandId: command.id,
                type: command.type,
                action: command.action,
                supplier: command.supplier,
                error: finalResult.error
            });
        }
        
        return finalResult;
        
    } catch (error) {
        console.error(`[Commands] Error processing command ${command.id}:`, error);
        
        logAction('command_processing_error', {
            commandId: command.id,
            type: command.type,
            action: command.action,
            supplier: command.supplier,
            error: error.message
        });
        
        return {
            success: false,
            error: error.message
        };
    }
}

function validateCommand(command) {
    if (!command.id) {
        return { valid: false, error: 'Command ID is required' };
    }
    
    if (!command.type) {
        return { valid: false, error: 'Command type is required' };
    }
    
    if (!command.action) {
        return { valid: false, error: 'Command action is required' };
    }
    
    // Validate specific command types
    const validators = {
        navigation: validateNavigationCommand,
        search: validateSearchCommand,
        extraction: validateExtractionCommand,
        interaction: validateInteractionCommand,
        authentication: validateAuthenticationCommand
    };
    
    const validator = validators[command.type];
    if (validator) {
        return validator(command);
    }
    
    return { valid: true };
}

function validateNavigationCommand(command) {
    if (!command.data.url) {
        return { valid: false, error: 'Navigation command requires URL' };
    }
    
    return { valid: true };
}

function validateSearchCommand(command) {
    if (!command.data.query) {
        return { valid: false, error: 'Search command requires query' };
    }
    
    return { valid: true };
}

function validateExtractionCommand(command) {
    if (!command.data.selectors || !Array.isArray(command.data.selectors)) {
        return { valid: false, error: 'Extraction command requires selectors array' };
    }
    
    return { valid: true };
}

function validateInteractionCommand(command) {
    if (!command.data.action) {
        return { valid: false, error: 'Interaction command requires action' };
    }
    
    return { valid: true };
}

function validateAuthenticationCommand(command) {
    if (!command.data.supplier) {
        return { valid: false, error: 'Authentication command requires supplier' };
    }
    
    return { valid: true };
}

async function preprocessCommand(command) {
    // Add preprocessing logic here
    // This could include:
    // - URL validation and normalization
    // - Selector validation
    // - Credential encryption/decryption
    // - Request throttling
    
    const preprocessed = { ...command };
    
    // Add default timeout based on priority
    const timeouts = {
        'high': 30000,    // 30 seconds
        'normal': 60000,  // 60 seconds
        'low': 120000     // 2 minutes
    };
    
    preprocessed.timeout = timeouts[command.priority] || timeouts.normal;
    
    // Add retry configuration
    preprocessed.retryConfig = {
        maxRetries: command.priority === 'high' ? 2 : 1,
        retryDelay: 1000, // 1 second
        backoffMultiplier: 2
    };
    
    return preprocessed;
}

async function postprocessResult(result, command) {
    // Add postprocessing logic here
    // This could include:
    // - Result validation
    // - Data cleaning and normalization
    // - Performance metrics calculation
    // - Alerting for failures
    
    const processed = { ...result };
    
    // Ensure result has required fields
    if (!processed.timestamp) {
        processed.timestamp = new Date().toISOString();
    }
    
    if (!processed.commandId) {
        processed.commandId = command.id;
    }
    
    // Add processing metadata
    processed.processingTime = Date.now() - new Date(command.timestamp).getTime();
    processed.success = processed.success !== false; // Default to true unless explicitly false
    
    // Clean sensitive data from logs
    if (processed.data && processed.data.credentials) {
        processed.data.credentials = '[REDACTED]';
    }
    
    return processed;
}

// Specialized command handlers for different suppliers
async function processSupplierCommand(command, supplier, connections, authStates) {
    const supplierCommands = {
        'hd_supply': processHDSupplyCommand,
        'grainger': processGraingerCommand,
        'lowes': processLoweCommand
    };
    
    const handler = supplierCommands[supplier.toLowerCase()];
    if (!handler) {
        throw new Error(`No command handler found for supplier: ${supplier}`);
    }
    
    return await handler(command, connections, authStates);
}

async function processHDSupplyCommand(command, connections, authStates) {
    console.log('[Commands] Processing HD Supply command:', command.action);
    
    // HD Supply specific logic
    switch (command.type) {
        case 'navigation':
            return await processHDNavigation(command, connections);
        case 'search':
            return await processHDSearch(command, connections);
        case 'extraction':
            return await processHDExtraction(command, connections);
        default:
            return await processGenericCommand(command, connections);
    }
}

async function processGraingerCommand(command, connections, authStates) {
    console.log('[Commands] Processing Grainger command:', command.action);
    
    // Grainger specific logic
    switch (command.type) {
        case 'navigation':
            return await processGraingerNavigation(command, connections);
        case 'search':
            return await processGraingerSearch(command, connections);
        case 'extraction':
            return await processGraingerExtraction(command, connections);
        default:
            return await processGenericCommand(command, connections);
    }
}

async function processLoweCommand(command, connections, authStates) {
    console.log('[Commands] Processing Lowe\'s command:', command.action);
    
    // Lowe's specific logic
    switch (command.type) {
        case 'navigation':
            return await processLoweNavigation(command, connections);
        case 'search':
            return await processLoweSearch(command, connections);
        case 'extraction':
            return await processLoweExtraction(command, connections);
        default:
            return await processGenericCommand(command, connections);
    }
}

async function processGenericCommand(command, connections) {
    // Fallback for generic commands that don't need supplier-specific handling
    return {
        success: true,
        message: 'Command processed generically',
        commandId: command.id,
        data: {
            routing: 'generic',
            timestamp: new Date().toISOString()
        }
    };
}

// Supplier-specific implementations (simplified)
async function processHDNavigation(command, connections) {
    // HD Supply navigation specific logic
    return {
        success: true,
        commandId: command.id,
        supplier: 'hd_supply',
        action: 'navigation',
        data: { url: command.data.url }
    };
}

async function processHDSearch(command, connections) {
    // HD Supply search specific logic
    return {
        success: true,
        commandId: command.id,
        supplier: 'hd_supply',
        action: 'search',
        data: { query: command.data.query, results: [] }
    };
}

async function processHDExtraction(command, connections) {
    // HD Supply extraction specific logic
    return {
        success: true,
        commandId: command.id,
        supplier: 'hd_supply',
        action: 'extraction',
        data: { selectors: command.data.selectors, extracted: [] }
    };
}

async function processGraingerNavigation(command, connections) {
    return {
        success: true,
        commandId: command.id,
        supplier: 'grainger',
        action: 'navigation',
        data: { url: command.data.url }
    };
}

async function processGraingerSearch(command, connections) {
    return {
        success: true,
        commandId: command.id,
        supplier: 'grainger',
        action: 'search',
        data: { query: command.data.query, results: [] }
    };
}

async function processGraingerExtraction(command, connections) {
    return {
        success: true,
        commandId: command.id,
        supplier: 'grainger',
        action: 'extraction',
        data: { selectors: command.data.selectors, extracted: [] }
    };
}

async function processLoweNavigation(command, connections) {
    return {
        success: true,
        commandId: command.id,
        supplier: 'lowes',
        action: 'navigation',
        data: { url: command.data.url }
    };
}

async function processLoweSearch(command, connections) {
    return {
        success: true,
        commandId: command.id,
        supplier: 'lowes',
        action: 'search',
        data: { query: command.data.query, results: [] }
    };
}

async function processLoweExtraction(command, connections) {
    return {
        success: true,
        commandId: command.id,
        supplier: 'lowes',
        action: 'extraction',
        data: { selectors: command.data.selectors, extracted: [] }
    };
}

module.exports = {
    processCommand,
    processSupplierCommand
};