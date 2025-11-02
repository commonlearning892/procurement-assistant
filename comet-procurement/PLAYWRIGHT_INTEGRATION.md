# Playwright Integration Guide

## Overview

This document explains how to integrate real browser automation using Playwright to replace the current demonstration scraping system.

## Current Architecture

```
Frontend (React) 
    ↓
Search Coordinator (Supabase Edge Function)
    ↓
Scraper Functions (Deno - HTTP only)
    ↓
Supplier Websites (Limited - HTML only)
```

**Limitation**: Deno Edge Functions cannot run Playwright (requires Node.js and browser binaries).

## Target Architecture

```
Frontend (React)
    ↓
Search Coordinator (Supabase Edge Function)
    ↓
Playwright Service (Node.js + Playwright)
    ↓
Real Browser Automation
    ↓
Supplier Websites (Full JavaScript execution)
```

---

## Implementation Steps

### Step 1: Deploy Playwright Service

#### Option A: Railway Deployment (Recommended)

1. **Create Playwright Service**:

```bash
# Create new directory
mkdir playwright-service
cd playwright-service

# Initialize Node.js project
npm init -y

# Install dependencies
npm install express playwright cors dotenv

# Install Playwright browsers
npx playwright install chromium
```

2. **Create server.js**:

```javascript
const express = require('express');
const { chromium } = require('playwright');
const cors = require('cors');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Scrape HD Supply
app.post('/scrape/hdsupply', async (req, res) => {
  const { query, sessionId } = req.body;
  let browser;
  
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    // Navigate to search
    await page.goto(`https://www.hdsupplysolutions.com/search?text=${encodeURIComponent(query)}`);
    
    // Wait for results
    await page.waitForSelector('.product-card', { timeout: 10000 });
    
    // Extract product data
    const products = await page.$$eval('.product-card', (cards) => {
      return cards.slice(0, 3).map(card => ({
        name: card.querySelector('.product-title')?.textContent?.trim() || 'Product',
        price: parseFloat(card.querySelector('.price')?.textContent?.replace(/[^0-9.]/g, '') || '0'),
        url: card.querySelector('a')?.href || '',
        availability: card.querySelector('.availability')?.textContent?.includes('In Stock') ? 'InStock' : 'Limited'
      }));
    });
    
    // Take screenshot for audit
    await page.screenshot({ path: `screenshots/${sessionId}-hdsupply.png` });
    
    res.json({
      supplier: 'HD Supply',
      products,
      screenshot: `${sessionId}-hdsupply.png`
    });
    
  } catch (error) {
    res.status(500).json({
      error: error.message,
      supplier: 'HD Supply'
    });
  } finally {
    if (browser) await browser.close();
  }
});

// Similar endpoints for Grainger and Lowes
app.post('/scrape/grainger', async (req, res) => {
  // Similar implementation
});

app.post('/scrape/lowes', async (req, res) => {
  // Similar implementation
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'Playwright Scraper' });
});

app.listen(PORT, () => {
  console.log(`Playwright service running on port ${PORT}`);
});
```

3. **Deploy to Railway**:

```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Initialize project
railway init

# Deploy
railway up
```

#### Option B: Render Deployment

1. Create account at render.com
2. New Web Service
3. Connect GitHub repo
4. Build Command: `npm install && npx playwright install chromium`
5. Start Command: `node server.js`
6. Environment: Node
7. Deploy

#### Option C: Fly.io Deployment

```dockerfile
# Dockerfile
FROM mcr.microsoft.com/playwright:v1.40.0-focal

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3000

CMD ["node", "server.js"]
```

```bash
fly launch
fly deploy
```

### Step 2: Update Supabase Edge Functions

Update scraper functions to call the Playwright service:

```typescript
// scrape-hdsupply/index.ts

Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const { query, sessionId } = await req.json();
    
    // Get Playwright service URL from environment
    const playwrightUrl = Deno.env.get('PLAYWRIGHT_SERVICE_URL');
    
    if (!playwrightUrl) {
      throw new Error('PLAYWRIGHT_SERVICE_URL not configured');
    }

    // Update progress
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    await updateProgress(sessionId, 'opening_site', 'Launching browser for HD Supply...');

    // Call Playwright service
    const response = await fetch(`${playwrightUrl}/scrape/hdsupply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${Deno.env.get('PLAYWRIGHT_API_KEY')}`
      },
      body: JSON.stringify({ query, sessionId })
    });

    if (!response.ok) {
      throw new Error(`Playwright service returned ${response.status}`);
    }

    const data = await response.json();

    await updateProgress(sessionId, 'extracting', `Found ${data.products.length} products`);

    // Insert into database
    const priceComparisons = data.products.map(product => ({
      session_id: sessionId,
      product_name: product.name,
      supplier: 'HD Supply',
      price: product.price,
      stock_status: product.availability === 'InStock' ? 'In Stock' : 'Limited',
      product_url: product.url,
      // ... rest of fields
    }));

    await fetch(`${supabaseUrl}/rest/v1/price_comparisons`, {
      method: 'POST',
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(priceComparisons)
    });

    await updateProgress(sessionId, 'completed', 'HD Supply search completed');

    return new Response(
      JSON.stringify({ data: { supplier: 'HD Supply', products: data.products } }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    return new Response(
      JSON.stringify({ error: { code: 'SCRAPING_ERROR', message: error.message } }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function updateProgress(sessionId: string, action: string, message: string) {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  
  // Fetch current log
  const sessionResp = await fetch(
    `${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}&select=action_log`,
    {
      headers: {
        'apikey': supabaseKey!,
        'Authorization': `Bearer ${supabaseKey}`
      }
    }
  );

  const sessions = await sessionResp.json();
  const currentLog = sessions?.[0]?.action_log || [];
  
  const newLog = [...currentLog, {
    timestamp: new Date().toISOString(),
    action,
    message,
    supplier: 'HD Supply'
  }];

  // Update
  await fetch(`${supabaseUrl}/rest/v1/search_sessions?id=eq.${sessionId}`, {
    method: 'PATCH',
    headers: {
      'apikey': supabaseKey!,
      'Authorization': `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action_log: newLog })
  });
}
```

### Step 3: Configure Environment Variables

In Supabase Dashboard:

1. Go to Project Settings → Edge Functions
2. Add environment variables:
   - `PLAYWRIGHT_SERVICE_URL`: Your Playwright service URL
   - `PLAYWRIGHT_API_KEY`: Secure API key for authentication

### Step 4: Advanced Scraping Techniques

#### Handle Dynamic Content

```javascript
// Wait for dynamic content
await page.waitForSelector('.product-grid');

// Wait for network idle
await page.waitForLoadState('networkidle');

// Scroll to load infinite scroll
await page.evaluate(() => {
  window.scrollTo(0, document.body.scrollHeight);
});
await page.waitForTimeout(1000);
```

#### Handle Popups and Modals

```javascript
// Dismiss cookie consent
try {
  await page.click('button:has-text("Accept")', { timeout: 2000 });
} catch (e) {
  // No cookie popup, continue
}

// Close promotional modals
const modal = page.locator('.modal');
if (await modal.isVisible()) {
  await page.click('.modal .close-button');
}
```

#### Extract Structured Data

```javascript
// Extract product grid
const products = await page.$$eval('.product-item', (items) => {
  return items.map(item => ({
    name: item.querySelector('.name')?.textContent?.trim(),
    price: parseFloat(item.querySelector('.price')?.textContent?.replace(/[^0-9.]/g, '')),
    image: item.querySelector('img')?.src,
    rating: parseFloat(item.querySelector('.rating')?.textContent),
    reviews: parseInt(item.querySelector('.review-count')?.textContent),
    sku: item.dataset.sku,
    url: item.querySelector('a')?.href
  }));
});
```

#### Handle Anti-Bot Measures

```javascript
const browser = await chromium.launch({
  headless: true,
  args: [
    '--disable-blink-features=AutomationControlled',
    '--no-sandbox'
  ]
});

const context = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  viewport: { width: 1920, height: 1080 },
  locale: 'en-US',
  timezoneId: 'America/New_York'
});

// Add stealth
await context.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', {
    get: () => false,
  });
});
```

---

## Testing the Integration

### Test Playwright Service Locally

```bash
# Start service
node server.js

# Test with curl
curl -X POST http://localhost:3000/scrape/hdsupply \
  -H "Content-Type: application/json" \
  -d '{"query": "air filter", "sessionId": "test-123"}'
```

### Test End-to-End

1. Deploy Playwright service
2. Update Edge Function environment variables
3. Redeploy Edge Functions
4. Test from frontend
5. Verify real-time updates
6. Check database for actual scraped data

---

## Monitoring and Debugging

### Add Logging

```javascript
// In Playwright service
app.post('/scrape/hdsupply', async (req, res) => {
  const startTime = Date.now();
  console.log(`[${new Date().toISOString()}] Starting scrape for ${req.body.query}`);
  
  try {
    // ... scraping logic
    
    const duration = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] Completed in ${duration}ms`);
    
  } catch (error) {
    console.error(`[${new Date().toISOString()}] Error:`, error);
  }
});
```

### Health Checks

```javascript
app.get('/health', async (req, res) => {
  try {
    const browser = await chromium.launch();
    await browser.close();
    res.json({ 
      status: 'healthy',
      browser: 'ok',
      uptime: process.uptime()
    });
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});
```

---

## Cost Optimization

### Reuse Browser Instances

```javascript
let browserInstance = null;

async function getBrowser() {
  if (!browserInstance || !browserInstance.isConnected()) {
    browserInstance = await chromium.launch();
  }
  return browserInstance;
}

app.post('/scrape/hdsupply', async (req, res) => {
  const browser = await getBrowser();
  const context = await browser.newContext();
  const page = await context.newPage();
  
  try {
    // ... scraping
  } finally {
    await context.close(); // Keep browser alive
  }
});
```

### Caching

```javascript
const NodeCache = require('node-cache');
const cache = new Cache({ stdTTL: 300 }); // 5 minutes

app.post('/scrape/hdsupply', async (req, res) => {
  const cacheKey = `hdsupply:${req.body.query}`;
  
  // Check cache
  const cached = cache.get(cacheKey);
  if (cached) {
    return res.json(cached);
  }
  
  // Scrape and cache
  const data = await scrapeHDSupply(req.body.query);
  cache.set(cacheKey, data);
  res.json(data);
});
```

---

## Security Considerations

1. **API Authentication**: Require API key for Playwright service
2. **Rate Limiting**: Prevent abuse
3. **Input Validation**: Sanitize search queries
4. **HTTPS Only**: Encrypt communication
5. **Secrets Management**: Use environment variables
6. **Browser Sandboxing**: Run in isolated containers

---

## Alternative Solutions

### 1. Cloud Browser Services

**Browserless.io**:
```javascript
const response = await fetch('https://chrome.browserless.io/content', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${BROWSERLESS_TOKEN}`
  },
  body: JSON.stringify({
    url: searchUrl,
    waitFor: '.product-grid'
  })
});
```

**Apify**:
```javascript
const ApifyClient = require('apify-client');
const client = new ApifyClient({ token: APIFY_TOKEN });

const run = await client.actor('apify/web-scraper').call({
  startUrls: [{ url: searchUrl }],
  pageFunction: async ({ page }) => {
    return await page.$$eval('.product', /* ... */);
  }
});
```

### 2. Headless CMS Approach

Store product catalogs in Supabase and update periodically via scheduled scraping.

---

## Conclusion

Integrating Playwright enables:
- ✅ Real JavaScript execution
- ✅ Dynamic content handling
- ✅ Accurate price extraction
- ✅ Screenshot audit trails
- ✅ Robust error handling

Follow this guide to upgrade from demonstration data to production-ready web scraping.
