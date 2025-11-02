import { chromium } from 'playwright';
import { EventEmitter } from 'eventemitter3';
import { logger, logHelper } from './logger.js';
import { supplierConfig, getSupplierByUrl, isLoginPage, getSupplierConfig } from '../config/suppliers.js';

export class BrowserManager extends EventEmitter {
  constructor(websocketService) {
    super();
    this.websocketService = websocketService;
    this.browsers = new Map(); // browserId -> Browser instance
    this.activeSessions = new Map(); // browserId -> session data
    this.isKilled = false;
    this.config = supplierConfig.automation.browserConfig;
  }

  // Start a new browser instance for a supplier
  async startBrowser(supplierId) {
    if (this.isKilled) {
      throw new Error('Service has been killed - cannot start new browsers');
    }

    const browserId = `${supplierId}_${Date.now()}`;
    
    try {
      logHelper.automationEvent('starting_browser', { supplierId, browserId });

      // Launch browser with configuration
      const browser = await chromium.launch({
        ...this.config,
        // Remove headless since we want headed mode
      });

      // Create a new context and page
      const context = await browser.newContext({
        viewport: this.config.viewport,
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
      });

      const page = await context.newPage();

      // Set up page event handlers
      this.setupPageHandlers(page, supplierId, browserId);

      // Store browser instance
      this.browsers.set(browserId, {
        browser,
        context,
        page,
        supplierId,
        createdAt: new Date(),
        status: 'active'
      });

      // Navigate to supplier base URL
      const supplierConfig = getSupplierConfig(supplierId);
      await page.goto(supplierConfig.baseUrl, { 
        waitUntil: 'networkidle',
        timeout: this.config.timeout 
      });

      logHelper.automationEvent('browser_started', { supplierId, browserId, url: page.url() });

      // Notify frontend
      this.websocketService.sendBrowserStatus(browserId, 'started', {
        supplierId,
        url: page.url(),
        title: await page.title()
      });

      return browserId;

    } catch (error) {
      logHelper.error(error, 'Starting browser');
      this.websocketService.sendError(error, { supplierId, action: 'start_browser' });
      throw error;
    }
  }

  // Set up page event handlers for monitoring and automation
  setupPageHandlers(page, supplierId, browserId) {
    // Monitor navigation
    page.on('framenavigated', async (frame) => {
      if (frame === page.mainFrame()) {
        await this.handleNavigation(page, supplierId, browserId);
      }
    });

    // Monitor console messages
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        logHelper.browserAction('console_error', page, {
          text: msg.text(),
          browserId
        });
      }
    });

    // Monitor network requests
    page.on('request', (request) => {
      const url = request.url();
      if (this.shouldMonitorRequest(url)) {
        logHelper.browserAction('network_request', page, {
          url,
          method: request.method(),
          browserId
        });
      }
    });

    // Monitor dialogs (alerts, confirms, etc.)
    page.on('dialog', (dialog) => {
      logHelper.browserAction('dialog', page, {
        type: dialog.type(),
        message: dialog.message(),
        browserId
      });

      // Auto-dismiss dialogs by default
      dialog.accept();
    });
  }

  // Handle navigation events
  async handleNavigation(page, supplierId, browserId) {
    const url = page.url();
    
    try {
      logHelper.browserAction('navigation', page, {
        url,
        browserId,
        supplierId
      });

      // Check if we reached a login page
      if (isLoginPage(url)) {
        await this.handleLoginPage(page, supplierId, browserId);
      }

      // Check if it's a supplier page we should monitor
      const supplier = getSupplierByUrl(url);
      if (supplier && supplier.supplierId !== supplierId) {
        logHelper.browserAction('domain_cross', page, {
          from: supplierId,
          to: supplier.supplierId,
          url,
          browserId
        });
      }

      // Notify frontend of navigation
      this.websocketService.sendBrowserStatus(browserId, 'navigated', {
        supplierId,
        url,
        title: await page.title()
      });

    } catch (error) {
      logHelper.error(error, 'Navigation handling');
    }
  }

  // Handle login page automation
  async handleLoginPage(page, supplierId, browserId) {
    try {
      logHelper.automationEvent('login_page_reached', { supplierId, browserId, url: page.url() });

      const supplierConfig = getSupplierConfig(supplierId);
      
      // Wait for page to settle
      await page.waitForTimeout(supplierConfig.automationConfig.triggerDelay);

      // Inject automation script
      await this.injectAutomationScript(page, supplierId, browserId);

      // Notify frontend
      this.websocketService.sendAutomationLog(supplierId, 'login_page_reached', {
        url: page.url(),
        browserId,
        selectors: supplierConfig.selectors
      });

    } catch (error) {
      logHelper.error(error, 'Login page handling');
      this.websocketService.sendError(error, { supplierId, action: 'handle_login_page' });
    }
  }

  // Inject automation script into the page
  async injectAutomationScript(page, supplierId, browserId) {
    try {
      const supplierConfig = getSupplierConfig(supplierId);
      const scriptPath = `../scripts/${supplierConfig.automationConfig.injectionScript}`;

      // Read automation script
      const script = await import('fs').then(fs => 
        fs.readFileSync(scriptPath, 'utf-8')
      );

      // Inject script into page context
      await page.addScriptTag({
        content: script,
        path: scriptPath
      });

      logHelper.automationEvent('script_injected', { supplierId, browserId, script: supplierConfig.automationConfig.injectionScript });

      this.websocketService.sendAutomationLog(supplierId, 'script_injected', {
        browserId,
        scriptName: supplierConfig.automationConfig.injectionScript
      });

    } catch (error) {
      logHelper.error(error, 'Script injection');
      this.websocketService.sendError(error, { supplierId, action: 'inject_script' });
    }
  }

  // Check if request should be monitored
  shouldMonitorRequest(url) {
    const supplier = getSupplierByUrl(url);
    return supplier !== null;
  }

  // Get all active browser sessions
  getActiveSessions() {
    const sessions = [];
    for (const [browserId, session] of this.browsers.entries()) {
      sessions.push({
        browserId,
        supplierId: session.supplierId,
        status: session.status,
        url: session.page.url(),
        title: session.page.title(),
        createdAt: session.createdAt
      });
    }
    return sessions;
  }

  // Get specific browser session
  getSession(browserId) {
    return this.browsers.get(browserId);
  }

  // Kill all browser instances (emergency stop)
  async killAllBrowsers(reason = 'Emergency stop') {
    if (this.isKilled) {
      logger.warn('Kill switch already activated');
      return;
    }

    this.isKilled = true;
    logHelper.killSwitch('activate', reason);

    const killPromises = [];

    for (const [browserId, session] of this.browsers.entries()) {
      killPromises.push(this.closeBrowser(browserId, reason));
    }

    try {
      await Promise.all(killPromises);
    } catch (error) {
      logHelper.error(error, 'Killing browsers');
    }

    this.browsers.clear();
    this.activeSessions.clear();

    this.emit('all_browsers_killed', { reason });
    this.websocketService.sendKillSwitchNotification('all_browsers_killed', reason);
  }

  // Close specific browser instance
  async closeBrowser(browserId, reason = 'Manual close') {
    const session = this.browsers.get(browserId);
    if (!session) {
      logger.warn(`Browser ${browserId} not found for closing`);
      return;
    }

    try {
      logHelper.automationEvent('closing_browser', { browserId, supplierId: session.supplierId, reason });

      // Update status
      session.status = 'closing';
      this.websocketService.sendBrowserStatus(browserId, 'closing', { reason });

      // Close browser
      await session.browser.close();

      // Remove from tracking
      this.browsers.delete(browserId);
      this.activeSessions.delete(browserId);

      logHelper.automationEvent('browser_closed', { browserId, supplierId: session.supplierId, reason });
      this.websocketService.sendBrowserStatus(browserId, 'closed', { reason });

    } catch (error) {
      logHelper.error(error, 'Closing browser');
      this.websocketService.sendError(error, { browserId, action: 'close_browser' });
    }
  }

  // Get service status
  getStatus() {
    return {
      isKilled: this.isKilled,
      activeBrowsers: this.browsers.size,
      browsers: this.getActiveSessions()
    };
  }

  // Clean up resources
  async cleanup() {
    await this.killAllBrowsers('Service cleanup');
  }
}
