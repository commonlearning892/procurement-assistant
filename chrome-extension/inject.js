// Inject script for Procurement Automation Agent
// This script is dynamically injected for automation tasks

class AutomationInjector {
  constructor() {
    this.isInjecting = false;
    this.currentTasks = [];
    this.init();
  }

  init() {
    console.log('Procurement Agent: Injector initialized');
    this.setupMessageHandlers();
    this.injectAutomationStyles();
  }

  setupMessageHandlers() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Injector received message:', message);
      
      switch (message.type) {
        case 'START_AUTOMATION':
          this.startAutomation(message.config);
          break;
          
        case 'STOP_AUTOMATION':
          this.stopAutomation();
          break;
          
        case 'EXECUTE_TASK':
          this.executeTask(message.task);
          break;
          
        case 'GET_PAGE_STATE':
          this.getPageState();
          break;
      }
    });
  }

  async startAutomation(config) {
    if (this.isInjecting) {
      console.log('Procurement Agent: Automation already running');
      return;
    }

    console.log('Procurement Agent: Starting automation', config);
    this.isInjecting = true;
    
    try {
      // Wait for page to be ready
      await this.waitForPageReady();
      
      // Execute automation tasks based on type
      switch (config.type) {
        case 'login':
          await this.automatedLogin(config);
          break;
        case 'search':
          await this.automatedSearch(config);
          break;
        case 'product_extraction':
          await this.extractProductData(config);
          break;
        case 'cart_operations':
          await this.automateCartOperations(config);
          break;
        default:
          throw new Error(`Unknown automation type: ${config.type}`);
      }
      
      this.logAction('AUTOMATION_COMPLETE', config);
      
    } catch (error) {
      console.error('Procurement Agent: Automation failed:', error);
      this.logAction('AUTOMATION_FAILED', { error: error.message, config });
    } finally {
      this.isInjecting = false;
    }
  }

  stopAutomation() {
    console.log('Procurement Agent: Stopping automation');
    this.isInjecting = false;
    this.currentTasks = [];
    this.removeAutomationOverlay();
  }

  async automatedLogin(config) {
    const { credentials, selectors } = config;
    
    console.log('Procurement Agent: Starting automated login');
    
    // Create overlay to show automation is running
    this.createAutomationOverlay('Logging in...');
    
    try {
      // Find login form elements
      const usernameField = this.findElement(selectors?.username || this.getDefaultUsernameSelector());
      const passwordField = this.findElement(selectors?.password || this.getDefaultPasswordSelector());
      const submitButton = this.findElement(selectors?.submit || this.getDefaultSubmitSelector());
      
      if (!usernameField || !passwordField || !submitButton) {
        throw new Error('Login form elements not found');
      }
      
      // Clear and fill username
      await this.clearAndInput(usernameField, credentials.username);
      await this.delay(500);
      
      // Clear and fill password
      await this.clearAndInput(passwordField, credentials.password);
      await this.delay(500);
      
      // Submit form
      this.clickElement(submitButton);
      
      // Wait for login to complete
      await this.waitForLoginSuccess();
      
      this.removeAutomationOverlay();
      this.logAction('LOGIN_SUCCESS', { credentials: { username: credentials.username } });
      
    } catch (error) {
      this.removeAutomationOverlay();
      throw error;
    }
  }

  async automatedSearch(config) {
    const { searchTerms, selectors } = config;
    
    console.log('Procurement Agent: Starting automated search:', searchTerms);
    
    this.createAutomationOverlay('Searching...');
    
    try {
      // Find search elements
      const searchInput = this.findElement(selectors?.input || this.getDefaultSearchInputSelector());
      const searchButton = this.findElement(selectors?.button || this.getDefaultSearchButtonSelector());
      
      if (!searchInput) {
        throw new Error('Search input field not found');
      }
      
      // Enter search terms
      await this.clearAndInput(searchInput, searchTerms);
      await this.delay(500);
      
      // Click search or press Enter
      if (searchButton) {
        this.clickElement(searchButton);
      } else {
        this.pressEnter(searchInput);
      }
      
      // Wait for results
      await this.delay(2000);
      
      this.removeAutomationOverlay();
      this.logAction('SEARCH_SUCCESS', { searchTerms });
      
    } catch (error) {
      this.removeAutomationOverlay();
      throw error;
    }
  }

  async extractProductData(config) {
    const { selectors, extractionType } = config;
    
    console.log('Procurement Agent: Extracting product data');
    
    this.createAutomationOverlay('Extracting data...');
    
    try {
      let extractedData = {};
      
      switch (extractionType) {
        case 'product_list':
          extractedData = this.extractProductList();
          break;
        case 'pricing':
          extractedData = this.extractPricing();
          break;
        case 'availability':
          extractedData = this.extractAvailability();
          break;
        case 'full_catalog':
          extractedData = this.extractFullCatalog();
          break;
        default:
          extractedData = this.extractDefault();
      }
      
      // Send extracted data back
      chrome.runtime.sendMessage({
        type: 'DATA_EXTRACTED',
        data: extractedData,
        url: window.location.href,
        timestamp: new Date().toISOString()
      });
      
      this.removeAutomationOverlay();
      this.logAction('DATA_EXTRACTION_SUCCESS', { 
        type: extractionType, 
        itemsFound: Object.keys(extractedData).length 
      });
      
    } catch (error) {
      this.removeAutomationOverlay();
      throw error;
    }
  }

  async automateCartOperations(config) {
    const { operations } = config;
    
    console.log('Procurement Agent: Performing cart operations');
    
    this.createAutomationOverlay('Processing cart...');
    
    try {
      for (const operation of operations) {
        switch (operation.type) {
          case 'add_to_cart':
            await this.addToCart(operation);
            break;
          case 'update_quantity':
            await this.updateQuantity(operation);
            break;
          case 'checkout':
            await this.proceedToCheckout(operation);
            break;
        }
        
        await this.delay(1000); // Wait between operations
      }
      
      this.removeAutomationOverlay();
      this.logAction('CART_OPERATIONS_SUCCESS', { operationsCount: operations.length });
      
    } catch (error) {
      this.removeAutomationOverlay();
      throw error;
    }
  }

  // Extraction methods
  extractProductList() {
    const products = [];
    
    const productSelectors = [
      '.product-item', '.product-card', '.item-card',
      '.search-result', '.result-item', '[data-testid*="product"]',
      '.item', '.product'
    ];
    
    for (const selector of productSelectors) {
      const elements = document.querySelectorAll(selector);
      
      for (const element of elements) {
        const name = this.extractText(element, [
          '.product-name', '.item-name', 'h1', 'h2', 'h3', 'h4',
          '[data-testid*="name"]', '.title', '.description'
        ]);
        
        const price = this.extractText(element, [
          '.price', '.product-price', '.cost', '.amount',
          '[data-testid*="price"]', '[class*="price"]'
        ]);
        
        if (name) {
          products.push({
            name: name.trim(),
            price: price ? price.trim() : 'N/A',
            url: element.closest('a')?.href || window.location.href
          });
        }
      }
      
      if (products.length > 0) break; // Use first selector that finds products
    }
    
    return { products, totalFound: products.length };
  }

  extractPricing() {
    const prices = [];
    
    const priceSelectors = [
      '.price', '.product-price', '.cost', '.amount',
      '[data-testid*="price"]', '[class*="price"]',
      '$', 'USD', '.dollar-amount'
    ];
    
    const allElements = document.querySelectorAll('*');
    
    for (const element of allElements) {
      const text = element.textContent?.trim();
      if (text && this.isPrice(text)) {
        prices.push({
          value: text,
          element: element.tagName,
          context: this.getElementContext(element)
        });
      }
    }
    
    return { prices, totalFound: prices.length };
  }

  extractAvailability() {
    const availability = [];
    
    const availabilitySelectors = [
      '.availability', '.stock-status', '[class*="availability"]',
      '[class*="stock"]', '[data-testid*="stock"]',
      '.in-stock', '.out-of-stock', '.limited'
    ];
    
    for (const selector of availabilitySelectors) {
      const elements = document.querySelectorAll(selector);
      
      for (const element of elements) {
        const status = element.textContent?.trim();
        if (status) {
          availability.push({
            status: status,
            element: element.tagName,
            className: element.className
          });
        }
      }
      
      if (availability.length > 0) break;
    }
    
    return { availability, totalFound: availability.length };
  }

  extractFullCatalog() {
    return {
      products: this.extractProductList(),
      pricing: this.extractPricing(),
      availability: this.extractAvailability(),
      metadata: {
        url: window.location.href,
        title: document.title,
        timestamp: new Date().toISOString()
      }
    };
  }

  extractDefault() {
    return {
      pageTitle: document.title,
      url: window.location.href,
      forms: this.extractForms(),
      links: this.extractLinks(),
      images: this.extractImages(),
      timestamp: new Date().toISOString()
    };
  }

  // Utility methods
  findElement(selectors) {
    if (typeof selectors === 'string') {
      selectors = [selectors];
    }
    
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (element) return element;
    }
    
    return null;
  }

  async clearAndInput(element, text) {
    element.focus();
    element.select();
    
    // Clear existing content
    element.value = '';
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    
    await this.delay(100);
    
    // Enter new text
    element.value = text;
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.dispatchEvent(new KeyboardEvent('keyup', { key: text[text.length - 1], bubbles: true }));
  }

  clickElement(element) {
    element.click();
    element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
    element.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }

  pressEnter(element) {
    element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    element.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }));
  }

  extractText(element, selectors) {
    for (const selector of selectors) {
      const child = element.querySelector(selector);
      if (child) {
        const text = child.textContent?.trim();
        if (text) return text;
      }
    }
    
    return element.textContent?.trim() || '';
  }

  isPrice(text) {
    const priceRegex = /\$\d+(\.\d{2})?|\d+\.\d{2}\s*USD|\d+(\.\d{2})?\s*dollars?/i;
    return priceRegex.test(text);
  }

  getElementContext(element) {
    const parent = element.parentElement;
    if (!parent) return '';
    
    const siblings = Array.from(parent.children);
    const index = siblings.indexOf(element);
    
    return `Element ${index + 1} of ${siblings.length} in ${parent.tagName.toLowerCase()}`;
  }

  extractForms() {
    const forms = Array.from(document.querySelectorAll('form')).map(form => ({
      action: form.action,
      method: form.method,
      inputs: Array.from(form.querySelectorAll('input')).map(input => ({
        name: input.name,
        type: input.type,
        required: input.required
      }))
    }));
    
    return forms;
  }

  extractLinks() {
    const links = Array.from(document.querySelectorAll('a')).map(link => ({
      href: link.href,
      text: link.textContent?.trim(),
      title: link.title
    })).slice(0, 50); // Limit to first 50 links
    
    return links;
  }

  extractImages() {
    const images = Array.from(document.querySelectorAll('img')).map(img => ({
      src: img.src,
      alt: img.alt,
      title: img.title
    })).slice(0, 20); // Limit to first 20 images
    
    return images;
  }

  // Page state methods
  async waitForPageReady() {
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

  async waitForLoginSuccess() {
    const startUrl = window.location.href;
    let attempts = 0;
    const maxAttempts = 50;
    
    return new Promise((resolve, reject) => {
      const check = () => {
        attempts++;
        
        // Check for success indicators
        const successIndicators = [
          'dashboard', 'welcome', 'account', 'profile',
          'logout', 'sign out', 'my account'
        ];
        
        const hasSuccessIndicator = successIndicators.some(indicator => 
          document.body.textContent.toLowerCase().includes(indicator) ||
          window.location.href !== startUrl
        );
        
        if (hasSuccessIndicator) {
          resolve();
          return;
        }
        
        // Check for error indicators
        const errorIndicators = [
          'error', 'invalid', 'incorrect', 'failed',
          'try again', 'login failed'
        ];
        
        const hasError = errorIndicators.some(indicator => 
          document.body.textContent.toLowerCase().includes(indicator)
        );
        
        if (hasError) {
          reject(new Error('Login failed'));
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

  // UI methods
  createAutomationOverlay(message) {
    const overlay = document.createElement('div');
    overlay.id = 'automation-overlay';
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(33, 150, 243, 0.9);
      color: white;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 999999;
      font-family: Arial, sans-serif;
      font-size: 18px;
    `;
    
    overlay.innerHTML = `
      <div style="text-align: center;">
        <div style="width: 40px; height: 40px; border: 4px solid rgba(255,255,255,0.3); border-top: 4px solid white; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px;"></div>
        <div>${message}</div>
      </div>
      <style>
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      </style>
    `;
    
    document.body.appendChild(overlay);
  }

  removeAutomationOverlay() {
    const overlay = document.getElementById('automation-overlay');
    if (overlay) {
      overlay.remove();
    }
  }

  injectAutomationStyles() {
    const style = document.createElement('style');
    style.textContent = `
      .automation-highlight {
        outline: 3px solid #2196F3 !important;
        outline-offset: 2px !important;
        background-color: rgba(33, 150, 243, 0.1) !important;
      }
      
      .automation-success {
        animation: success-pulse 0.5s ease-in-out;
      }
      
      @keyframes success-pulse {
        0% { background-color: rgba(76, 175, 80, 0.3); }
        100% { background-color: transparent; }
      }
      
      .automation-error {
        animation: error-shake 0.5s ease-in-out;
      }
      
      @keyframes error-shake {
        0%, 100% { transform: translateX(0); }
        25% { transform: translateX(-5px); }
        75% { transform: translateX(5px); }
      }
    `;
    
    document.head.appendChild(style);
  }

  // Default selectors for different sites
  getDefaultUsernameSelector() {
    if (window.location.hostname.includes('hdsupply.com')) {
      return 'input[name="username"], input[type="text"], #username';
    } else if (window.location.hostname.includes('grainger.com')) {
      return 'input[name="userName"], input[type="text"], #userName';
    } else if (window.location.hostname.includes('lowes.com')) {
      return 'input[name="username"], input[type="email"], #username';
    }
    return 'input[type="text"], input[type="email"]';
  }

  getDefaultPasswordSelector() {
    return 'input[type="password"], input[name="password"], #password';
  }

  getDefaultSubmitSelector() {
    return 'button[type="submit"], .login-btn, #loginButton, #signinButton';
  }

  getDefaultSearchInputSelector() {
    return 'input[type="search"], input[placeholder*="search" i], .search-input, #search-input';
  }

  getDefaultSearchButtonSelector() {
    return 'button[type="submit"], .search-btn, #search-btn, #searchButton';
  }

  // Task execution
  async executeTask(task) {
    console.log('Procurement Agent: Executing task:', task);
    
    try {
      switch (task.type) {
        case 'click':
          const element = this.findElement(task.selector);
          if (element) {
            this.clickElement(element);
            this.logAction('CLICK_SUCCESS', { selector: task.selector });
          } else {
            throw new Error(`Element not found: ${task.selector}`);
          }
          break;
          
        case 'input':
          const inputElement = this.findElement(task.selector);
          if (inputElement) {
            await this.clearAndInput(inputElement, task.value);
            this.logAction('INPUT_SUCCESS', { selector: task.selector, value: task.value });
          } else {
            throw new Error(`Element not found: ${task.selector}`);
          }
          break;
          
        case 'wait':
          await this.delay(task.duration || 1000);
          this.logAction('WAIT_COMPLETE', { duration: task.duration });
          break;
          
        default:
          throw new Error(`Unknown task type: ${task.type}`);
      }
    } catch (error) {
      console.error('Procurement Agent: Task execution failed:', error);
      this.logAction('TASK_FAILED', { task, error: error.message });
      throw error;
    }
  }

  getPageState() {
    return {
      url: window.location.href,
      title: document.title,
      readyState: document.readyState,
      forms: this.extractForms(),
      links: this.extractLinks().length,
      images: this.extractImages().length,
      timestamp: new Date().toISOString()
    };
  }

  logAction(action, data = {}) {
    chrome.runtime.sendMessage({
      type: 'LOG_ACTION',
      data: {
        action,
        url: window.location.href,
        timestamp: new Date().toISOString(),
        ...data
      }
    });
  }

  async delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize injector
const automationInjector = new AutomationInjector();