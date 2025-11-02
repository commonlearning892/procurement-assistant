/**
 * Lowe's Pro Automation
 * 
 * Handles product search, pricing, and ordering from lowes.com
 */

class LowesAutomation {
  constructor() {
    this.baseUrl = 'https://www.lowes.com'
    this.loginUrl = 'https://www.lowes.com/mylowes/login'
    this.searchUrl = 'https://www.lowes.com/search'
  }

  /**
   * Search for products on Lowe's
   */
  async searchProducts(page, query, filters = {}) {
    console.log(`[Lowes] Searching for: ${query}`)
    
    try {
      // Navigate to search page
      await page.goto(`${this.searchUrl}?searchTerm=${encodeURIComponent(query)}`, {
        waitUntil: 'networkidle'
      })

      // Wait for search results to load
      await page.waitForSelector('[data-selector="product-card"]', { timeout: 10000 })

      // Extract product information
      const products = await page.evaluate(() => {
        const productCards = document.querySelectorAll('[data-selector="product-card"]')
        const results = []

        productCards.forEach((card) => {
          try {
            const title = card.querySelector('[data-selector="product-title"]')?.textContent?.trim()
            const priceElement = card.querySelector('[data-selector="product-price"]')
            const price = priceElement ? parseFloat(priceElement.textContent.replace(/[^0-9.]/g, '')) : null
            const imageElement = card.querySelector('img')
            const linkElement = card.querySelector('a[href]')
            const ratingElement = card.querySelector('[data-selector="product-rating"]')
            
            if (title && price) {
              results.push({
                name: title,
                price: price,
                currency: 'USD',
                image_url: imageElement?.src || null,
                product_url: linkElement ? 'https://www.lowes.com' + linkElement.getAttribute('href') : null,
                rating: ratingElement ? parseFloat(ratingElement.getAttribute('data-rating') || '0') : null,
                availability: 'in_stock', // Would check actual availability
                sku: linkElement?.getAttribute('data-sku') || null
              })
            }
          } catch (error) {
            console.error('Error extracting product:', error)
          }
        })

        return results
      })

      console.log(`[Lowes] Found ${products.length} products`)
      
      return products
    } catch (error) {
      console.error('[Lowes] Search error:', error)
      return []
    }
  }

  /**
   * Place order on Lowe's (requires user to be logged in)
   */
  async placeOrder(page, items) {
    console.log('[Lowes] Initiating order placement')
    
    try {
      // Add items to cart
      for (const item of items) {
        await page.goto(item.product_url)
        
        // Wait for add to cart button
        await page.waitForSelector('[data-selector="add-to-cart"]', { timeout: 5000 })
        
        // Set quantity
        if (item.quantity > 1) {
          await page.fill('[data-selector="quantity-input"]', item.quantity.toString())
        }
        
        // Click add to cart
        await page.click('[data-selector="add-to-cart"]')
        
        // Wait for confirmation
        await page.waitForSelector('[data-selector="cart-confirmation"]', { timeout: 3000 })
      }

      // Go to cart
      await page.goto('https://www.lowes.com/cart')
      
      // Get cart total
      await page.waitForSelector('[data-selector="cart-total"]')
      
      const orderSummary = await page.evaluate(() => {
        const totalElement = document.querySelector('[data-selector="cart-total"]')
        return {
          total: totalElement ? parseFloat(totalElement.textContent.replace(/[^0-9.]/g, '')) : 0,
          items_count: document.querySelectorAll('[data-selector="cart-item"]').length
        }
      })

      console.log('[Lowes] Order ready for user confirmation')
      
      return {
        status: 'ready_for_checkout',
        summary: orderSummary,
        checkout_url: 'https://www.lowes.com/checkout',
        message: 'Items added to cart. User must complete checkout manually for security.'
      }
    } catch (error) {
      console.error('[Lowes] Order error:', error)
      throw new Error(`Failed to place order: ${error.message}`)
    }
  }

  /**
   * Check if user is logged into Lowe's
   */
  async checkLogin(page) {
    try {
      await page.goto(this.baseUrl, { waitUntil: 'networkidle' })
      
      // Look for account menu or logged-in indicator
      const isLoggedIn = await page.evaluate(() => {
        // Check for account dropdown or "My Account" link
        const accountLink = document.querySelector('[data-selector="account-menu"]')
        const signInLink = document.querySelector('[data-selector="sign-in"]')
        
        return !!accountLink && !signInLink
      })

      console.log(`[Lowes] Login status: ${isLoggedIn ? 'Logged In' : 'Not Logged In'}`)
      
      return isLoggedIn
    } catch (error) {
      console.error('[Lowes] Error checking login:', error)
      return false
    }
  }

  /**
   * Navigate to login page
   */
  async navigateToLogin(page) {
    await page.goto(this.loginUrl)
    console.log('[Lowes] Opened login page - user must authenticate manually')
  }
}

module.exports = LowesAutomation
