/**
 * Electron Main Process - ProcureBot Client Agent
 * 
 * Core functionality:
 * - WebSocket connection to backend
 * - Browser automation orchestration
 * - Secure credential management (local only)
 * - System tray integration
 */

const { app, BrowserWindow, ipcMain, Tray, Menu } = require('electron')
const fs = require('fs')
const path = require('path')
const WebSocket = require('ws')
const { v4: uuidv4 } = require('uuid')
const { BrowserAutomation } = require('./automation/browser-automation')
const { SecurityManager } = require('./security/security-manager')

// Agent configuration
const BACKEND_URL = process.env.BACKEND_URL || 'ws://localhost:8011'
const AGENT_ID = process.env.AGENT_ID || `agent-${uuidv4()}`

class ProcureBotAgent {
  constructor() {
    this.mainWindow = null
    this.tray = null
    this.ws = null
    this.browserAutomation = null
    this.securityManager = new SecurityManager()
    this.isConnected = false
  }

  /**
   * Initialize Electron application
   */
  async initialize() {
    await app.whenReady()
    
    // Setup IPC handlers early so preload calls don't race
    this.setupIPCHandlers()
    
    // Create main window
    this.createWindow()
    
    // Create system tray
    this.createTray()
    
    // Initialize browser automation (headed, with auto-detected extensions)
    this.browserAutomation = new BrowserAutomation()
    await this.browserAutomation.initialize({
      autoDetectExtensions: true,
      devtools: false,
    })
    
    // Setup screenshot streaming
    this.browserAutomation.startScreenshotStreaming((screenshots) => {
      this.sendScreenshots(screenshots)
    }, 2000) // Stream every 2 seconds
    
    // Connect to backend
    this.connectToBackend()
    
    console.log(`[Agent] Initialized with ID: ${AGENT_ID}`)
  }

  /**
   * Create main application window
   */
  createWindow() {
    const options = {
      width: 1200,
      height: 800,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        preload: path.join(__dirname, 'preload.js')
      }
    }
    const maybeIcon = path.join(__dirname, '../assets/icon.png')
    if (fs.existsSync(maybeIcon)) {
      options.icon = maybeIcon
    }
    this.mainWindow = new BrowserWindow(options)

    // Load UI
    this.mainWindow.loadFile(path.join(__dirname, 'ui/index.html'))

    // Handle window close
    this.mainWindow.on('close', (event) => {
      if (!app.isQuitting) {
        event.preventDefault()
        this.mainWindow.hide()
      }
    })

    // Development mode
    if (process.env.NODE_ENV === 'development') {
      this.mainWindow.webContents.openDevTools()
    }
  }

  /**
   * Create system tray icon
   */
  createTray() {
    const trayIcon = path.join(__dirname, '../assets/tray-icon.png')
    if (!fs.existsSync(trayIcon)) {
      // Skip tray if icon missing
      return
    }
    this.tray = new Tray(trayIcon)
    
    const contextMenu = Menu.buildFromTemplate([
      { 
        label: 'Show ProcureBot', 
        click: () => this.mainWindow.show() 
      },
      { 
        label: `Status: ${this.isConnected ? 'Connected' : 'Disconnected'}`,
        enabled: false
      },
      { type: 'separator' },
      { 
        label: 'Quit', 
        click: () => {
          app.isQuitting = true
          app.quit()
        }
      }
    ])

    this.tray.setContextMenu(contextMenu)
    this.tray.setToolTip('ProcureBot Agent')
    
    // Double-click to show window
    this.tray.on('double-click', () => {
      this.mainWindow.show()
    })
  }

  /**
   * Connect to backend via WebSocket
   */
  connectToBackend() {
    const wsUrl = `${BACKEND_URL}/api/v1/agents/ws?agent_id=${AGENT_ID}`
    
    console.log(`[Agent] Connecting to backend: ${wsUrl}`)
    
    this.ws = new WebSocket(wsUrl)

    this.ws.on('open', () => {
      console.log('[Agent] Connected to backend')
      this.isConnected = true
      this.sendAgentStatus()
      this.updateTrayMenu()
    })

    this.ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString())
        await this.handleBackendMessage(message)
      } catch (error) {
        console.error('[Agent] Error processing message:', error)
      }
    })

    this.ws.on('error', (error) => {
      console.error('[Agent] WebSocket error:', error)
      this.isConnected = false
      this.updateTrayMenu()
    })

    this.ws.on('close', () => {
      console.log('[Agent] Disconnected from backend')
      this.isConnected = false
      this.updateTrayMenu()
      
      // Attempt reconnection after 5 seconds
      setTimeout(() => this.connectToBackend(), 5000)
    })
  }

  /**
   * Handle messages from backend
   */
  async handleBackendMessage(message) {
    console.log('[Agent] Received message:', message.type)

    switch (message.type) {
      case 'search_request':
        await this.handleSearchRequest(message.data)
        break

      case 'order_request':
        await this.handleOrderRequest(message.data)
        break

      case 'session_check':
        await this.handleSessionCheck(message.data)
        break

      case 'ping':
        this.sendMessage({ type: 'pong' })
        break
      
      case 'open_supplier_tab':
        await this.handleOpenSupplierTab(message.data)
        break

      default:
        console.warn('[Agent] Unknown message type:', message.type)
    }
  }
  
  /**
   * Handle manual supplier tab opening request
   */
  async handleOpenSupplierTab(data) {
    const { supplier } = data
    
    console.log(`[Agent] Opening supplier tab: ${supplier}`)
    
    try {
      await this.browserAutomation.openSupplierTab(supplier)
      
      this.sendMessage({
        type: 'tab_opened',
        supplier,
        status: 'success',
        timestamp: new Date().toISOString()
      })
    } catch (error) {
      console.error('[Agent] Error opening tab:', error)
      
      this.sendMessage({
        type: 'tab_opened',
        supplier,
        status: 'failed',
        error: error.message,
        timestamp: new Date().toISOString()
      })
    }
  }

  /**
   * Handle product search request from backend
   */
  async handleSearchRequest(data) {
    const { request_id, suppliers, query, filters, user_id, tenant_id, conversation_id } = data

    console.log(`[Agent] Executing search: ${query} across ${suppliers.join(', ')}`)

    try {
      const results = await this.browserAutomation.searchProducts({
        suppliers,
        query,
        filters
      })

      // Send results back to backend with user context
      this.sendMessage({
        type: 'search_results',
        request_id,
        results,
        status: 'completed',
        user_id,
        tenant_id,
        conversation_id
      })

      console.log(`[Agent] Search completed: ${results.length} products found`)
    } catch (error) {
      console.error('[Agent] Search error:', error)
      
      this.sendMessage({
        type: 'search_results',
        request_id,
        error: error.message,
        status: 'failed',
        user_id,
        tenant_id,
        conversation_id
      })
    }
  }

  /**
   * Handle order request
   */
  async handleOrderRequest(data) {
    const { request_id, supplier, items } = data

    console.log(`[Agent] Processing order for ${supplier}`)

    try {
      // User confirmation required
      const confirmed = await this.requestUserConfirmation({
        action: 'place_order',
        supplier,
        items,
        total: items.reduce((sum, item) => sum + (item.price * item.quantity), 0)
      })

      if (!confirmed) {
        this.sendMessage({
          type: 'order_result',
          request_id,
          status: 'cancelled_by_user'
        })
        return
      }

      // Execute order
      const result = await this.browserAutomation.placeOrder({
        supplier,
        items
      })

      this.sendMessage({
        type: 'order_result',
        request_id,
        result,
        status: 'completed'
      })

      console.log(`[Agent] Order completed: ${result.order_id}`)
    } catch (error) {
      console.error('[Agent] Order error:', error)
      
      this.sendMessage({
        type: 'order_result',
        request_id,
        error: error.message,
        status: 'failed'
      })
    }
  }

  /**
   * Check supplier session status
   */
  async handleSessionCheck(data) {
    const { suppliers } = data

    const sessions = await Promise.all(
      suppliers.map(async (supplier) => {
        const isLoggedIn = await this.browserAutomation.checkSession(supplier)
        return {
          supplier,
          status: isLoggedIn ? 'active' : 'expired',
          checked_at: new Date().toISOString()
        }
      })
    )

    this.sendMessage({
      type: 'session_status',
      sessions
    })
  }

  /**
   * Request user confirmation for sensitive actions
   */
  async requestUserConfirmation(action) {
    return new Promise((resolve) => {
      this.mainWindow.show()
      this.mainWindow.webContents.send('confirmation-required', action)
      
      ipcMain.once('confirmation-response', (event, confirmed) => {
        resolve(confirmed)
      })
    })
  }

  /**
   * Send agent status to backend
   */
  sendAgentStatus() {
    this.sendMessage({
      type: 'agent_status',
      agent_id: AGENT_ID,
      platform: process.platform,
      version: app.getVersion(),
      capabilities: [
        'product_search',
        'order_placement',
        'session_management'
      ],
      supported_suppliers: [
        'lowes.com',
        'grainger.com',
        'hdsupply.com'
      ]
    })
  }

  /**
   * Send message to backend
   */
  sendMessage(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message))
    } else {
      console.warn('[Agent] Cannot send message: WebSocket not connected')
    }
  }
  
  /**
   * Send screenshots to backend
   */
  sendScreenshots(screenshots) {
    if (Object.keys(screenshots).length === 0) {
      return
    }
    
    this.sendMessage({
      type: 'tab_screenshots',
      screenshots: screenshots,
      urls: this.browserAutomation.getActiveTabUrls(),
      timestamp: new Date().toISOString()
    })
  }

  /**
   * Setup IPC handlers for renderer process
   */
  setupIPCHandlers() {
    ipcMain.handle('get-agent-status', () => {
      return {
        agent_id: AGENT_ID,
        connected: this.isConnected,
        browser_ready: this.browserAutomation?.isReady || false
      }
    })

    ipcMain.handle('test-supplier-login', async (event, supplier) => {
      return await this.browserAutomation.testLogin(supplier)
    })

    // Extensions / Debug utilities
    ipcMain.handle('get-extensions', () => {
      return this.browserAutomation.getExtensions()
    })

    ipcMain.handle('get-extension', (event, idOrName) => {
      return this.browserAutomation.getExtension(idOrName)
    })

    ipcMain.handle('take-screenshot', async (event, filepath) => {
      return await this.browserAutomation.takeScreenshot(filepath)
    })

    ipcMain.handle('open-devtools', async () => {
      return await this.browserAutomation.openDevTools()
    })
  }

  /**
   * Update system tray menu
   */
  updateTrayMenu() {
    if (!this.tray) return
    const contextMenu = Menu.buildFromTemplate([
      { 
        label: 'Show ProcureBot', 
        click: () => this.mainWindow.show() 
      },
      { 
        label: `Status: ${this.isConnected ? 'Connected ✓' : 'Disconnected ✗'}`,
        enabled: false
      },
      { type: 'separator' },
      { 
        label: 'Quit', 
        click: () => {
          app.isQuitting = true
          app.quit()
        }
      }
    ])

    this.tray.setContextMenu(contextMenu)
  }
}

// Application entry point
const agent = new ProcureBotAgent()

app.on('ready', () => agent.initialize())

app.on('window-all-closed', () => {
  // On macOS, keep app running in background
  if (process.platform !== 'darwin') {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    agent.createWindow()
  }
})

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('[Agent] Uncaught exception:', error)
})

module.exports = { ProcureBotAgent }
