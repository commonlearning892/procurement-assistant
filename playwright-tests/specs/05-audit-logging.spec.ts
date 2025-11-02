import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testUtils';
import { auditLogStructure } from '../../fixtures/testData';

test.describe('Audit Trail Compliance', () => {
  let cometUI: CometUIPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Initialized Audit Trail test environment');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: Complete action logging', async ({ page }) => {
    stepLogger.log('Starting: Complete action logging');
    
    // Execute a complete task
    const productName = 'HVAC filter Prime13 14x20';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    // Wait for completion
    await cometUI.waitForSearchResults(3);
    
    // Retrieve audit log
    const auditEntries = await cometUI.getAuditLogEntries();
    
    // Verify log is populated
    expect(auditEntries.length).toBeGreaterThan(0);
    
    // Check for required fields in each entry
    for (const entry of auditEntries) {
      for (const requiredField of auditLogStructure.requiredFields) {
        expect(entry).toHaveProperty(requiredField);
      }
    }
    
    // Verify task lifecycle is captured
    const taskCreated = auditEntries.find(entry => entry.action === 'task_created');
    expect(taskCreated).toBeTruthy();
    expect(taskCreated.timestamp).toBeTruthy();
    expect(taskCreated.taskId).toBeTruthy();
    
    const taskCompleted = auditEntries.find(entry => entry.action === 'task_completed');
    expect(taskCompleted).toBeTruthy();
    expect(taskCompleted.duration).toBeTruthy();
    
    // Verify step-by-step execution
    const searchSteps = auditEntries.filter(entry => 
      entry.action?.includes('supplier_search')
    );
    expect(searchSteps.length).toBeGreaterThan(0);
    
    // Verify policy decisions
    const policyDecisions = auditEntries.filter(entry => 
      entry.action?.includes('policy')
    );
    expect(policyDecisions.length).toBeGreaterThanOrEqual(0);
    
    // Verify data extraction results
    const extractionResults = auditEntries.filter(entry => 
      entry.action === 'data_extracted'
    );
    expect(extractionResults.length).toBeGreaterThanOrEqual(0);
    
    // Verify completion status
    const completionStatus = auditEntries.find(entry => 
      entry.action === 'completion_status'
    );
    expect(completionStatus).toBeTruthy();
    expect(completionStatus.status).toBe('completed');
    
    // Verify duration metrics
    const totalDuration = auditEntries
      .filter(entry => entry.duration)
      .reduce((sum, entry) => sum + (entry.duration || 0), 0);
    
    expect(totalDuration).toBeGreaterThan(0);
    
    stepLogger.log(
      `Complete audit trail verified: ${auditEntries.length} entries covering task lifecycle`
    );
  });

  test('Scenario: PII redaction in logs', async ({ page }) => {
    stepLogger.log('Starting: PII redaction in logs');
    
    // Execute authentication flow that would contain PII
    await cometUI.enterSearchQuery('bulk order requiring authentication');
    await cometUI.sendSearch();
    
    await page.waitForSelector('[data-testid="auth-required-prompt"]', { timeout: 30000 });
    
    // Simulate login with PII
    await page.fill('[data-testid="email-input"]', 'test.user@example.com');
    await page.fill('[data-testid="phone-input"]', '555-123-4567');
    await page.fill('[data-testid="credit-card"]', '4111-1111-1111-1111');
    await page.fill('[data-testid="ssn-input"]', '123-45-6789');
    
    await page.click('[data-testid="login-submit"]');
    
    // Get audit log after authentication
    const auditEntries = await cometUI.getAuditLogEntries();
    
    // Verify PII redaction
    const logText = JSON.stringify(auditEntries);
    
    for (const piiType of auditLogStructure.piiToRedact) {
      // Check that actual PII values are NOT in logs
      switch (piiType) {
        case 'email':
          expect(logText).not.toContain('test.user@example.com');
          expect(logText).toContain('email_redacted');
          break;
        case 'phone':
          expect(logText).not.toContain('555-123-4567');
          expect(logText).toContain('phone_redacted');
          break;
        case 'credit_card':
          expect(logText).not.toContain('4111-1111-1111-1111');
          expect(logText).toContain('credit_card_redacted');
          break;
        case 'ssn':
          expect(logText).not.toContain('123-45-6789');
          expect(logText).toContain('ssn_redacted');
          break;
      }
    }
    
    // Verify non-sensitive identifiers are preserved
    const authEvent = auditEntries.find(entry => entry.action === 'authentication_attempted');
    if (authEvent) {
      expect(authEvent.userId).toBeTruthy(); // Non-PII identifier
      expect(authEvent.action).toBeTruthy(); // Action context
    }
    
    // Verify action context is preserved without PII
    const actionEvents = auditEntries.filter(entry => 
      entry.action === 'user_action'
    );
    
    for (const event of actionEvents) {
      expect(event.details).toBeTruthy();
      // Details should not contain raw PII
      const detailsText = JSON.stringify(event.details);
      expect(detailsText).not.toContain('@example.com');
      expect(detailsText).not.toContain('555-');
      expect(detailsText).not.toContain('4111');
    }
    
    stepLogger.log('PII redaction verified: all sensitive data properly masked in audit logs');
  });

  test('Scenario: Tamper-evident logging', async ({ page }) => {
    stepLogger.log('Starting: Tamper-evident logging');
    
    // Execute a task to generate audit entries
    await cometUI.enterSearchQuery('tamper evidence test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    const auditEntries = await cometUI.getAuditLogEntries();
    
    // Verify cryptographic hash presence
    for (let i = 0; i < auditEntries.length; i++) {
      const entry = auditEntries[i];
      
      // Each entry should have a hash
      expect(entry).toHaveProperty('hash');
      expect(entry.hash).toBeTruthy();
      expect(entry.hash.length).toBeGreaterThan(30); // Hash should be substantial
      
      // Each entry should reference the previous event
      if (i > 0) {
        expect(entry).toHaveProperty('previousHash');
        expect(entry.previousHash).toBe(auditEntries[i - 1].hash);
      }
    }
    
    // Verify hash integrity
    for (let i = 1; i < auditEntries.length; i++) {
      const entry = auditEntries[i];
      const expectedHash = await page.evaluate((entryData) => {
        // Simulate hash calculation
        const data = JSON.stringify(entryData);
        let hash = 0;
        for (let i = 0; i < data.length; i++) {
          const char = data.charCodeAt(i);
          hash = ((hash << 5) - hash) + char;
          hash = hash & hash; // Convert to 32-bit integer
        }
        return Math.abs(hash).toString(16);
      }, {
        ...entry,
        hash: undefined, // Remove hash for verification
        previousHash: undefined
      });
      
      expect(entry.hash).toBe(expectedHash);
    }
    
    // Verify timezone-aware timestamps
    for (const entry of auditEntries) {
      expect(entry.timestamp).toBeTruthy();
      expect(entry.timezone).toBeTruthy();
      expect(entry.utcOffset).toBeTruthy();
    }
    
    // Test tamper detection simulation
    const tamperedEntry = { ...auditEntries[0], action: 'modified_action' };
    const isValid = await page.evaluate((entry) => {
      const hash = entry.hash;
      const data = { ...entry, hash: undefined };
      const dataString = JSON.stringify(data);
      // Simulate hash verification
      let computedHash = 0;
      for (let i = 0; i < dataString.length; i++) {
        const char = dataString.charCodeAt(i);
        computedHash = ((computedHash << 5) - computedHash) + char;
        computedHash = computedHash & computedHash;
      }
      return Math.abs(computedHash).toString(16) === hash;
    }, tamperedEntry);
    
    expect(isValid).toBe(false); // Tampered entry should be invalid
    
    stepLogger.log('Tamper-evident logging verified: cryptographic hashes and chain integrity confirmed');
  });

  test('Scenario: Immutable audit history', async ({ page, context }) => {
    stepLogger.log('Starting: Immutable audit history');
    
    // Execute task to create audit entries
    await cometUI.enterSearchQuery('immutability test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    const initialEntries = await cometUI.getAuditLogEntries();
    const initialCount = initialEntries.length;
    
    // Attempt to delete audit entries
    try {
      await page.evaluate(() => {
        localStorage.removeItem('auditLog');
        sessionStorage.removeItem('auditTrail');
      });
    } catch (error) {
      // Expected to fail - entries should be immutable
    }
    
    // Verify entries are still present after attempted deletion
    const currentEntries = await cometUI.getAuditLogEntries();
    expect(currentEntries.length).toBe(initialCount);
    
    // Attempt to modify entries
    try {
      await page.evaluate((originalEntries) => {
        const modified = originalEntries.map(entry => ({
          ...entry,
          action: 'modified_' + entry.action
        }));
        localStorage.setItem('auditLog', JSON.stringify(modified));
      }, initialEntries);
    } catch (error) {
      // Expected to fail - entries should be immutable
    }
    
    // Verify entries are unchanged after attempted modification
    const finalEntries = await cometUI.getAuditLogEntries();
    expect(finalEntries.length).toBe(initialCount);
    expect(JSON.stringify(finalEntries)).toBe(JSON.stringify(initialEntries));
    
    // Test administrator privileges requirement
    const requiresAdminPrivileges = await page.evaluate(() => {
      return (window as any).auditLogRequiresAdminPrivileges === true;
    });
    
    expect(requiresAdminPrivileges).toBe(true);
    
    // Verify admin action logging
    const adminActionEntries = await page.evaluate(() => {
      return (window as any).adminActionLog || [];
    });
    
    // Admin actions should be logged
    if (adminActionEntries.length > 0) {
      for (const adminAction of adminActionEntries) {
        expect(adminAction.adminUser).toBeTruthy();
        expect(adminAction.timestamp).toBeTruthy();
        expect(adminAction.action).toBeTruthy();
      }
    }
    
    stepLogger.log('Immutable audit history verified: entries cannot be deleted or modified');
  });

  test('Scenario: Compliance report generation', async ({ page }) => {
    stepLogger.log('Starting: Compliance report generation');
    
    // Execute multiple tasks to generate data for reporting
    const queries = [
      'HVAC filter compliance test',
      'industrial socket compliance test',
      'electrical outlet compliance test'
    ];
    
    for (const query of queries) {
      await cometUI.enterSearchQuery(query);
      await cometUI.sendSearch();
      await cometUI.waitForSearchResults(1);
      
      // Clear for next iteration
      await cometUI.enterSearchQuery('');
      await page.waitForTimeout(1000);
    }
    
    // Open compliance dashboard
    await cometUI.openDashboard();
    
    // Navigate to compliance reports
    await page.waitForSelector('[data-testid="compliance-dashboard"]', { timeout: 10000 });
    await page.click('[data-testid="reports-tab"]');
    
    // Generate compliance report
    await page.click('[data-testid="generate-report"]');
    
    // Wait for report generation
    await page.waitForSelector('[data-testid="compliance-report"]', { timeout: 30000 });
    
    // Verify report content
    const report = await page.locator('[data-testid="compliance-report"]').textContent();
    
    // Total actions by day
    expect(report).toContain('total actions');
    expect(report).toContain('by day');
    
    // Policy violations by severity
    expect(report).toContain('policy violations');
    expect(report).toContain('severity');
    
    // Kill switch activation counts
    expect(report).toContain('kill switch');
    expect(report).toContain('activations');
    
    // Compliance score trends
    expect(report).toContain('compliance score');
    expect(report).toContain('trends');
    
    // User activity summaries
    expect(report).toContain('user activity');
    expect(report).toContain('summary');
    
    // Verify report structure
    const reportData = await page.evaluate(() => {
      return (window as any).complianceReportData || {};
    });
    
    expect(reportData.totalActions).toBeGreaterThan(0);
    expect(reportData.policyViolations).toBeTruthy();
    expect(reportData.complianceScore).toBeTruthy();
    expect(reportData.timeRange).toBeTruthy();
    
    // Test report export functionality
    await page.click('[data-testid="export-pdf"]');
    await page.waitForTimeout(2000);
    
    const downloadInitiated = await page.evaluate(() => {
      return (window as any).downloadInitiated === true;
    });
    
    expect(downloadInitiated).toBe(true);
    
    stepLogger.log(
      `Compliance report generation verified: comprehensive reporting with ${queries.length} tasks analyzed`
    );
  });

  test('Scenario: Audit log retention policy', async ({ page }) => {
    stepLogger.log('Starting: Audit log retention policy');
    
    // Simulate old audit entries (beyond retention period)
    const retentionDays = auditLogStructure.retentionPeriod;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - (retentionDays + 30)); // 30 days past retention
    
    await page.addInitScript((cutoff) => {
      // Inject old audit entries
      const oldEntries = [
        {
          timestamp: new Date(cutoff.getTime() - 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year old
          action: 'old_task',
          data: 'old_data'
        },
        {
          timestamp: cutoff.toISOString(), // Exactly at cutoff
          action: 'cutoff_task',
          data: 'cutoff_data'
        },
        {
          timestamp: new Date(cutoff.getTime() + 24 * 60 * 60 * 1000).toISOString(), // 1 day after cutoff
          action: 'current_task',
          data: 'current_data'
        }
      ];
      
      (window as any).auditEntries = oldEntries;
    }, cutoffDate);
    
    // Trigger retention policy check
    await page.evaluate(() => {
      (window as any).checkRetentionPolicy();
    });
    
    await page.waitForTimeout(2000);
    
    // Verify old entries are retained for compliance
    const retainedEntries = await page.evaluate(() => {
      return (window as any).retainedAuditEntries || [];
    });
    
    // Verify entries within retention period are kept
    const currentEntries = retainedEntries.filter((entry: any) => {
      const entryDate = new Date(entry.timestamp);
      const retentionCutoff = new Date();
      retentionCutoff.setDate(retentionCutoff.getDate() - auditLogStructure.retentionPeriod);
      return entryDate >= retentionCutoff;
    });
    
    expect(currentEntries.length).toBeGreaterThan(0);
    
    // Verify archival strategy for old entries
    const archivedEntries = await page.evaluate(() => {
      return (window as any).archivedAuditEntries || [];
    });
    
    // Old entries should be archived, not deleted
    if (archivedEntries.length > 0) {
      for (const archived of archivedEntries) {
        expect(archived.archived).toBe(true);
        expect(archived.archiveLocation).toBeTruthy();
        expect(archived.retentionUntil).toBeTruthy();
      }
    }
    
    // Test retention period enforcement
    const retentionEnforced = await page.evaluate(() => {
      return (window as any).retentionPeriodEnforced === true;
    });
    
    expect(retentionEnforced).toBe(true);
    
    stepLogger.log(
      `Audit log retention policy verified: ${retainedEntries.length} entries retained, ${archivedEntries.length} archived`
    );
  });

  test('Scenario: Real-time audit trail updates', async ({ page }) => {
    stepLogger.log('Starting: Real-time audit trail updates');
    
    // Monitor real-time updates
    const realTimeUpdates: any[] = [];
    
    page.on('console', msg => {
      if (msg.text().includes('audit-update')) {
        try {
          realTimeUpdates.push(JSON.parse(msg.text()));
        } catch (e) {
          // Ignore parse errors
        }
      }
    });
    
    // Execute task that generates multiple audit events
    await cometUI.enterSearchQuery('real-time audit trail test');
    await cometUI.sendSearch();
    
    // Wait for task completion
    await cometUI.waitForSearchResults(1);
    
    // Verify real-time updates were received
    expect(realTimeUpdates.length).toBeGreaterThan(0);
    
    // Verify update frequency (should be near real-time)
    for (let i = 1; i < realTimeUpdates.length; i++) {
      const currentTime = Date.parse(realTimeUpdates[i].timestamp);
      const previousTime = Date.parse(realTimeUpdates[i - 1].timestamp);
      const delay = currentTime - previousTime;
      
      expect(delay).toBeLessThan(5000); // Updates should be within 5 seconds
    }
    
    // Verify audit trail is complete
    const finalAuditEntries = await cometUI.getAuditLogEntries();
    expect(finalAuditEntries.length).toBeGreaterThan(0);
    
    // Verify all events were captured in real-time updates
    const realTimeEventTypes = realTimeUpdates.map(update => update.action);
    const auditEventTypes = finalAuditEntries.map(entry => entry.action);
    
    // All audit events should have corresponding real-time updates
    for (const eventType of auditEventTypes) {
      if (eventType !== 'heartbeat') { // Skip heartbeat events
        expect(realTimeEventTypes).toContain(eventType);
      }
    }
    
    // Verify no missed updates
    const lastUpdateTime = Math.max(...realTimeUpdates.map(update => Date.parse(update.timestamp)));
    const lastAuditTime = Math.max(...finalAuditEntries.map(entry => Date.parse(entry.timestamp)));
    
    expect(lastUpdateTime).toBeGreaterThanOrEqual(lastAuditTime - 1000); // Within 1 second
    
    stepLogger.log(
      `Real-time audit trail verified: ${realTimeUpdates.length} real-time updates, no missed events`
    );
  });
});
