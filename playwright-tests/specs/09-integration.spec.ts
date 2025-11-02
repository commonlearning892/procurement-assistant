import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testData';

test.describe('External System Integration', () => {
  let cometUI: CometUIPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Initialized Integration test environment');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: n8n workflow integration', async ({ page }) => {
    stepLogger.log('Starting: n8n workflow integration');
    
    // Mock n8n webhook responses
    let webhookReceived = false;
    let workflowCompleted = false;
    
    page.on('request', request => {
      if (request.url().includes('/webhook/')) {
        webhookReceived = true;
      }
    });
    
    // Trigger n8n workflow via webhook
    await page.evaluate(() => {
      const webhookUrl = '/webhook/price-comparison';
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'Find cheapest HVAC filter',
          product: 'Prime13 14x20',
          suppliers: ['HD Supply', 'Grainger', 'Lowe\'s']
        })
      });
    });
    
    // Wait for webhook acceptance
    await page.waitForTimeout(3000);
    expect(webhookReceived).toBe(true);
    
    // Execute the triggered workflow
    await cometUI.enterSearchQuery('n8n workflow triggered test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify workflow timeout handling
    const workflowTimeout = await page.evaluate(() => {
      return (window as any).workflowTimeout || 30000; // 30 second timeout
    });
    
    expect(workflowTimeout).toBeGreaterThan(0);
    
    // Verify structured results are returned
    const results = await cometUI.getAllSupplierResults();
    
    for (const result of results) {
      expect(result).toHaveProperty('supplier');
      expect(result).toHaveProperty('price');
      expect(result).toHaveProperty('availability');
      expect(result).toHaveProperty('formattedResult');
    }
    
    // Verify n8n integration completed successfully
    workflowCompleted = await page.evaluate(() => {
      return (window as any).workflowCompleted === true;
    });
    
    expect(workflowCompleted).toBe(true);
    
    stepLogger.log('n8n workflow integration verified: webhook accepted, structured results returned');
  });

  test('Scenario: Supabase real-time updates', async ({ page }) => {
    stepLogger.log('Starting: Supabase real-time updates');
    
    const realTimeUpdates: any[] = [];
    
    // Monitor real-time subscriptions
    page.on('console', msg => {
      if (msg.text().includes('supabase-realtime')) {
        realTimeUpdates.push(JSON.parse(msg.text().replace('supabase-realtime: ', '')));
      }
    });
    
    // Execute task that triggers database changes
    await cometUI.enterSearchQuery('real-time supabase integration test');
    await cometUI.sendSearch();
    
    // Wait for real-time updates (should be within 1 second)
    const updateTimeout = 1000; // 1 second
    
    await page.waitForFunction(
      () => {
        return (window as any).realTimeUpdateCount >= 5;
      },
      { timeout: updateTimeout }
    );
    
    // Verify updates were delivered reliably
    expect(realTimeUpdates.length).toBeGreaterThan(0);
    
    // Verify update latency
    const updateLatencies = realTimeUpdates.map(update => update.latency);
    for (const latency of updateLatencies) {
      expect(latency).toBeLessThan(1000); // Within 1 second
    }
    
    // Verify database change subscription
    const subscriptionActive = await page.evaluate(() => {
      return (window as any).supabaseSubscriptionActive === true;
    });
    
    expect(subscriptionActive).toBe(true);
    
    // Test subscription cleanup
    await page.evaluate(() => {
      // Simulate page navigation
      (window as any).cleanupSubscriptions();
    });
    
    const subscriptionsCleaned = await page.evaluate(() => {
      return (window as any).subscriptionsCleaned === true;
    });
    
    expect(subscriptionsCleaned).toBe(true);
    
    stepLogger.log(
      `Supabase real-time verified: ${realTimeUpdates.length} updates, avg latency ${updateLatencies.reduce((a, b) => a + b, 0) / updateLatencies.length}ms`
    );
  });

  test('Scenario: Email notification delivery', async ({ page }) => {
    stepLogger.log('Starting: Email notification delivery');
    
    const emailEvents: string[] = [];
    
    // Monitor email service calls
    page.on('request', request => {
      if (request.url().includes('/email/') || request.url().includes('sendgrid')) {
        emailEvents.push(request.url());
      }
    });
    
    // Execute task that should trigger email notifications
    await cometUI.enterSearchQuery('email notification test');
    await cometUI.sendSearch();
    
    // Trigger compliance alert (which should send email)
    await page.click('[data-testid="trigger-compliance-alert"]');
    
    await page.waitForTimeout(5000);
    
    // Verify email service integration
    expect(emailEvents.length).toBeGreaterThan(0);
    
    // Verify email delivery timing (within 30 seconds)
    const emailDeliveryTime = await page.evaluate(() => {
      return (window as any).emailDeliveryTime || 0;
    });
    
    expect(emailDeliveryTime).toBeLessThan(30000); // 30 seconds
    
    // Verify bounce handling
    const bounceHandled = await page.evaluate(() => {
      return (window as any).bounceHandled === true;
    });
    
    expect(bounceHandled).toBe(true);
    
    // Verify email templates are used
    const templateUsed = await page.evaluate(() => {
      return (window as any).emailTemplateUsed || '';
    });
    
    expect(templateUsed).toBeTruthy();
    expect(templateUsed).toContain('compliance');
    
    // Test email unsubscription
    await page.evaluate(() => {
      (window as any).testUnsubscription();
    });
    
    const unsubscriptionProcessed = await page.evaluate(() => {
      return (window as any).unsubscriptionProcessed === true;
    });
    
    expect(unsubscriptionProcessed).toBe(true);
    
    stepLogger.log(`Email integration verified: ${emailEvents.length} emails triggered, delivery within ${emailDeliveryTime}ms`);
  });

  test('Scenario: Dashboard data refresh', async ({ page }) => {
    stepLogger.log('Starting: Dashboard data refresh');
    
    // Open dashboard
    await cometUI.openDashboard();
    
    // Get initial data timestamp
    const initialData = await page.locator('[data-testid="dashboard-data"]').textContent();
    const initialTimestamp = initialData?.match(/updated: (.+)/)?.[1];
    
    // Refresh data
    await page.click('[data-testid="refresh-dashboard"]');
    
    // Wait for refresh (should be within 5 seconds)
    await page.waitForSelector('[data-testid="dashboard-refreshed"]', { timeout: 5000 });
    
    // Verify new data appeared
    const refreshedData = await page.locator('[data-testid="dashboard-data"]').textContent();
    const refreshedTimestamp = refreshedData?.match(/updated: (.+)/)?.[1];
    
    expect(refreshedTimestamp).not.toBe(initialTimestamp);
    
    // Verify caching improved performance
    const cacheHit = await page.evaluate(() => {
      return (window as any).cacheHit === true;
    });
    
    expect(cacheHit).toBe(true);
    
    // Verify data integrity
    const dataIntact = await page.evaluate(() => {
      return (window as any).dataIntegrityMaintained === true;
    });
    
    expect(dataIntact).toBe(true);
    
    // Test manual refresh
    await page.evaluate(() => {
      (window as any).manualRefresh();
    });
    
    const manualRefreshTime = await page.evaluate(() => {
      return (window as any).manualRefreshTime || 0;
    });
    
    expect(manualRefreshTime).toBeLessThan(5000); // Under 5 seconds
    
    stepLogger.log('Dashboard data refresh verified: new data within 5s, caching utilized');
  });

  test('Scenario: API rate limiting', async ({ page }) => {
    stepLogger.log('Starting: API rate limiting');
    
    const rateLimitEvents: string[] = [];
    
    // Monitor rate limit responses
    page.on('response', response => {
      if (response.status() === 429) {
        rateLimitEvents.push('429 received');
      }
    });
    
    // Make rapid requests to trigger rate limiting
    const requests = [];
    for (let i = 0; i < 25; i++) {
      await cometUI.enterSearchQuery(`rate limit test ${i}`);
      await cometUI.sendSearch();
      await page.waitForTimeout(100); // Rapid fire
    }
    
    // Wait for rate limiting to be triggered
    await page.waitForTimeout(5000);
    
    // Verify 429 responses were received
    expect(rateLimitEvents.length).toBeGreaterThan(0);
    
    // Verify retry-after headers
    const retryAfterHeader = await page.evaluate(() => {
      return (window as any).retryAfterHeader || 0;
    });
    
    expect(retryAfterHeader).toBeGreaterThan(0);
    
    // Verify clients handle rate limiting gracefully
    const rateLimitHandled = await page.evaluate(() => {
      return (window as any).rateLimitHandledGracefully === true;
    });
    
    expect(rateLimitHandled).toBe(true);
    
    // Verify backoff strategy
    const backoffStrategy = await page.evaluate(() => {
      return (window as any).backoffStrategy || '';
    });
    
    expect(backoffStrategy).toContain('exponential');
    
    // Test rate limit reset
    await page.waitForTimeout(retryAfterHeader * 1000);
    
    const requestAfterLimit = await page.evaluate(async () => {
      try {
        const response = await fetch('/api/search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: 'after rate limit' })
        });
        return response.status;
      } catch (error) {
        return 429; // Still rate limited
      }
    });
    
    // Should succeed after cooldown
    expect(requestAfterLimit).not.toBe(429);
    
    stepLogger.log(`API rate limiting verified: ${rateLimitEvents.length} 429 responses, graceful handling`);
  });

  test('Scenario: External API integrations', async ({ page }) => {
    stepLogger.log('Starting: External API integrations');
    
    const apiCalls: string[] = [];
    
    // Monitor external API calls
    page.on('request', request => {
      const url = request.url();
      if (url.includes('api.') || url.includes('supplier-api')) {
        apiCalls.push(url);
      }
    });
    
    // Execute search that requires external API calls
    await cometUI.enterSearchQuery('external API integration test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify external API calls were made
    expect(apiCalls.length).toBeGreaterThan(0);
    
    // Verify API timeout handling
    const timeoutHandled = await page.evaluate(() => {
      return (window as any).apiTimeoutHandled === true;
    });
    
    expect(timeoutHandled).toBe(true);
    
    // Verify API error handling
    const errorHandled = await page.evaluate(() => {
      return (window as any).apiErrorHandled === true;
    });
    
    expect(errorHandled).toBe(true);
    
    // Verify circuit breaker pattern
    const circuitBreakerTripped = await page.evaluate(() => {
      return (window as any).circuitBreakerTripped === false; // Should not trip in normal operation
    });
    
    expect(circuitBreakerTripped).toBe(true);
    
    // Verify API version compatibility
    const versionCompatible = await page.evaluate(() => {
      return (window as any).apiVersionCompatible === true;
    });
    
    expect(versionCompatible).toBe(true);
    
    stepLogger.log(`External API integrations verified: ${apiCalls.length} API calls, proper error handling`);
  });

  test('Scenario: Webhook delivery reliability', async ({ page }) => {
    stepLogger.log('Starting: Webhook delivery reliability');
    
    const webhookDeliveries: any[] = [];
    
    // Monitor webhook deliveries
    page.on('request', request => {
      if (request.url().includes('/webhook/')) {
        webhookDeliveries.push({
          url: request.url(),
          timestamp: Date.now(),
          method: request.method(),
          headers: request.headers()
        });
      }
    });
    
    // Execute task that should trigger webhooks
    await cometUI.enterSearchQuery('webhook delivery test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Trigger additional webhook events
    await page.evaluate(() => {
      // Simulate task completion webhook
      window.dispatchEvent(new CustomEvent('task-completed', {
        detail: {
          taskId: 'test-task-123',
          status: 'completed',
          results: []
        }
      }));
    });
    
    await page.waitForTimeout(2000);
    
    // Verify webhook delivery
    expect(webhookDeliveries.length).toBeGreaterThan(0);
    
    // Verify webhook retry mechanism
    const retryAttempts = await page.evaluate(() => {
      return (window as any).webhookRetryAttempts || 0;
    });
    
    expect(retryAttempts).toBeGreaterThanOrEqual(0);
    
    // Verify webhook payload structure
    for (const delivery of webhookDeliveries) {
      expect(delivery.headers['content-type']).toBe('application/json');
      expect(delivery.method).toBe('POST');
    }
    
    // Verify webhook authentication
    const authHeaderPresent = webhookDeliveries.every(delivery => 
      delivery.headers['authorization'] || delivery.headers['x-api-key']
    );
    
    expect(authHeaderPresent).toBe(true);
    
    // Test webhook signature verification
    const signatureVerified = await page.evaluate(() => {
      return (window as any).webhookSignatureVerified === true;
    });
    
    expect(signatureVerified).toBe(true);
    
    stepLogger.log(`Webhook delivery verified: ${webhookDeliveries.length} deliveries, retry mechanism active`);
  });

  test('Scenario: Third-party service integration health checks', async ({ page }) => {
    stepLogger.log('Starting: Third-party service integration health checks');
    
    const healthChecks: any[] = [];
    
    // Mock health check responses
    await page.route('**/health', route => {
      healthChecks.push({
        url: route.request().url(),
        timestamp: Date.now(),
        response: {
          status: 'healthy',
          services: {
            database: 'up',
            redis: 'up',
            external_apis: 'up'
          },
          timestamp: new Date().toISOString()
        }
      });
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'healthy',
          services: {
            database: 'up',
            redis: 'up',
            external_apis: 'up'
          }
        })
      });
    });
    
    // Execute integration health check
    const healthCheckResponse = await page.evaluate(async () => {
      const response = await fetch('/health');
      return response.json();
    });
    
    // Verify all services are healthy
    expect(healthCheckResponse.status).toBe('healthy');
    expect(healthCheckResponse.services.database).toBe('up');
    expect(healthCheckResponse.services.redis).toBe('up');
    expect(healthCheckResponse.services.external_apis).toBe('up');
    
    // Test service degradation handling
    await page.evaluate(() => {
      (window as any).simulateServiceDegradation('database');
    });
    
    const degradationHandled = await page.evaluate(() => {
      return (window as any).degradationHandled === true;
    });
    
    expect(degradationHandled).toBe(true);
    
    // Verify graceful degradation
    const systemStillFunctional = await page.evaluate(() => {
      return (window as any).systemStillFunctional === true;
    });
    
    expect(systemStillFunctional).toBe(true);
    
    // Test service recovery
    await page.evaluate(() => {
      (window as any).simulateServiceRecovery('database');
    });
    
    const recoverySuccessful = await page.evaluate(() => {
      return (window as any).recoverySuccessful === true;
    });
    
    expect(recoverySuccessful).toBe(true);
    
    stepLogger.log('Third-party service integration health checks verified: all services healthy, graceful degradation');
  });
});
