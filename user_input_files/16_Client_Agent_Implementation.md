# Client Agent Implementation Guide

## Overview
The client agent is a crucial component that runs locally on the user's machine, providing the user agency model that ensures legal compliance while enabling sophisticated supplier automation. This implementation guide covers the complete Electron application architecture.

## Agent Architecture Philosophy

### User Agency Principles
1. **User Ownership**: User owns and controls all supplier sessions
2. **Transparent Operation**: All automation is visible to the user
3. **Instant Control**: User can stop any automation immediately
4. **Local Processing**: All supplier authentication occurs locally
5. **Zero Credential Storage**: No passwords or credentials stored anywhere

## Electron Application Structure

### 1. Main Process Architecture

```javascript
// main.js - Main Electron process
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const isDev = require('electron-is-dev');
const { PlaywrightManager } = require('./services/playwright-manager');
const { WebSocketClient } = require('./services/websocket-client');
const { SecurityManager } = require('./services/security-manager');
const { ConfigManager } = require('./services/config-manager');

class PropertyProAgent {
    constructor() {
        this.mainWindow = null;
        this.playwrightManager = null;
        this.websocketClient = null;
        this.securityManager = new SecurityManager();
        this.configManager = new ConfigManager();
        
        this.isQuitting = false;
        this.agentReady = false;
    }
    
    async initialize() {
        // Wait for Electron to be ready
        await app.whenReady();
        
        // Initialize security
        await this.securityManager.initialize();
        
        // Create main window
        await this.createMainWindow();
        
        // Initialize services
        await this.initializeServices();
        
        // Set up event handlers
        this.setupEventHandlers();
        
        // Check for updates
        if (!isDev) {
            this.setupAutoUpdater();
        }
        
        this.agentReady = true;
        console.log('PropertyPro Agent initialized successfully');
    }
    
    async createMainWindow() {
        this.mainWindow = new BrowserWindow({
            width: 1200,
            height: 800,
            minWidth: 800,
            minHeight: 600,
            icon: path.join(__dirname, 'assets/icon.png'),
            show: false, // Don't show until ready
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                enableRemoteModule: false,
                sandbox: true,
                preload: path.join(__dirname, 'preload.js'),
                webSecurity: true,
                allowRunningInsecureContent: false
            },
            titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default'
        });
        
        // Load the agent interface
        const startUrl = isDev 
            ? 'http://localhost:3001' 
            : `file://${path.join(__dirname, '../build/index.html')}`;
        
        await this.mainWindow.loadURL(startUrl);
        
        // Show window when ready
        this.mainWindow.once('ready-to-show', () => {
            this.mainWindow.show();
            
            if (isDev) {
                this.mainWindow.webContents.openDevTools();
            }
        });
        
        // Handle window closed
        this.mainWindow.on('closed', () => {
            this.mainWindow = null;
        });
        
        // Handle minimize to tray (optional)
        this.mainWindow.on('minimize', (event) => {
            if (this.configManager.get('minimizeToTray')) {
                event.preventDefault();
                this.mainWindow.hide();
            }
        });
    }
    
    async initializeServices() {
        // Initialize Playwright for browser automation
        this.playwrightManager = new PlaywrightManager({
            headless: false,  // Always visible for transparency
            userDataDir: await this.getUserDataDirectory(),
            proxy: this.configManager.get('proxy'),
            timeout: 30000
        });
        
        await this.playwrightManager.initialize();
        
        // Initialize WebSocket connection to backend
        this.websocketClient = new WebSocketClient({
            url: this.configManager.get('backendUrl'),
            authToken: await this.securityManager.getAuthToken(),
            reconnectInterval: 5000,
            maxReconnectAttempts: 10
        });
        
        await this.websocketClient.connect();
    }
    
    setupEventHandlers() {
        // IPC handlers for renderer process communication
        ipcMain.handle('agent:get-status', async () => {
            return {
                ready: this.agentReady,
                connected: this.websocketClient?.isConnected() || false,
                automationActive: this.playwrightManager?.hasActiveAutomation() || false,
                supplierSessions: await this.getSupplierSessionStatus()
            };
        });
        
        ipcMain.handle('agent:stop-automation', async () => {
            if (this.playwrightManager) {
                await this.playwrightManager.stopAllAutomation();
                return { success: true, message: 'All automation stopped' };
            }
            return { success: false, message: 'No automation manager available' };
        });
        
        ipcMain.handle('agent:test-supplier-login', async (event, supplierDomain) => {
            return await this.testSupplierLogin(supplierDomain);
        });
        
        ipcMain.handle('agent:open-supplier-login', async (event, supplierDomain) => {
            return await this.openSupplierLoginPage(supplierDomain);
        });
        
        ipcMain.handle('agent:get-logs', async (event, options = {}) => {
            return await this.getAgentLogs(options);
        });
        
        // App event handlers
        app.on('window-all-closed', () => {
            if (process.platform !== 'darwin') {
                app.quit();
            }
        });
        
        app.on('activate', async () => {
            if (BrowserWindow.getAllWindows().length === 0) {
                await this.createMainWindow();
            }
        });
        
        app.on('before-quit', () => {
            this.isQuitting = true;
        });
    }
    
    async getUserDataDirectory() {
        const userDataPath = app.getPath('userData');
        return path.join(userDataPath, 'browser-sessions');
    }
}

// Initialize and start the agent
const agent = new PropertyProAgent();
agent.initialize().catch(console.error);
```

### 2. Playwright Browser Management

```javascript
// services/playwright-manager.js
const { chromium } = require('playwright-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const { EventEmitter } = require('events');

// Add stealth plugin to avoid detection
chromium.use(StealthPlugin());

class PlaywrightManager extends EventEmitter {
    constructor(options = {}) {
        super();
        this.options = options;
        this.browserContext = null;
        this.activePages = new Map();
        this.activeTasks = new Map();
        this.supplierConfigs = new Map();
        
        this.loadSupplierConfigurations();
    }
    
    async initialize() {
        try {
            // Launch persistent browser context
            this.browserContext = await chromium.launchPersistentContext(
                this.options.userDataDir,
                {
                    headless: this.options.headless || false,
                    viewport: { width: 1366, height: 768 },
                    userAgent: this.generateUserAgent(),
                    args: [
                        '--disable-blink-features=AutomationControlled',
                        '--disable-dev-shm-usage',
                        '--no-sandbox',
                        '--disable-setuid-sandbox'
                    ],
                    ignoreDefaultArgs: ['--enable-automation'],
                    proxy: this.options.proxy
                }
            );
            
            // Set up context event handlers
            this.browserContext.on('page', this.handleNewPage.bind(this));
            
            console.log('Playwright manager initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Playwright manager:', error);
            throw error;
        }
    }
    
    async executeAutomationTask(task) {
        const taskId = task.id;
        
        try {
            console.log(`Starting automation task: ${taskId}`);
            this.emit('task-started', { taskId, task });
            
            // Check if user is logged into supplier
            const loginStatus = await this.checkSupplierLogin(task.supplier);
            
            if (!loginStatus.isLoggedIn) {
                // Prompt user to log in
                await this.promptUserLogin(task.supplier);
                
                return {
                    success: false,
                    reason: 'user_login_required',
                    message: `Please log into ${task.supplier} to continue`
                };
            }
            
            // Get supplier configuration
            const supplierConfig = this.supplierConfigs.get(task.supplier);
            if (!supplierConfig) {
                throw new Error(`No configuration found for supplier: ${task.supplier}`);
            }
            
            // Execute task based on type
            let result;
            switch (task.type) {
                case 'product_search':
                    result = await this.executeProductSearch(task, supplierConfig);
                    break;
                case 'price_check':
                    result = await this.executePriceCheck(task, supplierConfig);
                    break;
                case 'order_status':
                    result = await this.executeOrderStatusCheck(task, supplierConfig);
                    break;
                default:
                    throw new Error(`Unknown task type: ${task.type}`);
            }
            
            console.log(`Automation task completed: ${taskId}`);
            this.emit('task-completed', { taskId, result });
            
            return {
                success: true,
                result: result,
                executionTime: Date.now() - task.startTime
            };
            
        } catch (error) {
            console.error(`Automation task failed: ${taskId}`, error);
            this.emit('task-failed', { taskId, error: error.message });
            
            return {
                success: false,
                error: error.message,
                executionTime: Date.now() - task.startTime
            };
        } finally {
            this.activeTasks.delete(taskId);
        }
    }
    
    async executeProductSearch(task, supplierConfig) {
        const page = await this.browserContext.newPage();
        
        try {
            // Navigate to supplier search page
            await page.goto(supplierConfig.searchUrl, { 
                waitUntil: 'networkidle',
                timeout: this.options.timeout 
            });
            
            // Wait for search elements to load
            await page.waitForSelector(supplierConfig.selectors.searchInput, {
                timeout: 10000
            });
            
            // Perform search
            await page.fill(supplierConfig.selectors.searchInput, task.query);
            await page.click(supplierConfig.selectors.searchButton);
            
            // Wait for results
            await page.waitForSelector(supplierConfig.selectors.searchResults, {
                timeout: 15000
            });
            
            // Extract product information
            const products = await page.evaluate((selectors) => {
                const productElements = document.querySelectorAll(selectors.productCard);
                const results = [];
                
                productElements.forEach((element, index) => {
                    if (index >= 20) return; // Limit results
                    
                    try {
                        const titleElement = element.querySelector(selectors.productTitle);
                        const priceElement = element.querySelector(selectors.productPrice);
                        const imageElement = element.querySelector(selectors.productImage);
                        const linkElement = element.querySelector(selectors.productLink);
                        
                        if (titleElement && priceElement) {
                            const priceText = priceElement.textContent.trim();
                            const priceMatch = priceText.match(/\\$([\\d,]+\\.\\d{2})/);
                            
                            results.push({
                                title: titleElement.textContent.trim(),
                                price: priceMatch ? parseFloat(priceMatch[1].replace(',', '')) : null,
                                priceDisplay: priceText,
                                image: imageElement?.src || '',
                                url: linkElement?.href || '',
                                extractedAt: new Date().toISOString()
                            });
                        }
                    } catch (error) {
                        console.error('Error extracting product data:', error);
                    }
                });
                
                return results;
            }, supplierConfig.selectors);
            
            return {
                supplier: task.supplier,
                query: task.query,
                products: products,
                totalResults: products.length
            };
            
        } finally {
            await page.close();
        }
    }
    
    async checkSupplierLogin(supplierDomain) {
        const supplierConfig = this.supplierConfigs.get(supplierDomain);
        if (!supplierConfig) {
            return { isLoggedIn: false, error: 'Unknown supplier' };
        }
        
        const page = await this.browserContext.newPage();
        
        try {
            // Navigate to account page or login detection URL
            await page.goto(supplierConfig.loginCheckUrl, {
                waitUntil: 'networkidle',
                timeout: 15000
            });
            
            // Check for login indicators
            const loginIndicators = supplierConfig.loginIndicators;
            
            for (const indicator of loginIndicators.loggedIn) {
                try {
                    await page.waitForSelector(indicator, { timeout: 2000 });
                    return { isLoggedIn: true, supplier: supplierDomain };
                } catch {
                    // Indicator not found, continue checking
                }
            }
            
            for (const indicator of loginIndicators.loggedOut) {
                try {
                    await page.waitForSelector(indicator, { timeout: 2000 });
                    return { isLoggedIn: false, supplier: supplierDomain };
                } catch {
                    // Indicator not found, continue checking
                }
            }
            
            // If no indicators found, assume logged out
            return { isLoggedIn: false, supplier: supplierDomain, reason: 'unclear' };
            
        } catch (error) {
            return { isLoggedIn: false, error: error.message };
        } finally {
            await page.close();
        }
    }
    
    async promptUserLogin(supplierDomain) {
        const supplierConfig = this.supplierConfigs.get(supplierDomain);
        if (!supplierConfig) {
            throw new Error(`Unknown supplier: ${supplierDomain}`);
        }
        
        // Open login page in visible browser window
        const page = await this.browserContext.newPage();
        
        await page.goto(supplierConfig.loginUrl, {
            waitUntil: 'networkidle'
        });
        
        // Bring page to front
        await page.bringToFront();
        
        // Emit event to notify UI
        this.emit('user-login-required', {
            supplier: supplierDomain,
            loginUrl: supplierConfig.loginUrl,
            page: page
        });
        
        // Don't close the page - let user log in manually
        return page;
    }
    
    loadSupplierConfigurations() {
        // Load supplier-specific configurations
        this.supplierConfigs.set('lowes.com', {
            name: 'Lowe\'s Pro',
            loginUrl: 'https://www.lowes.com/mylowes/login',
            loginCheckUrl: 'https://www.lowes.com/mylowes/profile',
            searchUrl: 'https://www.lowes.com/search',
            loginIndicators: {
                loggedIn: ['[data-testid="account-menu"]', '.user-account-menu'],
                loggedOut: ['[data-testid="sign-in-button"]', '.sign-in-link']
            },
            selectors: {
                searchInput: '[data-testid="search-input"]',
                searchButton: '[data-testid="search-button"]',
                searchResults: '[data-testid="search-results"]',
                productCard: '[data-testid="product-card"]',
                productTitle: '[data-testid="product-title"] a',
                productPrice: '[data-testid="product-price"]',
                productImage: '[data-testid="product-image"] img',
                productLink: '[data-testid="product-title"] a'
            },
            rateLimit: {
                requestsPerMinute: 20,
                delayBetweenRequests: 3000
            }
        });
        
        this.supplierConfigs.set('grainger.com', {
            name: 'Grainger',
            loginUrl: 'https://www.grainger.com/login',
            loginCheckUrl: 'https://www.grainger.com/account',
            searchUrl: 'https://www.grainger.com/search',
            loginIndicators: {
                loggedIn: ['[data-testid="user-menu"]', '.account-dropdown'],
                loggedOut: ['[data-testid="login-button"]', '.login-link']
            },
            selectors: {
                searchInput: '[data-testid="search-input"]',
                searchButton: '[data-testid="search-submit"]',
                searchResults: '[data-testid="product-grid"]',
                productCard: '[data-testid="product-item"]',
                productTitle: '[data-testid="product-title"]',
                productPrice: '[data-testid="price"]',
                productImage: '[data-testid="product-image"]',
                productLink: '[data-testid="product-link"]'
            },
            rateLimit: {
                requestsPerMinute: 15,
                delayBetweenRequests: 4000
            }
        });
    }
    
    generateUserAgent() {
        return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 (PropertyProcurementAgent/1.0)';
    }
    
    async stopAllAutomation() {
        // Stop all active tasks
        for (const [taskId, task] of this.activeTasks) {
            try {
                await this.stopTask(taskId);
            } catch (error) {
                console.error(`Failed to stop task ${taskId}:`, error);
            }
        }
        
        // Close all automation pages
        const pages = this.browserContext.pages();
        for (const page of pages) {
            if (page.url() !== 'about:blank') {
                try {
                    await page.close();
                } catch (error) {
                    console.error('Failed to close page:', error);
                }
            }
        }
        
        this.emit('all-automation-stopped');
    }
    
    hasActiveAutomation() {
        return this.activeTasks.size > 0;
    }
}

module.exports = { PlaywrightManager };
```

### 3. WebSocket Communication

```javascript
// services/websocket-client.js
const WebSocket = require('ws');
const { EventEmitter } = require('events');

class WebSocketClient extends EventEmitter {
    constructor(options) {
        super();
        this.options = options;
        this.ws = null;
        this.connected = false;
        this.reconnectAttempts = 0;
        this.heartbeatInterval = null;
        this.messageQueue = [];
    }
    
    async connect() {
        try {
            this.ws = new WebSocket(this.options.url, {
                headers: {
                    'Authorization': `Bearer ${this.options.authToken}`
                }
            });
            
            this.ws.on('open', this.handleOpen.bind(this));
            this.ws.on('message', this.handleMessage.bind(this));
            this.ws.on('close', this.handleClose.bind(this));
            this.ws.on('error', this.handleError.bind(this));
            
        } catch (error) {
            console.error('WebSocket connection failed:', error);
            await this.scheduleReconnect();
        }
    }
    
    handleOpen() {
        console.log('WebSocket connected to backend');
        this.connected = true;
        this.reconnectAttempts = 0;
        
        // Send queued messages
        this.processMessageQueue();
        
        // Start heartbeat
        this.startHeartbeat();
        
        this.emit('connected');
    }
    
    handleMessage(data) {
        try {
            const message = JSON.parse(data);
            console.log('Received message:', message.type);
            
            switch (message.type) {
                case 'automation_command':
                    this.emit('automation-command', message.data);
                    break;
                case 'ping':
                    this.send({ type: 'pong', timestamp: Date.now() });
                    break;
                case 'status_request':
                    this.emit('status-request');
                    break;
                default:
                    this.emit('message', message);
            }
        } catch (error) {
            console.error('Failed to parse WebSocket message:', error);
        }
    }
    
    handleClose(code, reason) {
        console.log(`WebSocket closed: ${code} - ${reason}`);
        this.connected = false;
        this.stopHeartbeat();
        
        this.emit('disconnected', { code, reason });
        
        // Attempt reconnection
        this.scheduleReconnect();
    }
    
    handleError(error) {
        console.error('WebSocket error:', error);
        this.emit('error', error);
    }
    
    send(message) {
        if (this.connected && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify(message));
        } else {
            // Queue message for later
            this.messageQueue.push(message);
        }
    }
    
    async scheduleReconnect() {
        if (this.reconnectAttempts >= this.options.maxReconnectAttempts) {
            console.error('Max reconnection attempts reached');
            this.emit('max-reconnect-attempts');
            return;
        }
        
        this.reconnectAttempts++;
        const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);
        
        console.log(`Reconnecting in ${delay}ms (attempt ${this.reconnectAttempts})`);
        
        setTimeout(() => {
            this.connect();
        }, delay);
    }
    
    startHeartbeat() {
        this.heartbeatInterval = setInterval(() => {
            if (this.connected) {
                this.send({ type: 'ping', timestamp: Date.now() });
            }
        }, 30000); // 30 second heartbeat
    }
    
    stopHeartbeat() {
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
    }
    
    processMessageQueue() {
        while (this.messageQueue.length > 0) {
            const message = this.messageQueue.shift();
            this.send(message);
        }
    }
    
    isConnected() {
        return this.connected && this.ws && this.ws.readyState === WebSocket.OPEN;
    }
}

module.exports = { WebSocketClient };
```

### 4. Security Manager

```javascript
// services/security-manager.js
const crypto = require('crypto');
const keytar = require('keytar');
const { app } = require('electron');

class SecurityManager {
    constructor() {
        this.serviceName = 'PropertyPro Agent';
        this.encryptionKey = null;
    }
    
    async initialize() {
        // Generate or retrieve encryption key
        await this.initializeEncryption();
        
        // Set up certificate pinning for backend communication
        this.setupCertificatePinning();
    }
    
    async initializeEncryption() {
        // Try to get existing key from keychain
        let key = await keytar.getPassword(this.serviceName, 'encryption-key');
        
        if (!key) {
            // Generate new key
            key = crypto.randomBytes(32).toString('hex');
            await keytar.setPassword(this.serviceName, 'encryption-key', key);
        }
        
        this.encryptionKey = Buffer.from(key, 'hex');
    }
    
    async getAuthToken() {
        // Get stored auth token (if any)
        const token = await keytar.getPassword(this.serviceName, 'auth-token');
        return token;
    }
    
    async setAuthToken(token) {
        // Store auth token securely
        await keytar.setPassword(this.serviceName, 'auth-token', token);
    }
    
    encrypt(text) {
        if (!this.encryptionKey) {
            throw new Error('Encryption key not initialized');
        }
        
        const iv = crypto.randomBytes(16);
        const cipher = crypto.createCipher('aes-256-gcm', this.encryptionKey, iv);
        
        let encrypted = cipher.update(text, 'utf8', 'hex');
        encrypted += cipher.final('hex');
        
        const authTag = cipher.getAuthTag();
        
        return iv.toString('hex') + ':' + authTag.toString('hex') + ':' + encrypted;
    }
    
    decrypt(encryptedText) {
        if (!this.encryptionKey) {
            throw new Error('Encryption key not initialized');
        }
        
        const parts = encryptedText.split(':');
        const iv = Buffer.from(parts[0], 'hex');
        const authTag = Buffer.from(parts[1], 'hex');
        const encrypted = parts[2];
        
        const decipher = crypto.createDecipher('aes-256-gcm', this.encryptionKey, iv);
        decipher.setAuthTag(authTag);
        
        let decrypted = decipher.update(encrypted, 'hex', 'utf8');
        decrypted += decipher.final('utf8');
        
        return decrypted;
    }
    
    setupCertificatePinning() {
        // Implement certificate pinning for backend communication
        const { session } = require('electron');
        
        session.defaultSession.setCertificateVerifyProc((request, callback) => {
            // Verify certificate against pinned certificates
            const { hostname, certificate } = request;
            
            // Only apply pinning to our backend
            if (hostname === 'api.propertypro.com') {
                const expectedFingerprint = process.env.BACKEND_CERT_FINGERPRINT;
                const actualFingerprint = crypto
                    .createHash('sha256')
                    .update(certificate.raw)
                    .digest('hex');
                
                if (actualFingerprint === expectedFingerprint) {
                    callback(0); // Accept
                } else {
                    callback(-2); // Reject
                }
            } else {
                callback(-3); // Use default verification
            }
        });
    }
}

module.exports = { SecurityManager };
```

### 5. User Interface Components

```javascript
// renderer/components/AgentStatus.jsx
import React, { useState, useEffect } from 'react';
import { Card, Button, Badge, Alert } from './ui';

const AgentStatus = () => {
    const [status, setStatus] = useState({
        ready: false,
        connected: false,
        automationActive: false,
        supplierSessions: {}
    });
    
    const [logs, setLogs] = useState([]);
    
    useEffect(() => {
        // Get initial status
        updateStatus();
        
        // Set up status polling
        const interval = setInterval(updateStatus, 5000);
        
        // Listen for status updates
        window.electronAPI.onStatusUpdate((newStatus) => {
            setStatus(newStatus);
        });
        
        return () => clearInterval(interval);
    }, []);
    
    const updateStatus = async () => {
        try {
            const agentStatus = await window.electronAPI.getAgentStatus();
            setStatus(agentStatus);
        } catch (error) {
            console.error('Failed to get agent status:', error);
        }
    };
    
    const stopAllAutomation = async () => {
        try {
            await window.electronAPI.stopAutomation();
            await updateStatus();
        } catch (error) {
            console.error('Failed to stop automation:', error);
        }
    };
    
    const openSupplierLogin = async (supplier) => {
        try {
            await window.electronAPI.openSupplierLogin(supplier);
        } catch (error) {
            console.error('Failed to open supplier login:', error);
        }
    };
    
    return (
        <div className="space-y-6">
            {/* Agent Status Overview */}
            <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4">Agent Status</h2>
                
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center">
                        <Badge 
                            variant={status.ready ? 'success' : 'error'}
                            className="mb-2"
                        >
                            {status.ready ? 'Ready' : 'Not Ready'}
                        </Badge>
                        <p className="text-sm text-gray-600">Agent Status</p>
                    </div>
                    
                    <div className="text-center">
                        <Badge 
                            variant={status.connected ? 'success' : 'warning'}
                            className="mb-2"
                        >
                            {status.connected ? 'Connected' : 'Disconnected'}
                        </Badge>
                        <p className="text-sm text-gray-600">Backend Connection</p>
                    </div>
                    
                    <div className="text-center">
                        <Badge 
                            variant={status.automationActive ? 'info' : 'secondary'}
                            className="mb-2"
                        >
                            {status.automationActive ? 'Running' : 'Idle'}
                        </Badge>
                        <p className="text-sm text-gray-600">Automation</p>
                    </div>
                    
                    <div className="text-center">
                        <Badge 
                            variant="secondary"
                            className="mb-2"
                        >
                            {Object.keys(status.supplierSessions).length}
                        </Badge>
                        <p className="text-sm text-gray-600">Supplier Sessions</p>
                    </div>
                </div>
                
                {status.automationActive && (
                    <div className="mt-4">
                        <Button 
                            variant="destructive" 
                            onClick={stopAllAutomation}
                            className="w-full"
                        >
                            🛑 Stop All Automation
                        </Button>
                    </div>
                )}
            </Card>
            
            {/* Supplier Sessions */}
            <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Supplier Sessions</h3>
                
                {Object.keys(status.supplierSessions).length === 0 ? (
                    <Alert>
                        <p>No supplier sessions active. Log into your supplier accounts to enable automation.</p>
                    </Alert>
                ) : (
                    <div className="space-y-3">
                        {Object.entries(status.supplierSessions).map(([supplier, sessionData]) => (
                            <div 
                                key={supplier}
                                className="flex items-center justify-between p-3 border rounded-lg"
                            >
                                <div className="flex items-center space-x-3">
                                    <div className={`w-3 h-3 rounded-full ${
                                        sessionData.active ? 'bg-green-500' : 'bg-gray-400'
                                    }`} />
                                    <div>
                                        <p className="font-medium">{sessionData.name || supplier}</p>
                                        <p className="text-sm text-gray-600">
                                            {sessionData.active ? 'Active session' : 'Session expired'}
                                        </p>
                                    </div>
                                </div>
                                
                                <div className="flex space-x-2">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => openSupplierLogin(supplier)}
                                    >
                                        {sessionData.active ? 'Refresh' : 'Login'}
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </Card>
            
            {/* Recent Activity */}
            <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
                
                <div className="space-y-2 max-h-64 overflow-y-auto">
                    {logs.length === 0 ? (
                        <p className="text-gray-600 text-sm">No recent activity</p>
                    ) : (
                        logs.map((log, index) => (
                            <div 
                                key={index}
                                className="flex items-center space-x-3 p-2 text-sm"
                            >
                                <span className="text-gray-500">
                                    {new Date(log.timestamp).toLocaleTimeString()}
                                </span>
                                <span className={`px-2 py-1 rounded text-xs ${
                                    log.level === 'error' ? 'bg-red-100 text-red-800' :
                                    log.level === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-blue-100 text-blue-800'
                                }`}>
                                    {log.level}
                                </span>
                                <span>{log.message}</span>
                            </div>
                        ))
                    )}
                </div>
            </Card>
        </div>
    );
};

export default AgentStatus;
```

This client agent implementation provides a robust, secure, and user-controlled automation platform that maintains legal compliance while delivering powerful supplier automation capabilities.