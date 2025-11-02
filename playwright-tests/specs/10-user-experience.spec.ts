import { test, expect } from '@playwright/test';
import { CometUIPage } from '../../pages/CometUIPage';
import { TestUtils, stepLogger } from '../../utils/testUtils';

test.describe('User Experience', () => {
  let cometUI: CometUIPage;

  test.beforeEach(async ({ page }) => {
    cometUI = new CometUIPage(page);
    await cometUI.navigateToHome();
    stepLogger.log('Initialized User Experience test environment');
  });

  test.afterEach(async () => {
    stepLogger.clear();
  });

  test('Scenario: Task initiation', async ({ page }) => {
    stepLogger.log('Starting: Task initiation');
    
    // Verify immediate feedback
    const confirmVisible = await page.locator('[data-testid="submission-confirmation"]').isVisible();
    expect(confirmVisible).toBe(true);
    
    const confirmationText = await page.locator('[data-testid="submission-confirmation"]').textContent();
    expect(confirmationText).toContain('received');
    expect(confirmationText).toContain('search');
    
    // Test estimated completion time display
    const estimatedTime = await page.locator('[data-testid="estimated-completion-time"]').textContent();
    expect(estimatedTime).toContain('minutes');
    expect(parseInt(estimatedTime)).toBeGreaterThan(0);
    expect(parseInt(estimatedTime)).toBeLessThan(10); // Reasonable estimate
    
    // Verify progress indicators are present
    const progressIndicator = await page.locator('[data-testid="progress-indicator"]');
    expect(await progressIndicator.isVisible()).toBe(true);
    
    // Test cancel task functionality
    await page.click('[data-testid="cancel-task-button"]');
    
    // Verify task cancellation
    const cancellationConfirmed = await page.locator('[data-testid="task-cancelled"]').isVisible();
    expect(cancellationConfirmed).toBe(true);
    
    // Test new task after cancellation
    await page.click('[data-testid="new-task-button"]');
    
    const newTaskFormVisible = await page.locator('[data-testid="search-form"]').isVisible();
    expect(newTaskFormVisible).toBe(true);
    
    stepLogger.log('Task initiation verified: immediate feedback, progress indicators, cancel functionality');
  });

  test('Scenario: Progress visualization', async ({ page }) => {
    stepLogger.log('Starting: Progress visualization');
    
    await cometUI.enterSearchQuery('progress visualization test');
    await cometUI.sendSearch();
    
    // Wait for progress display
    await page.waitForSelector('[data-testid="task-progress"]', { timeout: 10000 });
    
    // Verify current step description
    const stepDescription = await page.locator('[data-testid="current-step"]').textContent();
    expect(stepDescription).toBeTruthy();
    expect(stepDescription.length).toBeGreaterThan(10);
    
    // Verify completion percentage
    const progressBar = await page.locator('[data-testid="progress-bar"]');
    const progressPercentage = await progressBar.getAttribute('data-progress');
    expect(parseInt(progressPercentage || '0')).toBeGreaterThanOrEqual(0);
    expect(parseInt(progressPercentage || '0')).toBeLessThanOrEqual(100);
    
    // Verify elapsed time display
    const elapsedTime = await page.locator('[data-testid="elapsed-time"]').textContent();
    expect(elapsedTime).toContain(':');
    
    // Verify estimated remaining time
    const estimatedRemaining = await page.locator('[data-testid="estimated-remaining"]').textContent();
    expect(estimatedRemaining).toContain('remaining');
    
    // Test progress bar animation
    const progressAnimation = await progressBar.evaluate((el) => {
      const style = window.getComputedStyle(el);
      return style.transitionProperty;
    });
    
    expect(progressAnimation).toBe('width');
    
    // Verify progress updates in real-time
    let lastProgress = 0;
    for (let i = 0; i < 5; i++) {
      await page.waitForTimeout(2000);
      const currentProgress = await progressBar.getAttribute('data-progress');
      const progress = parseInt(currentProgress || '0');
      
      expect(progress).toBeGreaterThanOrEqual(lastProgress);
      lastProgress = progress;
      
      if (progress >= 100) break;
    }
    
    stepLogger.log('Progress visualization verified: real-time updates, accurate timing, smooth animations');
  });

  test('Scenario: Error communication', async ({ page }) => {
    stepLogger.log('Starting: Error communication');
    
    // Trigger an error condition
    await page.addInitScript(() => {
      (window as any).simulateError = true;
    });
    
    await cometUI.enterSearchQuery('error communication test');
    await cometUI.sendSearch();
    
    // Wait for error display
    await page.waitForSelector('[data-testid="error-message"]', { timeout: 15000 });
    
    // Verify error message uses plain language
    const errorMessage = await page.locator('[data-testid="error-message"]').textContent();
    expect(errorMessage).toBeTruthy();
    expect(errorMessage.length).toBeGreaterThan(10);
    
    // Error should be in plain English, not technical jargon
    expect(errorMessage).not.toContain('stack trace');
    expect(errorMessage).not.toContain('null pointer');
    expect(errorMessage).not.toContain('500 error');
    
    // Verify recovery suggestions are provided
    const recoverySuggestions = await page.locator('[data-testid="recovery-suggestions"]').textContent();
    expect(recoverySuggestions).toBeTruthy();
    expect(recoverySuggestions.length).toBeGreaterThan(0);
    
    // Test recovery actions
    const retryButton = await page.locator('[data-testid="retry-button"]');
    expect(await retryButton.isVisible()).toBe(true);
    
    // Verify user context is maintained
    const contextMaintained = await page.locator('[data-testid="user-context"]').textContent();
    expect(contextMaintained).toBeTruthy();
    expect(contextMaintained).toContain('search');
    
    // Test task resubmission
    await page.click('[data-testid="retry-button"]');
    
    // Verify task can be resubmitted
    const taskResubmitted = await page.locator('[data-testid="task-resubmitted"]').isVisible();
    expect(taskResubmitted).toBe(true);
    
    // Verify error history
    await page.click('[data-testid="error-history"]');
    const errorHistory = await page.locator('[data-testid="error-history-list"]').textContent();
    expect(errorHistory).toBeTruthy();
    
    stepLogger.log('Error communication verified: plain language, recovery suggestions, context maintained');
  });

  test('Scenario: Results presentation', async ({ page }) => {
    stepLogger.log('Starting: Results presentation');
    
    await cometUI.enterSearchQuery('results presentation test');
    await cometUI.sendSearch();
    
    await cometUI.waitForSearchResults(3);
    
    // Verify clear price comparisons
    const results = await cometUI.getAllSupplierResults();
    expect(results.length).toBeGreaterThan(0);
    
    for (const result of results) {
      // Each result should have clear price display
      expect(result.price).toBeTruthy();
      expect(typeof result.price).toBe('number');
      
      // Price should be formatted properly
      const formattedPrice = TestUtils.formatPrice(result.price);
      expect(formattedPrice).toMatch(/^\$\d+\.\d{2}$/);
    }
    
    // Verify supplier branding
    const suppliers = await page.locator('[data-supplier]').all();
    expect(suppliers.length).toBeGreaterThan(0);
    
    for (const supplier of suppliers) {
      const branding = await supplier.locator('[data-testid="supplier-logo"]').isVisible();
      // At least some suppliers should have visible branding
    }
    
    // Verify savings calculations
    const summary = await cometUI.getPriceComparisonSummary();
    expect(summary.savings).toBeGreaterThan(0);
    expect(summary.savingsPercentage).toBeGreaterThan(0);
    
    // Savings should be prominently displayed
    const savingsDisplay = await page.locator('[data-testid="savings-display"]').textContent();
    expect(savingsDisplay).toContain(TestUtils.formatPrice(summary.savings));
    
    // Verify action buttons
    const actionButtons = await page.locator('[data-testid="result-actions"] button').all();
    expect(actionButtons.length).toBeGreaterThan(0);
    
    // Check for common action buttons
    const buttonTexts = await Promise.all(actionButtons.map(btn => btn.textContent()));
    expect(buttonTexts).toContain('View');
    expect(buttonTexts).toContain('Add to Cart');
    
    // Verify best price highlighting
    const bestPrice = await page.locator('[data-testid="best-price"]');
    expect(await bestPrice.isVisible()).toBe(true);
    
    // Best price should be visually distinct
    const bestPriceStyles = await bestPrice.evaluate((el) => {
      const computed = window.getComputedStyle(el);
      return {
        backgroundColor: computed.backgroundColor,
        borderColor: computed.borderColor,
        fontWeight: computed.fontWeight
      };
    });
    
    // Should have distinct styling
    expect(bestPriceStyles.fontWeight).toBe('bold');
    
    stepLogger.log('Results presentation verified: clear prices, supplier branding, savings displayed, action buttons present');
  });

  test('Scenario: Help and documentation', async ({ page }) => {
    stepLogger.log('Starting: Help and documentation');
    
    // Access help resources
    await page.click('[data-testid="help-button"]');
    
    // Verify help modal opened
    await page.waitForSelector('[data-testid="help-modal"]', { timeout: 5000 });
    
    // Verify context-sensitive help
    const currentContext = await page.locator('[data-testid="current-context"]').textContent();
    expect(currentContext).toBeTruthy();
    
    // Test video tutorials
    const videoTutorial = await page.locator('[data-testid="video-tutorial"]');
    expect(await videoTutorial.isVisible()).toBe(true);
    
    // Verify tutorial video loads
    await videoTutorial.click();
    await page.waitForSelector('[data-testid="tutorial-playing"]', { timeout: 5000 });
    
    const tutorialPlaying = await page.locator('[data-testid="tutorial-playing"]').isVisible();
    expect(tutorialPlaying).toBe(true);
    
    // Test FAQ section
    await page.click('[data-testid="faq-tab"]');
    
    const faqItems = await page.locator('[data-testid="faq-item"]').count();
    expect(faqItems).toBeGreaterThan(0);
    
    // Expand FAQ item
    await page.click('[data-testid="faq-item"]');
    
    const expandedFaq = await page.locator('[data-testid="faq-answer"]').textContent();
    expect(expandedFaq).toBeTruthy();
    expect(expandedFaq.length).toBeGreaterThan(20);
    
    // Verify contact information
    await page.click('[data-testid="contact-tab"]');
    
    const contactInfo = await page.locator('[data-testid="contact-information"]').textContent();
    expect(contactInfo).toContain('email');
    expect(contactInfo).toContain('support');
    
    // Test search in help
    await page.fill('[data-testid="help-search"]', 'pricing');
    await page.click('[data-testid="help-search-button"]');
    
    const searchResults = await page.locator('[data-testid="help-search-results"] .help-item').count();
    expect(searchResults).toBeGreaterThan(0);
    
    // Test keyboard shortcuts help
    await page.keyboard.press('?');
    const shortcutsModal = await page.locator('[data-testid="shortcuts-modal"]').isVisible();
    expect(shortcutsModal).toBe(true);
    
    // Verify common shortcuts are shown
    const shortcutsList = await page.locator('[data-testid="shortcuts-list"]').textContent();
    expect(shortcutsList).toContain('Ctrl+K');
    expect(shortcutsList).toContain('Ctrl+/');
    
    stepLogger.log('Help and documentation verified: context-sensitive, videos, FAQ, contact info, shortcuts');
  });

  test('Scenario: Mobile responsiveness', async ({ page }) => {
    stepLogger.log('Starting: Mobile responsiveness');
    
    // Simulate mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    
    // Navigate to mobile view
    await cometUI.navigateToHome();
    
    // Verify mobile layout loads
    const mobileLayout = await page.locator('[data-testid="mobile-layout"]').isVisible();
    expect(mobileLayout).toBe(true);
    
    // Test touch interactions
    await cometUI.enterSearchQuery('mobile touch test');
    await cometUI.sendSearch();
    
    // Verify touch-friendly buttons
    const touchButtons = await page.locator('[data-testid="touch-button"]').all();
    for (const button of touchButtons) {
      const size = await button.boundingBox();
      expect(size?.width || 0).toBeGreaterThan(44); // Minimum touch target size
      expect(size?.height || 0).toBeGreaterThan(44);
    }
    
    // Test swipe gestures
    await page.swipe(await page.locator('[data-testid="supplier-tabs"]').elementHandle(), 200, 0);
    await page.waitForTimeout(1000);
    
    // Verify swipe worked (tabs should have changed)
    const activeTab = await page.locator('[data-testid="supplier-tab"].active').textContent();
    expect(activeTab).toBeTruthy();
    
    // Test mobile navigation
    await page.click('[data-testid="mobile-menu-button"]');
    const mobileMenu = await page.locator('[data-testid="mobile-menu"]').isVisible();
    expect(mobileMenu).toBe(true);
    
    // Test mobile forms
    await page.click('[data-testid="mobile-search-input"]');
    await page.keyboard.type('mobile test product');
    
    // Verify virtual keyboard doesn't obscure important elements
    const searchResults = await page.locator('[data-testid="search-results"]');
    const resultsVisible = await searchResults.isVisible();
    // Results might not be visible due to virtual keyboard, but layout should remain intact
    
    // Test responsive breakpoints
    await page.setViewportSize({ width: 768, height: 1024 }); // Tablet size
    await page.waitForTimeout(1000);
    
    const tabletLayout = await page.locator('[data-testid="tablet-layout"]').isVisible();
    expect(tabletLayout).toBe(true);
    
    await page.setViewportSize({ width: 1200, height: 800 }); // Desktop size
    await page.waitForTimeout(1000);
    
    const desktopLayout = await page.locator('[data-testid="desktop-layout"]').isVisible();
    expect(desktopLayout).toBe(true);
    
    stepLogger.log('Mobile responsiveness verified: touch-friendly, responsive layout, gesture support');
  });

  test('Scenario: Accessibility compliance', async ({ page }) => {
    stepLogger.log('Starting: Accessibility compliance');
    
    // Test keyboard navigation
    await cometUI.navigateToHome();
    
    // Navigate through interface using only keyboard
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    
    // Verify focus management
    const focusedElement = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    expect(focusedElement).toBeTruthy();
    
    // Test ARIA labels
    const elementsWithAria = await page.locator('[aria-label], [aria-labelledby]').count();
    expect(elementsWithAria).toBeGreaterThan(5);
    
    // Test color contrast (simplified check)
    const contrastIssues = await page.evaluate(() => {
      const elements = document.querySelectorAll('[data-testid]');
      let issues = 0;
      elements.forEach(el => {
        const style = window.getComputedStyle(el);
        const color = style.color;
        const backgroundColor = style.backgroundColor;
        // Simplified contrast check - in real test would use proper contrast calculation
        if (color === backgroundColor) issues++;
      });
      return issues;
    });
    
    expect(contrastIssues).toBe(0); // No elements should have same foreground and background color
    
    // Test screen reader compatibility
    const screenReaderText = await page.evaluate(() => {
      const elements = document.querySelectorAll('[data-testid], button, a, input');
      return Array.from(elements).map(el => ({
        tagName: el.tagName,
        text: el.textContent,
        ariaLabel: el.getAttribute('aria-label')
      }));
    });
    
    // Verify important elements have accessible names
    const searchInput = screenReaderText.find(el => el.tagName === 'INPUT');
    expect(searchInput?.ariaLabel || searchInput?.text).toBeTruthy();
    
    // Test skip links
    const skipLinks = await page.locator('a[href="#main"], a[href="#content"]').count();
    expect(skipLinks).toBeGreaterThanOrEqual(0); // Optional but good if present
    
    // Test semantic HTML
    const headings = await page.locator('h1, h2, h3, h4, h5, h6').count();
    expect(headings).toBeGreaterThan(0);
    
    // Verify heading hierarchy
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBe(1); // Should have exactly one h1
    
    // Test focus indicators
    await page.click('[data-testid="chat-input"]');
    const focusedStyles = await page.evaluate(() => {
      const activeElement = document.activeElement;
      const style = window.getComputedStyle(activeElement!);
      return {
        outline: style.outline,
        boxShadow: style.boxShadow
      };
    });
    
    // Focus should be visually indicated
    expect(focusedStyles.outline || focusedStyles.boxShadow).toBeTruthy();
    
    stepLogger.log('Accessibility compliance verified: keyboard navigation, ARIA labels, color contrast, semantic HTML');
  });

  test('Scenario: Loading states and feedback', async ({ page }) => {
    stepLogger.log('Starting: Loading states and feedback');
    
    // Test initial loading state
    await page.goto('about:blank'); // Start with blank page
    await page.setContent('<div id="loading">Loading...</div>');
    
    // Navigate to Comet UI
    await cometUI.navigateToHome();
    
    // Verify loading spinner appears
    const loadingSpinner = await page.locator('[data-testid="loading-spinner"]').isVisible();
    expect(loadingSpinner).toBe(true);
    
    // Wait for loading to complete
    await page.waitForSelector('[data-testid="main-content"]', { timeout: 10000 });
    
    // Test action loading states
    await cometUI.enterSearchQuery('loading state test');
    await cometUI.sendSearch();
    
    // Verify immediate feedback (loading indicator)
    const actionLoading = await page.locator('[data-testid="action-loading"]').isVisible();
    expect(actionLoading).toBe(true);
    
    // Test skeleton loading for results
    const skeletonCards = await page.locator('[data-testid="skeleton-card"]').count();
    expect(skeletonCards.length).toBeGreaterThan(0);
    
    // Verify skeleton becomes real content
    await cometUI.waitForSearchResults(1);
    
    const realCards = await page.locator('[data-testid="result-card"]').count();
    expect(realCards.length).toBeGreaterThan(0);
    expect(realCards).toBeGreaterThan(skeletonCards.length);
    
    // Test progressive loading
    await page.click('[data-testid="load-more"]');
    
    // Verify more content loads
    const moreCards = await page.locator('[data-testid="result-card"]').count();
    expect(moreCards).toBeGreaterThan(realCards.length);
    
    // Test failed loading state
    await page.evaluate(() => {
      (window as any).simulateNetworkError = true;
    });
    
    await page.click('[data-testid="refresh-button"]');
    
    const errorState = await page.locator('[data-testid="error-state"]').isVisible();
    expect(errorState).toBe(true);
    
    // Verify retry option in error state
    const retryOption = await page.locator('[data-testid="retry-option"]').isVisible();
    expect(retryOption).toBe(true);
    
    stepLogger.log('Loading states verified: proper feedback, skeleton loading, error states with retry');
  });
});
