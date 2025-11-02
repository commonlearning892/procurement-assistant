const axios = require('axios');

/**
 * Playwright Service Client
 * Handles communication with the Playwright automation service
 */
class PlaywrightServiceClient {
    constructor(config = {}) {
        this.baseUrl = config.baseUrl || 'http://localhost:3002';
        this.apiKey = config.apiKey;
        
        // Create axios instance with default config
        this.client = axios.create({
            baseURL: this.baseUrl,
            timeout: 60000, // 60 second timeout for automation tasks
            headers: {
                'Content-Type': 'application/json',
                ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` })
            }
        });
        
        // Response interceptor for error handling
        this.client.interceptors.response.use(
            (response) => response,
            (error) => {
                console.error('[PlaywrightClient] API Error:', error.message);
                throw new Error(`Playwright service error: ${error.response?.data?.error || error.message}`);
            }
        );
    }
    
    /**
     * Execute search across multiple suppliers
     */
    async executeSearch({ sessionId, suppliers, query }) {
        try {
            const response = await this.client.post('/search', {
                sessionId,
                suppliers,
                query
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Search execution failed:', error);
            throw error;
        }
    }
    
    /**
     * Scrape individual supplier
     */
    async scrapeSupplier(supplier, query, sessionId) {
        try {
            const response = await this.client.post(`/scrape/${supplier}`, {
                query,
                sessionId
            });
            
            return response.data;
        } catch (error) {
            console.error(`[PlaywrightClient] ${supplier} scraping failed:`, error);
            throw error;
        }
    }
    
    /**
     * Get service health status
     */
    async getStatus() {
        try {
            const response = await this.client.get('/health');
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Health check failed:', error);
            throw error;
        }
    }
    
    /**
     * Get list of supported suppliers
     */
    async getSuppliers() {
        try {
            const response = await this.client.get('/suppliers');
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Get suppliers failed:', error);
            throw error;
        }
    }
    
    /**
     * Activate emergency stop for all sessions
     */
    async emergencyStop(sessionId = null) {
        try {
            const response = await this.client.post('/emergency-stop', {
                sessionId
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Emergency stop failed:', error);
            throw error;
        }
    }
    
    /**
     * Execute custom automation script
     */
    async executeAutomation({ script, context, sessionId }) {
        try {
            const response = await this.client.post('/execute', {
                script,
                context,
                sessionId
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Automation execution failed:', error);
            throw error;
        }
    }
    
    /**
     * Get session status
     */
    async getSession(sessionId) {
        try {
            const response = await this.client.get(`/session/${sessionId}`);
            return response.data;
        } catch (error) {
            console.error(`[PlaywrightClient] Get session ${sessionId} failed:`, error);
            throw error;
        }
    }
    
    /**
     * Terminate session
     */
    async terminateSession(sessionId) {
        try {
            const response = await this.client.delete(`/session/${sessionId}`);
            return response.data;
        } catch (error) {
            console.error(`[PlaywrightClient] Terminate session ${sessionId} failed:`, error);
            throw error;
        }
    }
    
    /**
     * Capture screenshot of active browser
     */
    async captureScreenshot({ sessionId, supplier, fullPage = false }) {
        try {
            const response = await this.client.post('/screenshot', {
                sessionId,
                supplier,
                fullPage
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Screenshot capture failed:', error);
            throw error;
        }
    }
    
    /**
     * Get browser console logs
     */
    async getConsoleLogs(sessionId) {
        try {
            const response = await this.client.get(`/console/${sessionId}`);
            return response.data;
        } catch (error) {
            console.error(`[PlaywrightClient] Get console logs for ${sessionId} failed:`, error);
            throw error;
        }
    }
    
    /**
     * Wait for page load completion
     */
    async waitForPageLoad(sessionId, timeout = 30000) {
        try {
            const response = await this.client.post('/wait-for-load', {
                sessionId,
                timeout
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Wait for page load failed:', error);
            throw error;
        }
    }
    
    /**
     * Execute JavaScript in browser context
     */
    async executeScript(sessionId, script) {
        try {
            const response = await this.client.post('/execute-script', {
                sessionId,
                script
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Script execution failed:', error);
            throw error;
        }
    }
    
    /**
     * Get network requests/responses
     */
    async getNetworkLogs(sessionId) {
        try {
            const response = await this.client.get(`/network/${sessionId}`);
            return response.data;
        } catch (error) {
            console.error(`[PlaywrightClient] Get network logs for ${sessionId} failed:`, error);
            throw error;
        }
    }
    
    /**
     * Navigate to URL
     */
    async navigate(sessionId, url, options = {}) {
        try {
            const response = await this.client.post('/navigate', {
                sessionId,
                url,
                options
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Navigation failed:', error);
            throw error;
        }
    }
    
    /**
     * Click element
     */
    async click(sessionId, selector, options = {}) {
        try {
            const response = await this.client.post('/click', {
                sessionId,
                selector,
                options
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Click failed:', error);
            throw error;
        }
    }
    
    /**
     * Input text
     */
    async inputText(sessionId, selector, text, options = {}) {
        try {
            const response = await this.client.post('/input', {
                sessionId,
                selector,
                text,
                options
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Input text failed:', error);
            throw error;
        }
    }
    
    /**
     * Wait for selector
     */
    async waitForSelector(sessionId, selector, options = {}) {
        try {
            const response = await this.client.post('/wait-for-selector', {
                sessionId,
                selector,
                options
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Wait for selector failed:', error);
            throw error;
        }
    }
    
    /**
     * Extract text content
     */
    async extractText(sessionId, selector) {
        try {
            const response = await this.client.post('/extract-text', {
                sessionId,
                selector
            });
            
            return response.data;
        } catch (error) {
            console.error('[PlaywrightClient] Extract text failed:', error);
            throw error;
        }
    }
    
    /**
     * Test connection to service
     */
    async testConnection() {
        try {
            const status = await this.getStatus();
            return {
                connected: true,
                status,
                timestamp: new Date().toISOString()
            };
        } catch (error) {
            return {
                connected: false,
                error: error.message,
                timestamp: new Date().toISOString()
            };
        }
    }
}

module.exports = {
    PlaywrightServiceClient
};
