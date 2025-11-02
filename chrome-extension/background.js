// Background script for Procurement Automation Agent
class WebSocketManager {
  constructor() {
    this.ws = null;
    this.reconnectInterval = 5000;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.isActive = true;
    this.actionQueue = [];
    this.playwrightServiceUrl = 'http://localhost:3002';
    this.activeTabs = new Map();
    this.playwrightSessions = new Map();
    this.init();
  }

  init() {
    console.log('Procurement Agent: Initializing WebSocket manager');
    this.connect();
    this.setupMessageHandlers();
    this.setupTabTracking();
  }

  setupMessageHandlers() {
    // Listen for messages from content scripts and popup
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Background received message:', message);
      
      switch (message.type) {
        case 'WEBSOCKET_MESSAGE':
          this.sendToServer(message.data);
          break;
          
        case 'LOG_ACTION':
          this.logAction(message.data);
          break;
          
        case 'GET_STATUS':
          sendResponse({
            connected: this.isConnected,
            active: this.isActive,
            queueLength: this.actionQueue.length,
            activeTabs: this.activeTabs.size,
            playwrightSessions: this.playwrightSessions.size
          });
          break;
          
        case 'TOGGLE_ACTIVE':
          this.isActive = message.active;
          sendResponse({ active: this.isActive });
          break;
          
        case 'FOCUS_TAB':
          this.focusToLogin(message.url);
          break;
          
        case 'TAB_CREATED':
          this.handleTabCreated(message.tabInfo);
          break;
          
        case 'TAB_UPDATED':
          this.handleTabUpdated(message.tabId, message.tabInfo);
          break;
          
        case 'TAB_CLOSED':
          this.handleTabClosed(message.tabId);
          break;
          
        case 'PLAYWRIGHT_SEARCH':
          this.executePlaywrightSearch(message.data);
          break;
          
        case 'PLAYWRIGHT_ACTION':
          this.sendPlaywrightAction(message.action, message.parameters);
          break;
          
        case 'REAL_TIME_LOG':
          this.sendRealTimeUpdate(message.updateType, message.data);
          break;
          
        default:
          // Pass through to original handlers
          break;
      }
      
      // Return true for async response
      return true;
    });
  }

  connect() {
    try {
      this.ws = new WebSocket('ws://localhost:3001');
      
      this.ws.onopen = () => {
        console.log('Procurement Agent: Connected to AI assistant');
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.notifyConnectionStatus(true);
      };

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleServerMessage(data);
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };

      this.ws.onclose = () => {
        console.log('Procurement Agent: Disconnected from AI assistant');
        this.isConnected = false;
        this.notifyConnectionStatus(false);
        this.reconnect();
      };

      this.ws.onerror = (error) => {
        console.error('Procurement Agent: WebSocket error:', error);
      };

    } catch (error) {
      console.error('Procurement Agent: Failed to connect WebSocket:', error);
      this.reconnect();
    }
  }

  reconnect() {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`Procurement Agent: Reconnecting... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      setTimeout(() => this.connect(), this.reconnectInterval);
    } else {
      console.log('Procurement Agent: Max reconnection attempts reached');
    }
  }

  sendToServer(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(data));
    } else {
      console.log('Procurement Agent: WebSocket not connected, queuing message');
      this.actionQueue.push(data);
    }
  }

  handleServerMessage(data) {
    console.log('Procurement Agent: Received from server:', data);
    
    switch (data.type) {
      case 'command':
        this.handleCommandMessage(data.command);
        break;
        
      case 'kill_switch':
        this.emergencyStop(data.reason);
        break;
        
      case 'playwright_search_complete':
        this.handlePlaywrightSearchComplete(data);
        break;
        
      case 'tab_update':
        this.handleRemoteTabUpdate(data);
        break;
        
      case 'playwright_action':
        this.handleRemotePlaywrightAction(data);
        break;
        
      case 'playwright_result':
        this.handleRemotePlaywrightResult(data);
        break;
        
      case 'automation_log':
        this.handleRemoteAutomationLog(data);
        break;
        
      case 'real_time_update':
        this.handleRemoteRealTimeUpdate(data);
        break;
        
      default:
        // Legacy support for old message format
        switch (data.action) {
          case 'AUTOMATE_LOGIN':
            this.executeLogin(data.credentials);
            break;
            
          case 'EXTRACT_DATA':
            this.extractWebsiteData(data);
            break;
            
          case 'PERFORM_SEARCH':
            this.performSearch(data.searchTerms);
            break;
            
          case 'NAVIGATE_TO_LOGIN':
            this.focusToLogin(data.url);
            break;
            
          case 'KILL_SWITCH':
            this.emergencyStop();
            break;
        }
    }
  }

  executeLogin(credentials) {
    if (!this.isActive) {
      console.log('Procurement Agent: Automation not active');
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'AUTOMATE_LOGIN',
          credentials: credentials
        });
      }
    });
  }

  extractWebsiteData(data) {
    if (!this.isActive) {
      console.log('Procurement Agent: Automation not active');
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'EXTRACT_DATA',
          selectors: data.selectors
        });
      }
    });
  }

  performSearch(searchTerms) {
    if (!this.isActive) {
      console.log('Procurement Agent: Automation not active');
      return;
    }

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'PERFORM_SEARCH',
          searchTerms: searchTerms
        });
      }
    });
  }

  focusToLogin(url) {
    chrome.tabs.query({}, (tabs) => {
      const existingTab = tabs.find(tab => tab.url.includes(url));
      
      if (existingTab) {
        chrome.tabs.update(existingTab.id, { active: true });
        console.log(`Procurement Agent: Focused to existing tab: ${url}`);
      } else {
        chrome.tabs.create({ url: url, active: true });
        console.log(`Procurement Agent: Created new tab: ${url}`);
      }
    });
  }

  emergencyStop(reason = 'Emergency stop activated') {
    console.log('Procurement Agent: Emergency stop activated -', reason);
    this.isActive = false;
    
    // Send to all content scripts
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          type: 'EMERGENCY_STOP',
          reason: reason
        }).catch(() => {}); // Ignore errors for tabs without content script
      });
    });
    
    // Stop all Playwright sessions
    this.playwrightSessions.forEach((session, sessionId) => {
      this.stopPlaywrightSession(sessionId);
    });
    
    // Send kill signal to server
    this.sendToServer({
      type: 'kill_switch',
      reason: reason,
      timestamp: new Date().toISOString()
    });
    
    this.logAction('emergency_stop_activated', { reason });
    this.notifyConnectionStatus(false, reason);
  }

  logAction(actionData) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      ...actionData,
      active: this.isActive
    };
    
    console.log('Procurement Agent Action:', logEntry);
    
    // Store in chrome storage for persistence
    chrome.storage.local.get({ actionLog: [] }, (result) => {
      const newLog = [...result.actionLog, logEntry].slice(-100); // Keep last 100 actions
      chrome.storage.local.set({ actionLog: newLog });
    });
    
    // Send to server for real-time logging
    this.sendToServer({
      type: 'automation_log',
      action: actionData.action,
      details: actionData,
      supplier: actionData.supplier,
      timestamp: timestamp
    });
  }

  notifyConnectionStatus(connected, message = '') {
    // Notify popup and content scripts of connection status
    chrome.runtime.sendMessage({
      type: 'CONNECTION_STATUS',
      connected,
      message
    });
  }

  // Tab tracking methods
  handleTabCreated(tabInfo) {
    const tabId = tabInfo.id || `tab_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.activeTabs.set(tabId, {
      ...tabInfo,
      createdAt: new Date().toISOString(),
      lastActivity: new Date().toISOString()
    });
    
    console.log('Procurement Agent: Tab created', tabInfo.url);
    
    // Send to server
    this.sendToServer({
      type: 'tab_update',
      tabId: tabId,
      action: 'created',
      tabInfo: tabInfo
    });
    
    this.logAction('tab_created', {
      tabId,
      url: tabInfo.url,
      supplier: tabInfo.supplier
    });
  }

  handleTabUpdated(tabId, tabInfo) {
    if (this.activeTabs.has(tabId)) {
      const existing = this.activeTabs.get(tabId);
      this.activeTabs.set(tabId, {
        ...existing,
        ...tabInfo,
        lastActivity: new Date().toISOString()
      });
      
      // Send to server
      this.sendToServer({
        type: 'tab_update',
        tabId: tabId,
        action: 'updated',
        tabInfo: tabInfo
      });
      
      console.log('Procurement Agent: Tab updated', tabId, tabInfo.url);
    }
  }

  handleTabClosed(tabId) {
    if (this.activeTabs.has(tabId)) {
      const tabInfo = this.activeTabs.get(tabId);
      this.activeTabs.delete(tabId);
      
      // Send to server
      this.sendToServer({
        type: 'tab_update',
        tabId: tabId,
        action: 'closed',
        tabInfo: tabInfo
      });
      
      console.log('Procurement Agent: Tab closed', tabId);
      
      this.logAction('tab_closed', {
        tabId,
        url: tabInfo.url,
        supplier: tabInfo.supplier
      });
    }
  }

  // Playwright integration methods
  async executePlaywrightSearch(searchData) {
    if (!this.isActive) {
      console.log('Procurement Agent: Automation not active');
      return;
    }
    
    const sessionId = searchData.sessionId || `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    this.playwrightSessions.set(sessionId, {
      id: sessionId,
      suppliers: searchData.suppliers,
      query: searchData.query,
      startedAt: new Date().toISOString(),
      status: 'running'
    });
    
    console.log('Procurement Agent: Starting Playwright search', sessionId);
    
    this.logAction('playwright_search_started', {
      sessionId,
      suppliers: searchData.suppliers,
      query: searchData.query
    });
    
    // Send action to server
    this.sendToServer({
      type: 'playwright_action',
      action: 'search',
      sessionId: sessionId,
      parameters: searchData
    });
    
    // Notify content scripts
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          type: 'PLAYWRIGHT_SEARCH_STARTED',
          sessionId,
          searchData
        }).catch(() => {});
      });
    });
  }

  sendPlaywrightAction(action, parameters) {
    const sessionId = parameters.sessionId || `session_${Date.now()}`;
    
    console.log('Procurement Agent: Sending Playwright action', action);
    
    this.sendToServer({
      type: 'playwright_action',
      action: action,
      sessionId: sessionId,
      parameters: parameters
    });
    
    this.logAction('playwright_action_sent', {
      action,
      sessionId,
      parameters: parameters
    });
  }

  async stopPlaywrightSession(sessionId) {
    console.log('Procurement Agent: Stopping Playwright session', sessionId);
    
    if (this.playwrightSessions.has(sessionId)) {
      const session = this.playwrightSessions.get(sessionId);
      session.status = 'stopped';
      session.stoppedAt = new Date().toISOString();
      
      this.logAction('playwright_session_stopped', {
        sessionId,
        duration: session.stoppedAt - session.startedAt
      });
    }
  }

  handlePlaywrightSearchComplete(data) {
    const { sessionId, results } = data;
    
    console.log('Procurement Agent: Playwright search complete', sessionId);
    
    if (this.playwrightSessions.has(sessionId)) {
      const session = this.playwrightSessions.get(sessionId);
      session.status = 'completed';
      session.completedAt = new Date().toISOString();
      session.results = results;
    }
    
    this.logAction('playwright_search_completed', {
      sessionId,
      suppliers: results?.length || 0,
      success: true
    });
    
    // Notify content scripts
    chrome.tabs.query({}, (tabs) => {
      tabs.forEach(tab => {
        chrome.tabs.sendMessage(tab.id, {
          type: 'PLAYWRIGHT_SEARCH_COMPLETED',
          sessionId,
          results
        }).catch(() => {});
      });
    });
  }

  sendRealTimeUpdate(updateType, data) {
    this.sendToServer({
      type: 'real_time_update',
      updateType: updateType,
      data: data,
      timestamp: new Date().toISOString()
    });
  }

  handleCommandMessage(command) {
    console.log('Procurement Agent: Received command', command.action);
    
    switch (command.type) {
      case 'navigation':
        this.handleNavigationCommand(command);
        break;
      case 'search':
        this.handleSearchCommand(command);
        break;
      case 'extraction':
        this.handleExtractionCommand(command);
        break;
      case 'interaction':
        this.handleInteractionCommand(command);
        break;
      case 'authentication':
        this.handleAuthenticationCommand(command);
        break;
    }
  }

  handleNavigationCommand(command) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'NAVIGATION_COMMAND',
          command: command
        }).catch(() => {});
      }
    });
  }

  handleSearchCommand(command) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'SEARCH_COMMAND',
          command: command
        }).catch(() => {});
      }
    });
  }

  handleExtractionCommand(command) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'EXTRACTION_COMMAND',
          command: command
        }).catch(() => {});
      }
    });
  }

  handleInteractionCommand(command) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'INTERACTION_COMMAND',
          command: command
        }).catch(() => {});
      }
    });
  }

  handleAuthenticationCommand(command) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          type: 'AUTHENTICATION_COMMAND',
          command: command
        }).catch(() => {});
      }
    });
  }

  handleRemoteTabUpdate(data) {
    // Handle tab updates from other browser instances
    console.log('Procurement Agent: Remote tab update', data.action);
  }

  handleRemotePlaywrightAction(data) {
    // Handle Playwright actions from other browser instances
    console.log('Procurement Agent: Remote Playwright action', data.action);
  }

  handleRemotePlaywrightResult(data) {
    // Handle Playwright results from other browser instances
    console.log('Procurement Agent: Remote Playwright result', data.success);
  }

  handleRemoteAutomationLog(data) {
    // Handle automation logs from other browser instances
    console.log('Procurement Agent: Remote automation log', data.action);
  }

  handleRemoteRealTimeUpdate(data) {
    // Handle real-time updates from other browser instances
    console.log('Procurement Agent: Remote real-time update', data.updateType);
  }
}

  setupTabTracking() {
    // Track when tabs are created
    chrome.tabs.onCreated.addListener((tab) => {
      console.log('Procurement Agent: Tab created', tab.url);
      
      // Check if it's a supplier website
      if (this.isSupplierWebsite(tab.url)) {
        const supplier = this.getSupplierFromUrl(tab.url);
        const tabInfo = {
          id: tab.id,
          url: tab.url,
          title: tab.title,
          supplier: supplier,
          windowId: tab.windowId,
          active: tab.active
        };
        
        this.handleTabCreated(tabInfo);
      }
    });
    
    // Track when tabs are updated
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.url || changeInfo.title) {
        // Check if it's a supplier website
        const url = changeInfo.url || tab.url;
        if (this.isSupplierWebsite(url)) {
          const supplier = this.getSupplierFromUrl(url);
          const tabInfo = {
            id: tabId,
            url: url,
            title: changeInfo.title || tab.title,
            supplier: supplier,
            windowId: tab.windowId,
            active: tab.active,
            status: changeInfo.status
          };
          
          this.handleTabUpdated(tabId, tabInfo);
        }
      }
    });
    
    // Track when tabs are removed
    chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
      console.log('Procurement Agent: Tab removed', tabId);
      this.handleTabClosed(tabId);
    });
    
    // Track active tab changes
    chrome.tabs.onActivated.addListener((activeInfo) => {
      chrome.tabs.get(activeInfo.tabId, (tab) => {
        if (tab && this.isSupplierWebsite(tab.url)) {
          const supplier = this.getSupplierFromUrl(tab.url);
          const tabInfo = {
            id: activeInfo.tabId,
            url: tab.url,
            title: tab.title,
            supplier: supplier,
            windowId: activeInfo.windowId,
            active: true
          };
          
          this.handleTabUpdated(activeInfo.tabId, tabInfo);
        }
      });
    });
  }
  
  isSupplierWebsite(url) {
    if (!url) return false;
    
    const supplierDomains = [
      'hdsupply.com',
      'grainger.com', 
      'lowes.com'
    ];
    
    return supplierDomains.some(domain => url.includes(domain));
  }
  
  getSupplierFromUrl(url) {
    if (url.includes('hdsupply.com')) return 'hdsupply.com';
    if (url.includes('grainger.com')) return 'grainger.com';
    if (url.includes('lowes.com')) return 'lowes.com';
    return 'unknown';
  }
}

// Initialize WebSocket manager
const wsManager = new WebSocketManager();

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Procurement Agent: Extension installed', details.reason);
  
  // Initialize storage defaults
  chrome.storage.local.set({
    agentActive: true,
    actionLog: [],
    connectionStatus: 'disconnected'
  });
  
  // Track existing tabs on installation
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      if (wsManager.isSupplierWebsite(tab.url)) {
        const supplier = wsManager.getSupplierFromUrl(tab.url);
        const tabInfo = {
          id: tab.id,
          url: tab.url,
          title: tab.title,
          supplier: supplier,
          windowId: tab.windowId,
          active: tab.active
        };
        
        wsManager.handleTabCreated(tabInfo);
      }
    });
  });
});

// Handle extension startup
chrome.runtime.onStartup.addListener(() => {
  console.log('Procurement Agent: Extension started');
  
  // Track existing tabs on startup
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      if (wsManager.isSupplierWebsite(tab.url)) {
        const supplier = wsManager.getSupplierFromUrl(tab.url);
        const tabInfo = {
          id: tab.id,
          url: tab.url,
          title: tab.title,
          supplier: supplier,
          windowId: tab.windowId,
          active: tab.active
        };
        
        wsManager.handleTabCreated(tabInfo);
      }
    });
  });
});