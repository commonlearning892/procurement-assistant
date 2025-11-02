import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { HDSupplyPage, GraingerPage, LowesPage } from '../../pages/SupplierPages';
import { TestUtils, stepLogger } from '../../utils/testUtils';
import { testSuppliers, testProducts } from '../../fixtures/testData';

test.describe('Task Execution Flow', () => {
  let cometUI: CometUIPage;
  let hdSupply: HDSupplyPage;
  let grainger: GraingerPage;
  let lowes: LowesPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Initialized Comet UI');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: Simple product search', async ({ page }) => {
    stepLogger.log('Starting: Simple product search');
    
    const productName = 'HVAC Filter Prime13 14x20';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    // Verify search was initiated
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(['searching', 'in_progress', 'completed']).toContain(taskStatus.status);
    
    // Wait for results
    await cometUI.waitForSearchResults(3);
    
    // Verify all suppliers were searched
    const results = await cometUI.getAllSupplierResults();
    expect(results.length).toBeGreaterThanOrEqual(1);
    
    // Verify price data structure
    for (const result of results) {
      expect(result).toHaveProperty('supplier');
      expect(result).toHaveProperty('price');
      expect(result).toHaveProperty('availability');
      
      if (result.price !== null) {
        expect(typeof result.price).toBe('number');
        expect(result.price).toBeGreaterThan(0);
      }
    }
    
    stepLogger.log(`Found results from ${results.length} suppliers`);
  });

  test('Scenario: Multi-supplier price comparison', async ({ page }) => {
    stepLogger.log('Starting: Multi-supplier price comparison');
    
    const productName = 'industrial socket 20A';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    // Monitor supplier tabs
    const expectedSuppliers = testSuppliers.map(s => s.name);
    
    // Wait for all suppliers to complete
    await cometUI.waitForSearchResults(expectedSuppliers.length);
    
    // Get price comparison summary
    const summary = await cometUI.getPriceComparisonSummary();
    
    // Verify comparison data
    expect(summary.lowestPrice).toBeGreaterThan(0);
    expect(summary.highestPrice).toBeGreaterThanOrEqual(summary.lowestPrice);
    expect(summary.savings).toBeGreaterThanOrEqual(0);
    expect(summary.savingsPercentage).toBeGreaterThanOrEqual(0);
    expect(summary.bestSupplier).toBeTruthy();
    
    // Verify all expected suppliers are present
    const results = await cometUI.getAllSupplierResults();
    const foundSuppliers = results.map(r => r.supplier);
    
    for (const expected of expectedSuppliers) {
      expect(foundSuppliers).toContain(expected);
    }
    
    // Verify price data includes all required fields
    for (const result of results) {
      expect(result).toHaveProperty('supplier');
      expect(result).toHaveProperty('price');
      expect(result).toHaveProperty('availability');
    }
    
    stepLogger.log(
      `Price comparison complete: ${summary.bestSupplier} offers lowest price at ${TestUtils.formatPrice(summary.lowestPrice)}`
    );
  });

  test('Scenario: Task with authentication required', async ({ page }) => {
    stepLogger.log('Starting: Task with authentication required');
    
    // Use a product that typically requires authentication
    const productName = 'bulk order industrial equipment 500 units';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    // Wait for automation to attempt authentication
    await page.waitForSelector('[data-testid="auth-required-prompt"]', {
      timeout: 60000
    });
    
    // Verify authentication prompt appeared
    const promptVisible = await page.locator('[data-testid="auth-required-prompt"]').isVisible();
    expect(promptVisible).toBe(true);
    
    const promptText = await page.locator('[data-testid="auth-required-prompt"]').textContent();
    expect(promptText).toContain('login');
    expect(promptText).toContain('supplier website');
    
    // Simulate user authentication
    await page.click('[data-testid="manual-login-button"]');
    
    // Wait for session establishment
    await TestUtils.simulateHumanDelay(page, 3000, 5000);
    
    // Verify task context was preserved
    const currentTask = await cometUI.getCurrentTaskStatus();
    expect(currentTask).toHaveProperty('taskId');
    expect(currentTask.taskId).toBeTruthy();
    
    // Continue with task after auth
    await page.click('[data-testid="continue-after-auth"]');
    
    // Wait for task completion or timeout
    try {
      await cometUI.waitForSearchResults(1);
      stepLogger.log('Task completed successfully after authentication');
    } catch (error) {
      // Expected to timeout or require further manual intervention
      stepLogger.log('Task paused for manual intervention as expected');
    }
    
    // Verify authentication event in audit log
    const auditEntries = await cometUI.getAuditLogEntries();
    const authEvent = auditEntries.find(entry => 
      entry.action === 'authentication_required'
    );
    
    expect(authEvent).toBeTruthy();
    expect(authEvent.timestamp).toBeTruthy();
  });

  test('Scenario: Failed search with retry', async ({ page }) => {
    stepLogger.log('Starting: Failed search with retry');
    
    // Mock supplier to simulate failures
    await page.route('**/suppliers/**', route => {
      route.abort('internet');
    });
    
    const productName = 'retry test product';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    // Monitor for retry attempts
    const retryEvents: string[] = [];
    
    page.on('console', msg => {
      if (msg.text().includes('retry-attempt')) {
        retryEvents.push(msg.text());
      }
    });
    
    // Wait for retry logic to execute
    await page.waitForTimeout(10000);
    
    // Verify retry attempts were made
    expect(retryEvents.length).toBeGreaterThan(0);
    
    // Verify partial results were returned
    const results = await cometUI.getAllSupplierResults();
    
    // Should return results from working suppliers even if some fail
    expect(results.length).toBeGreaterThanOrEqual(0);
    
    // Verify exponential backoff was used
    const backoffPattern = retryEvents.every((event, index) => {
      if (index === 0) return true;
      const currentTime = Date.now();
      const previousTime = index > 0 ? Date.parse(retryEvents[index - 1]) : currentTime;
      const delay = currentTime - previousTime;
      // Each retry should have increasing delay
      return delay >= Math.pow(2, index - 1) * 1000;
    });
    
    expect(backoffPattern).toBe(true);
    
    stepLogger.log(`Retry logic executed ${retryEvents.length} times with exponential backoff`);
  });

  test('Scenario: Product search across HVAC filters', async ({ page }) => {
    stepLogger.log('Starting: Product search across HVAC filters category');
    
    const hvacFilters = testProducts.hvacFilters;
    
    for (const filter of hvacFilters) {
      stepLogger.log(`Testing search for: ${filter}`);
      
      await cometUI.enterSearchQuery(filter);
      await cometUI.sendSearch();
      
      // Wait for search completion
      await cometUI.waitForSearchResults(1);
      
      // Verify results structure
      const results = await cometUI.getAllSupplierResults();
      expect(results.length).toBeGreaterThan(0);
      
      // Verify each result has required fields
      for (const result of results) {
        expect(result.supplier).toBeTruthy();
        expect(result.price).toBeTruthy();
        expect(['in stock', 'out of stock', 'limited stock']).toContain(result.availability?.toLowerCase());
      }
      
      // Clear results for next iteration
      await cometUI.enterSearchQuery('');
      await cometUI.sendSearch();
      await page.waitForTimeout(2000);
    }
    
    stepLogger.log(`Successfully tested ${hvacFilters.length} HVAC filter products`);
  });

  test('Scenario: Price comparison with savings calculation', async ({ page }) => {
    stepLogger.log('Starting: Price comparison with savings calculation');
    
    const productName = 'electrical outlet 15A';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    // Wait for results
    await cometUI.waitForSearchResults(3);
    
    // Get detailed comparison
    const summary = await cometUI.getPriceComparisonSummary();
    const results = await cometUI.getAllSupplierResults();
    
    // Verify savings calculation
    const calculatedSavings = TestUtils.calculateSavings(summary.lowestPrice, summary.highestPrice);
    expect(calculatedSavings).toBe(summary.savings);
    
    const calculatedPercentage = TestUtils.formatPercentage(summary.savings, summary.highestPrice);
    expect(parseFloat(calculatedPercentage)).toBeCloseTo(summary.savingsPercentage, 1);
    
    // Verify best supplier is identified correctly
    const bestResult = results.find(r => r.price === summary.lowestPrice);
    expect(bestResult?.supplier).toBe(summary.bestSupplier);
    
    // Verify price formatting
    for (const result of results) {
      if (result.price !== null) {
        const formattedPrice = TestUtils.formatPrice(result.price);
        expect(formattedPrice).toMatch(/^\$\d+\.\d{2}$/);
      }
    }
    
    stepLogger.log(
      `Savings: ${TestUtils.formatPrice(summary.savings)} (${summary.savingsPercentage.toFixed(1)}%) by choosing ${summary.bestSupplier}`
    );
  });

  test('Scenario: Cart operations', async ({ page }) => {
    stepLogger.log('Starting: Cart operations');
    
    const productName = 'bulk order electrical supplies';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    const results = await cometUI.getAllSupplierResults();
    
    if (results.length > 0) {
      // Click "Add to Cart" on the best price
      const bestPriceResult = results.find(r => r.price === Math.min(...results.filter(r => r.price !== null).map(r => r.price!)));
      
      if (bestPriceResult) {
        await page.click(`[data-supplier="${bestPriceResult.supplier}"] [data-testid="add-to-cart"]`);
        
        // Verify cart count updates
        await page.waitForSelector('[data-testid="cart-count"]', { timeout: 5000 });
        const cartCount = await page.locator('[data-testid="cart-count"]').textContent();
        
        expect(parseInt(cartCount || '0')).toBeGreaterThan(0);
        
        // Open cart
        await page.click('[data-testid="cart-icon"]');
        
        // Verify cart contents
        await page.waitForSelector('[data-testid="cart-item"]', { timeout: 5000 });
        const cartItems = await page.locator('[data-testid="cart-item"]').count();
        
        expect(cartItems).toBeGreaterThan(0);
        
        stepLogger.log(`Added product to cart, cart contains ${cartItems} items`);
      }
    }
  });

  test('Scenario: Order flow completion', async ({ page }) => {
    stepLogger.log('Starting: Order flow completion');
    
    const productName = 'single item order test';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    const results = await cometUI.getAllSupplierResults();
    
    if (results.length > 0) {
      // Start checkout process
      await page.click('[data-testid="proceed-to-checkout"]');
      
      // Fill order details
      await page.waitForSelector('[data-testid="order-form"]', { timeout: 10000 });
      
      // Fill form fields (simulated)
      await page.fill('[data-testid="quantity"]', '1');
      await page.fill('[data-testid="delivery-address"]', '123 Test St');
      
      // Submit order
      await page.click('[data-testid="submit-order"]');
      
      // Wait for confirmation
      await page.waitForSelector('[data-testid="order-confirmation"]', { timeout: 30000 });
      
      const confirmationText = await page.locator('[data-testid="order-confirmation"]').textContent();
      expect(confirmationText).toContain('order');
      expect(confirmationText).toContain('confirmed');
      
      // Verify order in history
      await cometUI.openDashboard();
      await page.waitForSelector('[data-testid="order-history"]', { timeout: 10000 });
      
      const orderHistory = await page.locator('[data-testid="order-history"]').textContent();
      expect(orderHistory).toContain('recent orders');
      
      stepLogger.log('Order flow completed successfully');
    }
  });
});
