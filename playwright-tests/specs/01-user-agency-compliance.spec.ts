import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testUtils';
import { testSuppliers } from '../../fixtures/testData';

test.describe('User Agency Compliance', () => {
  let cometUI: CometUIPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Navigated to Comet UI');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: No credentials stored in backend', async ({ page, context }) => {
    stepLogger.log('Starting: No credentials stored in backend');
    
    // Initialize search task
    await cometUI.enterSearchQuery('HVAC filter Prime13 14x20');
    await cometUI.sendSearch();
    
    // Let automation execute
    await cometUI.waitForSearchResults(3);
    
    // Check network tab for any credential storage requests
    const credentialRequests = await page.evaluate(() => {
      return performance.getEntriesByType('resource')
        .filter((entry: any) => 
          entry.name.includes('login') || 
          entry.name.includes('password') ||
          entry.name.includes('credential')
        ).length;
    });
    
    expect(credentialRequests).toBe(0);
    stepLogger.log('Verified no credential storage requests in network traffic');
    
    // Verify session is user-owned
    const sessionOwner = await page.locator('[data-testid="session-owner"]').textContent();
    expect(sessionOwner).toContain('user-owned');
    
    stepLogger.log('Verified session is owned by user');
  });

  test('Scenario: User IP attribution', async ({ page, context }) => {
    stepLogger.log('Starting: User IP attribution');
    
    // Start automation
    await cometUI.enterSearchQuery('industrial socket 20A');
    await cometUI.sendSearch();
    
    // Monitor all network requests
    const requests: string[] = [];
    
    page.on('request', request => {
      requests.push(request.url());
    });
    
    // Wait for automation to complete
    await cometUI.waitForSearchResults(3);
    
    // Check that all supplier requests originate from user IP
    const supplierDomains = testSuppliers.map(s => s.domain);
    const supplierRequests = requests.filter(req => 
      supplierDomains.some(domain => req.includes(domain))
    );
    
    expect(supplierRequests.length).toBeGreaterThan(0);
    
    // Verify no proxy IP attribution in audit log
    const auditEntries = await cometUI.getAuditLogEntries();
    const ipEntries = auditEntries.filter(entry => 
      entry.action?.includes('supplier_request')
    );
    
    for (const entry of ipEntries) {
      expect(entry.ipAddress).not.toContain('proxy');
      expect(entry.ipAddress).not.toContain('vpn');
      expect(entry.ipAddress).not.toContain('tor');
    }
    
    stepLogger.log('Verified all actions attributed to user IP address');
  });

  test('Scenario: Real-time visibility', async ({ page }) => {
    stepLogger.log('Starting: Real-time visibility');
    
    await cometUI.enterSearchQuery('electrical outlet 15A');
    await cometUI.sendSearch();
    
    // Monitor real-time updates
    const updates: string[] = [];
    
    page.on('console', msg => {
      if (msg.text().includes('real-time-update')) {
        updates.push(msg.text());
      }
    });
    
    // Wait for task completion
    await cometUI.waitForTaskCompletion(120000);
    
    // Verify at least 10 real-time updates were received
    expect(updates.length).toBeGreaterThanOrEqual(10);
    
    // Verify audit trail completeness
    const auditEntries = await cometUI.getAuditLogEntries();
    expect(auditEntries.length).toBeGreaterThan(5);
    
    // Verify each action is logged with timestamp
    for (const entry of auditEntries) {
      expect(entry.timestamp).toBeTruthy();
      expect(entry.action).toBeTruthy();
    }
    
    stepLogger.log(`Verified ${updates.length} real-time updates and complete audit trail`);
  });

  test('Scenario: Kill switch functionality', async ({ page }) => {
    stepLogger.log('Starting: Kill switch functionality');
    
    // Start a task that takes some time
    await cometUI.enterSearchQuery('bulk order of HVAC filters');
    await cometUI.sendSearch();
    
    // Wait a bit for task to start
    await page.waitForTimeout(3000);
    
    // Activate kill switch
    await cometUI.activateKillSwitch();
    
    // Verify task status changed to stopped
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(taskStatus.status).toBe('stopped');
    
    // Verify kill switch event in audit log
    const auditEntries = await cometUI.getAuditLogEntries();
    const killSwitchEvent = auditEntries.find(entry => 
      entry.action === 'kill_switch_activated'
    );
    
    expect(killSwitchEvent).toBeTruthy();
    expect(killSwitchEvent.timestamp).toBeTruthy();
    
    stepLogger.log('Verified kill switch stops automation immediately');
  });

  test('Scenario: Manual override capability', async ({ page }) => {
    stepLogger.log('Starting: Manual override capability');
    
    // Start automation that will reach a manual step
    await cometUI.enterSearchQuery('custom industrial socket with manual approval');
    await cometUI.sendSearch();
    
    // Wait for manual override prompt
    await page.waitForSelector('[data-testid="manual-override-prompt"]', { 
      timeout: 30000 
    });
    
    const promptText = await page.locator('[data-testid="manual-override-prompt"]').textContent();
    expect(promptText).toContain('manual intervention');
    expect(promptText).toContain('click to continue');
    
    // Simulate user manual action
    await page.click('[data-testid="manual-override-continue"]');
    
    await TestUtils.simulateHumanDelay(page, 2000, 3000);
    
    // Verify automation resumes
    const taskStatus = await cometUI.getCurrentTaskStatus();
    expect(['in_progress', 'completed']).toContain(taskStatus.status);
    
    // Verify manual action is logged
    const auditEntries = await cometUI.getAuditLogEntries();
    const manualActionEvent = auditEntries.find(entry => 
      entry.action === 'manual_override_executed'
    );
    
    expect(manualActionEvent).toBeTruthy();
    
    stepLogger.log('Verified automation resumes after manual override');
  });

  test('Scenario: Session ownership verification', async ({ page, context }) => {
    stepLogger.log('Starting: Session ownership verification');
    
    // Create two separate browser contexts
    const context2 = await context.browser().newContext();
    const page2 = await context2.newPage();
    
    try {
      // Start task in first context
      await cometUI.enterSearchQuery('session ownership test product');
      await cometUI.sendSearch();
      
      // Start same task in second context
      const cometUI2 = new CometUIPage(page2);
      await cometUI2.navigateToHome();
      await cometUI2.enterSearchQuery('session ownership test product');
      await cometUI2.sendSearch();
      
      // Verify both contexts show different session IDs
      const session1 = await page.evaluate(() => 
        window.sessionStorage.getItem('cometSessionId')
      );
      const session2 = await page2.evaluate(() => 
        window.sessionStorage.getItem('cometSessionId')
      );
      
      expect(session1).not.toBe(session2);
      
      // Verify audit logs are separate
      await cometUI.waitForSearchResults(1);
      await cometUI2.waitForSearchResults(1);
      
      const auditEntries1 = await cometUI.getAuditLogEntries();
      const auditEntries2 = await cometUI2.getAuditLogEntries();
      
      expect(auditEntries1.length).toBeGreaterThan(0);
      expect(auditEntries2.length).toBeGreaterThan(0);
      
      // Verify no data leakage between sessions
      const sharedData = auditEntries1.some(entry1 => 
        auditEntries2.some(entry2 => entry1.id === entry2.id)
      );
      
      expect(sharedData).toBe(false);
      
      stepLogger.log('Verified complete session isolation between users');
    } finally {
      await context2.close();
    }
  });
});
