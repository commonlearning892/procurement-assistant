import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testUtils';
import { performanceThresholds } from '../../fixtures/testData';

test.describe('Performance Requirements', () => {
  let cometUI: CometUIPage;
  let performanceMetrics: any[] = [];

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    
    // Reset performance metrics
    performanceMetrics = [];
    
    // Monitor performance
    page.on('response', response => {
      const timing = response.timing();
      performanceMetrics.push({
        url: response.url(),
        timing: {
          requestStart: timing.requestStart,
          responseEnd: timing.responseEnd,
          duration: timing.responseEnd - timing.requestStart
        }
      });
    });
    
    stepLogger.log('Initialized Performance test environment');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: Task execution time', async ({ page }) => {
    stepLogger.log('Starting: Task execution time');
    
    const startTime = Date.now();
    
    // Execute simple product search
    const productName = 'HVAC Filter Prime13 14x20';
    await cometUI.enterSearchQuery(productName);
    await cometUI.sendSearch();
    
    // Wait for completion
    await cometUI.waitForSearchResults(3);
    
    const endTime = Date.now();
    const totalDuration = endTime - startTime;
    
    // Verify task completes within threshold
    expect(totalDuration).toBeLessThan(performanceThresholds.taskCompletion.simpleSearch);
    
    // Verify individual supplier searches complete within threshold
    const supplierDurations = performanceMetrics
      .filter(m => m.url.includes('supplier'))
      .map(m => m.timing.duration);
    
    for (const duration of supplierDurations) {
      expect(duration).toBeLessThan(30000); // 30 seconds per supplier
    }
    
    // Calculate average supplier response time
    const avgSupplierResponseTime = supplierDurations.reduce((a, b) => a + b, 0) / supplierDurations.length;
    
    stepLogger.log(
      `Task execution completed in ${totalDuration}ms (avg supplier: ${avgSupplierResponseTime.toFixed(0)}ms)`
    );
  });

  test('Scenario: Real-time update latency', async ({ page }) => {
    stepLogger.log('Starting: Real-time update latency');
    
    const updateLatencies: number[] = [];
    
    // Monitor real-time updates
    page.on('console', msg => {
      if (msg.text().includes('real-time-update')) {
        const match = msg.text().match(/latency:(\d+)ms/);
        if (match) {
          updateLatencies.push(parseInt(match[1]));
        }
      }
    });
    
    // Execute task that generates multiple updates
    await cometUI.enterSearchQuery('real-time latency test');
    await cometUI.sendSearch();
    
    // Wait for completion with real-time updates
    await cometUI.waitForTaskCompletion(120000);
    
    // Verify all updates were received
    expect(updateLatencies.length).toBeGreaterThan(0);
    
    // Verify each update meets latency threshold
    for (const latency of updateLatencies) {
      expect(latency).toBeLessThan(performanceThresholds.realTimeLatency);
    }
    
    // Calculate average latency
    const avgLatency = updateLatencies.reduce((a, b) => a + b, 0) / updateLatencies.length;
    
    // Verify no updates were missed
    const totalExpectedUpdates = await page.evaluate(() => {
      return (window as any).expectedUpdateCount || 0;
    });
    
    expect(updateLatencies.length).toBe(totalExpectedUpdates);
    
    stepLogger.log(
      `Real-time updates: ${updateLatencies.length} updates, avg latency ${avgLatency.toFixed(0)}ms`
    );
  });

  test('Scenario: Concurrent task handling', async ({ page, context, browser }) => {
    stepLogger.log('Starting: Concurrent task handling');
    
    // Create multiple browser contexts to simulate concurrent users
    const contexts = [context];
    const pages = [page];
    
    // Create additional contexts
    for (let i = 1; i < 4; i++) {
      const newContext = await browser.newContext();
      const newPage = await newContext.newPage();
      contexts.push(newContext);
      pages.push(newPage);
    }
    
    try {
      const startTime = Date.now();
      
      // Submit tasks concurrently from all contexts
      const taskPromises = pages.map(async (page, index) => {
        const comet = new CometUIPage(page);
        await comet.navigateToHome();
        
        await comet.enterSearchQuery(`concurrent task ${index + 1}`);
        await comet.sendSearch();
        
        return comet.waitForSearchResults(1);
      });
      
      // Wait for all tasks to start
      await Promise.all(taskPromises);
      
      const tasksStartedTime = Date.now();
      const startLatency = tasksStartedTime - startTime;
      
      // All tasks should start within 10 seconds
      expect(startLatency).toBeLessThan(10000);
      
      // Wait for completion
      await Promise.all(taskPromises.map(p => p.then(() => page.waitForTimeout(2000))));
      
      // Verify system remained responsive
      const responsiveTime = Date.now();
      const responseTime = responsiveTime - startTime;
      
      expect(responseTime).toBeLessThan(60000); // Under 1 minute for 4 concurrent tasks
      
      // Verify each task completed successfully
      for (let i = 0; i < pages.length; i++) {
        const comet = new CometUIPage(pages[i]);
        const results = await comet.getAllSupplierResults();
        expect(results.length).toBeGreaterThan(0);
      }
      
      stepLogger.log(
        `Concurrent handling verified: ${pages.length} tasks started in ${startLatency}ms, all completed successfully`
      );
    } finally {
      // Clean up additional contexts
      for (let i = 1; i < contexts.length; i++) {
        await contexts[i].close();
      }
    }
  });

  test('Scenario: Memory usage bounds', async ({ page, context, browser }) => {
    stepLogger.log('Starting: Memory usage bounds');
    
    const memorySnapshots: number[] = [];
    
    // Monitor memory usage
    page.on('console', msg => {
      if (msg.text().includes('memory-usage')) {
        const match = msg.text().match(/(\d+)MB/);
        if (match) {
          memorySnapshots.push(parseInt(match[1]));
        }
      }
    });
    
    // Execute long-running task
    await cometUI.enterSearchQuery('memory usage test product');
    await cometUI.sendSearch();
    
    // Keep task active to monitor memory
    for (let i = 0; i < 10; i++) {
      await page.waitForTimeout(5000);
      
      // Trigger memory check
      await page.evaluate(() => {
        (window as any).checkMemoryUsage();
      });
    }
    
    // Verify memory usage stayed within bounds
    if (memorySnapshots.length > 0) {
      const maxMemoryUsage = Math.max(...memorySnapshots);
      expect(maxMemoryUsage).toBeLessThan(performanceThresholds.memoryLimitMB);
      
      // Verify garbage collection occurred
      const gcEvents = memorySnapshots.filter((_, index) => 
        index > 0 && memorySnapshots[index] < memorySnapshots[index - 1]
      );
      
      expect(gcEvents.length).toBeGreaterThan(0);
    }
    
    // Test memory cleanup after task completion
    await cometUI.waitForSearchResults(1);
    
    const finalMemory = await page.evaluate(() => {
      return (window as any).finalMemoryUsage || 0;
    });
    
    expect(finalMemory).toBeLessThan(performanceThresholds.memoryLimitMB);
    
    // Verify no memory leaks
    const memoryLeakDetected = await page.evaluate(() => {
      return (window as any).memoryLeakDetected === true;
    });
    
    expect(memoryLeakDetected).toBe(false);
    
    stepLogger.log(
      `Memory usage verified: peak ${Math.max(...memorySnapshots)}MB, no leaks detected`
    );
  });

  test('Scenario: Database query performance', async ({ page }) => {
    stepLogger.log('Starting: Database query performance');
    
    const queryTimes: number[] = [];
    
    // Monitor database queries
    page.on('response', response => {
      if (response.url().includes('/api/') || response.url().includes('supabase')) {
        const timing = response.timing();
        const queryTime = timing.responseEnd - timing.requestStart;
        queryTimes.push(queryTime);
      }
    });
    
    // Execute queries that require database access
    await cometUI.enterSearchQuery('database query performance test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify all queries completed within threshold
    for (const queryTime of queryTimes) {
      expect(queryTime).toBeLessThan(performanceThresholds.databaseQueryTime);
    }
    
    // Calculate average query time
    if (queryTimes.length > 0) {
      const avgQueryTime = queryTimes.reduce((a, b) => a + b, 0) / queryTimes.length;
      
      // Verify indexes are being used (query time should be reasonable)
      expect(avgQueryTime).toBeLessThan(1000); // Under 1 second average
      
      stepLogger.log(
        `Database queries: ${queryTimes.length} queries, avg ${avgQueryTime.toFixed(0)}ms`
      );
    }
    
    // Verify efficient query patterns
    const queryOptimization = await page.evaluate(() => {
      return (window as any).queryOptimization || {};
    });
    
    expect(queryOptimization.usesIndexes).toBe(true);
    expect(queryOptimization.batchOperations).toBeGreaterThan(0);
    
    stepLogger.log('Database query performance verified: all queries within threshold, indexes utilized');
  });

  test('Scenario: Page load performance', async ({ page }) => {
    stepLogger.log('Starting: Page load performance');
    
    const navigationMetrics: any = {};
    
    page.on('load', () => {
      navigationMetrics.loadTime = performance.now();
    });
    
    // Measure initial page load
    const loadStart = performance.now();
    await cometUI.navigateToHome();
    const loadEnd = performance.now();
    
    const pageLoadTime = loadEnd - loadStart;
    
    // Initial load should be under 3 seconds
    expect(pageLoadTime).toBeLessThan(3000);
    
    // Measure navigation to different sections
    const sectionLoadTimes: number[] = [];
    
    // Load dashboard
    const dashboardStart = performance.now();
    await cometUI.openDashboard();
    await page.waitForSelector('[data-testid="dashboard-modal"]', { timeout: 5000 });
    sectionLoadTimes.push(performance.now() - dashboardStart);
    
    // Close dashboard
    await cometUI.closeDashboard();
    
    // Load search results section
    const resultsStart = performance.now();
    await cometUI.enterSearchQuery('performance test');
    await cometUI.sendSearch();
    await cometUI.waitForSearchResults(1);
    sectionLoadTimes.push(performance.now() - resultsStart);
    
    // Verify all section loads are responsive
    for (const loadTime of sectionLoadTimes) {
      expect(loadTime).toBeLessThan(2000); // Under 2 seconds
    }
    
    // Verify resource loading efficiency
    const resourceMetrics = await page.evaluate(() => {
      const resources = performance.getEntriesByType('resource');
      const totalSize = resources.reduce((sum: number, resource: any) => sum + resource.transferSize, 0);
      const totalCount = resources.length;
      
      return {
        totalSize,
        totalCount,
        averageSize: totalSize / totalCount
      };
    });
    
    expect(resourceMetrics.totalCount).toBeLessThan(100); // Reasonable number of resources
    expect(resourceMetrics.averageSize).toBeLessThan(500000); // Under 500KB average
    
    stepLogger.log(
      `Page load performance: initial ${pageLoadTime.toFixed(0)}ms, sections under 2s each`
    );
  });

  test('Scenario: Network efficiency', async ({ page }) => {
    stepLogger.log('Starting: Network efficiency');
    
    const networkMetrics: any[] = [];
    
    // Monitor network requests
    page.on('request', request => {
      networkMetrics.push({
        url: request.url(),
        size: 0,
        compressed: false
      });
    });
    
    page.on('response', response => {
      const metrics = networkMetrics.find(m => m.url === response.url());
      if (metrics) {
        metrics.size = response.headers()['content-length'] ? 
          parseInt(response.headers()['content-length']) : 0;
        metrics.compressed = response.headers()['content-encoding'] === 'gzip';
      }
    });
    
    // Execute search
    await cometUI.enterSearchQuery('network efficiency test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(1);
    
    // Verify compression is used
    const compressedRequests = networkMetrics.filter(m => m.compressed);
    const compressionRatio = compressedRequests.length / networkMetrics.length;
    
    expect(compressionRatio).toBeGreaterThan(0.5); // At least 50% compressed
    
    // Verify reasonable payload sizes
    const largePayloads = networkMetrics.filter(m => m.size > 1000000); // Over 1MB
    expect(largePayloads.length).toBe(0); // No unnecessarily large payloads
    
    // Verify caching is utilized
    const cachedRequests = await page.evaluate(() => {
      return (window as any).cachedRequests || 0;
    });
    
    expect(cachedRequests).toBeGreaterThan(0);
    
    // Verify no redundant requests
    const requestUrls = networkMetrics.map(m => m.url);
    const uniqueUrls = new Set(requestUrls);
    const redundancyRatio = 1 - (uniqueUrls.size / requestUrls.length);
    
    expect(redundancyRatio).toBeLessThan(0.1); // Less than 10% redundant requests
    
    stepLogger.log(
      `Network efficiency: ${(compressionRatio * 100).toFixed(0)}% compressed, ${cachedRequests} cached requests`
    );
  });

  test('Scenario: Scalability testing', async ({ browser, context }) => {
    stepLogger.log('Starting: Scalability testing');
    
    const scaleTests = [1, 5, 10, 20, 50];
    const results: any[] = [];
    
    for (const userCount of scaleTests) {
      const testStart = Date.now();
      
      // Create user contexts
      const contexts: any[] = [];
      const pages: any[] = [];
      
      for (let i = 0; i < userCount; i++) {
        const ctx = i === 0 ? context : await browser.newContext();
        const page = await ctx.newPage();
        contexts.push(ctx);
        pages.push(page);
      }
      
      try {
        // Execute tasks from all users
        const tasks = pages.map(async (page, index) => {
          const comet = new CometUIPage(page);
          await comet.navigateToHome();
          
          await comet.enterSearchQuery(`scalability test user ${index + 1}`);
          await comet.sendSearch();
          
          return comet.waitForSearchResults(1);
        });
        
        await Promise.all(tasks);
        
        const testEnd = Date.now();
        const testDuration = testEnd - testStart;
        
        // Record results
        results.push({
          userCount,
          duration: testDuration,
          averagePerUser: testDuration / userCount
        });
        
        // System should maintain acceptable performance
        expect(testDuration).toBeLessThan(userCount * 10000); // 10 seconds per user
        
      } finally {
        // Clean up additional contexts
        for (let i = 1; i < contexts.length; i++) {
          await contexts[i].close();
        }
      }
    }
    
    // Verify scalability curve
    const baselinePerformance = results[0].averagePerUser;
    const maxPerformance = results[results.length - 1].averagePerUser;
    const performanceDegradation = (maxPerformance - baselinePerformance) / baselinePerformance;
    
    // Performance degradation should be acceptable
    expect(performanceDegradation).toBeLessThan(2); // Less than 200% degradation
    
    stepLogger.log(
      `Scalability verified: ${results.length} user levels tested, ${(performanceDegradation * 100).toFixed(0)}% max degradation`
    );
  });
});
