import { FullConfig, BrowserContext, Page, PlaywrightTestOptions } from '@playwright/test';
import { TestUtils } from './testUtils';

async function globalSetup(config: FullConfig) {
  console.log('🧪 Starting global setup for Comet Procurement Tests...');
  
  // Create screenshots directory
  const { exec } = await import('child_process');
  await new Promise((resolve, reject) => {
    exec('mkdir -p screenshots', (error) => {
      if (error) reject(error);
      else resolve(null);
    });
  });

  // Setup test environment variables
  process.env.TEST_ENV = 'staging';
  process.env.COMET_API_URL = 'http://localhost:3001';
  process.env.SUPABASE_URL = 'https://vvuxekbdazlgbdzelmpy.supabase.co';
  process.env.SUPABASE_ANON_KEY = 'test-key';
  
  console.log('✅ Global setup complete');
}

async function globalTeardown(config: FullConfig) {
  console.log('🧹 Starting global teardown...');
  
  // Clean up any remaining processes
  // In a real environment, you might want to:
  // - Close database connections
  // - Kill background services
  // - Clean up temporary files
  
  console.log('✅ Global teardown complete');
}

async function beforeEachTest(
  testInfo: {
    title: string;
    file: string;
    line: number;
    column: number;
  },
  context: BrowserContext
) {
  console.log(`\n🔬 Starting test: ${testInfo.title}`);
  
  // Clear browser data for isolation
  await TestUtils.clearBrowserData(context);
  
  // Inject user agent headers to simulate real user
  await TestUtils.injectUserAgentHeaders(context);
  
  // Setup common error handlers
  context.on('pageerror', error => {
    console.error('Page error:', error.message);
  });
  
  context.on('console', msg => {
    if (msg.type() === 'error') {
      console.error('Console error:', msg.text());
    }
  });
}

async function afterEachTest(
  testInfo: {
    title: string;
    status: 'passed' | 'failed' | 'timedOut';
    duration: number;
    error?: Error;
  },
  context: BrowserContext,
  page: Page
) {
  console.log(`\n📊 Test results for "${testInfo.title}":`);
  console.log(`   Status: ${testInfo.status}`);
  console.log(`   Duration: ${testInfo.duration}ms`);
  
  if (testInfo.status === 'failed' && testInfo.error) {
    console.log(`   Error: ${testInfo.error.message}`);
    
    // Take screenshot on failure
    try {
      await TestUtils.takeScreenshot(page, `failure-${testInfo.title.replace(/\s+/g, '-')}`);
    } catch (error) {
      console.error('Failed to take screenshot:', error);
    }
  }
  
  // Close all pages except the current one
  const allPages = context.pages();
  allPages.forEach(p => {
    if (p !== page) {
      p.close();
    }
  });
}

export {
  globalSetup,
  globalTeardown,
  beforeEachTest,
  afterEachTest,
};
