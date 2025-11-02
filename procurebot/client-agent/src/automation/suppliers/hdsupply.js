/**
 * HD Supply Automation
 * 
 * Handles product search, pricing, and ordering from hdsupply.com
 */

class HDSupplyAutomation {
  constructor() {
    this.baseUrl = 'https://www.hdsupply.com'
    this.loginUrl = 'https://www.hdsupply.com/account/login'
    this.searchUrl = 'https://www.hdsupply.com/s'
  }

  /**
   * Search for products on HD Supply
   */
  async searchProducts(page, query, filters = {}) {
    console.log(`[HDSupply] Searching for: ${query}`)
    
    try {
      // Navigate to search
      await page.goto(`${this.searchUrl}/${encodeURIComponent(query)}`)

      // Wait for results
      await page.waitForSelector('.product-card', { timeout: 10000 })

      // Extract products
      const products = await page.evaluate(() => {
        const cards = document.querySelectorAll('.product-card')
        const results = []

        cards.forEach((card) => {
          try {
            const name = card.querySelector('.product-name')?.textContent?.trim()
            const priceText = card.querySelector('.product-price')?.textContent
            const price = priceText ? parseFloat(priceText.replace(/[^0-9.]/g, '')) : null
            const link = card.querySelector('a')?.href
            const image = card.querySelector('img')?.src
            const sku = card.getAttribute('data-product-id')

            if (name && price) {
              results.push({
                name,
                price,
                currency: 'USD',
                product_url: link,
                sku,
                image_url: image,
                availability: card.querySelector('.in-stock-label') ? 'in_stock' : 'check_availability'
              })
            }
          } catch (error) {
            console.error('Error parsing product:', error)
          }
        })

        return results
      })

      console.log(`[HDSupply] Found ${products.length} products`)
      return products
    } catch (error) {
      console.error('[HDSupply] Search error:', error)
      return []
    }
  }

  /**
   * Place order on HD Supply
   */
  async placeOrder(page, items) {
    console.log('[HDSupply] Initiating order placement')
    
    try {
      for (const item of items) {
        await page.goto(item.product_url)
        
        // Set quantity
        await page.fill('[name="qty"]', item.quantity.toString())
        
        // Add to cart
        await page.click('.add-to-cart-btn')
        await page.waitForTimeout(2000)
      }

      // Go to cart
      await page.goto(`${this.baseUrl}/cart`)
      
      const cartInfo = await page.evaluate(() => {
        const totalElement = document.querySelector('.order-total')
        return {
          total: totalElement ? parseFloat(totalElement.textContent.replace(/[^0-9.]/g, '')) : 0,
          items_count: document.querySelectorAll('.cart-item').length
        }
      })

      return {
        status: 'ready_for_checkout',
        summary: cartInfo,
        checkout_url: `${this.baseUrl}/checkout`,
        message: 'Cart ready. User completes checkout.'
      }
    } catch (error) {
      throw new Error(`HD Supply order failed: ${error.message}`)
    }
  }

  /**
   * Check login status
   */
  async checkLogin(page) {
    try {
      await page.goto(this.baseUrl)
      
      const isLoggedIn = await page.evaluate(() => {
        const myAccount = document.querySelector('.my-account-link')
        return !!myAccount && !myAccount.textContent.includes('Sign In')
      })

      console.log(`[HDSupply] Login status: ${isLoggedIn ? 'Logged In' : 'Not Logged In'}`)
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
    console.log('[HDSupply] Login page opened for manual authentication')
  }
}

module.exports = HDSupplyAutomation
