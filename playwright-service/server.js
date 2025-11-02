const express = require('express');
const { chromium } = require('playwright');
const cors = require('cors');
const { Server } = require('socket.io');
const http = require('http');
const { v4: uuidv4 } = require('uuid');
require('dotenv').config();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['*'],
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['*'],
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));

// Global state
let browser = null;
let isInitialized = false;
let activeSessions = new Map();

// Supplier configurations
const SUPPLIERS = {
  'hdsupply.com': {
    name: 'HD Supply Solutions',
    searchUrl: 'https://www.hdsupplysolutions.com/search?text=',
    searchSelector: 'input[name="search"], .search-input',
    productSelector: '.product-card, [data-testid="product-card"]',
    priceSelector: '.price, [data-testid="price"], .price-value',
    nameSelector: '.product-title, [data-testid="product-title"] h3, h3.product-title'
  },
  'grainger.com': {
    name: 'Grainger',
    searchUrl: 'https://www.grainger.com/search?searchQuery=',
    searchSelector: 'input[name="search"], #searchInput, .search-field',
    productSelector: '.product-item, [data-testid="product-item"]',
    priceSelector: '[data-testid="price"], .price, .product-price',
    nameSelector: '.product-title, [data-testid="product-title"], .product-title a'
  },
  'lowes.com': {
    name: "Lowe's",
    searchUrl: 'https://www.lowes.com/search?searchTerm=',
    searchSelector: 'input[placeholder*="search"], .search-input, #search-field',
    productSelector: '[data-testid="product-card"], .product-card',
    priceSelector: '[data-testid="product-price"], .sr-only + span, .price',
    nameSelector: '[data-testid="product-title"] a, .product-title a'
  }
};

// Initialize Playwright browser
async function initializeBrowser() {
  if (browser && browser.isConnected()) {
    return browser;
  }

  try {
    console.log('Initializing Playwright browser...');
    
    browser = await chromium.launch({
      headless: process.env.PLAYWRIGHT_HEADLESS === 'true',
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-features=VizDisplayCompositor',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu'
      ]
    });

    // Create a default context with stealth settings
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 (PropertyProcurementAgent/1.0)',
      locale: 'en-US',
      timezoneId: 'America/New_York'
    });

    // Add stealth scripts
    await context.addInitScript(() => {
      Object.defineProperty(navigator, 'webdriver', {
        get: () => undefined,
      });
    });

    isInitialized = true;
    console.log('Playwright browser initialized successfully');
    
    return browser;
  } catch (error) {
    console.error('Failed to initialize Playwright:', error);
    throw error;
  }
}

// Utility: Rate limiting
class RateLimiter {
  constructor(maxRequests = 10, timeWindow = 60000) {
    this.requests = new Map();
    this.maxRequests = maxRequests;
    this.timeWindow = timeWindow;
  }

  canMakeRequest(domain) {
    const now = Date.now();
    const requests = this.requests.get(domain) || [];
    
    // Remove old requests
    const validRequests = requests.filter(time => now - time < this.timeWindow);
    
    if (validRequests.length >= this.maxRequests) {
      return false;
    }
    
    validRequests.push(now);
    this.requests.set(domain, validRequests);
    return true;
  }
}

const rateLimiter = new RateLimiter();

// Utility: Screenshot capture
async function captureScreenshot(page, sessionId, supplier) {
  try {
    const filename = `${sessionId}-${supplier.replace('.', '')}-${Date.now()}.png`;
    const filepath = `./screenshots/${filename}`;
    
    await page.screenshot({
      path: filepath,
      fullPage: true
    });
    
    return filename;
  } catch (error) {
    console.error('Screenshot capture failed:', error);
    return null;
  }
}

// Extract product data from page
async function extractProductData(page, supplier, query) {
  const config = SUPPLIERS[supplier];
  const products = [];

  try {
    // Wait for product grid to load
    await page.waitForSelector(config.productSelector, { timeout: 15000 });

    // Extract product information
    const extractedProducts = await page.evaluate((config, query) => {
      const productCards = document.querySelectorAll(config.productSelector);
      const results = [];

      productCards.forEach((card, index) => {
        if (index >= 10) return; // Limit to prevent overload

        try {
          // Extract name
          let name = '';
          if (config.nameSelector) {
            const nameElement = card.querySelector(config.nameSelector);
            if (nameElement) {
              name = nameElement.textContent.trim();
            }
          }
          if (!name) {
            const fallbackName = card.querySelector('h1, h2, h3, h4, [class*="title"], [class*="name"]');
            if (fallbackName) {
              name = fallbackName.textContent.trim();
            }
          }

          // Extract price
          let price = null;
          let priceText = '';
          if (config.priceSelector) {
            const priceElement = card.querySelector(config.priceSelector);
            if (priceElement) {
              priceText = priceElement.textContent.trim();
              const priceMatch = priceText.match(/\$?([\d,]+\.?\d{0,2})/);
              if (priceMatch) {
                price = parseFloat(priceMatch[1].replace(/,/g, ''));
              }
            }
          }
          if (!price) {
            const fallbackPrice = card.querySelector('[class*="price"], .price, [data-price]');
            if (fallbackPrice) {
              const priceMatch = fallbackPrice.textContent.match(/\$?([\d,]+\.?\d{0,2})/);
              if (priceMatch) {
                price = parseFloat(priceMatch[1].replace(/,/g, ''));
                priceText = fallbackPrice.textContent.trim();
              }
            }
          }

          // Extract availability
          let availability = 'unknown';
          const availabilityElement = card.querySelector('[class*="stock"], [class*="availability"], [data-stock]');
          if (availabilityElement) {
            const stockText = availabilityElement.textContent.toLowerCase();
            if (stockText.includes('in stock') || stockText.includes('available')) {
              availability = 'InStock';
            } else if (stockText.includes('out of stock') || stockText.includes('unavailable')) {
              availability = 'OutOfStock';
            } else {
              availability = 'LimitedAvailability';
            }
          }

          // Extract URL
          let url = '';
          const linkElement = card.querySelector('a');
          if (linkElement && linkElement.href) {
            url = linkElement.href;
          }

          // Extract image
          let image = '';
          const imageElement = card.querySelector('img');
          if (imageElement && imageElement.src) {
            image = imageElement.src;
          }

          // Only add if we have meaningful data
          if (name || price !== null) {
            results.push({
              name: name || `${query} - Product`,
              price: price || 0,
              priceDisplay: priceText || 'Price unavailable',
              url: url || '',
              image: image || '',
              availability: availability,
              supplier: supplier,
              extractedAt: new Date().toISOString()
            });
          }
        } catch (error) {
          console.error('Error extracting product data:', error);
        }
      });

      return results;
    }, config, query);

    return extractedProducts;
  } catch (error) {
    console.error('Product extraction failed:', error);
    return [];
  }
}

// Scrape supplier function
async function scrapeSupplier(supplier, query, sessionId) {
  const config = SUPPLIERS[supplier];
  if (!config) {
    throw new Error(`Supplier ${supplier} not supported`);
  }

  // Rate limiting check
  if (!rateLimiter.canMakeRequest(supplier)) {
    throw new Error(`Rate limit exceeded for ${supplier}`);
  }

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });

  const page = await context.newPage();

  try {
    console.log(`[${sessionId}] Starting scrape for ${supplier}: ${query}`);

    // Block unnecessary resources for performance
    await page.route('**/*', (route) => {
      const resourceType = route.request().resourceType();
      if (['image', 'stylesheet', 'font', 'media'].includes(resourceType)) {
        route.abort();
      } else {
        route.continue();
      }
    });

    // Navigate to search
    const searchUrl = config.searchUrl + encodeURIComponent(query);
    console.log(`[${sessionId}] Navigating to: ${searchUrl}`);
    
    await page.goto(searchUrl, {
      waitUntil: 'networkidle',
      timeout: 30000
    });

    // Wait for search results
    await page.waitForSelector(config.productSelector, { timeout: 20000 });

    // Handle potential popups/modals
    try {
      await page.click('button:has-text("Accept"), button:has-text("Allow"), [data-testid="cookie-accept"]', 
        { timeout: 2000 });
    } catch (e) {
      // No cookie popup found, continue
    }

    // Extract product data
    const products = await extractProductData(page, supplier, query);

    // Capture screenshot for audit
    const screenshot = await captureScreenshot(page, sessionId, supplier);

    console.log(`[${sessionId}] Found ${products.length} products from ${supplier}`);

    return {
      supplier: config.name,
      products: products,
      screenshot: screenshot,
      success: true,
      timestamp: new Date().toISOString()
    };

  } catch (error) {
    console.error(`[${sessionId}] Scraping failed for ${supplier}:`, error.message);
    
    return {
      supplier: config.name,
      products: [],
      error: error.message,
      success: false,
      timestamp: new Date().toISOString()
    };
  } finally {
    await page.close();
    await context.close();
  }
}

// WebSocket events
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  socket.on('execute_search', async (data) => {
    const { sessionId, suppliers, query } = data;
    
    try {
      socket.emit('progress', {
        sessionId,
        message: 'Initializing browser automation...',
        progress: 0
      });

      // Ensure browser is initialized
      await initializeBrowser();

      const results = [];

      for (let i = 0; i < suppliers.length; i++) {
        const supplier = suppliers[i];
        
        socket.emit('progress', {
          sessionId,
          message: `Searching ${SUPPLIERS[supplier]?.name || supplier}...`,
          progress: (i / suppliers.length) * 100
        });

        const result = await scrapeSupplier(supplier, query, sessionId);
        results.push(result);

        socket.emit('supplier_complete', {
          sessionId,
          supplier: supplier,
          result: result
        });

        // Small delay between suppliers to be respectful
        if (i < suppliers.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      socket.emit('search_complete', {
        sessionId,
        results: results,
        message: 'Search completed successfully'
      });

    } catch (error) {
      socket.emit('error', {
        sessionId,
        message: error.message
      });
    }
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// REST API Routes

// Health check
app.get('/health', async (req, res) => {
  try {
    const browserStatus = browser && browser.isConnected() ? 'connected' : 'disconnected';
    
    res.json({
      status: 'ok',
      service: 'Comet Playwright Automation Service',
      version: '1.0.0',
      browser: browserStatus,
      initialized: isInitialized,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      message: error.message
    });
  }
});

// List supported suppliers
app.get('/suppliers', (req, res) => {
  const suppliersList = Object.entries(SUPPLIERS).map(([key, config]) => ({
    domain: key,
    name: config.name,
    supported: true
  }));

  res.json({
    suppliers: suppliersList,
    count: suppliersList.length
  });
});

// Manual search endpoint
app.post('/search', async (req, res) => {
  const { suppliers, query, sessionId } = req.body;

  if (!query || !suppliers || !Array.isArray(suppliers)) {
    return res.status(400).json({
      error: 'Missing required fields: suppliers (array), query'
    });
  }

  const searchSessionId = sessionId || uuidv4();

  try {
    await initializeBrowser();

    const results = [];

    for (const supplier of suppliers) {
      const result = await scrapeSupplier(supplier, query, searchSessionId);
      results.push(result);
    }

    res.json({
      sessionId: searchSessionId,
      query: query,
      results: results,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Search failed:', error);
    res.status(500).json({
      error: error.message,
      sessionId: searchSessionId
    });
  }
});

// Individual supplier endpoints
app.post('/scrape/:supplier', async (req, res) => {
  const { supplier } = req.params;
  const { query, sessionId } = req.body;

  if (!query) {
    return res.status(400).json({
      error: 'Missing query parameter'
    });
  }

  const searchSessionId = sessionId || uuidv4();

  try {
    await initializeBrowser();
    const result = await scrapeSupplier(supplier, query, searchSessionId);

    res.json({
      sessionId: searchSessionId,
      query: query,
      result: result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error(`${supplier} scraping failed:`, error);
    res.status(500).json({
      error: error.message,
      sessionId: searchSessionId,
      supplier: supplier
    });
  }
});

// Kill switch endpoint for emergency stop
app.post('/emergency-stop', (req, res) => {
  console.log('Emergency stop activated');
  
  // Close all active browser contexts
  if (browser) {
    browser.contexts().forEach(context => {
      context.close();
    });
  }

  res.json({
    message: 'Emergency stop activated',
    timestamp: new Date().toISOString()
  });
});

// Error handling
app.use((error, req, res, next) => {
  console.error('Express error:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

// Start server
const PORT = process.env.PORT || 3001;

server.listen(PORT, async () => {
  console.log(`Comet Playwright Service running on port ${PORT}`);
  console.log('Supported suppliers:', Object.keys(SUPPLIERS).join(', '));
  
  try {
    await initializeBrowser();
    console.log('✅ Browser automation ready');
  } catch (error) {
    console.error('❌ Failed to initialize browser:', error);
  }
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('Shutting down gracefully...');
  if (browser) {
    await browser.close();
  }
  server.close(() => {
    process.exit(0);
  });
});

process.on('SIGINT', async () => {
  console.log('Shutting down gracefully...');
  if (browser) {
    await browser.close();
  }
  server.close(() => {
    process.exit(0);
  });
});

module.exports = { app, server, io };