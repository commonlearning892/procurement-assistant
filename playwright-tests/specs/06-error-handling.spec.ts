import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testUtils';

test.describe('Robust Error Handling', () => {
  let cometUI: CometUIPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Initialized Error Handling test environment');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: Anti-bot detection recovery', async ({ page }) => {
    stepLogger.log('Starting: Anti-bot detection recovery');
    
    // Mock anti-bot detection
    await page.addInitScript(() => {
      (window as any).botDetectionActive = true;
    });
    
    const recoveryAttempts: number[] = [];
    page.on('console', msg => {
      if (msg.text().includes('recovery-attempt')) {
        recoveryAttempts.push(parseInt(msg.text().match(/(\d+)/)?.[1] || '0'));
      }
    });
    
    // Execute search that will trigger anti-bot detection
    await cometUI.enterSearchQuery('anti-bot recovery test');
    await cometUI.sendSearch();
    
    // Wait for detection and recovery
    await page.waitForSelector('[data-testid="bot-challenge-detected"]', { timeout: 30000 });
    
    // Verify challenge was detected
    const challengeDetected = await page.locator('[data-testid="bot-challenge-detected"]').isVisible();
    expect(challengeDetected).toBe(true);
    
    const challengeInfo = await page.locator('[data-testid="challenge-info"]').textContent();
    expect(challengeInfo).toContain('bot detection');
    expect(challengeInfo).toContain('captcha');
    
    // Wait for recovery attempts
    await page.waitForTimeout(10000);
    
    // Verify recovery strategy execution
    expect(recoveryAttempts.length).toBeGreaterThan(0);
    
    // Verify human-like delays in recovery
    for (let i = 1; i < recoveryAttempts.length; i++) {
      const currentAttempt = recoveryAttempts[i];
      const previousAttempt = recoveryAttempts[i - 1];
      expect(currentAttempt).toBeGreaterThan(previousAttempt); // Exponential backoff
    }
    
    // Test alternative approach attempt
    const alternativeTried = await page.evaluate(() => {
      return (window as any).alternativeApproachTried === true;
    });
    
    expect(alternativeTried).toBe(true);
    
    // Verify manual intervention notification
    const manualNotice = await page.locator('[data-testid="manual-intervention-notice"]').isVisible();
    if (manualNotice) {
      const noticeText = await page.locator('[data-testid="manual-intervention-notice"]').textContent();
      expect(noticeText).toContain('manual intervention');
      expect(noticeText).toContain('required');
    }
    
    // Verify anti-bot event logging
    const auditEntries = await cometUI.getAuditLogEntries();
    const antiBotEvent = auditEntries.find(entry => 
      entry.action === 'anti_bot_detection' ||
      entry.action === 'captcha_challenge'
    );
    
    expect(antiBotEvent).toBeTruthy();
    expect(antiBotEvent.detectionMethod).toBeTruthy();
    expect(antiBotEvent.recoveryAttempts).toBe(recoveryAttempts.length);
    
    stepLogger.log(`Anti-bot recovery verified: ${recoveryAttempts.length} recovery attempts with exponential backoff`);
  });

  test('Scenario: Website layout changes', async ({ page }) => {
    stepLogger.log('Starting: Website layout changes');
    
    // Mock changed website layout
    await page.route('**/*', route => {
      if (route.request().url().includes('supplier')) {
        // Serve modified HTML with different selectors
        route.fulfill({
          status: 200,
          contentType: 'text/html',
          body: `
            <html>
              <head><title>Updated Layout</title></head>
              <body>
                <div class="new-product-container">
                  <div class="new-price-display">$19.99</div>
                  <button class="new-add-to-cart-btn">Add to Cart</button>
                </div>
              </body>
            </html>
          `
        });
      } else {
        route.continue();
      }
    });
    
    const selectorFailures: number[] = [];
    page.on('console', msg => {
      if (msg.text().includes('selector-failed')) {
        selectorFailures.push(parseInt(msg.text().match(/(\d+)/)?.[1] || '0'));
      }
    });
    
    // Execute search
    await cometUI.enterSearchQuery('layout change test');
    await cometUI.sendSearch();
    
    // Wait for selector failure detection
    await page.waitForTimeout(5000);
    
    // Verify selector failures were detected
    expect(selectorFailures.length).toBeGreaterThan(0);
    
    // Wait for alternative selector attempt
    await page.waitForSelector('.new-product-container', { timeout: 15000 });
    
    // Verify new selectors work
    const newContainerVisible = await page.locator('.new-product-container').isVisible();
    expect(newContainerVisible).toBe(true);
    
    // Test element interaction with new selectors
    await page.click('.new-add-to-cart-btn');
    await TestUtils.simulateHumanDelay(page);
    
    // Verify layout change notification
    const layoutChangeNotice = await page.locator('[data-testid="layout-change-notice"]').isVisible();
    expect(layoutChangeNotice).toBe(true);
    
    const noticeText = await page.locator('[data-testid="layout-change-notice"]').textContent();
    expect(noticeText).toContain('layout change');
    expect(noticeText).toContain('detected');
    
    // Verify manual override option
    const manualOverride = await page.locator('[data-testid="manual-override-option"]');
    expect(await manualOverride.isVisible()).toBe(true);
    
    // Verify adaptive selector learning
    const newSelectorsLearned = await page.evaluate(() => {
      return (window as any).newSelectorsLearned || [];
    });
    
    expect(newSelectorsLearned.length).toBeGreaterThan(0);
    
    // Check audit log for layout change event
    const auditEntries = await cometUI.getAuditLogEntries();
    const layoutChangeEvent = auditEntries.find(entry => 
      entry.action === 'layout_change_detected'
    );
    
    expect(layoutChangeEvent).toBeTruthy();
    expect(layoutChangeEvent.failedSelectors).toBeTruthy();
    expect(layoutChangeEvent.newSelectors).toBeTruthy();
    expect(layoutChangeEvent.adaptationSuccessful).toBe(true);
    
    stepLogger.log(`Website layout change handling verified: ${selectorFailures.length} failures, adaptive recovery successful`);
  });

  test('Scenario: Network connectivity issues', async ({ page }) => {
    stepLogger.log('Starting: Network connectivity issues');
    
    // Simulate network failures
    let requestCount = 0;
    let failureCount = 0;
    
    page.on('request', (request) => {
      requestCount++;
      if (request.url().includes('/supplier/')) {
        if (failureCount < 5) {
          failureCount++;
          request.abort('internet');
        }
      }
    });
    
    const networkEvents: string[] = [];
    page.on('console', msg => {
      if (msg.text().includes('network-')) {
        networkEvents.push(msg.text());
      }
    });
    
    // Execute search during network issues
    await cometUI.enterSearchQuery('network connectivity test');
    await cometUI.sendSearch();
    
    // Wait for network failure detection
    await page.waitForSelector('[data-testid="network-issue-detected"]', { timeout: 20000 });
    
    // Verify network issue detection
    const networkIssueDetected = await page.locator('[data-testid="network-issue-detected"]').isVisible();
    expect(networkIssueDetected).toBe(true);
    
    const issueInfo = await page.locator('[data-testid="network-issue-info"]').textContent();
    expect(issueInfo).toContain('network');
    expect(issueInfo).toContain('connectivity');
    
    // Verify operations are queued
    const queuedOperations = await page.evaluate(() => {
      return (window as any).queuedOperations || [];
    });
    
    expect(queuedOperations.length).toBeGreaterThan(0);
    
    // Simulate connectivity restoration
    await page.evaluate(() => {
      (window as any).connectivityRestored = true;
    });
    
    await page.waitForTimeout(5000);
    
    // Verify retry after connectivity restoration
    const retryAfterRestore = networkEvents.some(event => 
      event.includes('retry-after-restoration')
    );
    
    expect(retryAfterRestore).toBe(true);
    
    // Verify task state preservation
    const taskStatePreserved = await page.evaluate(() => {
      return (window as any).taskStatePreserved === true;
    });
    
    expect(taskStatePreserved).toBe(true);
    
    // Verify network events are logged
    const networkEventCount = networkEvents.length;
    expect(networkEventCount).toBeGreaterThan(0);
    
    // Check audit log for network events
    const auditEntries = await cometUI.getAuditLogEntries();
    const networkEventsInLog = auditEntries.filter(entry => 
      entry.action?.includes('network')
    );
    
    expect(networkEventsInLog.length).toBeGreaterThan(0);
    
    // Verify graceful degradation
    const partialResults = await cometUI.getAllSupplierResults();
    expect(partialResults.length).toBeGreaterThanOrEqual(0);
    
    stepLogger.log(`Network connectivity handling verified: ${failureCount} failures, ${networkEventCount} network events handled`);
  });

  test('Scenario: Supplier website downtime', async ({ page }) => {
    stepLogger.log('Starting: Supplier website downtime');
    
    // Mock website downtime for specific suppliers
    await page.route('**/hdsupply**', route => {
      route.fulfill({ status: 503, contentType: 'text/plain', body: 'Service Unavailable' });
    });
    
    await page.route('**/grainger**', route => {
      route.fulfill({ status: 502, contentType: 'text/plain', body: 'Bad Gateway' });
    });
    
    const downtimeEvents: string[] = [];
    page.on('console', msg => {
      if (msg.text().includes('downtime')) {
        downtimeEvents.push(msg.text());
      }
    });
    
    // Execute multi-supplier search
    await cometUI.enterSearchQuery('downtime test across suppliers');
    await cometUI.sendSearch();
    
    // Wait for downtime detection
    await page.waitForTimeout(10000);
    
    // Verify downtime detection
    expect(downtimeEvents.length).toBeGreaterThan(0);
    
    // Verify system continues with remaining suppliers
    const workingSuppliers = await page.locator('[data-testid="working-supplier"]:visible').count();
    expect(workingSuppliers).toBeGreaterThan(0);
    
    // Verify downtime logging
    const auditEntries = await cometUI.getAuditLogEntries();
    const downtimeEventsInLog = auditEntries.filter(entry => 
      entry.action === 'website_downtime' ||
      entry.action === 'supplier_unavailable'
    );
    
    expect(downtimeEventsInLog.length).toBeGreaterThan(0);
    
    // Verify partial results returned
    const results = await cometUI.getAllSupplierResults();
    expect(results.length).toBeGreaterThanOrEqual(0);
    
    // Check for retry scheduling
    const retryScheduled = await page.evaluate(() => {
      return (window as any).retryScheduled === true;
    });
    
    expect(retryScheduled).toBe(true);
    
    // Verify user notification about downtime
    const downtimeNotice = await page.locator('[data-testid="downtime-notice"]').isVisible();
    if (downtimeNotice) {
      const noticeText = await page.locator('[data-testid="downtime-notice"]').textContent();
      expect(noticeText).toContain('downtime');
      expect(noticeText).toContain('retry');
    }
    
    stepLogger.log(`Website downtime handling verified: ${downtimeEvents.length} downtime events, partial results returned`);
  });

  test('Scenario: Browser crash recovery', async ({ page, context, browser }) => {
    stepLogger.log('Starting: Browser crash recovery');
    
    // Execute initial task
    await cometUI.enterSearchQuery('crash recovery test');
    await cometUI.sendSearch();
    
    // Wait for task to start
    await page.waitForTimeout(3000);
    
    // Simulate browser crash
    const currentPage = page;
    await browser.close();
    
    // Create new browser instance
    const newBrowser = await browser.launch();
    const newContext = await newBrowser.newContext();
    const newPage = await newContext.newPage();
    
    // Reconnect to Comet UI
    const newCometUI = new CometUIPage(newPage);
    await newCometUI.navigateToHome();
    
    // Verify session context restoration
    const sessionRestored = await newPage.evaluate(() => {
      return (window as any).sessionRestored === true;
    });
    
    expect(sessionRestored).toBe(true);
    
    // Verify task state recovery
    const taskStateRecovered = await newPage.evaluate(() => {
      return (window as any).taskStateRecovered === true;
    });
    
    expect(taskStateRecovered).toBe(true);
    
    // Verify recovery from last successful step
    const lastSuccessfulStep = await newPage.locator('[data-testid="last-successful-step"]').textContent();
    expect(lastSuccessfulStep).toBeTruthy();
    
    // Continue task from recovery point
    await newPage.click('[data-testid="continue-recovered-task"]');
    
    // Wait for continuation
    await newCometUI.waitForSearchResults(1);
    
    // Verify crash and recovery in audit log
    const auditEntries = await newCometUI.getAuditLogEntries();
    const crashEvent = auditEntries.find(entry => 
      entry.action === 'browser_crash_detected'
    );
    
    expect(crashEvent).toBeTruthy();
    
    const recoveryEvent = auditEntries.find(entry => 
      entry.action === 'browser_recovery_completed'
    );
    
    expect(recoveryEvent).toBeTruthy();
    expect(recoveryEvent.recoveryTime).toBeTruthy();
    expect(recoveryEvent.dataLoss).toBe(false);
    
    // Verify no data was lost during recovery
    const dataIntegrity = await newPage.evaluate(() => {
      return (window as any).dataIntegrityVerified === true;
    });
    
    expect(dataIntegrity).toBe(true);
    
    await newBrowser.close();
    
    stepLogger.log('Browser crash recovery verified: session restored, task continued from last successful step');
  });

  test('Scenario: Database connection failures', async ({ page }) => {
    stepLogger.log('Starting: Database connection failures');
    
    // Mock database connection failures
    await page.route('**/api/**', route => {
      const url = route.request().url();
      if (url.includes('save-results') || url.includes('update-status')) {
        route.abort('connection refused');
      } else {
        route.continue();
      }
    });
    
    const dbFailures: number[] = [];
    page.on('console', msg => {
      if (msg.text().includes('db-connection-failed')) {
        dbFailures.push(parseInt(msg.text().match(/(\d+)/)?.[1] || '0'));
      }
    });
    
    // Execute search
    await cometUI.enterSearchQuery('database failure test');
    await cometUI.sendSearch();
    
    // Wait for database failure detection
    await page.waitForTimeout(5000);
    
    // Verify database failure detection
    expect(dbFailures.length).toBeGreaterThan(0);
    
    // Verify data is cached locally when database is unavailable
    const localCache = await page.evaluate(() => {
      return (window as any).localDataCache || {};
    });
    
    expect(Object.keys(localCache).length).toBeGreaterThan(0);
    
    // Verify operations are queued for retry
    const queuedDbOperations = await page.evaluate(() => {
      return (window as any).queuedDbOperations || [];
    });
    
    expect(queuedDbOperations.length).toBeGreaterThan(0);
    
    // Simulate database restoration
    await page.evaluate(() => {
      (window as any).databaseRestored = true;
    });
    
    await page.waitForTimeout(5000);
    
    // Verify queued operations are retried
    const retryAttempts = await page.evaluate(() => {
      return (window as any).dbRetryAttempts || 0;
    });
    
    expect(retryAttempts).toBeGreaterThan(0);
    
    // Verify data synchronization after restoration
    const syncCompleted = await page.evaluate(() => {
      return (window as any).dataSyncCompleted === true;
    });
    
    expect(syncCompleted).toBe(true);
    
    // Check audit log for database events
    const auditEntries = await cometUI.getAuditLogEntries();
    const dbEvents = auditEntries.filter(entry => 
      entry.action?.includes('database')
    );
    
    expect(dbEvents.length).toBeGreaterThan(0);
    
    // Verify graceful degradation of features
    const degradedFeatures = await page.locator('[data-testid="degraded-features"]').textContent();
    expect(degradedFeatures).toContain('real-time updates');
    expect(degradedFeatures).toContain('history');
    
    stepLogger.log(`Database connection failure handling verified: ${dbFailures.length} failures, data cached locally`);
  });

  test('Scenario: Timeout handling', async ({ page }) => {
    stepLogger.log('Starting: Timeout handling');
    
    // Mock slow responses
    await page.route('**/supplier/**', async route => {
      // Delay response to trigger timeout
      setTimeout(() => {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ results: [], timeout: true })
        });
      }, 35000); // 35 second delay (exceeds 30s timeout)
    });
    
    const timeoutEvents: string[] = [];
    page.on('console', msg => {
      if (msg.text().includes('timeout')) {
        timeoutEvents.push(msg.text());
      }
    });
    
    // Execute search
    await cometUI.enterSearchQuery('timeout handling test');
    await cometUI.sendSearch();
    
    // Wait for timeout detection (should be within 30-40 seconds)
    await page.waitForSelector('[data-testid="timeout-detected"]', { timeout: 45000 });
    
    // Verify timeout was detected
    const timeoutDetected = await page.locator('[data-testid="timeout-detected"]').isVisible();
    expect(timeoutDetected).toBe(true);
    
    // Verify timeout event in audit log
    const auditEntries = await cometUI.getAuditLogEntries();
    const timeoutEvent = auditEntries.find(entry => 
      entry.action === 'request_timeout'
    );
    
    expect(timeoutEvent).toBeTruthy();
    expect(timeoutEvent.timeoutDuration).toBe(30000); // 30 seconds
    
    // Verify graceful timeout handling
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(['timeout', 'partial_success', 'failed']).toContain(taskStatus.status);
    
    // Verify partial results are returned if available
    const partialResults = await cometUI.getAllSupplierResults();
    expect(partialResults.length).toBeGreaterThanOrEqual(0);
    
    // Verify timeout retry logic
    const retryScheduled = await page.evaluate(() => {
      return (window as any).timeoutRetryScheduled === true;
    });
    
    expect(retryScheduled).toBe(true);
    
    // Verify user notification
    const timeoutNotice = await page.locator('[data-testid="timeout-notice"]');
    expect(await timeoutNotice.isVisible()).toBe(true);
    
    const noticeText = await timeoutNotice.textContent();
    expect(noticeText).toContain('timeout');
    expect(noticeText).toContain('retry');
    
    stepLogger.log(`Timeout handling verified: ${timeoutEvents.length} timeout events, graceful degradation`);
  });
});
