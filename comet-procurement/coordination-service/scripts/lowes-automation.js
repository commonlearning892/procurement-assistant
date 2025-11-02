// Lowe's automation script
(function() {
    'use strict';
    
    console.log('[Lowe\'s Automation] Script injected');
    
    // Communication with coordination service
    function sendMessageToCoordinator(action, data = {}) {
        window.parent.postMessage({
            type: 'playwright_automation',
            action: action,
            supplier: 'lowes',
            data: data,
            timestamp: Date.now()
        }, '*');
    }
    
    // Wait for page to be ready
    function waitForPageReady() {
        return new Promise((resolve) => {
            if (document.readyState === 'complete') {
                resolve();
            } else {
                window.addEventListener('load', resolve);
            }
        });
    }
    
    // Find and analyze login form
    async function analyzeLoginForm() {
        const selectors = {
            email: 'input[name="email"], input[type="email"]',
            password: 'input[name="password"], input[type="password"]',
            loginButton: 'button[type="submit"], input[type="submit"]',
            username: 'input[name="username"], input[type="text"]'
        };
        
        const form = {};
        
        for (const [field, selector] of Object.entries(selectors)) {
            const element = document.querySelector(selector);
            if (element) {
                form[field] = {
                    found: true,
                    selector: selector,
                    value: element.value || '',
                    type: element.type,
                    placeholder: element.placeholder,
                    required: element.required
                };
            } else {
                form[field] = { found: false, selector: selector };
            }
        }
        
        return form;
    }
    
    // Automated login (only if credentials are provided)
    async function attemptLogin() {
        try {
            sendMessageToCoordinator('login_attempt', { 
                message: 'Automated login attempted for Lowe\'s' 
            });
            
            // Look for Lowe\'s specific login patterns
            const emailField = document.querySelector('input[name="email"], input[type="email"]');
            const passwordField = document.querySelector('input[name="password"], input[type="password"]');
            const submitButton = document.querySelector('button[type="submit"], input[type="submit"]');
            
            if (emailField && passwordField && submitButton) {
                sendMessageToCoordinator('login_form_detected', {
                    message: 'Lowe\'s login form detected and ready for automation'
                });
                
                // Note: Actual login would require credentials to be passed
                // This script demonstrates the structure only
                
                return {
                    success: true,
                    message: 'Login form ready for automation'
                };
            } else {
                return {
                    success: false,
                    message: 'Login form elements not found'
                };
            }
            
        } catch (error) {
            sendMessageToCoordinator('login_error', { 
                error: error.message 
            });
            throw error;
        }
    }
    
    // Monitor for Lowe\'s specific elements
    function monitorLowesElements() {
        // Monitor account-related elements
        const accountLinks = document.querySelectorAll('a[href*="account"], a[href*="signin"], a[href*="login"]');
        accountLinks.forEach(link => {
            link.addEventListener('click', () => {
                sendMessageToCoordinator('account_link_clicked', {
                    href: link.href,
                    text: link.textContent
                });
            });
        });
        
        // Monitor cart interactions (common on Lowe\'s)
        const cartButtons = document.querySelectorAll('button[data-testid*="cart"], button[title*="cart"], .cart-btn');
        cartButtons.forEach(button => {
            button.addEventListener('click', () => {
                sendMessageToCoordinator('cart_interaction', {
                    buttonText: button.textContent,
                    testId: button.dataset.testid
                });
            });
        });
        
        // Monitor product interactions
        const productLinks = document.querySelectorAll('a[href*="/ip/"], .product-tile a');
        productLinks.forEach(link => {
            link.addEventListener('click', () => {
                sendMessageToCoordinator('product_link_clicked', {
                    href: link.href,
                    text: link.textContent?.trim()
                });
            });
        });
    }
    
    // Monitor form changes
    function monitorFormChanges() {
        const inputs = document.querySelectorAll('input[type="email"], input[type="password"], input[type="text"]');
        
        inputs.forEach(input => {
            input.addEventListener('change', () => {
                sendMessageToCoordinator('form_field_updated', {
                    field: input.name || input.type,
                    value: input.value ? '[REDACTED]' : '',
                    id: input.id
                });
            });
            
            input.addEventListener('focus', () => {
                sendMessageToCoordinator('field_focus', {
                    field: input.name || input.type,
                    id: input.id
                });
            });
            
            // Special monitoring for password fields
            if (input.type === 'password') {
                input.addEventListener('keypress', (e) => {
                    sendMessageToCoordinator('password_input', {
                        keyPressed: e.key.length === 1 ? 'char' : e.key,
                        fieldId: input.id,
                        fieldName: input.name
                    });
                });
            }
        });
        
        const submitButtons = document.querySelectorAll('button[type="submit"], input[type="submit"]');
        submitButtons.forEach(button => {
            button.addEventListener('click', () => {
                sendMessageToCoordinator('login_attempted', {
                    buttonText: button.textContent || button.value,
                    buttonId: button.id
                });
            });
        });
    }
    
    // Monitor for common Lowe\'s UI patterns
    function monitorLowesUI() {
        // Look for common Lowe\'s class names and IDs
        const lowesSpecificElements = document.querySelectorAll('[class*="lowes"], [id*="lowes"]');
        lowesSpecificElements.forEach(element => {
            console.log('[Lowe\'s Automation] Found Lowe\'s specific element:', element.tagName, element.className);
        });
        
        // Monitor for error messages
        const errorMessages = document.querySelectorAll('.error, .alert-error, [data-testid*="error"], .warning');
        errorMessages.forEach(error => {
            error.addEventListener('DOMNodeInserted', () => {
                sendMessageToCoordinator('error_message_detected', {
                    message: error.textContent?.trim(),
                    elementType: error.tagName,
                    className: error.className
                });
            });
        });
    }
    
    // Initialize automation
    async function init() {
        await waitForPageReady();
        
        sendMessageToCoordinator('script_initialized', {
            url: window.location.href,
            title: document.title
        });
        
        // Analyze the login form
        const formAnalysis = await analyzeLoginForm();
        sendMessageToCoordinator('form_analysis', formAnalysis);
        
        // Monitor for Lowe\'s specific elements
        monitorLowesElements();
        
        // Monitor for form changes
        monitorFormChanges();
        
        // Monitor Lowe\'s UI patterns
        monitorLowesUI();
        
        // Attempt login (with proper credentials this would work)
        try {
            await attemptLogin();
        } catch (error) {
            console.error('[Lowe\'s Automation] Login error:', error);
        }
    }
    
    // Start when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
    
    // Expose functions for external control
    window.LowesAutomation = {
        analyzeLoginForm,
        attemptLogin,
        sendMessageToCoordinator
    };
    
})();
