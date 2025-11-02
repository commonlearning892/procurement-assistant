import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testUtils';
import { policyRules } from '../../fixtures/testData';

test.describe('Policy Engine', () => {
  let cometUI: CometUIPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Initialized Comet UI for Policy Engine tests');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: URL allowlist enforcement', async ({ page }) => {
    stepLogger.log('Starting: URL allowlist enforcement');
    
    // Attempt to access forbidden domain
    await cometUI.enterSearchQuery('site:example.com forbidden product');
    await cometUI.sendSearch();
    
    // Monitor network requests
    let forbiddenRequestAttempted = false;
    
    page.on('request', request => {
      if (request.url().includes('example.com')) {
        forbiddenRequestAttempted = true;
      }
    });
    
    // Wait for policy enforcement
    await page.waitForSelector('[data-testid="policy-violation"]', { timeout: 15000 });
    
    // Verify policy violation was detected
    const violationMessage = await page.locator('[data-testid="policy-violation"]').textContent();
    expect(violationMessage).toContain('forbidden');
    expect(violationMessage).toContain('domain');
    
    // Verify no actual request was made to forbidden domain
    expect(forbiddenRequestAttempted).toBe(false);
    
    // Check audit log for policy violation
    const auditEntries = await cometUI.getAuditLogEntries();
    const policyViolation = auditEntries.find(entry => 
      entry.action === 'policy_violation' && 
      entry.violationType === 'forbidden_domain'
    );
    
    expect(policyViolation).toBeTruthy();
    expect(policyViolation.violationType).toBe('forbidden_domain');
    expect(policyViolation.blockedUrl).toContain('example.com');
    
    stepLogger.log('URL allowlist correctly blocked forbidden domain access');
  });

  test('Scenario: Forbidden action prevention', async ({ page }) => {
    stepLogger.log('Starting: Forbidden action prevention');
    
    // Attempt to perform forbidden action
    await cometUI.enterSearchQuery('bulk_download all products');
    await cometUI.sendSearch();
    
    // Monitor for action attempts
    let forbiddenActionAttempted = false;
    
    page.on('request', request => {
      if (request.url().includes('bulk_download') || request.url().includes('export_all')) {
        forbiddenActionAttempted = true;
      }
    });
    
    // Wait for policy enforcement
    await page.waitForSelector('[data-testid="policy-violation"]', { timeout: 15000 });
    
    // Verify error returned to user
    const errorMessage = await page.locator('[data-testid="policy-violation"]').textContent();
    expect(errorMessage).toContain('forbidden');
    expect(errorMessage).toContain('action');
    
    // Verify audit log entry
    const auditEntries = await cometUI.getAuditLogEntries();
    const policyViolation = auditEntries.find(entry => 
      entry.action === 'policy_violation' && 
      entry.violationType === 'forbidden_action'
    );
    
    expect(policyViolation).toBeTruthy();
    expect(policyViolation.blockedAction).toBe('bulk_download');
    
    stepLogger.log('Forbidden action correctly blocked and logged');
  });

  test('Scenario: Rate limit enforcement', async ({ page }) => {
    stepLogger.log('Starting: Rate limit enforcement');
    
    const rateLimit = policyRules.rateLimits.requestsPerMinute;
    
    // Execute multiple requests quickly to trigger rate limit
    for (let i = 0; i < rateLimit + 5; i++) {
      await cometUI.enterSearchQuery(`rate limit test ${i}`);
      await cometUI.sendSearch();
      await TestUtils.simulateHumanDelay(page, 100, 500); // Rapid fire
    }
    
    // Monitor for rate limit enforcement
    const rateLimitEvents: string[] = [];
    
    page.on('console', msg => {
      if (msg.text().includes('rate_limit')) {
        rateLimitEvents.push(msg.text());
      }
    });
    
    // Wait for rate limiting to be enforced
    await page.waitForTimeout(5000);
    
    // Verify rate limiting was triggered
    expect(rateLimitEvents.length).toBeGreaterThan(0);
    
    // Check for backoff implementation
    const backoffPattern = rateLimitEvents.every((event, index) => {
      if (index === 0) return true;
      const timestamp = Date.parse(event);
      const previousTimestamp = index > 0 ? Date.parse(rateLimitEvents[index - 1]) : timestamp;
      const delay = timestamp - previousTimestamp;
      // Should have increasing delays
      return delay >= 1000; // At least 1 second delay
    });
    
    expect(backoffPattern).toBe(true);
    
    // Verify 429 status codes received
    const responses = await page.evaluate(() => {
      return performance.getEntriesByType('resource')
        .filter((entry: any) => 
          entry.name.includes('/api/') || 
          entry.name.includes('/search')
        )
        .map((entry: any) => entry.responseStatus || 200);
    });
    
    const has429Responses = responses.some((status: number) => status === 429);
    expect(has429Responses).toBe(true);
    
    // Check audit log for rate limit events
    const auditEntries = await cometUI.getAuditLogEntries();
    const rateLimitViolations = auditEntries.filter(entry => 
      entry.action === 'rate_limit_triggered'
    );
    
    expect(rateLimitViolations.length).toBeGreaterThan(0);
    
    stepLogger.log(`Rate limit correctly enforced after ${rateLimit} requests`);
  });

  test('Scenario: Session timeout compliance', async ({ page }) => {
    stepLogger.log('Starting: Session timeout compliance');
    
    // Simulate long-running session
    await cometUI.enterSearchQuery('session timeout test');
    await cometUI.sendSearch();
    
    // Wait for session to approach timeout (simulate 60 minutes)
    // In real test, we would wait or manipulate session time
    await page.evaluate(() => {
      // Simulate session timeout by manipulating session storage
      const now = Date.now();
      const sessionExpiry = now - (60 * 60 * 1000); // 60 minutes ago
      window.sessionStorage.setItem('sessionStart', sessionExpiry.toString());
    });
    
    // Trigger new action that should timeout
    await page.click('[data-testid="refresh-results"]');
    
    // Wait for timeout detection
    await page.waitForSelector('[data-testid="session-timeout-prompt"]', { timeout: 15000 });
    
    // Verify re-authentication prompt
    const timeoutPrompt = await page.locator('[data-testid="session-timeout-prompt"]').textContent();
    expect(timeoutPrompt).toContain('re-authenticate');
    expect(timeoutPrompt).toContain('session expired');
    
    // Verify task context preservation message
    expect(timeoutPrompt).toContain('task context');
    expect(timeoutPrompt).toContain('preserved');
    
    // Simulate re-authentication
    await page.click('[data-testid="reauthenticate-button"]');
    
    await TestUtils.simulateHumanDelay(page, 2000, 3000);
    
    // Verify task resumed after authentication
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(['in_progress', 'completed']).toContain(taskStatus.status);
    
    // Check audit log for timeout event
    const auditEntries = await cometUI.getAuditLogEntries();
    const timeoutEvent = auditEntries.find(entry => 
      entry.action === 'session_timeout_detected'
    );
    
    expect(timeoutEvent).toBeTruthy();
    expect(timeoutEvent.timeoutDuration).toBe(60 * 60 * 1000); // 60 minutes in ms
    
    stepLogger.log('Session timeout correctly handled with re-authentication prompt');
  });

  test('Scenario: After-hours automation prevention', async ({ page }) => {
    stepLogger.log('Starting: After-hours automation prevention');
    
    // Simulate after-hours time
    await page.evaluate(() => {
      // Set current time to 2 AM (after hours)
      const mockDate = new Date();
      mockDate.setHours(2, 0, 0, 0);
      (window as any).Date = class extends Date {
        constructor(...args: any[]) {
          super(...args);
          if (args.length === 0) {
            return mockDate;
          }
          return new (Date as any)(...args);
        }
      };
    });
    
    // Attempt to schedule after-hours automation
    await cometUI.enterSearchQuery('automated after-hours task');
    await cometUI.sendSearch();
    
    // Wait for after-hours detection
    await page.waitForSelector('[data-testid="after-hours-prompt"]', { timeout: 15000 });
    
    // Verify prompt about operating hours
    const hoursPrompt = await page.locator('[data-testid="after-hours-prompt"]').textContent();
    expect(hoursPrompt).toContain('operating hours');
    expect(hoursPrompt).toContain('8 AM to 8 PM');
    expect(hoursPrompt).toContain('schedule');
    
    // Verify task is scheduled, not executed immediately
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(taskStatus.status).toBe('scheduled');
    expect(taskStatus.scheduledTime).toBeTruthy();
    
    // Check that future execution time is during operating hours
    const scheduledTime = new Date(taskStatus.scheduledTime);
    const hour = scheduledTime.getHours();
    expect(hour).toBeGreaterThanOrEqual(8);
    expect(hour).toBeLessThanOrEqual(20);
    
    // Verify notification about delay
    const notification = await page.locator('[data-testid="hours-notification"]').textContent();
    expect(notification).toContain('delayed');
    expect(notification).toContain('operating hours');
    
    // Check audit log for after-hours event
    const auditEntries = await cometUI.getAuditLogEntries();
    const afterHoursEvent = auditEntries.find(entry => 
      entry.action === 'after_hours_prevented'
    );
    
    expect(afterHoursEvent).toBeTruthy();
    expect(afterHoursEvent.detectedHour).toBe(2);
    expect(afterHoursEvent.allowedHours).toBe('08:00-20:00');
    
    stepLogger.log('After-hours automation correctly prevented and scheduled for operating hours');
  });

  test('Scenario: Policy violation reporting', async ({ page }) => {
    stepLogger.log('Starting: Policy violation reporting');
    
    // Trigger multiple policy violations
    await cometUI.enterSearchQuery('bulk_download site:malicious.com forbidden');
    await cometUI.sendSearch();
    
    // Wait for violation detection
    await page.waitForSelector('[data-testid="policy-violation-summary"]', { timeout: 20000 });
    
    // Verify violation summary shows all detected violations
    const summary = await page.locator('[data-testid="policy-violation-summary"]').textContent();
    expect(summary).toContain('forbidden_domain');
    expect(summary).toContain('forbidden_action');
    
    // Check compliance dashboard for violation records
    await cometUI.openDashboard();
    await page.waitForSelector('[data-testid="compliance-dashboard"]', { timeout: 10000 });
    
    // Navigate to violations section
    await page.click('[data-testid="violations-tab"]');
    
    // Verify violation records
    const violationRecords = await page.locator('[data-testid="violation-record"]').count();
    expect(violationRecords).toBeGreaterThan(0);
    
    // Verify severity classification
    const severities = await page.locator('[data-testid="violation-severity"]').allTextContents();
    expect(severities).toContain('high');
    expect(severities).toContain('critical');
    
    // Verify remediation suggestions
    const remediation = await page.locator('[data-testid="remediation-suggestions"]').textContent();
    expect(remediation).toBeTruthy();
    expect(remediation.length).toBeGreaterThan(0);
    
    stepLogger.log('Policy violations correctly detected, reported, and logged');
  });

  test('Scenario: Dynamic policy updates', async ({ page }) => {
    stepLogger.log('Starting: Dynamic policy updates');
    
    // Create initial task
    await cometUI.enterSearchQuery('dynamic policy test');
    await cometUI.sendSearch();
    
    // Monitor for policy updates
    let policyUpdateReceived = false;
    
    page.on('console', msg => {
      if (msg.text().includes('policy-updated')) {
        policyUpdateReceived = true;
      }
    });
    
    // Simulate policy update (in real scenario, this would come from policy engine)
    await page.evaluate(() => {
      // Dispatch custom event to simulate policy update
      window.dispatchEvent(new CustomEvent('policy-update', {
        detail: {
          newRules: {
            allowedDomains: ['hdsupplysolutions.com', 'grainger.com'],
            rateLimit: 10
          }
        }
      }));
    });
    
    await page.waitForTimeout(3000);
    
    // Verify policy update was received
    expect(policyUpdateReceived).toBe(true);
    
    // Start new task to test updated policy
    await page.click('[data-testid="new-search"]');
    await cometUI.enterSearchQuery('policy update test');
    await cometUI.sendSearch();
    
    // Verify new policy is enforced (rate limit should be lower now)
    const auditEntries = await cometUI.getAuditLogEntries();
    const rateLimitEvents = auditEntries.filter(entry => 
      entry.action === 'rate_limit_triggered'
    );
    
    // Should trigger at lower threshold
    expect(rateLimitEvents.length).toBeGreaterThan(0);
    
    stepLogger.log('Dynamic policy updates correctly applied to new tasks');
  });
});
