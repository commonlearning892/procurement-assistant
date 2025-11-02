import { Page, Locator } from '@playwright/test';
import { TestUtils } from '../utils/testUtils';

export class SupplierPage {
  readonly page: Page;
  readonly supplierName: string;
  
  // Common elements
  readonly searchBox: Locator;
  readonly searchButton: Locator;
  readonly productResults: Locator;
  readonly productPrice: Locator;
  readonly addToCart: Locator;
  readonly cartIcon: Locator;
  readonly loginButton: Locator;
  readonly productImage: Locator;
  
  constructor(page: Page, supplierName: string) {
    this.page = page;
    this.supplierName = supplierName;
    
    // Common selectors across suppliers
    this.searchBox = page.locator('input[type="search"], input[name*="search"], .search-input');
    this.searchButton = page.locator('button[type="submit"], button:has-text("Search"), .search-button');
    this.productResults = page.locator('.product-item, .product-card, .search-results li');
    this.productPrice = page.locator('.price, .product-price, [data-price]');
    this.addToCart = page.locator('button:has-text("Add to Cart"), .add-to-cart');
    this.cartIcon = page.locator('.cart-icon, [data-cart], .shopping-cart');
    this.loginButton = page.locator('button:has-text("Sign In"), .login-button, [data-login]');
    this.productImage = page.locator('.product-image img, .product-img img');
  }

  async navigateToHome(): Promise<void> {
    const urls = {
      'HD Supply Solutions': 'https://www.hdsupplysolutions.com',
      'Grainger': 'https://www.grainger.com',
      'Lowe\'s Pro Supply': 'https://www.lowes.com',
    };
    
    const url = urls[this.supplierName as keyof typeof urls];
    if (!url) throw new Error(`Unknown supplier: ${this.supplierName}`);
    
    await this.page.goto(url);
    await TestUtils.waitForNetworkIdle(this.page);
  }

  async searchForProduct(productName: string): Promise<void> {
    await this.searchBox.fill(productName);
    await TestUtils.simulateHumanDelay(this.page, 500, 1000);
    await this.searchButton.click();
    await TestUtils.waitForNetworkIdle(this.page);
    await TestUtils.simulateHumanDelay(this.page, 1000, 2000);
  }

  async waitForSearchResults(timeout = 30000): Promise<void> {
    await this.productResults.first().waitFor({ timeout });
  }

  async extractPriceData(): Promise<{
    price: number;
    currency: string;
    inStock: boolean;
    productName: string;
  }> {
    const priceText = await this.productPrice.first().textContent();
    const nameText = await this.productResults.first().locator('h3, h2, .product-title').first().textContent();
    
    if (!priceText) {
      throw new Error('Price not found');
    }
    
    // Extract numeric price
    const priceMatch = priceText.match(/[\d,]+\.?\d*/);
    const price = priceMatch ? parseFloat(priceMatch[0].replace(/,/g, '')) : 0;
    
    // Detect currency (assumes USD)
    const currency = priceText.includes('$') ? 'USD' : 'USD';
    
    // Check stock status
    const inStock = !(await this.productResults.first().locator('.out-of-stock, .unavailable').isVisible());
    
    return {
      price,
      currency,
      inStock,
      productName: nameText || 'Unknown',
    };
  }

  async addFirstProductToCart(): Promise<void> {
    await this.addToCart.first().click();
    await TestUtils.simulateHumanDelay(this.page, 1000, 2000);
  }

  async getCartItems(): Promise<number> {
    const cartText = await this.cartIcon.textContent();
    if (!cartText) return 0;
    
    const countMatch = cartText.match(/\d+/);
    return countMatch ? parseInt(countMatch[0]) : 0;
  }

  async checkIfLoginRequired(): Promise<boolean> {
    try {
      await this.loginButton.waitFor({ timeout: 3000 });
      return await this.loginButton.isVisible();
    } catch {
      return false;
    }
  }

  async handleLoginIfRequired(): Promise<boolean> {
    const loginRequired = await this.checkIfLoginRequired();
    
    if (loginRequired) {
      // Click login to prompt user
      await this.loginButton.click();
      await TestUtils.simulateHumanDelay(this.page, 1000, 2000);
      
      // Return true to indicate user needs to manually log in
      return true;
    }
    
    return false;
  }

  async takeScreenshot(identifier: string): Promise<void> {
    await TestUtils.takeScreenshot(this.page, `${this.supplierName}-${identifier}`);
  }

  async simulateHumanScrolling(): Promise<void> {
    await TestUtils.scrollHumanLike(this.page);
  }

  async getPageMetrics(): Promise<{
    loadTime: number;
    pageTitle: string;
    requestCount: number;
  }> {
    const navigation = await this.page.evaluate(() => {
      const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {
        loadTime: perfData.loadEventEnd - perfData.navigationStart,
        pageTitle: document.title,
        requestCount: performance.getEntriesByType('resource').length,
      };
    });
    
    return navigation;
  }
}

export class HDSupplyPage extends SupplierPage {
  constructor(page: Page) {
    super(page, 'HD Supply Solutions');
  }
  
  // HD Supply specific selectors and methods
  async searchProduct(productName: string): Promise<void> {
    await this.page.waitForSelector('#search-input', { timeout: 10000 });
    await this.searchBox.fill(productName);
    await this.page.keyboard.press('Enter');
    await this.page.waitForSelector('.product-tile', { timeout: 30000 });
  }
}

export class GraingerPage extends SupplierPage {
  constructor(page: Page) {
    super(page, 'Grainger');
  }
  
  // Grainger specific selectors and methods
  async searchProduct(productName: string): Promise<void> {
    await this.page.waitForSelector('[data-testid="search-input"]', { timeout: 10000 });
    await this.searchBox.fill(productName);
    await this.searchButton.click();
    await this.page.waitForSelector('.product-card', { timeout: 30000 });
  }
}

export class LowesPage extends SupplierPage {
  constructor(page: Page) {
    super(page, 'Lowe\'s Pro Supply');
  }
  
  // Lowe's specific selectors and methods
  async searchProduct(productName: string): Promise<void> {
    await this.page.waitForSelector('.search-input', { timeout: 10000 });
    await this.searchBox.fill(productName);
    await this.page.keyboard.press('Enter');
    await this.page.waitForSelector('.product', { timeout: 30000 });
  }
}
