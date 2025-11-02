/**
 * Browser Automation - Playwright-based supplier automation
 * 
 * Core features:
 * - Product search across multiple suppliers
 * - Order placement with user confirmation
 * - Session management (login status checking)
 * - Zero credential storage (user logs in manually)
 */

const { chromium } = require('playwright')
const fs = require('fs')
const path = require('path')
const LowesAutomation = require('./suppliers/lowes')
const GraingerAutomation = require('./suppliers/grainger')
const HDSupplyAutomation = require('./suppliers/hdsupply')

class BrowserAutomation {
  constructor() {
    this.browser = null
    this.context = null
    this.isReady = false
    this.extensions = []
    this.extensionPaths = []
    
    // Track open tabs per supplier
    this.activeTabs = new Map() // supplier -> page
    this.screenshotInterval = null
    
    // Supplier automations
    this.suppliers = {
      'lowes.com': new LowesAutomation(),
      'grainger.com': new GraingerAutomation(),
      'hdsupply.com': new HDSupplyAutomation()
    }
  }

  /**
   * Initialize browser automation (headed, optional extensions)
   */
  async initialize(options = {}) {
    console.log('[BrowserAutomation] Initializing Playwright (headed) ...')
    const {
      autoDetectExtensions = true,
      extensions = [],
      devtools = false,
    } = options

    try {
      // Optionally detect and prepare extensions
      if (autoDetectExtensions) {
        await this.detectExtensions()
        await this.loadExtensions(extensions)
      }

      const args = []
      if (this.extensionPaths.length > 0) {
        const joined = this.extensionPaths.join(',')
        args.push(`--disable-extensions-except=${joined}`)
        args.push(`--load-extension=${joined}`)
      }

      // Launch persistent browser context to maintain login sessions
      this.browser = await chromium.launchPersistentContext(
        path.resolve(process.cwd(), './user-data'),
        {
          headless: false, // Visible browser for user agency
          viewport: { width: 1280, height: 800 },
          userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          permissions: ['geolocation', 'notifications'],
          devtools,
          args,
        }
      )

      this.isReady = true
      console.log('[BrowserAutomation] Browser initialized successfully')
      if (this.extensionPaths.length) {
        console.log(`[BrowserAutomation] Loaded extensions: ${this.extensionPaths.length}`)
      }
    } catch (error) {
      console.error('[BrowserAutomation] Initialization error:', error)
      throw error
    }
  }

  /**
   * Auto-detect browser extensions from common locations
   */
  async detectExtensions() {
    console.log('[BrowserAutomation] Auto-detecting browser extensions ...')
    const home = process.env.HOME || process.env.USERPROFILE || ''
    const candidates = [
      path.join(home, 'Library/Application Support/Google/Chrome/Default/Extensions'), // macOS
      path.join(process.env.LOCALAPPDATA || '', 'Google/Chrome/User Data/Default/Extensions'), // Windows
      path.join(home, '.config/google-chrome/Default/Extensions'), // Linux
      path.join(__dirname, '../../extensions'), // project custom
    ]

    const found = []
    for (const dir of candidates) {
      try {
        if (!dir || !fs.existsSync(dir)) continue
        for (const ext of fs.readdirSync(dir)) {
          const extDir = path.join(dir, ext)
          if (!fs.statSync(extDir).isDirectory()) continue
          const versions = fs.readdirSync(extDir).filter(v => {
            try { return fs.statSync(path.join(extDir, v)).isDirectory() } catch { return false }
          })
          if (versions.length === 0) continue
          const latest = versions.sort().reverse()[0]
          const full = path.join(extDir, latest)
          const manifestPath = path.join(full, 'manifest.json')
          if (!fs.existsSync(manifestPath)) continue
          try {
            const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
            found.push({
              id: ext,
              name: manifest.name || ext,
              version: latest,
              path: full,
              description: manifest.description || '',
            })
          } catch (e) {
            console.warn(`[BrowserAutomation] Failed to parse manifest for ${ext}:`, e.message)
          }
        }
      } catch (scanErr) {
        console.warn(`[BrowserAutomation] Error scanning ${dir}:`, scanErr.message)
      }
    }

    this.extensions = found
    console.log(`[BrowserAutomation] Detected ${found.length} extensions`)
    return found
  }

  /**
   * Select and map extension paths to load
   */
  async loadExtensions(requested = []) {
    this.extensionPaths = []
    if (!this.extensions.length) await this.detectExtensions()

    if (requested && requested.length) {
      for (const id of requested) {
        const hit = this.extensions.find(e => e.id === id || e.name === id)
        if (hit) this.extensionPaths.push(hit.path)
        else if (fs.existsSync(id)) this.extensionPaths.push(id)
      }
    } else {
      // Default: pick common helpful extensions
      const popular = this.extensions.filter(e =>
        /ublock|adblock|lastpass|1password|bitwarden|metamask|honey/i.test(e.name || '')
      )
      this.extensionPaths = popular.map(e => e.path)
    }
    console.log(`[BrowserAutomation] Prepared ${this.extensionPaths.length} extension paths`)
    return this.extensionPaths
  }

  /**
   * List detected extensions
   */
  getExtensions() {
    return this.extensions || []
  }

  /**
   * Get a specific extension by id or name
   */
  getExtension(idOrName) {
    if (!idOrName) return null
    return (this.extensions || []).find(e => e.id === idOrName || e.name === idOrName) || null
  }

  /**
   * Take a screenshot of the first available page (or a new one)
   */
  async takeScreenshot(filepath) {
    if (!this.browser) throw new Error('Browser not initialized')
    const pages = this.browser.pages()
    const page = pages && pages.length ? pages[0] : await this.browser.newPage()
    await page.bringToFront()
    await page.screenshot({ path: filepath, fullPage: true })
    return filepath
  }

  /**
   * Open DevTools (requires launching with devtools: true)
   */
  async openDevTools() {
    // Playwright opens DevTools only when launched with { devtools: true }
    // Bring the first page to front so the user can open DevTools manually with Cmd+Alt+I
    if (!this.browser) return false
    const pages = this.browser.pages()
    if (pages && pages.length) {
      await pages[0].bringToFront()
      return true
    }
    return false
  }

  /**
   * Search products across multiple suppliers in SEPARATE TABS
   */
  async searchProducts({ suppliers, query, filters = {} }) {
    console.log(`[BrowserAutomation] Searching for "${query}" across ${suppliers.length} suppliers in separate tabs`)
    
    const allResults = []

    // Open all suppliers in separate tabs simultaneously
    const searchPromises = suppliers.map(async (supplier, index) => {
      try {
        const automation = this.suppliers[supplier]
        
        if (!automation) {
          console.warn(`[BrowserAutomation] No automation found for ${supplier}`)
          return []
        }

        // Check if logged in
        const isLoggedIn = await this.checkSession(supplier)
        if (!isLoggedIn) {
          console.warn(`[BrowserAutomation] Not logged in to ${supplier}`)
          // Results will be limited or unavailable
        }

        // Create new tab for this supplier
        const page = await this.browser.newPage()
        
        // Track this tab
        this.activeTabs.set(supplier, page)
        
        console.log(`[BrowserAutomation] Opening ${supplier} in tab ${index + 1}...`)
        
        const results = await automation.searchProducts(page, query, filters)
        
        // Keep tab open for user to see
        console.log(`[BrowserAutomation] Found ${results.length} products from ${supplier} (tab remains open)`)
        
        return results.map(r => ({
          ...r,
          supplier,
          retrieved_at: new Date().toISOString()
        }))
      } catch (error) {
        console.error(`[BrowserAutomation] Error searching ${supplier}:`, error)
        return []
      }
    })

    // Wait for all searches to complete
    const resultsArrays = await Promise.all(searchPromises)
    
    // Flatten results
    for (const results of resultsArrays) {
      allResults.push(...results)
    }
    
    console.log(`[BrowserAutomation] Total: ${allResults.length} products across ${suppliers.length} tabs`)
    console.log(`[BrowserAutomation] ${this.activeTabs.size} tabs tracked for streaming`)

    return allResults
  }

  /**
   * Place order on supplier website
   */
  async placeOrder({ supplier, items }) {
    console.log(`[BrowserAutomation] Placing order on ${supplier}`)
    
    const automation = this.suppliers[supplier]
    
    if (!automation) {
      throw new Error(`No automation available for ${supplier}`)
    }

    // Check login status
    const isLoggedIn = await this.checkSession(supplier)
    
    if (!isLoggedIn) {
      throw new Error(`Not logged in to ${supplier}. Please log in manually.`)
    }

    const page = await this.browser.newPage()
    
    try {
      const result = await automation.placeOrder(page, items)
      
      await page.close()
      
      return result
    } catch (error) {
      await page.close()
      throw error
    }
  }

  /**
   * Check if user is logged into supplier website
   */
  async checkSession(supplier) {
    const automation = this.suppliers[supplier]
    
    if (!automation) {
      return false
    }

    const page = await this.browser.newPage()
    
    try {
      const isLoggedIn = await automation.checkLogin(page)
      await page.close()
      return isLoggedIn
    } catch (error) {
      await page.close()
      return false
    }
  }

  /**
   * Open login page for user to authenticate manually
   */
  async openLoginPage(supplier) {
    const automation = this.suppliers[supplier]
    
    if (!automation) {
      throw new Error(`No automation available for ${supplier}`)
    }

    const page = await this.browser.newPage()
    await automation.navigateToLogin(page)
    
    // Return page so it stays open for user to complete login
    return page
  }
  
  /**
   * Open supplier homepage in new tab
   */
  async openSupplierTab(supplier) {
    console.log(`[BrowserAutomation] Opening ${supplier} in new tab`)
    
    // Close existing tab if open
    if (this.activeTabs.has(supplier)) {
      const existingPage = this.activeTabs.get(supplier)
      await existingPage.close().catch(() => {})
    }
    
    const supplierUrls = {
      'hdsupply.com': 'https://www.hdsupply.com',
      'grainger.com': 'https://www.grainger.com',
      'lowes.com': 'https://www.lowes.com/pro'
    }
    
    const url = supplierUrls[supplier] || `https://${supplier}`
    const page = await this.browser.newPage()
    
    // Track this tab
    this.activeTabs.set(supplier, page)
    
    await page.goto(url, { waitUntil: 'networkidle' })
    await page.bringToFront()
    
    console.log(`[BrowserAutomation] ${supplier} opened in new tab`)
    return page
  }
  
  /**
   * Capture screenshot of a specific supplier tab
   */
  async captureTabScreenshot(supplier) {
    if (!this.activeTabs.has(supplier)) {
      return null
    }
    
    try {
      const page = this.activeTabs.get(supplier)
      const screenshot = await page.screenshot({ 
        type: 'jpeg',
        quality: 70,
        fullPage: false
      })
      
      return screenshot.toString('base64')
    } catch (error) {
      console.error(`[BrowserAutomation] Screenshot failed for ${supplier}:`, error.message)
      return null
    }
  }
  
  /**
   * Capture screenshots of all active tabs
   */
  async captureAllTabScreenshots() {
    const screenshots = {}
    
    for (const [supplier, page] of this.activeTabs.entries()) {
      try {
        const screenshot = await page.screenshot({ 
          type: 'jpeg',
          quality: 70,
          fullPage: false
        })
        screenshots[supplier] = screenshot.toString('base64')
      } catch (error) {
        console.error(`[BrowserAutomation] Screenshot failed for ${supplier}:`, error.message)
      }
    }
    
    return screenshots
  }
  
  /**
   * Start screenshot streaming for active tabs
   */
  startScreenshotStreaming(callback, intervalMs = 2000) {
    this.stopScreenshotStreaming() // Clear any existing interval
    
    console.log(`[BrowserAutomation] Starting screenshot streaming (${intervalMs}ms interval)`)
    
    this.screenshotInterval = setInterval(async () => {
      if (this.activeTabs.size > 0) {
        const screenshots = await this.captureAllTabScreenshots()
        if (Object.keys(screenshots).length > 0) {
          callback(screenshots)
        }
      }
    }, intervalMs)
  }
  
  /**
   * Stop screenshot streaming
   */
  stopScreenshotStreaming() {
    if (this.screenshotInterval) {
      clearInterval(this.screenshotInterval)
      this.screenshotInterval = null
      console.log('[BrowserAutomation] Screenshot streaming stopped')
    }
  }
  
  /**
   * Get active tab URLs
   */
  getActiveTabUrls() {
    const urls = {}
    for (const [supplier, page] of this.activeTabs.entries()) {
      urls[supplier] = page.url()
    }
    return urls
  }

  /**
   * Test login functionality
   */
  async testLogin(supplier) {
    console.log(`[BrowserAutomation] Testing login for ${supplier}`)
    
    try {
      const page = await this.openLoginPage(supplier)
      
      // Wait for user to complete login
      await page.waitForNavigation({ timeout: 60000 })
      
      const isLoggedIn = await this.checkSession(supplier)
      
      await page.close()
      
      return { success: isLoggedIn, supplier }
    } catch (error) {
      console.error(`[BrowserAutomation] Test login error:`, error)
      return { success: false, error: error.message }
    }
  }

  /**
   * Get all open tabs/pages
   */
  async getOpenTabs() {
    if (!this.browser) return []
    const pages = this.browser.pages()
    return pages.map((page, index) => ({
      index,
      url: page.url(),
      title: page.title()
    }))
  }
  
  /**
   * Close all tabs except the first one
   */
  async closeExtraTabs() {
    if (!this.browser) return
    const pages = this.browser.pages()
    for (let i = 1; i < pages.length; i++) {
      await pages[i].close()
    }
    console.log(`[BrowserAutomation] Closed ${pages.length - 1} extra tabs`)
  }
  
  /**
   * Cleanup resources
   */
  async cleanup() {
    this.stopScreenshotStreaming()
    this.activeTabs.clear()
    
    if (this.browser) {
      await this.browser.close()
      this.isReady = false
      console.log('[BrowserAutomation] Browser closed')
    }
  }
}

module.exports = { BrowserAutomation }
