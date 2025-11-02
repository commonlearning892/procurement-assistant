# Playwright MCP Integration & Supplier Automation

## Overview
This document details the browser automation architecture for supplier website integration, following Comet browser's user agency model to ensure legal compliance while providing sophisticated automation capabilities.

## Automation Architecture Philosophy

### User Agency Compliance (Comet-Inspired)
- **User-Controlled Sessions**: All automation uses user's authenticated sessions
- **Transparent Operations**: User can see all browser automation in real-time
- **Instant Override**: User can stop any automation with one click
- **No Credential Storage**: Platform never sees or stores supplier passwords
- **Respectful Automation**: Rate limiting and robots.txt compliance

## Playwright Integration Framework

### Core Automation Engine

```javascript
// Core Supplier Automation Framework
class SupplierAutomationEngine {
    constructor(browserContext) {
        this.browserContext = browserContext;
        this.suppliers = new Map();
        this.currentTask = null;
        this.userOverride = false;
    }
    
    async initializeSuppliers() {
        // Initialize supplier-specific automation handlers
        this.suppliers.set('lowes.com', new LowesProAutomation(this.browserContext));
        this.suppliers.set('grainger.com', new GraingerAutomation(this.browserContext));
        this.suppliers.set('hdsupply.com', new HDSupplyAutomation(this.browserContext));
        this.suppliers.set('ferguson.com', new FergusonAutomation(this.browserContext));
    }
    
    async executeSearchTask(task) {
        this.currentTask = task;
        this.userOverride = false;
        
        const { suppliers, query, quantity, urgency } = task;
        const results = [];
        
        for (const supplierDomain of suppliers) {
            if (this.userOverride) {
                break; // User stopped automation
            }
            
            try {
                // Update user interface with current supplier
                this.notifyUser('automation-status', {
                    message: `Searching ${supplierDomain}...`,
                    supplier: supplierDomain,
                    progress: results.length / suppliers.length
                });
                
                // Get supplier automation handler
                const supplier = this.suppliers.get(supplierDomain);
                if (!supplier) {
                    throw new Error(`Supplier ${supplierDomain} not supported`);
                }
                
                // Check if user is logged in
                const loginStatus = await this.checkUserLogin(supplier);
                if (!loginStatus.isLoggedIn) {
                    await this.promptUserLogin(supplier);
                    continue;
                }
                
                // Execute search with timeout protection
                const supplierResults = await Promise.race([
                    supplier.searchProducts(query, quantity, urgency),
                    new Promise((_, reject) => 
                        setTimeout(() => reject(new Error('Timeout')), 30000)
                    )
                ]);
                
                results.push(...supplierResults);
                
            } catch (error) {
                console.error(`Search failed for ${supplierDomain}:`, error);
                
                // Graceful error handling
                results.push({
                    supplier: supplierDomain,
                    error: error.message,
                    success: false
                });
            }
        }
        
        this.currentTask = null;
        return results;
    }
    
    async checkUserLogin(supplier) {
        """Check if user is logged into supplier without accessing credentials"""
        try {
            const page = await this.browserContext.newPage();
            
            // Navigate to supplier's account page
            await page.goto(supplier.accountUrl, { waitUntil: 'networkidle' });
            
            // Check for login indicators
            const isLoggedIn = await supplier.detectLoginStatus(page);
            
            await page.close();
            
            return {
                isLoggedIn: isLoggedIn,
                supplier: supplier.domain,
                lastChecked: new Date().toISOString()
            };
            
        } catch (error) {
            return {
                isLoggedIn: false,
                error: error.message,
                supplier: supplier.domain
            };
        }
    }
    
    stopAutomation() {
        this.userOverride = true;
        
        // Close any active pages
        if (this.currentTask) {
            this.notifyUser('automation-stopped', {
                message: 'Automation stopped by user',
                taskId: this.currentTask.id
            });
        }
    }
}
```

### Supplier-Specific Implementations

#### Lowe's Pro Automation
```javascript
class LowesProAutomation {
    constructor(browserContext) {
        this.browserContext = browserContext;
        this.domain = 'lowes.com';
        this.baseUrl = 'https://www.lowes.com';
        this.accountUrl = 'https://www.lowes.com/mylowes/profile';
    }
    
    async detectLoginStatus(page) {
        try {
            // Look for logged-in user indicators
            const accountMenu = await page.$('[data-testid="account-menu"]');
            
            if (accountMenu) {
                const menuText = await accountMenu.textContent();
                // If we see "Sign In", user is not logged in
                return !menuText.toLowerCase().includes('sign in');
            }
            
            // Alternative check: Look for Pro account indicators
            const proIndicator = await page.$('[data-testid="pro-account"]');
            return !!proIndicator;
            
        } catch (error) {
            console.error('Login detection failed:', error);
            return false;
        }
    }
    
    async searchProducts(query, quantity = 1, urgency = 'standard') {
        const page = await this.browserContext.newPage();
        
        try {
            // Set user-agent to identify our automation respectfully
            await page.setExtraHTTPHeaders({
                'User-Agent': await this.getUserAgent()
            });
            
            // Navigate to search with encoded query
            const searchUrl = `${this.baseUrl}/search?searchTerm=${encodeURIComponent(query)}`;
            await page.goto(searchUrl, { waitUntil: 'networkidle' });
            
            // Wait for search results to load
            await page.waitForSelector('[data-testid="search-results"]', { timeout: 15000 });
            
            // Extract product information
            const products = await page.evaluate((searchQuery) => {
                const productCards = document.querySelectorAll('[data-testid="product-card"]');
                const results = [];
                
                productCards.forEach((card, index) => {
                    if (index >= 20) return; // Limit results to prevent overload
                    
                    try {
                        const titleElement = card.querySelector('[data-testid="product-title"] a');
                        const priceElement = card.querySelector('[data-testid="product-price"]');
                        const imageElement = card.querySelector('[data-testid="product-image"] img');
                        const modelElement = card.querySelector('[data-testid="model-number"]');
                        const availabilityElement = card.querySelector('[data-testid="availability"]');
                        const ratingElement = card.querySelector('[data-testid="rating"]');
                        
                        if (titleElement && priceElement) {
                            // Extract price and clean it
                            const priceText = priceElement.textContent.trim();
                            const priceMatch = priceText.match(/\\$([\\d,]+\\.\\d{2})/);
                            
                            results.push({
                                title: titleElement.textContent.trim(),
                                price: priceMatch ? parseFloat(priceMatch[1].replace(',', '')) : null,
                                priceDisplay: priceText,
                                url: titleElement.href,
                                image: imageElement?.src || '',
                                model: modelElement?.textContent.trim() || '',
                                availability: availabilityElement?.textContent.trim() || 'Check availability',
                                rating: ratingElement?.getAttribute('aria-label') || '',
                                supplier: 'Lowe\\'s Pro',
                                supplierDomain: 'lowes.com',
                                extractedAt: new Date().toISOString()
                            });
                        }
                    } catch (error) {
                        console.error('Error extracting product data:', error);
                    }
                });
                
                return results;
            }, query);
            
            // Add Pro pricing check if available
            await this.checkProPricing(page, products);
            
            return products;
            
        } catch (error) {
            console.error('Lowe\\'s search failed:', error);
            throw new Error(`Lowe's Pro search failed: ${error.message}`);
        } finally {
            await page.close();
        }
    }
    
    async checkProPricing(page, products) {
        """Check for Pro-specific pricing if user has Pro account"""
        try {
            // Look for Pro pricing indicators
            const proPriceElements = await page.$$('[data-testid="pro-price"]');
            
            if (proPriceElements.length > 0) {
                // Update products with Pro pricing
                for (let i = 0; i < Math.min(products.length, proPriceElements.length); i++) {
                    const proPrice = await proPriceElements[i].textContent();
                    const proPriceMatch = proPrice.match(/\\$([\\d,]+\\.\\d{2})/);
                    
                    if (proPriceMatch) {
                        products[i].proPrice = parseFloat(proPriceMatch[1].replace(',', ''));
                        products[i].proPriceDisplay = proPrice.trim();
                        products[i].proDiscount = products[i].price - products[i].proPrice;
                    }
                }
            }
        } catch (error) {
            console.error('Pro pricing check failed:', error);
            // Non-critical error, continue without Pro pricing
        }
    }
    
    async getUserAgent() {
        return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 (PropertyProcurementAgent/1.0)';
    }
}
```

#### Grainger Automation
```javascript
class GraingerAutomation {
    constructor(browserContext) {
        this.browserContext = browserContext;
        this.domain = 'grainger.com';
        this.baseUrl = 'https://www.grainger.com';
        this.accountUrl = 'https://www.grainger.com/account/profile';
    }
    
    async detectLoginStatus(page) {
        try {
            // Navigate to account page
            await page.goto(this.accountUrl, { waitUntil: 'networkidle' });
            
            // Check if we're redirected to login page
            const currentUrl = page.url();
            if (currentUrl.includes('/login')) {
                return false;
            }
            
            // Look for account-specific elements
            const accountHeader = await page.$('[data-testid="account-header"]');
            const userMenu = await page.$('[data-testid="user-menu"]');
            
            return !!(accountHeader || userMenu);
            
        } catch (error) {
            console.error('Grainger login detection failed:', error);
            return false;
        }
    }
    
    async searchProducts(query, quantity = 1, urgency = 'standard') {
        const page = await this.browserContext.newPage();
        
        try {
            // Navigate to search
            await page.goto(`${this.baseUrl}/search?searchQuery=${encodeURIComponent(query)}`);
            
            // Wait for results with timeout protection
            await page.waitForSelector('[data-testid="search-results"], [data-testid="product-grid"]', { 
                timeout: 15000 
            });
            
            // Extract product information
            const products = await page.evaluate(() => {
                const productCards = document.querySelectorAll('[data-testid="product-item"], .product-card');
                const results = [];
                
                productCards.forEach((card, index) => {
                    if (index >= 20) return;
                    
                    try {
                        const titleElement = card.querySelector('[data-testid="product-title"], .product-title a');
                        const priceElement = card.querySelector('[data-testid="price"], .price');
                        const imageElement = card.querySelector('img');
                        const modelElement = card.querySelector('[data-testid="model"], .model-number');
                        const availabilityElement = card.querySelector('[data-testid="availability"], .availability');
                        
                        if (titleElement && priceElement) {
                            const priceText = priceElement.textContent.trim();
                            const priceMatch = priceText.match(/\\$([\\d,]+\\.\\d{2})/);
                            
                            results.push({
                                title: titleElement.textContent.trim(),
                                price: priceMatch ? parseFloat(priceMatch[1].replace(',', '')) : null,
                                priceDisplay: priceText,
                                url: titleElement.href || card.querySelector('a')?.href,
                                image: imageElement?.src || '',
                                model: modelElement?.textContent.trim() || '',
                                availability: availabilityElement?.textContent.trim() || 'In Stock',
                                supplier: 'Grainger',
                                supplierDomain: 'grainger.com',
                                extractedAt: new Date().toISOString()
                            });
                        }
                    } catch (error) {
                        console.error('Error extracting Grainger product:', error);
                    }
                });
                
                return results;
            });
            
            // Check for bulk pricing if quantity is large
            if (quantity >= 10) {
                await this.checkBulkPricing(page, products, quantity);
            }
            
            return products;
            
        } catch (error) {
            console.error('Grainger search failed:', error);
            throw new Error(`Grainger search failed: ${error.message}`);
        } finally {
            await page.close();
        }
    }
    
    async checkBulkPricing(page, products, quantity) {
        """Check for bulk pricing tiers"""
        try {
            // Look for quantity pricing tables
            const bulkPricingElements = await page.$$('[data-testid="bulk-pricing"], .quantity-pricing');
            
            // This would need more sophisticated logic based on Grainger's actual DOM structure
            // Implementation would extract quantity breaks and pricing tiers
            
        } catch (error) {
            console.error('Bulk pricing check failed:', error);
        }
    }
}
```

### Error Handling & Recovery

```javascript
class AutomationErrorHandler {
    constructor() {
        this.retryAttempts = 3;
        this.retryDelay = 2000;
    }
    
    async handleSupplierError(error, supplier, task) {
        """Intelligent error handling with user communication"""
        
        if (error.name === 'TimeoutError') {
            return {
                error: 'timeout',
                message: `${supplier} website is responding slowly. This might be due to high traffic.`,
                action: 'retry',
                userMessage: `I'm having trouble reaching ${supplier}. Would you like me to try again or skip this supplier?`
            };
        }
        
        if (error.message.includes('login') || error.message.includes('authentication')) {
            return {
                error: 'authentication',
                message: `Authentication required for ${supplier}`,
                action: 'login_required',
                userMessage: `Please log into your ${supplier} account to continue automation.`
            };
        }
        
        if (error.message.includes('blocked') || error.message.includes('captcha')) {
            return {
                error: 'access_blocked',
                message: `${supplier} has blocked automated access`,
                action: 'manual_required',
                userMessage: `${supplier} requires manual verification. I'll skip this supplier for now.`
            };
        }
        
        // Generic error handling
        return {
            error: 'unknown',
            message: error.message,
            action: 'skip',
            userMessage: `I encountered an issue with ${supplier}. Continuing with other suppliers.`
        };
    }
}
```

### Compliance & Legal Framework

```javascript
class ComplianceManager {
    constructor() {
        this.rateLimits = new Map();
        this.robotsCache = new Map();
    }
    
    async checkRobotsTxt(domain) {
        """Respect robots.txt for ethical automation"""
        if (this.robotsCache.has(domain)) {
            return this.robotsCache.get(domain);
        }
        
        try {
            const response = await fetch(`https://${domain}/robots.txt`);
            const robotsText = await response.text();
            
            // Parse robots.txt and check for our user agent
            const rules = this.parseRobotsTxt(robotsText);
            const allowed = this.isPathAllowed(rules, '/search');
            
            this.robotsCache.set(domain, { allowed, rules });
            
            // Cache expires after 1 hour
            setTimeout(() => this.robotsCache.delete(domain), 3600000);
            
            return { allowed, rules };
            
        } catch (error) {
            // If robots.txt is not accessible, assume allowed but be respectful
            return { allowed: true, rules: [] };
        }
    }
    
    async enforceRateLimit(domain) {
        """Enforce respectful rate limiting"""
        const now = Date.now();
        const limits = this.rateLimits.get(domain) || { requests: [], limit: 10 };
        
        // Remove requests older than 1 minute
        limits.requests = limits.requests.filter(time => now - time < 60000);
        
        if (limits.requests.length >= limits.limit) {
            const oldestRequest = Math.min(...limits.requests);
            const waitTime = 60000 - (now - oldestRequest);
            
            await new Promise(resolve => setTimeout(resolve, waitTime));
        }
        
        limits.requests.push(now);
        this.rateLimits.set(domain, limits);
    }
    
    generateUserAgent() {
        """Generate transparent user agent that identifies our automation"""
        return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 (PropertyProcurementAgent/1.0 +https://propertymanagement.com/automation-policy)';
    }
}
```

### Performance Optimization

```javascript
class PerformanceOptimizer {
    constructor() {
        this.pagePool = new Map(); // Reuse pages for better performance
        this.cacheManager = new CacheManager();
    }
    
    async optimizePageForAutomation(page) {
        """Optimize page for faster automation"""
        
        // Block unnecessary resources
        await page.setRequestInterception(true);
        
        page.on('request', (request) => {
            const resourceType = request.resourceType();
            
            if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
                request.abort(); // Skip non-essential resources
            } else {
                request.continue();
            }
        });
        
        // Set reasonable viewport
        await page.setViewport({ width: 1366, height: 768 });
        
        // Disable animations
        await page.addStyleTag({
            content: `
                *, *::before, *::after {
                    animation-duration: 0.01ms !important;
                    animation-delay: -0.01ms !important;
                    transition-duration: 0.01ms !important;
                    transition-delay: -0.01ms !important;
                }
            `
        });
    }
    
    async cacheSearchResults(query, supplier, results) {
        """Cache results to reduce repeated searches"""
        const cacheKey = `${supplier}:${query}`;
        await this.cacheManager.set(cacheKey, results, 300); // 5 minute cache
    }
    
    async getCachedResults(query, supplier) {
        const cacheKey = `${supplier}:${query}`;
        return await this.cacheManager.get(cacheKey);
    }
}
```

This Playwright integration provides robust, compliant, and efficient automation for supplier websites while maintaining the user agency model that keeps the platform legally compliant and transparent to users.