/**
 * Grainger Automation
 * 
 * Handles product search, pricing, and ordering from grainger.com
 */

class GraingerAutomation {
  constructor() {
    this.baseUrl = 'https://www.grainger.com'
    this.loginUrl = 'https://www.grainger.com/login'
    this.searchUrl = 'https://www.grainger.com/search'
  }

  /**
   * Search for products on Grainger
   */
  async searchProducts(page, query, filters = {}) {
    console.log(`[Grainger] Searching for: ${query}`)
    
    try {
      // Navigate to search
      await page.goto(`${this.searchUrl}?searchQuery=${encodeURIComponent(query)}`)

      // Wait for results
      await page.waitForSelector('.search-result-item', { timeout: 10000 })

      // Extract products
      const products = await page.evaluate(() => {
        const items = document.querySelectorAll('.search-result-item')
        const results = []

        items.forEach((item) => {
          try {
            const name = item.querySelector('.product-title')?.textContent?.trim()
            const priceText = item.querySelector('.product-price')?.textContent
            const price = priceText ? parseFloat(priceText.replace(/[^0-9.]/g, '')) : null
            const link = item.querySelector('a')?.href
            const sku = item.querySelector('[data-sku]')?.getAttribute('data-sku')
            const image = item.querySelector('img')?.src

            if (name && price) {
              results.push({
                name,
                price,
                currency: 'USD',
                product_url: link,
                sku,
                image_url: image,
                availability: item.querySelector('.in-stock') ? 'in_stock' : 'out_of_stock'
              })
            }
          } catch (error) {
            console.error('Error parsing product:', error)
          }
        })

        return results
      })

      console.log(`[Grainger] Found ${products.length} products`)
      return products
    } catch (error) {
      console.error('[Grainger] Search error:', error)
      return []
    }
  }

  /**
   * Place order on Grainger
   */
  async placeOrder(page, items) {
    console.log('[Grainger] Initiating order placement')
    
    try {
      for (const item of items) {
        await page.goto(item.product_url)
        
        // Set quantity
        await page.fill('input[name="quantity"]', item.quantity.toString())
        
        // Add to cart
        await page.click('button[data-action="add-to-cart"]')
        await page.waitForTimeout(2000)
      }

      // Navigate to cart
      await page.goto(`${this.baseUrl}/cart`)
      
      const cartSummary = await page.evaluate(() => {
        const total = document.querySelector('.cart-total')?.textContent
        return {
          total: total ? parseFloat(total.replace(/[^0-9.]/g, '')) : 0,
          items_count: document.querySelectorAll('.cart-item').length
        }
      })

      return {
        status: 'ready_for_checkout',
        summary: cartSummary,
        checkout_url: `${this.baseUrl}/checkout`,
        message: 'Cart prepared. User must complete checkout.'
      }
    } catch (error) {
      throw new Error(`Grainger order failed: ${error.message}`)
    }
  }

  /**
   * Check login status
   */
  async checkLogin(page) {
    try {
      await page.goto(this.baseUrl)
      
      const isLoggedIn = await page.evaluate(() => {
        const accountButton = document.querySelector('[data-account-menu]')
        return !!accountButton && accountButton.textContent.includes('Account')
      })

      console.log(`[Grainger] Login status: ${isLoggedIn ? 'Logged In' : 'Not Logged In'}`)
      return isLoggedIn
    } catch (error) {
      return false
    }
  }

  /**
   * Navigate to login page
   */
  async navigateToLogin(page) {
    await page.goto(this.loginUrl)
    console.log('[Grainger] Login page opened for user authentication')
  }
}

module.exports = GraingerAutomation
