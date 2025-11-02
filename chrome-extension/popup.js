// Popup script for Procurement Automation Agent
class PopupController {
  constructor() {
    this.isAutomationActive = false;
    this.isConnected = false;
    this.logEntries = [];
    this.init();
  }

  init() {
    console.log('Procurement Agent: Popup initialized');
    this.setupEventListeners();
    this.loadStoredState();
    this.updateUI();
  }

  setupEventListeners() {
    // Automation toggle
    const automationToggle = document.getElementById('automationToggle');
    automationToggle.addEventListener('change', () => {
      this.toggleAutomation(automationToggle.checked);
    });

    // Emergency stop button
    const emergencyStopBtn = document.getElementById('emergencyStopBtn');
    emergencyStopBtn.addEventListener('click', () => {
      this.emergencyStop();
    });

    // Focus to login button
    const focusLoginBtn = document.getElementById('focusLoginBtn');
    focusLoginBtn.addEventListener('click', () => {
      this.showSiteSelection();
    });

    // Site buttons
    const siteButtons = document.querySelectorAll('.site-btn');
    siteButtons.forEach(btn => {
      btn.addEventListener('click', () => {
        const site = btn.dataset.site;
        this.focusToSite(site);
      });
    });
  }

  loadStoredState() {
    chrome.storage.local.get(['agentActive', 'actionLog', 'connectionStatus'], (result) => {
      this.isAutomationActive = result.agentActive || false;
      
      if (result.actionLog) {
        this.logEntries = result.actionLog.slice(-10); // Last 10 entries
        this.updateLogDisplay();
      }
      
      this.updateUI();
    });
  }

  toggleAutomation(enable) {
    this.isAutomationActive = enable;
    
    chrome.storage.local.set({ agentActive: enable }, () => {
      chrome.runtime.sendMessage({
        type: 'TOGGLE_ACTIVE',
        active: enable
      }, (response) => {
        if (response) {
          this.isAutomationActive = response.active;
          this.logAction(`Automation ${enable ? 'enabled' : 'disabled'}`);
          this.updateUI();
        }
      });
    });
  }

  emergencyStop() {
    if (confirm('Are you sure you want to activate the emergency stop? This will deactivate automation and close all supplier tabs.')) {
      console.log('Procurement Agent: Emergency stop activated from popup');
      
      // Send kill switch message
      chrome.runtime.sendMessage({
        type: 'WEBSOCKET_MESSAGE',
        data: { action: 'KILL_SWITCH' }
      });
      
      // Also send direct emergency stop
      chrome.runtime.sendMessage({
        type: 'KILL_SWITCH'
      });
      
      this.isAutomationActive = false;
      this.isConnected = false;
      this.logAction('Emergency stop activated');
      this.updateUI();
      
      // Show confirmation
      this.showError('Emergency stop activated. All automation has been halted.');
    }
  }

  focusToSite(site) {
    const urls = {
      hdsupply: 'https://www.hdsupply.com/',
      grainger: 'https://www.grainger.com/',
      lowes: 'https://www.lowes.com/'
    };
    
    if (urls[site]) {
      chrome.runtime.sendMessage({
        type: 'FOCUS_TAB',
        url: urls[site]
      });
      
      this.logAction(`Focused to ${site} website`);
    }
  }

  showSiteSelection() {
    const sites = [
      { name: 'HD Supply', url: 'https://www.hdsupply.com/' },
      { name: 'Grainger', url: 'https://www.grainger.com/' },
      { name: 'Lowe\'s', url: 'https://www.lowes.com/' }
    ];
    
    const siteNames = sites.map(site => site.name).join('\n');
    const selectedSite = prompt(`Select website to focus:\n\n${siteNames}`);
    
    if (selectedSite) {
      const site = sites.find(s => s.name.toLowerCase() === selectedSite.toLowerCase());
      if (site) {
        chrome.runtime.sendMessage({
          type: 'FOCUS_TAB',
          url: site.url
        });
        this.logAction(`Focused to ${site.name} website`);
      } else {
        this.showError('Invalid website selection');
      }
    }
  }

  logAction(message) {
    const timestamp = new Date().toLocaleTimeString();
    const logEntry = {
      message,
      timestamp,
      site: this.getCurrentSite()
    };
    
    this.logEntries.unshift(logEntry);
    this.logEntries = this.logEntries.slice(0, 10); // Keep last 10
    
    // Store in chrome storage
    chrome.storage.local.get({ actionLog: [] }, (result) => {
      const existingLog = result.actionLog || [];
      const updatedLog = [logEntry, ...existingLog].slice(0, 100);
      chrome.storage.local.set({ actionLog: updatedLog });
    });
    
    this.updateLogDisplay();
    this.updateLastActivity();
  }

  updateLogDisplay() {
    const logEntries = document.getElementById('logEntries');
    
    if (this.logEntries.length === 0) {
      logEntries.innerHTML = '<div class="log-entry">No recent activity</div>';
      return;
    }
    
    logEntries.innerHTML = this.logEntries.map(entry => `
      <div class="log-entry">
        ${entry.message}
        <span class="log-timestamp">${entry.timestamp}</span>
      </div>
    `).join('');
  }

  updateUI() {
    // Update connection status
    const connectionDot = document.getElementById('connectionDot');
    const connectionStatus = document.getElementById('connectionStatus');
    const automationDot = document.getElementById('automationDot');
    const automationStatus = document.getElementById('automationStatus');
    const automationToggle = document.getElementById('automationToggle');
    
    // Connection status
    if (this.isConnected) {
      connectionDot.className = 'status-dot connected';
      connectionStatus.textContent = 'Connected';
    } else {
      connectionDot.className = 'status-dot disconnected';
      connectionStatus.textContent = 'Disconnected';
    }
    
    // Automation status
    if (this.isAutomationActive) {
      automationDot.className = 'status-dot active';
      automationStatus.textContent = 'Active';
      automationToggle.checked = true;
    } else {
      automationDot.className = 'status-dot inactive';
      automationStatus.textContent = 'Inactive';
      automationToggle.checked = false;
    }
    
    // Update queue info
    this.updateQueueInfo();
  }

  updateQueueInfo() {
    this.getStatus().then(status => {
      const queueInfo = document.getElementById('queueInfo');
      queueInfo.textContent = `Queue: ${status.queueLength} | Tabs: ${status.activeTabs} | Sessions: ${status.playwrightSessions}`;
    });
  }

  updateLastActivity() {
    const lastActivity = document.getElementById('lastActivity');
    const now = new Date().toLocaleTimeString();
    lastActivity.textContent = `Last activity: ${now}`;
  }

  getCurrentSite() {
    return new Promise((resolve) => {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          const url = tabs[0].url;
          if (url.includes('hdsupply.com')) resolve('HD Supply');
          else if (url.includes('grainger.com')) resolve('Grainger');
          else if (url.includes('lowes.com')) resolve('Lowe\'s');
          else resolve('Unknown');
        } else {
          resolve('Unknown');
        }
      });
    });
  }

  getStatus() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
        resolve(response || {
          connected: false,
          active: false,
          queueLength: 0,
          activeTabs: 0,
          playwrightSessions: 0
        });
      });
    });
  }

  showError(message) {
    const errorDiv = document.getElementById('errorMessage');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
    
    setTimeout(() => {
      errorDiv.style.display = 'none';
    }, 5000);
  }

  // Message handler for background script updates
  handleMessage(message) {
    console.log('Popup received message:', message);
    
    switch (message.type) {
      case 'CONNECTION_STATUS':
        this.isConnected = message.connected;
        this.updateUI();
        
        if (message.message) {
          this.logAction(message.message);
        }
        break;
        
      case 'LOG_ACTION':
        this.logAction(message.data.action);
        break;
        
      case 'PLAYWRIGHT_SEARCH_COMPLETED':
        this.logAction('Playwright search completed');
        break;
        
      case 'TAB_UPDATE':
        this.logAction(`Tab ${message.action}: ${message.tabInfo?.url || ''}`);
        break;
    }
  }
}

// Initialize popup controller
const popup = new PopupController();

// Listen for messages from background script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  popup.handleMessage(message);
  sendResponse({ received: true });
});

// Update UI when popup opens
document.addEventListener('DOMContentLoaded', () => {
  // Check connection status
  chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
    if (response) {
      popup.isConnected = response.connected;
      popup.isAutomationActive = response.active;
      popup.updateUI();
    }
  });
  
  // Load recent logs
  chrome.storage.local.get({ actionLog: [] }, (result) => {
    if (result.actionLog && result.actionLog.length > 0) {
      popup.logEntries = result.actionLog.slice(-10);
      popup.updateLogDisplay();
    }
  });
});

// Periodic status updates
setInterval(() => {
  chrome.runtime.sendMessage({ type: 'GET_STATUS' }, (response) => {
    if (response) {
      popup.isConnected = response.connected;
      popup.isAutomationActive = response.active;
      popup.updateUI();
    }
  });
}, 2000);