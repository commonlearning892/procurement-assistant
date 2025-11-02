#!/usr/bin/env node

/**
 * Comet Playwright Service Test Suite
 * Tests all functionality before deployment
 */

const axios = require('axios');
const WebSocket = require('ws');

const SERVICE_URL = process.env.SERVICE_URL || 'http://localhost:3001';
const WS_URL = SERVICE_URL.replace('http', 'ws');

class PlaywrightTester {
  constructor() {
    this.testResults = [];
    this.sessionId = `test-${Date.now()}`;
  }

  async runAllTests() {
    console.log('🧪 Starting Comet Playwright Service Test Suite');
    console.log(`📡 Service URL: ${SERVICE_URL}`);
    console.log(`🔗 WebSocket URL: ${WS_URL}`);
    console.log('=' .repeat(60));

    try {
      await this.testHealthCheck();
      await this.testSuppliersList();
      await this.testSingleSupplier();
      await this.testMultiSuppliers();
      await this.testWebSocketConnection();
      await this.testEmergencyStop();
      
      this.printSummary();
    } catch (error) {
      console.error('❌ Test suite failed:', error.message);
      process.exit(1);
    }
  }

  async testHealthCheck() {
    console.log('\n🔍 Testing health check...');
    
    try {
      const response = await axios.get(`${SERVICE_URL}/health`);
      const data = response.data;
      
      if (data.status === 'ok' && data.browser === 'connected') {
        this.pass('Health check - service and browser ready');
      } else {
        this.fail('Health check - service not ready', data);
      }
    } catch (error) {
      this.fail('Health check - service unreachable', error.message);
    }
  }

  async testSuppliersList() {
    console.log('\n📋 Testing suppliers list...');
    
    try {
      const response = await axios.get(`${SERVICE_URL}/suppliers`);
      const data = response.data;
      
      const expectedSuppliers = ['hdsupply.com', 'grainger.com', 'lowes.com'];
      const supportedSuppliers = data.suppliers.map(s => s.domain);
      
      const hasAllSuppliers = expectedSuppliers.every(supplier => 
        supportedSuppliers.includes(supplier)
      );
      
      if (hasAllSuppliers && data.count === 3) {
        this.pass('Suppliers list - all suppliers available');
      } else {
        this.fail('Suppliers list - missing suppliers', {
          expected: expectedSuppliers,
          actual: supportedSuppliers
        });
      }
    } catch (error) {
      this.fail('Suppliers list - API error', error.message);
    }
  }

  async testSingleSupplier() {
    console.log('\n🔍 Testing single supplier (HD Supply)...');
    
    const testQuery = 'air filter';
    
    try {
      const response = await axios.post(`${SERVICE_URL}/scrape/hdsupply`, {
        query: testQuery,
        sessionId: this.sessionId
      });
      
      const data = response.data;
      
      if (data.result && data.result.success !== false) {
        const products = data.result.products || [];
        const hasResults = products.length > 0;
        
        if (hasResults) {
          this.pass(`Single supplier - found ${products.length} products`);
          console.log(`   📦 Products found: ${products.length}`);
          console.log(`   🏢 Supplier: ${data.result.supplier}`);
          console.log(`   ✅ Success: ${data.result.success}`);
        } else {
          this.fail('Single supplier - no products found', data.result);
        }
      } else {
        this.fail('Single supplier - scraping failed', data.result);
      }
    } catch (error) {
      this.fail('Single supplier - request failed', error.message);
    }
  }

  async testMultiSuppliers() {
    console.log('\n🎯 Testing multi-supplier search...');
    
    const suppliers = ['hdsupply.com', 'grainger.com'];
    const testQuery = 'hvac filter';
    
    try {
      const response = await axios.post(`${SERVICE_URL}/search`, {
        suppliers: suppliers,
        query: testQuery,
        sessionId: this.sessionId
      });
      
      const data = response.data;
      const results = data.results || [];
      
      const successfulSuppliers = results.filter(r => r.success !== false);
      const totalProducts = results.reduce((sum, r) => sum + (r.products?.length || 0), 0);
      
      if (successfulSuppliers.length === suppliers.length) {
        this.pass(`Multi-supplier - all ${suppliers.length} suppliers successful`);
        console.log(`   📊 Total products: ${totalProducts}`);
        console.log(`   🎯 Success rate: 100%`);
      } else {
        this.fail('Multi-supplier - some suppliers failed', {
          expected: suppliers.length,
          successful: successfulSuppliers.length,
          results: results
        });
      }
    } catch (error) {
      this.fail('Multi-supplier - request failed', error.message);
    }
  }

  async testWebSocketConnection() {
    console.log('\n🔌 Testing WebSocket connection...');
    
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(WS_URL);
      let testsPassed = 0;
      const expectedTests = 2;
      
      const checkComplete = () => {
        testsPassed++;
        if (testsPassed >= expectedTests) {
          this.pass('WebSocket - connection and events working');
          ws.close();
          resolve();
        }
      };
      
      ws.on('open', () => {
        console.log('   ✅ WebSocket connected');
        checkComplete();
        
        // Send test search
        ws.emit('execute_search', {
          sessionId: this.sessionId,
          suppliers: ['hdsupply.com'],
          query: 'test product'
        });
      });
      
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data.toString());
          
          if (message.progress || message.supplier_complete || message.search_complete) {
            console.log(`   📨 WebSocket event: ${Object.keys(message)[0]}`);
            checkComplete();
          }
        } catch (error) {
          console.log('   ⚠️  Non-JSON WebSocket message received');
        }
      });
      
      ws.on('error', (error) => {
        this.fail('WebSocket - connection error', error.message);
        reject(error);
      });
      
      ws.on('close', () => {
        console.log('   🔌 WebSocket disconnected');
      });
      
      // Timeout after 30 seconds
      setTimeout(() => {
        if (testsPassed < expectedTests) {
          this.fail('WebSocket - timeout waiting for events');
          reject(new Error('WebSocket test timeout'));
        }
      }, 30000);
    });
  }

  async testEmergencyStop() {
    console.log('\n🛑 Testing emergency stop...');
    
    try {
      const response = await axios.post(`${SERVICE_URL}/emergency-stop`);
      const data = response.data;
      
      if (data.message && data.message.includes('Emergency stop')) {
        this.pass('Emergency stop - functionality available');
      } else {
        this.fail('Emergency stop - unexpected response', data);
      }
    } catch (error) {
      this.fail('Emergency stop - request failed', error.message);
    }
  }

  pass(testName, details = null) {
    console.log(`✅ PASS: ${testName}`);
    if (details) {
      console.log(`   📝 Details:`, JSON.stringify(details, null, 2));
    }
    this.testResults.push({ test: testName, status: 'PASS', details });
  }

  fail(testName, error = null) {
    console.log(`❌ FAIL: ${testName}`);
    if (error) {
      console.log(`   🚨 Error:`, error);
    }
    this.testResults.push({ test: testName, status: 'FAIL', error });
  }

  printSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(60));
    
    const passed = this.testResults.filter(r => r.status === 'PASS').length;
    const failed = this.testResults.filter(r => r.status === 'FAIL').length;
    const total = this.testResults.length;
    
    console.log(`✅ Passed: ${passed}/${total}`);
    console.log(`❌ Failed: ${failed}/${total}`);
    
    if (failed > 0) {
      console.log('\n❌ FAILED TESTS:');
      this.testResults
        .filter(r => r.status === 'FAIL')
        .forEach(r => console.log(`   • ${r.test}: ${r.error}`));
    }
    
    console.log('\n🎯 OVERALL RESULT:');
    if (failed === 0) {
      console.log('✅ ALL TESTS PASSED - Service is ready for deployment!');
    } else {
      console.log('❌ SOME TESTS FAILED - Review issues before deployment');
    }
    
    console.log('='.repeat(60));
    
    process.exit(failed > 0 ? 1 : 0);
  }
}

// Run tests if called directly
if (require.main === module) {
  const tester = new PlaywrightTester();
  tester.runAllTests().catch(error => {
    console.error('💥 Test suite crashed:', error);
    process.exit(1);
  });
}

module.exports = PlaywrightTester;