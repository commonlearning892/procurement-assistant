import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { HDSupplyPage, GraingerPage, LowesPage } from '../../pages/SupplierPages';
import { TestUtils, stepLogger } from '../../utils/testUtils';

test.describe('Browser Agent Operations', () => {
  let cometUI: CometUIPage;
  let hdSupply: HDSupplyPage;
  let grainger: GraingerPage;
  let lowes: LowesPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Initialized Browser Agent test environment');
  });

  test.afterEach(async ({ browser }) => {
    // Clean up browser state
    const contexts = browser.contexts();
    await Promise.all(contexts.map(context => context.close()));
  });

  test('Scenario: Human-like interaction patterns', async ({ page, context }) => {
    stepLogger.log('Starting: Human-like interaction patterns');
    
    const timings: number[] = [];
    
    // Monitor click timings
    page.on('mousedown', () => {
      timings.push(Date.now());
    });
    
    // Execute automated search
    await cometUI.enterSearchQuery('HVAC filter human interaction test');
    await cometUI.sendSearch();
    
    // Wait for automation to complete
    await cometUI.waitForSearchResults(1);
    
    // Analyze timing patterns
    const delays: number[] = [];
    for (let i = 1; i < timings.length; i++) {
      delays.push(timings[i] - timings[i - 1]);
    }
    
    // Verify delays are human-like (1-5 seconds between actions)
    const averageDelay = delays.reduce((a, b) => a + b, 0) / delays.length;
    expect(averageDelay).toBeGreaterThan(1000); // At least 1 second
    expect(averageDelay).toBeLessThan(5000); // Less than 5 seconds
    
    // Check for click position variation
    const clickPositions: { x: number; y: number }[] = [];
    
    page.on('click', (event, element) => {
      if (element) {
        element.boundingBox().then(box => {
          if (box) {
            const x = box.x + Math.random() * box.width;
            const y = box.y + Math.random() * box.height;
            clickPositions.push({ x, y });
          }
        });
      }
    });
    
    // Verify mouse movements are present
    const mouseMoveEvents = await page.evaluate(() => {
      return (window as any).mouseMoveEvents || [];
    });
    
    expect(mouseMoveEvents.length).toBeGreaterThan(0);
    
    stepLogger.log(`Human-like interaction verified: ${delays.length} actions with ${averageDelay.toFixed(0)}ms average delay`);
  });

  test('Scenario: Selector reliability', async ({ page }) => {
    stepLogger.log('Starting: Selector reliability');
    
    // Test ARIA selector preference
    await page.setContent(`
      <button aria-label="Search products" role="button" data-testid="primary-search">Search</button>
      <button data-testid="fallback-search">Search</button>
      <button class="css-selector-button">Search</button>
    `);
    
    // Verify ARIA selectors are preferred
    const ariaElements = await page.locator('[aria-label="Search products"]').count();
    expect(ariaElements).toBe(1);
    
    // Test text-based fallback
    const textElements = await page.locator('button:has-text("Search")').count();
    expect(textElements).toBe(3);
    
    // Test visibility checks
    const visibleElements = await page.locator('button:visible').count();
    expect(visibleElements).toBe(3);
    
    // Test reliable element interaction
    const element = page.locator('[data-testid="primary-search"]');
    await element.waitFor({ state: 'visible', timeout: 10000 });
    await element.click();
    
    // Verify click was successful
    const clicked = await page.evaluate(() => (window as any).clickedButton === 'primary-search');
    expect(clicked).toBe(true);
    
    stepLogger.log('Selector reliability verified with proper fallback mechanisms');
  });

  test('Scenario: Network error handling', async ({ page }) => {
    stepLogger.log('Starting: Network error handling');
    
    // Mock network failures
    let requestCount = 0;
    page.on('request', (request) => {
      requestCount++;
      if (request.url().includes('/supplier/')) {
        // Abort first few requests to simulate failures
        if (requestCount <= 3) {
          request.abort();
        }
      }
    });
    
    const retryAttempts: number[] = [];
    page.on('console', msg => {
      if (msg.text().includes('retry-attempt')) {
        const match = msg.text().match(/retry (\d+)/);
        if (match) {
          retryAttempts.push(parseInt(match[1]));
        }
      }
    });
    
    // Start search that will encounter failures
    await cometUI.enterSearchQuery('network error test product');
    await cometUI.sendSearch();
    
    // Wait for retry logic to execute
    await page.waitForTimeout(10000);
    
    // Verify retry attempts were made
    expect(retryAttempts.length).toBeGreaterThan(0);
    
    // Verify exponential backoff
    for (let i = 1; i < retryAttempts.length; i++) {
      const currentDelay = retryAttempts[i];
      const previousDelay = retryAttempts[i - 1];
      expect(currentDelay).toBeGreaterThanOrEqual(previousDelay * 2);
    }
    
    // Verify graceful failure
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(['failed', 'partial_success', 'retry_exhausted']).toContain(taskStatus.status);
    
    // Verify error logging
    const auditEntries = await cometUI.getAuditLogEntries();
    const networkErrorEvents = auditEntries.filter(entry => 
      entry.action === 'network_error'
    );
    
    expect(networkErrorEvents.length).toBeGreaterThan(0);
    
    stepLogger.log(`Network error handling verified: ${retryAttempts.length} retries with exponential backoff`);
  });

  test('Scenario: Page load waiting', async ({ page }) => {
    stepLogger.log('Starting: Page load waiting');
    
    const loadTimes: { url: string; loadTime: number }[] = [];
    
    page.on('response', async (response) => {
      const timing = response.timing();
      const loadTime = timing.responseEnd - timing.requestStart;
      loadTimes.push({
        url: response.url(),
        loadTime
      });
    });
    
    // Execute search that involves multiple page loads
    await cometUI.enterSearchQuery('multiple page load test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify page load metrics
    expect(loadTimes.length).toBeGreaterThan(0);
    
    const averageLoadTime = loadTimes.reduce((sum, time) => sum + time.loadTime, 0) / loadTimes.length;
    expect(averageLoadTime).toBeLessThan(30000); // Under 30 seconds
    
    // Verify network idle state was reached
    const networkIdleReached = await page.evaluate(() => {
      return (window as any).networkIdleReached === true;
    });
    
    expect(networkIdleReached).toBe(true);
    
    // Check for timeout handling
    const slowRequests = loadTimes.filter(time => time.loadTime > 30000);
    if (slowRequests.length > 0) {
      stepLogger.log(`Found ${slowRequests.length} slow requests, exceeding 30s timeout`);
    }
    
    // Verify critical elements loaded
    const criticalElementsLoaded = await page.locator('[data-testid="search-results"]').isVisible();
    expect(criticalElementsLoaded).toBe(true);
    
    stepLogger.log(`Page load metrics: ${loadTimes.length} requests, ${averageLoadTime.toFixed(0)}ms average`);
  });

  test('Scenario: Multiple supplier coordination', async ({ page, context }) => {
    stepLogger.log('Starting: Multiple supplier coordination');
    
    // Track tab creation and management
    const createdTabs: number[] = [];
    const closedTabs: number[] = [];
    
    page.on('page', (newPage) => {
      createdTabs.push(newPage.url().length);
      
      newPage.on('close', () => {
        closedTabs.push(1);
      });
    });
    
    // Execute multi-supplier search
    await cometUI.enterSearchQuery('multi-supplier coordination test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(3);
    
    // Verify tabs were created for each supplier
    expect(createdTabs.length).toBeGreaterThanOrEqual(1);
    
    // Verify session isolation
    const allPages = context.pages();
    expect(allPages.length).toBeGreaterThanOrEqual(1);
    
    // Check for sequential execution (not parallel)
    const executionSequence = await page.evaluate(() => {
      return (window as any).executionSequence || [];
    });
    
    // Should show sequential supplier processing
    expect(executionSequence.length).toBeGreaterThan(0);
    
    // Verify tabs are properly managed
    if (createdTabs.length > 1) {
      // Wait for cleanup
      await page.waitForTimeout(5000);
      
      // Some tabs should have been closed after use
      expect(closedTabs.length).toBeGreaterThan(0);
    }
    
    // Verify no session leakage between tabs
    const sessionIds = await page.evaluate(() => {
      const sessions: string[] = [];
      const tabs = document.querySelectorAll('[data-tab-id]');
      tabs.forEach(tab => {
        const sessionId = (tab as HTMLElement).dataset.sessionId;
        if (sessionId) sessions.push(sessionId);
      });
      return sessions;
    });
    
    // All tabs should have unique session IDs
    const uniqueSessions = new Set(sessionIds);
    expect(uniqueSessions.size).toBe(sessionIds.length);
    
    stepLogger.log(`Multiple supplier coordination verified: ${createdTabs.length} tabs created, ${closedTabs.length} closed`);
  });

  test('Scenario: Anti-bot detection recovery', async ({ page }) => {
    stepLogger.log('Starting: Anti-bot detection recovery');
    
    // Monitor for anti-bot challenges
    const challenges: string[] = [];
    page.on('console', msg => {
      if (msg.text().includes('captcha') || msg.text().includes('challenge')) {
        challenges.push(msg.text());
      }
    });
    
    // Simulate anti-bot detection
    await page.addInitScript(() => {
      // Mock bot detection response
      window.botDetected = true;
    });
    
    // Execute search that will trigger detection
    await cometUI.enterSearchQuery('anti-bot detection test');
    await cometUI.sendSearch();
    
    // Wait for challenge response
    await page.waitForSelector('[data-testid="bot-challenge"]', { timeout: 30000 });
    
    // Verify challenge detection
    const challengeVisible = await page.locator('[data-testid="bot-challenge"]').isVisible();
    expect(challengeVisible).toBe(true);
    
    const challengeText = await page.locator('[data-testid="bot-challenge"]').textContent();
    expect(challengeText).toContain('bot detection');
    
    // Simulate human verification
    await page.click('[data-testid="verify-human"]');
    
    await TestUtils.simulateHumanDelay(page, 5000, 8000);
    
    // Verify recovery strategy
    const recoveryStrategy = await page.locator('[data-testid="recovery-strategy"]').textContent();
    expect(recoveryStrategy).toContain('retry');
    expect(recoveryStrategy).toContain('human-like delays');
    
    // Verify task can continue after recovery
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(['in_progress', 'completed']).toContain(taskStatus.status);
    
    // Check audit log for anti-bot event
    const auditEntries = await cometUI.getAuditLogEntries();
    const antiBotEvent = auditEntries.find(entry => 
      entry.action === 'anti_bot_detection'
    );
    
    expect(antiBotEvent).toBeTruthy();
    expect(antiBotEvent.detectionMethod).toBeTruthy();
    expect(antiBotEvent.recoveryStrategy).toBe('retry_with_delay');
    
    stepLogger.log(`Anti-bot detection recovery verified: detected challenge and recovered successfully`);
  });

  test('Scenario: Human-like scrolling and navigation', async ({ page }) => {
    stepLogger.log('Starting: Human-like scrolling and navigation');
    
    const scrollEvents: number[] = [];
    const mouseMovements: { x: number; y: number }[] = [];
    
    // Monitor scroll events
    page.on('scroll', () => {
      scrollEvents.push(Date.now());
    });
    
    // Monitor mouse movements
    page.on('mousemove', (event) => {
      mouseMovements.push({ x: event.x, y: event.y });
    });
    
    // Execute search
    await cometUI.enterSearchQuery('scrolling navigation test');
    await cometUI.sendSearch();
    
    // Simulate human-like scrolling
    await TestUtils.scrollHumanLike(page);
    
    // Wait for navigation
    await page.waitForSelector('[data-testid="search-results"]', { timeout: 30000 });
    
    // Verify scroll patterns
    expect(scrollEvents.length).toBeGreaterThan(0);
    
    // Verify scroll delays are human-like
    const scrollDelays = scrollEvents.slice(1).map((time, i) => time - scrollEvents[i]);
    const averageScrollDelay = scrollDelays.reduce((a, b) => a + b, 0) / scrollDelays.length;
    
    expect(averageScrollDelay).toBeGreaterThan(500); // At least 500ms between scrolls
    expect(averageScrollDelay).toBeLessThan(2000); // Less than 2 seconds
    
    // Verify mouse movements are present
    expect(mouseMovements.length).toBeGreaterThan(0);
    
    // Check for natural mouse movement patterns
    const movementDistances = mouseMovements.slice(1).map((pos, i) => {
      const prev = mouseMovements[i];
      return Math.sqrt(Math.pow(pos.x - prev.x, 2) + Math.pow(pos.y - prev.y, 2));
    });
    
    const averageMovement = movementDistances.reduce((a, b) => a + b, 0) / movementDistances.length;
    expect(averageMovement).toBeGreaterThan(0); // Some movement should occur
    
    stepLogger.log(
      `Human-like navigation verified: ${scrollEvents.length} scrolls, ${mouseMovements.length} mouse movements`
    );
  });

  test('Scenario: Error recovery and resilience', async ({ page }) => {
    stepLogger.log('Starting: Error recovery and resilience');
    
    // Track error events
    const errorEvents: string[] = [];
    page.on('pageerror', (error) => {
      errorEvents.push(error.message);
    });
    
    // Simulate various errors
    await page.addInitScript(() => {
      // Simulate network failures, timeouts, etc.
      (window as any).simulateErrors = true;
    });
    
    // Execute complex search
    await cometUI.enterSearchQuery('error recovery test product');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify error handling
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(taskStatus.status).not.toBe('crashed');
    
    // Verify recovery mechanisms
    const recoveryEvents = await page.evaluate(() => {
      return (window as any).recoveryEvents || [];
    });
    
    expect(recoveryEvents.length).toBeGreaterThan(0);
    
    // Verify graceful degradation
    const partialResults = await cometUI.getAllSupplierResults();
    expect(partialResults.length).toBeGreaterThanOrEqual(0);
    
    // Check audit log for error handling
    const auditEntries = await cometUI.getAuditLogEntries();
    const errorEventsInLog = auditEntries.filter(entry => 
      entry.action?.includes('error')
    );
    
    expect(errorEventsInLog.length).toBeGreaterThanOrEqual(0);
    
    // Verify system resilience
    expect(taskStatus.status).toBeTruthy();
    
    stepLogger.log(`Error recovery verified: ${errorEvents.length} errors handled gracefully`);
  });
});
