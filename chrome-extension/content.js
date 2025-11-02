// Content script for Procurement Automation Agent
class WebsiteAutomation {
  constructor() {
    this.isActive = false;
    this.selectors = {
      hdsupply: {
        login: {
          username: '#username, input[name="username"], input[type="text"]',
          password: '#password, input[name="password"], input[type="password"]',
          submit: '#loginBtn, button[type="submit"], .login-btn'
        },
        search: {
          searchInput: '#search-input, .search-input, input[placeholder*="search" i]',
          searchButton: '#search-btn, .search-btn, button:contains("Search")'
        },
        product: {
          addToCart: '.add-to-cart, .btn-add-to-cart, button:contains("Add to Cart")',
          quantity: '.quantity-input, input[type="number"], input[name="quantity"]'
        }
      },
      grainger: {
        login: {
          username: '#userName, input[name="userName"], input[type="text"]',
          password: '#password, input[name="password"], input[type="password"]',
          submit: '#loginButton, .login-btn, button[type="submit"]'
        },
        search: {
          searchInput: '#searchTerm, .search-input, input[placeholder*="search" i]',
          searchButton: '#searchButton, .search-btn'
        },
        product: {
          addToCart: '.add-to-cart, .btn-add-to-cart, button:contains("Add to Cart")',
          quantity: '.quantity, input[type="number"]'
        }
      },
      lowes: {
        login: {
          username: '#username, input[name="username"], input[type="email"]',
          password: '#password, input[name="password"], input[type="password"]',
          submit: '#signinButton, .btn-primary, button[type="submit"]'
        },
        search: {
          searchInput: '#global-search-input, .search-input, input[placeholder*="search" i]',
          searchButton: '#search-button, .search-btn'
        },
        product: {
          addToCart: '.add-to-cart, .btn-add-to-cart, button:contains("Add to Cart")',
          quantity: '.quantity-selector input, input[type="number"]'
        }
      }
    };
    
    this.init();
  }

  init() {
    console.log('Procurement Agent: Content script loaded on', window.location.hostname);
    this.setupMessageHandlers();
    this.detectWebsite();
  }

  detectWebsite() {
    const hostname = window.location.hostname;
    if (hostname.includes('hdsupply.com')) {
      this.currentSite = 'hdsupply';
    } else if (hostname.includes('grainger.com')) {
      this.currentSite = 'grainger';
    } else if (hostname.includes('lowes.com')) {
      this.currentSite = 'lowes';
    } else {
      this.currentSite = 'unknown';
    }
    console.log('Procurement Agent: Detected website:', this.currentSite);
  }

  setupMessageHandlers() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Content script received message:', message);
      
      switch (message.type) {
        case 'AUTOMATE_LOGIN':
          this.automateLogin(message.credentials);
          break;
          
        case 'EXTRACT_DATA':
          this.extractData(message.selectors);
          break;
          
        case 'PERFORM_SEARCH':
          this.performSearch(message.searchTerms);
          break;
          
        case 'TOGGLE_AUTOMATION':
          this.isActive = message.active;
          sendResponse({ active: this.isActive });
          break;
      }
    });
  }

  async automateLogin(credentials) {
    if (!credentials || !this.isActive) {
      console.log('Procurement Agent: Cannot login - no credentials or automation inactive');
      return;
    }

    console.log('Procurement Agent: Starting login automation');
    
    try {
      // Wait for page to be fully loaded
      await this.waitForPageLoad();
      
      const siteSelectors = this.selectors[this.currentSite]?.login;
      if (!siteSelectors) {
        throw new Error(`No selectors found for site: ${this.currentSite}`);
      }

      // Clear any existing values
      const usernameField = document.querySelector(siteSelectors.username);
      const passwordField = document.querySelector(siteSelectors.password);
      
      if (!usernameField || !passwordField) {
        throw new Error('Login fields not found');
      }

      // Enter credentials
      await this.clearAndEnterText(usernameField, credentials.username);
      await this.delay(500);
      
      await this.clearAndEnterText(passwordField, credentials.password);
      await this.delay(500);
      
      // Submit login form
      const submitButton = document.querySelector(siteSelectors.submit);
      if (submitButton) {
        submitButton.click();
        console.log('Procurement Agent: Login form submitted');
        
        // Wait for login to complete
        await this.waitForLoginComplete();
        
        this.logAction('LOGIN_AUTOMATION_COMPLETE', {
          site: this.currentSite,
          success: true
        });
      } else {
        throw new Error('Submit button not found');
      }

    } catch (error) {
      console.error('Procurement Agent: Login automation failed:', error);
      this.logAction('LOGIN_AUTOMATION_FAILED', {
        site: this.currentSite,
        error: error.message
      });
    }
  }

  async performSearch(searchTerms) {
    if (!this.isActive) {
      console.log('Procurement Agent: Search automation inactive');
      return;
    }

    console.log('Procurement Agent: Starting search automation', searchTerms);
    
    try {
      const siteSelectors = this.selectors[this.currentSite]?.search;
      if (!siteSelectors) {
        throw new Error(`No search selectors found for site: ${this.currentSite}`);
      }

      const searchInput = document.querySelector(siteSelectors.searchInput);
      const searchButton = document.querySelector(siteSelectors.searchButton);
      
      if (!searchInput) {
        throw new Error('Search input field not found');
      }

      // Enter search terms
      await this.clearAndEnterText(searchInput, searchTerms);
      await this.delay(500);
      
      // Submit search
      if (searchButton) {
        searchButton.click();
      } else {
        // Try pressing Enter
        searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
        searchInput.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
      }
      
      await this.delay(1000);
      
      this.logAction('SEARCH_AUTOMATION_COMPLETE', {
        site: this.currentSite,
        searchTerms,
        success: true
      });

    } catch (error) {
      console.error('Procurement Agent: Search automation failed:', error);
      this.logAction('SEARCH_AUTOMATION_FAILED', {
        site: this.currentSite,
        searchTerms,
        error: error.message
      });
    }
  }

  async extractData(selectors) {
    if (!this.isActive) {
      console.log('Procurement Agent: Data extraction inactive');
      return;
    }

    console.log('Procurement Agent: Extracting data');
    
    try {
      const extractedData = {};
      
      if (selectors && selectors.length) {
        // Extract using provided selectors
        selectors.forEach(selector => {
          try {
            const elements = document.querySelectorAll(selector);
            extractedData[selector] = Array.from(elements).map(el => ({
              text: el.textContent?.trim(),
              value: el.value,
              href: el.href,
              src: el.src
            }));
          } catch (error) {
            console.warn(`Selector ${selector} failed:`, error);
          }
        });
      } else {
        // Extract standard data
        extractedData.products = this.extractProductList();
        extractedData.prices = this.extractPrices();
        extractedData.availability = this.extractAvailability();
      }

      console.log('Procurement Agent: Extracted data:', extractedData);
      
      // Send data back to background script
      chrome.runtime.sendMessage({
        type: 'DATA_EXTRACTED',
        data: extractedData,
        url: window.location.href,
        site: this.currentSite
      });

      this.logAction('DATA_EXTRACTION_COMPLETE', {
        site: this.currentSite,
        url: window.location.href,
        dataPoints: Object.keys(extractedData).length
      });

    } catch (error) {
      console.error('Procurement Agent: Data extraction failed:', error);
      this.logAction('DATA_EXTRACTION_FAILED', {
        site: this.currentSite,
        error: error.message
      });
    }
  }

  extractProductList() {
    const products = [];
    const selectors = [
      '.product-item', '.product-card', '.item-card',
      '.search-result', '.result-item'
    ];
    
    selectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(element => {
        const name = element.querySelector('.product-name, .item-name, h3, h4')?.textContent?.trim();
        const price = element.querySelector('.price, .product-price')?.textContent?.trim();
        if (name) {
          products.push({ name, price });
        }
      });
    });
    
    return products;
  }

  extractPrices() {
    const prices = [];
    const priceSelectors = '.price, .product-price, .cost, [class*="price"]';
    const elements = document.querySelectorAll(priceSelectors);
    
    elements.forEach(element => {
      const priceText = element.textContent?.trim();
      if (priceText && priceText.includes('$')) {
        prices.push(priceText);
      }
    });
    
    return prices;
  }

  extractAvailability() {
    const availability = [];
    const availabilitySelectors = '.availability, .stock-status, [class*="availability"], [class*="stock"]';
    const elements = document.querySelectorAll(availabilitySelectors);
    
    elements.forEach(element => {
      const status = element.textContent?.trim();
      if (status) {
        availability.push(status);
      }
    });
    
    return availability;
  }

  // Utility functions
  async waitForPageLoad() {
    if (document.readyState === 'complete') {
      return;
    }
    
    return new Promise(resolve => {
      const check = () => {
        if (document.readyState === 'complete') {
          resolve();
        } else {
          setTimeout(check, 100);
        }
      };
      check();
    });
  }

  async waitForLoginComplete() {
    // Wait for URL change or success indicators
    const startUrl = window.location.href;
    let attempts = 0;
    const maxAttempts = 50;
    
    return new Promise((resolve, reject) => {
      const check = () => {
        attempts++;
        
        // Check for success indicators
        const successIndicators = [
          '.dashboard', '.welcome', '.account-menu',
          'Welcome', 'Dashboard', 'Account'
        ];
        
        const hasSuccessIndicator = successIndicators.some(indicator => 
          document.querySelector(indicator) || 
          document.body.textContent.includes(indicator)
        );
        
        if (hasSuccessIndicator || window.location.href !== startUrl) {
          resolve();
          return;
        }
        
        // Check for error messages
        const errorIndicators = [
          '.error', '.alert-error', '[class*="error"]'
        ];
        
        const hasError = errorIndicators.some(selector => 
          document.querySelector(selector)
        );
        
        if (hasError) {
          reject(new Error('Login failed - error detected'));
          return;
        }
        
        if (attempts >= maxAttempts) {
          reject(new Error('Login timeout'));
          return;
        }
        
        setTimeout(check, 500);
      };
      
      check();
    });
  }

  async clearAndEnterText(element, text) {
    element.focus();
    element.select();
    element.value = '';
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace' }));
    element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Backspace' }));
    
    await this.delay(100);
    
    element.value = text;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  logAction(action, data) {
    chrome.runtime.sendMessage({
      type: 'LOG_ACTION',
      data: {
        action,
        site: this.currentSite,
        url: window.location.href,
        timestamp: new Date().toISOString(),
        ...data
      }
    });
  }

  sendRealTimeLog(action, data = {}) {
    // Log locally
    this.logAction(action, data);
    
    // Send real-time update to background for WebSocket broadcast
    chrome.runtime.sendMessage({
      type: 'REAL_TIME_LOG',
      updateType: 'automation',
      data: {
        action,
        site: this.currentSite,
        url: window.location.href,
        timestamp: new Date().toISOString(),
        ...data
      }
    }).catch(() => {});
  }

  // New command handlers
  async handleNavigationCommand(command) {
    console.log('Content script: Navigation command', command.action);
    
    this.sendRealTimeLog('NAVIGATION_COMMAND_RECEIVED', {
      action: command.action,
      url: command.data?.url
    });
    
    // Implement navigation logic based on command.data.url
    if (command.data?.url) {
      window.location.href = command.data.url;
    }
  }

  async handleSearchCommand(command) {
    console.log('Content script: Search command', command.action);
    
    this.sendRealTimeLog('SEARCH_COMMAND_RECEIVED', {
      action: command.action,
      query: command.data?.query
    });
    
    // Use existing search functionality
    if (command.data?.query) {
      await this.performSearch(command.data.query);
    }
  }

  async handleExtractionCommand(command) {
    console.log('Content script: Extraction command', command.action);
    
    this.sendRealTimeLog('EXTRACTION_COMMAND_RECEIVED', {
      action: command.action,
      selectors: command.data?.selectors
    });
    
    // Use existing extraction functionality
    if (command.data?.selectors) {
      await this.extractData(command.data.selectors);
    }
  }

  async handleInteractionCommand(command) {
    console.log('Content script: Interaction command', command.action);
    
    this.sendRealTimeLog('INTERACTION_COMMAND_RECEIVED', {
      action: command.action,
      selector: command.data?.selector
    });
    
    const { action, selector, value } = command.data || {};
    
    if (!selector) {
      this.sendRealTimeLog('INTERACTION_COMMAND_FAILED', {
        error: 'No selector provided',
        action
      });
      return;
    }
    
    try {
      const element = document.querySelector(selector);
      if (!element) {
        throw new Error(`Element not found: ${selector}`);
      }
      
      switch (action) {
        case 'click':
          element.click();
          this.sendRealTimeLog('CLICK_SUCCESS', { selector });
          break;
          
        case 'input':
          if (value !== undefined) {
            element.value = value;
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
            this.sendRealTimeLog('INPUT_SUCCESS', { selector, value });
          }
          break;
          
        default:
          this.sendRealTimeLog('INTERACTION_COMMAND_FAILED', {
            error: `Unknown action: ${action}`,
            action
          });
      }
    } catch (error) {
      this.sendRealTimeLog('INTERACTION_COMMAND_FAILED', {
        error: error.message,
        action,
        selector
      });
    }
  }

  async handleAuthenticationCommand(command) {
    console.log('Content script: Authentication command', command.action);
    
    this.sendRealTimeLog('AUTHENTICATION_COMMAND_RECEIVED', {
      action: command.action,
      supplier: this.currentSite
    });
    
    // Use existing login functionality
    if (command.data?.credentials) {
      await this.automateLogin(command.data.credentials);
    }
  }

  handleEmergencyStop(reason) {
    console.log('Content script: Emergency stop', reason);
    
    this.isActive = false;
    this.sendRealTimeLog('EMERGENCY_STOP_RECEIVED', { reason });
    
    // Remove any automation overlays
    this.removeAutomationOverlay();
  }

  handlePlaywrightSearchStarted(sessionId, searchData) {
    console.log('Content script: Playwright search started', sessionId);
    
    this.sendRealTimeLog('PLAYWRIGHT_SEARCH_STARTED', {
      sessionId,
      suppliers: searchData.suppliers,
      query: searchData.query
    });
  }

  handlePlaywrightSearchCompleted(sessionId, results) {
    console.log('Content script: Playwright search completed', sessionId);
    
    this.sendRealTimeLog('PLAYWRIGHT_SEARCH_COMPLETED', {
      sessionId,
      suppliers: results?.length || 0
    });
    
    // Show results to user
    this.displayPlaywrightResults(results);
  }

  displayPlaywrightResults(results) {
    // Create a notification div
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: rgba(76, 175, 80, 0.9);
      color: white;
      padding: 15px 20px;
      border-radius: 8px;
      z-index: 999999;
      font-family: Arial, sans-serif;
      font-size: 14px;
      max-width: 300px;
      box-shadow: 0 4px 6px rgba(0,0,0,0.1);
    `;
    
    const totalProducts = results?.reduce((sum, supplier) => sum + (supplier.products?.length || 0), 0) || 0;
    
    notification.innerHTML = `
      <div style="font-weight: bold; margin-bottom: 8px;">
        ✅ Playwright Search Complete
      </div>
      <div>Found ${totalProducts} products across ${results?.length || 0} suppliers</div>
      <button onclick="this.parentElement.remove()" style="
        margin-top: 10px;
        background: rgba(255,255,255,0.2);
        border: none;
        color: white;
        padding: 5px 10px;
        border-radius: 4px;
        cursor: pointer;
      ">Close</button>
    `;
    
    document.body.appendChild(notification);
    
    // Auto-remove after 10 seconds
    setTimeout(() => {
      if (notification.parentElement) {
        notification.remove();
      }
    }, 10000);
  }

  removeAutomationOverlay() {
    const overlay = document.getElementById('automation-overlay');
    if (overlay) {
      overlay.remove();
    }
  }
}

// Initialize automation
const automation = new WebsiteAutomation();

// Global error handler
window.addEventListener('error', (event) => {
  console.error('Procurement Agent: Global error:', event.error);
  chrome.runtime.sendMessage({
    type: 'LOG_ACTION',
    data: {
      action: 'GLOBAL_ERROR',
      site: automation.currentSite,
      url: window.location.href,
      error: event.error.message,
      timestamp: new Date().toISOString()
    }
  });
});