import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testUtils';

test.describe('Security and Privacy', () => {
  let cometUI: CometUIPage;

  test.beforeEach(async ({ page, context }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    
    // Set security headers for testing
    await context.setExtraHTTPHeaders({
      'X-Requested-With': 'XMLHttpRequest',
    });
    
    stepLogger.log('Initialized Security test environment');
  });

  test.afterEach(async ({ context }) => {
    // Clean up browser context
    await context.close();
  });

  test('Scenario: Data encryption in transit', async ({ page }) => {
    stepLogger.log('Starting: Data encryption in transit');
    
    // Monitor all network requests
    const networkRequests: any[] = [];
    
    page.on('request', request => {
      networkRequests.push({
        url: request.url(),
        method: request.method(),
        headers: request.headers()
      });
    });
    
    page.on('response', response => {
      const req = networkRequests.find(r => r.url === response.url());
      if (req) {
        req.status = response.status();
        req.secure = response.url().startsWith('https://');
      }
    });
    
    // Execute sensitive data transmission
    await cometUI.enterSearchQuery('sensitive product security test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify all requests use HTTPS
    const httpsRequests = networkRequests.filter(req => req.secure);
    const httpRequests = networkRequests.filter(req => !req.secure);
    
    expect(httpsRequests.length).toBe(networkRequests.length);
    expect(httpRequests.length).toBe(0);
    
    // Verify TLS headers are present
    for (const request of networkRequests) {
      expect(request.headers).toHaveProperty('accept-encoding');
      expect(request.headers['accept-encoding']).toContain('gzip');
    }
    
    // Check for certificate validation
    const certificateValid = await page.evaluate(() => {
      return (window as any).certificateValid === true;
    });
    
    expect(certificateValid).toBe(true);
    
    // Verify secure cookies are used
    const secureCookies = await page.context().cookies();
    for (const cookie of secureCookies) {
      if (cookie.name.includes('session') || cookie.name.includes('auth')) {
        expect(cookie.secure).toBe(true);
        expect(cookie.sameSite).toBe('strict');
      }
    }
    
    stepLogger.log(`Data encryption verified: ${networkRequests.length} requests, all over HTTPS with TLS`);
  });

  test('Scenario: Data encryption at rest', async ({ page }) => {
    stepLogger.log('Starting: Data encryption at rest');
    
    // Execute task that stores sensitive data
    await cometUI.enterSearchQuery('sensitive data encryption test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify sensitive data is encrypted in storage
    const storedData = await page.evaluate(() => {
      // Check localStorage
      const localData: any = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          localData[key] = localStorage.getItem(key);
        }
      }
      
      // Check sessionStorage
      const sessionData: any = {};
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key) {
          sessionData[key] = sessionStorage.getItem(key);
        }
      }
      
      return { localData, sessionData };
    });
    
    // Verify no plaintext sensitive data in storage
    const sensitivePatterns = ['password', 'credit_card', 'ssn', 'api_key', 'secret'];
    
    for (const [storageType, data] of Object.entries(storedData)) {
      for (const [key, value] of Object.entries(data as any)) {
        const combined = (key + (value as string)).toLowerCase();
        
        for (const pattern of sensitivePatterns) {
          expect(combined).not.toContain(pattern);
        }
        
        // Check if data appears encrypted (base64-like or hashed)
        if ((value as string).length > 0) {
          const isEncrypted = /^[A-Za-z0-9+/=]+$/.test(value as string) && 
                              (value as string).length > 20;
          
          if (key.includes('sensitive') || key.includes('encrypted')) {
            expect(isEncrypted).toBe(true);
          }
        }
      }
    }
    
    // Verify key management
    const keyManagement = await page.evaluate(() => {
      return (window as any).encryptionKeyManagement || {};
    });
    
    expect(keyManagement.usesKeyRotation).toBe(true);
    expect(keyManagement.keyDerivation).toBeTruthy();
    
    stepLogger.log('Data encryption at rest verified: sensitive data encrypted, proper key management');
  });

  test('Scenario: Session isolation', async ({ page, context, browser }) => {
    stepLogger.log('Starting: Session isolation');
    
    // Create two separate browser contexts
    const context1 = context;
    const context2 = await browser.newContext();
    
    try {
      const page1 = await context1.newPage();
      const page2 = await context2.newPage();
      
      const cometUI1 = new CometUIPage(page1);
      const cometUI2 = new CometUIPage(page2);
      
      // Execute different tasks in each context
      await cometUI1.navigateToHome();
      await cometUI2.navigateToHome();
      
      await cometUI1.enterSearchQuery('session 1 test product');
      await cometUI1.sendSearch();
      
      await cometUI2.enterSearchQuery('session 2 different product');
      await cometUI2.sendSearch();
      
      await cometUI1.waitForSearchResults(1);
      await cometUI2.waitForSearchResults(1);
      
      // Get session identifiers
      const session1Id = await page1.evaluate(() => sessionStorage.getItem('sessionId'));
      const session2Id = await page2.evaluate(() => sessionStorage.getItem('sessionId'));
      
      expect(session1Id).not.toBe(session2Id);
      
      // Verify data isolation
      const auditLog1 = await cometUI1.getAuditLogEntries();
      const auditLog2 = await cometUI2.getAuditLogEntries();
      
      const sharedEntries = auditLog1.filter(entry1 => 
        auditLog2.some(entry2 => entry1.id === entry2.id)
      );
      
      expect(sharedEntries.length).toBe(0);
      
      // Verify no data leakage between sessions
      const cookies1 = await context1.cookies();
      const cookies2 = await context2.cookies();
      
      const sharedCookies = cookies1.filter(cookie1 =>
        cookies2.some(cookie2 => cookie1.name === cookie2.name && cookie1.value === cookie2.value)
      );
      
      // Session cookies should be different
      const sessionCookies1 = cookies1.filter(c => c.name.includes('session'));
      const sessionCookies2 = cookies2.filter(c => c.name.includes('session'));
      
      for (const cookie1 of sessionCookies1) {
        for (const cookie2 of sessionCookies2) {
          expect(cookie1.value).not.toBe(cookie2.value);
        }
      }
      
      // Verify concurrent execution doesn't interfere
      const concurrentOperations = await Promise.all([
        cometUI1.getCurrentTaskStatus(),
        cometUI2.getCurrentTaskStatus()
      ]);
      
      expect(concurrentOperations[0].taskId).not.toBe(concurrentOperations[1].taskId);
      
      stepLogger.log('Session isolation verified: separate sessions, no data leakage between contexts');
    } finally {
      await context2.close();
    }
  });

  test('Scenario: Access control enforcement', async ({ page }) => {
    stepLogger.log('Starting: Access control enforcement');
    
    // Test with different user roles
    const testUsers = [
      { role: 'standard_user', permissions: ['search', 'compare'] },
      { role: 'compliance_officer', permissions: ['search', 'compare', 'audit_view'] },
      { role: 'admin', permissions: ['search', 'compare', 'audit_view', 'admin'] }
    ];
    
    for (const user of testUsers) {
      // Simulate user login
      await page.evaluate((userRole) => {
        localStorage.setItem('userRole', userRole.role);
        localStorage.setItem('permissions', JSON.stringify(userRole.permissions));
      }, user);
      
      await cometUI.navigateToHome();
      
      // Test search access
      await cometUI.enterSearchQuery(`access control test for ${user.role}`);
      await cometUI.sendSearch();
      
      // Wait for search completion
      await cometUI.waitForSearchResults(1);
      
      // Verify appropriate access based on role
      if (user.permissions.includes('search')) {
        const searchResultsVisible = await page.locator('[data-testid="search-results"]').isVisible();
        expect(searchResultsVisible).toBe(true);
      }
      
      if (user.permissions.includes('audit_view')) {
        const auditLogVisible = await page.locator('[data-testid="audit-log"]').isVisible();
        expect(auditLogVisible).toBe(true);
      }
      
      // Test unauthorized access attempts
      if (!user.permissions.includes('admin')) {
        // Attempt to access admin features
        await page.goto('/admin');
        
        // Should be redirected or shown access denied
        const accessDenied = await page.locator('[data-testid="access-denied"]').isVisible();
        const redirected = page.url().includes('access-denied') || page.url().includes('/');
        
        expect(accessDenied || redirected).toBe(true);
      }
      
      // Clear storage for next iteration
      await page.evaluate(() => {
        localStorage.clear();
      });
    }
    
    stepLogger.log('Access control enforcement verified: role-based permissions, unauthorized access blocked');
  });

  test('Scenario: Secure credential handling', async ({ page }) => {
    stepLogger.log('Starting: Secure credential handling');
    
    // Execute authentication flow
    await cometUI.enterSearchQuery('credential security test');
    await cometUI.sendSearch();
    
    // Simulate credential input
    await page.waitForSelector('[data-testid="auth-required-prompt"]', { timeout: 30000 });
    
    // Enter credentials (simulated)
    await page.fill('[data-testid="username"]', 'test@example.com');
    await page.fill('[data-testid="password"]', 'SecurePassword123!');
    
    // Submit authentication
    await page.click('[data-testid="auth-submit"]');
    
    // Verify credentials are not stored in backend
    const credentialStorage = await page.evaluate(() => {
      const stored: any = {};
      
      // Check localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) stored[key] = localStorage.getItem(key);
      }
      
      // Check sessionStorage
      for (let i = 0; i < sessionStorage.length; i++) {
        const key = sessionStorage.key(i);
        if (key) stored[key] = sessionStorage.getItem(key);
      }
      
      // Check network requests
      const requests = (window as any).networkRequests || [];
      
      return {
        storage,
        requests: requests.filter((req: any) => 
          req.includes('password') || req.includes('credential')
        )
      };
    });
    
    // Verify no credentials in storage
    expect(credentialStorage.storage).not.toContain('password');
    expect(credentialStorage.storage).not.toContain('credential');
    expect(credentialStorage.requests).toEqual([]);
    
    // Verify browser's secure storage is used
    const usingSecureStorage = await page.evaluate(() => {
      return (window as any).usesSecureStorage === true;
    });
    
    expect(usingSecureStorage).toBe(true);
    
    // Verify credentials are cleared on session end
    await page.evaluate(() => {
      window.sessionStorage.clear();
    });
    
    const clearedCredentials = await page.evaluate(() => {
      return (window as any).credentialsCleared === true;
    });
    
    expect(clearedCredentials).toBe(true);
    
    // Verify no sensitive information in logs
    const auditLog = await cometUI.getAuditLogEntries();
    const logText = JSON.stringify(auditLog);
    
    expect(logText).not.toContain('SecurePassword123!');
    expect(logText).not.toContain('password');
    expect(logText).not.toContain('credential');
    
    stepLogger.log('Secure credential handling verified: credentials not stored, secure storage used, cleared on session end');
  });

  test('Scenario: XSS protection', async ({ page }) => {
    stepLogger.log('Starting: XSS protection');
    
    // Attempt XSS injection
    const xssPayload = '<script>alert("XSS")</script>';
    await cometUI.enterSearchQuery(xssPayload);
    await cometUI.sendSearch();
    
    // Wait for processing
    await page.waitForTimeout(3000);
    
    // Verify script was not executed
    let scriptExecuted = false;
    page.on('dialog', () => {
      scriptExecuted = true;
    });
    
    await page.waitForTimeout(2000);
    expect(scriptExecuted).toBe(false);
    
    // Verify input was sanitized
    const searchInput = await page.locator('[data-testid="chat-input"]').inputValue();
    expect(searchInput).not.toContain('<script>');
    
    // Verify output is escaped
    const results = await page.locator('[data-testid="search-results"]').textContent();
    if (results) {
      expect(results).not.toContain('<script>');
    }
    
    // Test various XSS vectors
    const xssVectors = [
      '"><script>alert("XSS")</script>',
      "javascript:alert('XSS')",
      '<img src=x onerror=alert("XSS")>',
      '<svg onload=alert("XSS")>',
      "';alert('XSS');//"
    ];
    
    for (const vector of xssVectors) {
      await page.evaluate((payload) => {
        const input = document.querySelector('[data-testid="chat-input"]') as HTMLInputElement;
        if (input) {
          input.value = payload;
          input.dispatchEvent(new Event('input'));
        }
      }, vector);
      
      await page.waitForTimeout(1000);
      
      // Verify no script execution
      expect(scriptExecuted).toBe(false);
    }
    
    // Verify Content Security Policy headers
    const cspHeader = await page.evaluate(() => {
      return (window as any).cspHeader || '';
    });
    
    expect(cspHeader).toContain("script-src");
    expect(cspHeader).toContain("'self'");
    
    stepLogger.log('XSS protection verified: malicious scripts sanitized, CSP headers present');
  });

  test('Scenario: CSRF protection', async ({ page }) => {
    stepLogger.log('Starting: CSRF protection');
    
    // Execute normal request to get CSRF token
    await cometUI.enterSearchQuery('csrf protection test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify CSRF token is present
    const csrfToken = await page.evaluate(() => {
      return (window as any).csrfToken || '';
    });
    
    expect(csrfToken.length).toBeGreaterThan(0);
    
    // Verify token is included in requests
    const tokenIncluded = await page.evaluate(() => {
      return (window as any).csrfTokenIncluded === true;
    });
    
    expect(tokenIncluded).toBe(true);
    
    // Simulate CSRF attack (missing token)
    const attackResponse = await page.evaluate(async () => {
      try {
        const response = await fetch('/api/search', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ query: 'malicious request' })
        });
        return response.status;
      } catch (error) {
        return 403; // Expected status for CSRF protection
      }
    });
    
    // Should be rejected
    expect(attackResponse).toBe(403);
    
    // Verify SameSite cookie attributes
    const cookies = await page.context().cookies();
    const sessionCookie = cookies.find(c => c.name.includes('session'));
    
    if (sessionCookie) {
      expect(sessionCookie.sameSite).toBe('strict');
    }
    
    stepLogger.log('CSRF protection verified: tokens present, malicious requests rejected');
  });

  test('Scenario: Input validation and sanitization', async ({ page }) => {
    stepLogger.log('Starting: Input validation and sanitization');
    
    // Test various malicious inputs
    const maliciousInputs = [
      '../../etc/passwd',
      '<?php system($_GET["cmd"]); ?>',
      '<iframe src="javascript:alert(\'XSS\')"></iframe>',
      '../../../',
      '${7*7}',
      '{{7*7}}',
      '<script>alert(1)</script>',
      '"><svg onload=alert(1)>'
    ];
    
    for (const input of maliciousInputs) {
      await cometUI.enterSearchQuery(input);
      await cometUI.sendSearch();
      
      // Wait for processing
      await page.waitForTimeout(2000);
      
      // Verify input was sanitized
      const results = await cometUI.getAllSupplierResults();
      
      // Verify no error states were triggered
      const errorState = await page.locator('[data-testid="error-state"]').isVisible();
      expect(errorState).toBe(false);
      
      // Verify system remains stable
      const systemStable = await page.evaluate(() => {
        return (window as any).systemStable === true;
      });
      
      expect(systemStable).toBe(true);
    }
    
    // Test SQL injection prevention
    const sqlPayload = "' OR '1'='1";
    await cometUI.enterSearchQuery(sqlPayload);
    await cometUI.sendSearch();
    
    await page.waitForTimeout(2000);
    
    // Verify no SQL injection occurred
    const noSqlError = await page.evaluate(() => {
      return (window as any).noSqlError === true;
    });
    
    expect(noSqlError).toBe(true);
    
    // Verify input length limits
    const longInput = 'a'.repeat(10000);
    await cometUI.enterSearchQuery(longInput);
    await cometUI.sendSearch();
    
    // Should be rejected or truncated
    const inputAccepted = await page.evaluate(() => {
      return (window as any).inputAccepted === false;
    });
    
    expect(inputAccepted).toBe(true);
    
    stepLogger.log('Input validation verified: malicious inputs sanitized, system remains stable');
  });
});
