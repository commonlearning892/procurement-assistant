import { Page, Locator, expect } from '@playwright/test';
import { TestUtils } from '../utils/testUtils';

export class CometUIPage {
  readonly page: Page;
  
  // Main UI elements
  readonly chatInput: Locator;
  readonly sendButton: Locator;
  readonly aiAssistant: Locator;
  readonly supplierTabs: Locator;
  readonly priceComparison: Locator;
  readonly dashboard: Locator;
  readonly auditLog: Locator;
  readonly killSwitch: Locator;
  
  // Search and task elements
  readonly searchForm: Locator;
  readonly taskProgress: Locator;
  readonly realTimeUpdates: Locator;
  readonly resultsContainer: Locator;
  
  // Modal and dialog elements
  readonly dashboardModal: Locator;
  readonly closeModal: Locator;
  
  constructor(page: Page) {
    this.page = page;
    
    // Main interface
    this.chatInput = page.locator('[data-testid="chat-input"]');
    this.sendButton = page.locator('[data-testid="send-button"]');
    this.aiAssistant = page.locator('[data-testid="ai-assistant"]');
    this.supplierTabs = page.locator('[data-supplier]');
    this.priceComparison = page.locator('[data-testid="price-comparison"]');
    this.dashboard = page.locator('[data-testid="dashboard-button"]');
    this.auditLog = page.locator('[data-testid="audit-log"]');
    this.killSwitch = page.locator('[data-testid="kill-switch"]');
    
    // Search elements
    this.searchForm = page.locator('[data-testid="search-form"]');
    this.taskProgress = page.locator('[data-testid="task-progress"]');
    this.realTimeUpdates = page.locator('[data-testid="real-time-updates"]');
    this.resultsContainer = page.locator('[data-testid="results-container"]');
    
    // Modal elements
    this.dashboardModal = page.locator('[data-testid="dashboard-modal"]');
    this.closeModal = page.locator('[data-testid="close-modal"]');
  }

  async navigateToHome(): Promise<void> {
    await this.page.goto('/');
    await TestUtils.waitForNetworkIdle(this.page);
  }

  async enterSearchQuery(query: string): Promise<void> {
    await TestUtils.simulateHumanTyping(this.page, '[data-testid="chat-input"]', query);
  }

  async sendSearch(): Promise<void> {
    await this.sendButton.click();
    await TestUtils.simulateHumanDelay(this.page);
  }

  async waitForTaskCompletion(timeout = 120000): Promise<void> {
    await this.taskProgress.waitFor({ state: 'hidden', timeout });
  }

  async getAllSupplierResults(): Promise<any[]> {
    const results = await this.resultsContainer.locator('[data-supplier-result]').all();
    return Promise.all(
      results.map(async (element) => {
        const supplier = await element.getAttribute('data-supplier');
        const price = await element.locator('[data-testid="price"]').textContent();
        const availability = await element.locator('[data-testid="availability"]').textContent();
        
        return {
          supplier,
          price: price ? parseFloat(price.replace(/[^0-9.]/g, '')) : null,
          availability,
        };
      })
    );
  }

  async clickSupplierTab(supplierName: string): Promise<void> {
    const tab = this.page.locator(`[data-supplier="${supplierName}"]`);
    await tab.click();
    await TestUtils.simulateHumanDelay(this.page);
  }

  async openDashboard(): Promise<void> {
    await this.dashboard.click();
    await TestUtils.waitForElement(this.page, '[data-testid="dashboard-modal"]');
  }

  async closeDashboard(): Promise<void> {
    await this.closeModal.click();
    await this.dashboardModal.waitFor({ state: 'hidden' });
  }

  async activateKillSwitch(): Promise<void> {
    await this.killSwitch.click();
    
    // Verify kill switch activation
    const confirmation = await this.page.locator('[data-testid="kill-switch-confirmed"]').isVisible();
    if (!confirmation) {
      throw new Error('Kill switch activation not confirmed');
    }
  }

  async getAuditLogEntries(): Promise<any[]> {
    const logText = await this.auditLog.textContent();
    return logText ? JSON.parse(logText) : [];
  }

  async verifyRealTimeUpdates(expectedCount: number): Promise<void> {
    // Wait for real-time updates to appear
    await this.page.waitForFunction(
      (count) => {
        const updates = document.querySelectorAll('[data-testid="real-time-update"]');
        return updates.length >= count;
      },
      expectedCount,
      { timeout: 60000 }
    );
  }

  async getCurrentTaskStatus(): Promise<{
    status: string;
    progress: number;
    elapsedTime: number;
    estimatedRemaining: number;
  }> {
    const status = await this.taskProgress.locator('[data-testid="status"]').textContent();
    const progressText = await this.taskProgress.locator('[data-testid="progress-bar"]').getAttribute('data-progress');
    const elapsedText = await this.taskProgress.locator('[data-testid="elapsed-time"]').textContent();
    const remainingText = await this.taskProgress.locator('[data-testid="estimated-remaining"]').textContent();
    
    return {
      status: status || 'unknown',
      progress: progressText ? parseInt(progressText) : 0,
      elapsedTime: elapsedText ? parseInt(elapsedText) : 0,
      estimatedRemaining: remainingText ? parseInt(remainingText) : 0,
    };
  }

  async waitForSearchResults(minResults = 1): Promise<void> {
    await this.resultsContainer.waitFor({ state: 'visible' });
    
    await this.page.waitForFunction(
      (count) => {
        const results = document.querySelectorAll('[data-supplier-result]');
        return results.length >= count;
      },
      minResults,
      { timeout: 120000 }
    );
  }

  async getPriceComparisonSummary(): Promise<{
    lowestPrice: number;
    highestPrice: number;
    savings: number;
    savingsPercentage: number;
    bestSupplier: string;
  }> {
    const results = await this.getAllSupplierResults();
    const prices = results.filter(r => r.price !== null).map(r => r.price);
    
    if (prices.length === 0) {
      throw new Error('No price data available');
    }
    
    const lowestPrice = Math.min(...prices);
    const highestPrice = Math.max(...prices);
    const savings = highestPrice - lowestPrice;
    const savingsPercentage = (savings / highestPrice) * 100;
    
    const bestResult = results.find(r => r.price === lowestPrice);
    
    return {
      lowestPrice,
      highestPrice,
      savings,
      savingsPercentage,
      bestSupplier: bestResult?.supplier || 'Unknown',
    };
  }

  async verifyComplianceIndicators(): Promise<{
    userIPAttribution: boolean;
    auditLogging: boolean;
    realTimeVisibility: boolean;
    sessionOwnership: boolean;
  }> {
    // Check if actions are attributed to user IP (not proxy)
    const ipElements = await this.page.locator('[data-testid="action-ip"]').all();
    const userIPAttribution = ipElements.length > 0;
    
    // Check if audit log exists and is populated
    const auditEntries = await this.getAuditLogEntries();
    const auditLogging = auditEntries.length > 0;
    
    // Check if real-time updates are visible
    const realTimeVisible = await this.realTimeUpdates.isVisible();
    const realTimeVisibility = realTimeVisible;
    
    // Check if session is owned by user (not shared)
    const sessionElements = await this.page.locator('[data-testid="session-owner"]').all();
    const sessionOwnership = sessionElements.length > 0;
    
    return {
      userIPAttribution,
      auditLogging,
      realTimeVisibility,
      sessionOwnership,
    };
  }
}
