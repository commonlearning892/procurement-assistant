import { Page, BrowserContext } from '@playwright/test';
import { testSuppliers } from '../fixtures/testData';

export class TestUtils {
  static async waitForNetworkIdle(page: Page, timeout = 30000): Promise<void> {
    await page.waitForLoadState('networkidle', { timeout });
  }

  static async takeScreenshot(page: Page, name: string): Promise<void> {
    await page.screenshot({ path: `./screenshots/${name}.png` });
  }

  static async simulateHumanDelay(page: Page, min = 1000, max = 5000): Promise<void> {
    const delay = Math.floor(Math.random() * (max - min + 1)) + min;
    await page.waitForTimeout(delay);
  }

  static async simulateHumanTyping(
    page: Page,
    selector: string,
    text: string
  ): Promise<void> {
    await page.click(selector);
    await this.simulateHumanDelay(page, 100, 300);
    
    for (const char of text) {
      await page.type(selector, char, { delay: 50 + Math.random() * 100 });
    }
  }

  static async clickAtRandomPosition(page: Page, selector: string): Promise<void> {
    const element = await page.$(selector);
    if (!element) throw new Error(`Element not found: ${selector}`);
    
    const box = await element.boundingBox();
    if (!box) throw new Error(`Cannot get bounding box for: ${selector}`);
    
    const x = box.x + Math.random() * box.width;
    const y = box.y + Math.random() * box.height;
    
    await page.mouse.click(x, y);
    await this.simulateHumanDelay(page, 200, 500);
  }

  static async scrollHumanLike(page: Page): Promise<void> {
    for (let i = 0; i < 3; i++) {
      await page.mouse.wheel(0, Math.random() * 500 + 200);
      await this.simulateHumanDelay(page, 500, 1000);
    }
  }

  static extractText(page: Page, selector: string): Promise<string | null> {
    return page.textContent(selector);
  }

  static async waitForElement(
    page: Page,
    selector: string,
    timeout = 10000
  ): Promise<void> {
    await page.waitForSelector(selector, { timeout });
  }

  static async checkElementVisible(page: Page, selector: string): Promise<boolean> {
    return await page.isVisible(selector);
  }

  static async getElementAttribute(
    page: Page,
    selector: string,
    attribute: string
  ): Promise<string | null> {
    return await page.getAttribute(selector, attribute);
  }

  static async waitForResponse(
    page: Page,
    urlPattern: string,
    timeout = 30000
  ): Promise<any> {
    return await page.waitForResponse(urlPattern, { timeout });
  }

  static formatPrice(price: number): string {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  }

  static generateSessionId(): string {
    return `test-session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  static async verifySupplierTabs(
    page: Page,
    expectedSuppliers: string[] = testSuppliers.map(s => s.name)
  ): Promise<void> {
    for (const supplier of expectedSuppliers) {
      const tabSelector = `[data-supplier="${supplier}"]`;
      const isVisible = await this.checkElementVisible(page, tabSelector);
      if (!isVisible) {
        throw new Error(`Supplier tab not found: ${supplier}`);
      }
    }
  }

  static async verifyAuditLogEntry(
    page: Page,
    actionType: string,
    context: any
  ): Promise<void> {
    const auditLog = await page.textContent('[data-testid="audit-log"]');
    if (!auditLog) throw new Error('Audit log not found');
    
    const logEntries = JSON.parse(auditLog);
    const lastEntry = logEntries[logEntries.length - 1];
    
    if (lastEntry.action !== actionType) {
      throw new Error(`Expected action ${actionType}, got ${lastEntry.action}`);
    }
  }

  static async mockSupplierResponse(
    page: Page,
    supplierName: string,
    productData: any
  ): Promise<void> {
    const domain = testSuppliers.find(s => s.name === supplierName)?.domain;
    if (!domain) throw new Error(`Unknown supplier: ${supplierName}`);

    await page.route(`**://${domain}/**`, route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(productData),
      });
    });
  }

  static async clearBrowserData(context: BrowserContext): Promise<void> {
    await context.clearCookies();
    await context.clearPermissions();
    await context.addInitScript(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
  }

  static async injectUserAgentHeaders(context: BrowserContext): Promise<void> {
    await context.setExtraHTTPHeaders({
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
    });
  }

  static calculateSavings(lowestPrice: number, highestPrice: number): number {
    return highestPrice - lowestPrice;
  }

  static formatPercentage(savings: number, originalPrice: number): string {
    const percentage = (savings / originalPrice) * 100;
    return `${percentage.toFixed(1)}%`;
  }
}

export const stepLogger = {
  steps: [] as string[],
  
  log(step: string): void {
    this.steps.push(`${new Date().toISOString()}: ${step}`);
  },
  
  getSteps(): string[] {
    return this.steps;
  },
  
  clear(): void {
    this.steps = [];
  }
};
