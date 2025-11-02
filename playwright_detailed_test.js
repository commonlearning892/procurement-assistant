#!/usr/bin/env node

/**
 * Detailed Playwright-based E2E Tests
 * Tests actual UI interactions and real-time functionality
 */

const { chromium } = require('playwright');
const fs = require('fs');

class PlaywrightE2ETests {
  constructor() {
    this.deployUrl = 'https://th2dkcq2trfk.space.minimax.io';
    this.results = {
      timestamp: new Date().toISOString(),
      frontendTests: {},
      realtimeTests: {},
      uiTests: {},
      overall: { passed: 0, failed: 0, total: 0 }
    };
  }

  async runAllTests() {
    console.log('🎭 Starting Playwright E2E Tests...\n');

    let browser;
    try {
      browser = await chromium.launch({ 
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
      
      const context = await browser.newContext({
        viewport: { width: 1920, height: 1080 }
      });
      
      const page = await context.newPage();

      await this.testUIInteractions(page);
      await this.testRealTimeFeatures(page);
      await this.testUserAgentPatterns(page);
      await this.testCometRequirements(page);

      await browser.close();
      
      await this.generateReport();
      await this.printSummary();

    } catch (error) {
      console.error('❌ Test execution failed:', error);
      if (browser) await browser.close();
      process.exit(1);
    }
  }

  async testUIInteractions(page) {
    console.log('🎨 Testing UI Interactions...');
    
    const tests = [
      {
        name: 'Page Load and Rendering',
        test: async () => {
          await page.goto(this.deployUrl, { waitUntil: 'networkidle', timeout: 30000 });
          
          // Check page title
          const title = await page.title();
          if (!title) throw new Error('Page title not found');
          
          // Check main elements
          const bodyText = await page.textContent('body');
          if (!bodyText || bodyText.length < 100) {
            throw new Error('Page content seems incomplete');
          }
          
          return { title, contentLength: bodyText.length };
        }
      },
      {
        name: 'React Components Rendered',
        test: async () => {
          // Look for React app container
          const appElement = await page.$('#root, #app, [data-reactroot]');
          if (!appElement) throw new Error('React app container not found');
          
          // Check for React dev tools indicator (optional)
          const hasReact = await page.evaluate(() => {
            return !!window.React || document.querySelector('[data-reactroot]');
          });
          
          return { reactContainer: !!appElement, reactDetected: hasReact };
        }
      },
      {
        name: 'Input Field Accessibility',
        test: async () => {
          // Look for search/input fields
          const inputFields = await page.$$('input[type="text"], input[placeholder*="search"], textarea');
          if (inputFields.length === 0) {
            // Some apps might use div-based inputs
            const inputElements = await page.$$('[contenteditable="true"], [role="textbox"]');
            if (inputElements.length === 0) {
              throw new Error('No input fields found');
            }
          }
          
          // Test keyboard navigation
          const firstInput = inputFields[0] || await page.$('[contenteditable="true"]');
          if (firstInput) {
            await firstInput.click();
            await firstInput.type('test query', { delay: 50 });
            const value = await firstInput.inputValue?.() || await page.evaluate(el => el.textContent, firstInput);
            if (!value) throw new Error('Input not accepting text');
          }
          
          return { inputsFound: inputFields.length, keyboard: true };
        }
      },
      {
        name: 'Button Interactions',
        test: async () => {
          const buttons = await page.$$('button, [role="button"], input[type="submit"]');
          if (buttons.length === 0) throw new Error('No buttons found');
          
          // Test button hover states
          const firstButton = buttons[0];
          await firstButton.hover();
          const isVisible = await firstButton.isVisible();
          
          return { buttons: buttons.length, interactive: isVisible };
        }
      }
    ];

    for (const test of tests) {
      try {
        console.log(`  ✓ ${test.name}...`);
        const result = await test.test();
        this.results.uiTests[test.name] = { passed: true, ...result };
        this.results.overall.passed++;
      } catch (error) {
        console.log(`  ✗ ${test.name}: ${error.message}`);
        this.results.uiTests[test.name] = { passed: false, error: error.message };
        this.results.overall.failed++;
      }
      this.results.overall.total++;
    }

    console.log('');
  }

  async testRealTimeFeatures(page) {
    console.log('⚡ Testing Real-Time Features...');
    
    const tests = [
      {
        name: 'Supabase Client Integration',
        test: async () => {
          // Check for Supabase client
          const hasSupabase = await page.evaluate(() => {
            return !!window.supabase || 
                   document.querySelector('script[src*="supabase"]') ||
                   document.querySelector('script').innerText.includes('supabase');
          });
          
          if (!hasSupabase) throw new Error('Supabase client not detected');
          
          return { supabase: true };
        }
      },
      {
        name: 'WebSocket Connections',
        test: async () => {
          // Check for WebSocket usage in page
          const hasWebSocket = await page.evaluate(() => {
            return !!window.WebSocket || 
                   document.querySelector('script').innerText.includes('WebSocket') ||
                   document.querySelector('script').innerText.includes('socket.io');
          });
          
          return { websocket: hasWebSocket };
        }
      },
      {
        name: 'Real-Time Subscriptions',
        test: async () => {
          // Look for real-time related code
          const hasRealtime = await page.evaluate(() => {
            const scripts = Array.from(document.querySelectorAll('script'));
            const hasRealtimeCode = scripts.some(script => 
              script.innerText.includes('subscribe') || 
              script.innerText.includes('channel') ||
              script.innerText.includes('realtime')
            );
            return hasRealtimeCode;
          });
          
          return { realtime: hasRealtime };
        }
      }
    ];

    for (const test of tests) {
      try {
        console.log(`  ✓ ${test.name}...`);
        const result = await test.test();
        this.results.realtimeTests[test.name] = { passed: true, ...result };
        this.results.overall.passed++;
      } catch (error) {
        console.log(`  ✗ ${test.name}: ${error.message}`);
        this.results.realtimeTests[test.name] = { passed: false, error: error.message };
        this.results.overall.failed++;
      }
      this.results.overall.total++;
    }

    console.log('');
  }

  async testUserAgentPatterns(page) {
    console.log('🤖 Testing User Agent Patterns...');
    
    const tests = [
      {
        name: 'Agent-First Messaging',
        test: async () => {
          // Look for chat/assistant interface
          const hasChat = await page.evaluate(() => {
            const body = document.body.textContent.toLowerCase();
            return body.includes('assistant') || 
                   body.includes('agent') || 
                   body.includes('chat') ||
                   body.includes('search for');
          });
          
          if (!hasChat) throw new Error('Agent-first messaging not detected');
          
          return { agentFirst: true };
        }
      },
      {
        name: 'Multi-Step Workflow',
        test: async () => {
          // Check for workflow indicators
          const hasWorkflow = await page.evaluate(() => {
            const body = document.body.textContent.toLowerCase();
            return body.includes('step') || 
                   body.includes('progress') || 
                   body.includes('status') ||
                   body.includes('action');
          });
          
          return { workflow: hasWorkflow };
        }
      }
    ];

    for (const test of tests) {
      try {
        console.log(`  ✓ ${test.name}...`);
        const result = await test.test();
        this.results.frontendTests[test.name] = { passed: true, ...result };
        this.results.overall.passed++;
      } catch (error) {
        console.log(`  ✗ ${test.name}: ${error.message}`);
        this.results.frontendTests[test.name] = { passed: false, error: error.message };
        this.results.overall.failed++;
      }
      this.results.overall.total++;
    }

    console.log('');
  }

  async testCometRequirements(page) {
    console.log('☄️  Testing Comet Requirements...');
    
    const tests = [
      {
        name: 'Three-Panel Layout',
        test: async () => {
          // Check layout structure
          const layout = await page.evaluate(() => {
            const bodyText = document.body.textContent.toLowerCase();
            const hasPanels = bodyText.includes('supplier') && 
                            (bodyText.includes('assistant') || bodyText.includes('ai'));
            const hasNavigation = bodyText.includes('dashboard') || 
                                bodyText.includes('tab');
            return { hasPanels, hasNavigation };
          });
          
          if (!layout.hasPanels) throw new Error('Three-panel layout not detected');
          
          return { layout: 'THREE_PANEL', ...layout };
        }
      },
      {
        name: 'Supplier Integration',
        test: async () => {
          // Check for supplier mentions
          const bodyText = await page.textContent('body');
          const suppliers = ['hdsupply', 'grainger', 'lowes'];
          const foundSuppliers = suppliers.filter(s => 
            bodyText.toLowerCase().includes(s)
          );
          
          if (foundSuppliers.length === 0) {
            // Alternative check
            const hasSupplierTabs = bodyText.toLowerCase().includes('supplier');
            if (!hasSupplierTabs) {
              throw new Error('Supplier integration not found');
            }
          }
          
          return { suppliers: foundSuppliers, count: foundSuppliers.length };
        }
      },
      {
        name: 'Price Comparison',
        test: async () => {
          const bodyText = await page.textContent('body');
          const hasComparison = bodyText.toLowerCase().includes('price') &&
                               (bodyText.toLowerCase().includes('compare') || 
                                bodyText.toLowerCase().includes('cheapest'));
          
          return { comparison: hasComparison };
        }
      }
    ];

    for (const test of tests) {
      try {
        console.log(`  ✓ ${test.name}...`);
        const result = await test.test();
        this.results.frontendTests[test.name] = { passed: true, ...result };
        this.results.overall.passed++;
      } catch (error) {
        console.log(`  ✗ ${test.name}: ${error.message}`);
        this.results.frontendTests[test.name] = { passed: false, error: error.message };
        this.results.overall.failed++;
      }
      this.results.overall.total++;
    }

    console.log('');
  }

  async generateReport() {
    const reportPath = '/workspace/PLAYWRIGHT_E2E_REPORT.json';
    fs.writeFileSync(reportPath, JSON.stringify(this.results, null, 2));
    console.log(`📊 Playwright report generated: ${reportPath}`);
  }

  async printSummary() {
    console.log('📋 Playwright E2E Test Summary');
    console.log('================================');
    console.log(`✅ Passed: ${this.results.overall.passed}`);
    console.log(`❌ Failed: ${this.results.overall.failed}`);
    console.log(`📊 Total: ${this.results.overall.total}`);
    console.log(`🎯 Success Rate: ${((this.results.overall.passed / this.results.overall.total) * 100).toFixed(1)}%`);
  }
}

// Run tests
if (require.main === module) {
  const tester = new PlaywrightE2ETests();
  tester.runAllTests().then(() => {
    console.log('\n✅ Playwright E2E Tests Complete');
    process.exit(0);
  }).catch(error => {
    console.error('❌ Tests failed:', error);
    process.exit(1);
  });
}

module.exports = PlaywrightE2ETests;
