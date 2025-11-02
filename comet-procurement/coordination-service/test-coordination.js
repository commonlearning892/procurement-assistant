#!/usr/bin/env node

/**
 * Test script for Playwright Coordination Service
 * Tests basic functionality without requiring actual browser automation
 */

import fetch from 'node-fetch';
import WebSocket from 'ws';
import { setTimeout } from 'timers/promises';

const COORDINATION_SERVICE_URL = 'http://localhost:3001';
const WEBSOCKET_URL = 'ws://localhost:8080/ws';

class CoordinationServiceTester {
  constructor() {
    this.tests = [];
    this.passed = 0;
    this.failed = 0;
  }

  async runAllTests() {
    console.log('🧪 Starting Playwright Coordination Service Tests\n');

    // Run all tests
    await this.testHealthEndpoint();
    await this.testStatusEndpoint();
    await this.testSuppliersEndpoint();
    await this.testWebSocketConnection();
    await this.testEmergencyStop();
    await this.testInvalidEndpoints();

    // Print results
    this.printResults();
  }

  async test(testName, testFunction) {
    try {
      console.log(`Running: ${testName}`);
      await testFunction();
      console.log(`✅ PASSED: ${testName}\n`);
      this.passed++;
    } catch (error) {
      console.log(`❌ FAILED: ${testName}`);
      console.log(`Error: ${error.message}\n`);
      this.failed++;
    }
  }

  async testHealthEndpoint() {
    await this.test('Health Check Endpoint', async () => {
      const response = await fetch(`${COORDINATION_SERVICE_URL}/health`);
      
      if (response.status !== 200) {
        throw new Error(`Expected status 200, got ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.status || data.status !== 'healthy') {
        throw new Error(`Expected status "healthy", got "${data.status}"`);
      }

      if (!data.service || data.service !== 'Playwright Coordination Service') {
        throw new Error(`Unexpected service name: ${data.service}`);
      }

      console.log(`  - Response: ${JSON.stringify(data, null, 2)}`);
    });
  }

  async testStatusEndpoint() {
    await this.test('Service Status Endpoint', async () => {
      const response = await fetch(`${COORDINATION_SERVICE_URL}/status`);
      
      if (response.status !== 200) {
        throw new Error(`Expected status 200, got ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.service) {
        throw new Error('Missing service information in response');
      }

      if (!Array.isArray(data.suppliers)) {
        throw new Error('Suppliers should be an array');
      }

      console.log(`  - Service running: ${data.service.isRunning}`);
      console.log(`  - Active browsers: ${data.browsers?.activeBrowsers || 0}`);
      console.log(`  - Available suppliers: ${data.suppliers.length}`);
    });
  }

  async testSuppliersEndpoint() {
    await this.test('Suppliers Configuration Endpoint', async () => {
      const response = await fetch(`${COORDINATION_SERVICE_URL}/suppliers`);
      
      if (response.status !== 200) {
        throw new Error(`Expected status 200, got ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.suppliers) {
        throw new Error('Missing suppliers in response');
      }

      if (typeof data.totalSuppliers !== 'number') {
        throw new Error('Missing totalSuppliers count');
      }

      // Verify expected suppliers are present
      const expectedSuppliers = ['grainger', 'hdsupply', 'lowes'];
      for (const supplier of expectedSuppliers) {
        if (!data.suppliers[supplier]) {
          throw new Error(`Expected supplier not found: ${supplier}`);
        }
      }

      console.log(`  - Total suppliers: ${data.totalSuppliers}`);
      console.log(`  - Suppliers: ${Object.keys(data.suppliers).join(', ')}`);
    });
  }

  async testWebSocketConnection() {
    await this.test('WebSocket Connection', async () => {
      return new Promise((resolve, reject) => {
        const ws = new WebSocket(WEBSOCKET_URL);
        let connected = false;
        let welcomeReceived = false;

        ws.on('open', () => {
          console.log('  - WebSocket connection established');
        });

        ws.on('message', (data) => {
          try {
            const message = JSON.parse(data.toString());
            
            if (message.type === 'welcome') {
              welcomeReceived = true;
              connected = true;
              console.log('  - Welcome message received');
              console.log(`  - Client ID: ${message.clientId}`);
              
              // Send a ping test
              ws.send(JSON.stringify({ type: 'ping' }));
            } else if (message.type === 'pong') {
              console.log('  - Pong response received');
              ws.close();
              resolve();
            } else {
              console.log(`  - Received message: ${message.type}`);
            }
          } catch (error) {
            console.log(`  - Invalid JSON message: ${data.toString()}`);
          }
        });

        ws.on('error', (error) => {
          reject(new Error(`WebSocket error: ${error.message}`));
        });

        ws.on('close', () => {
          if (connected && welcomeReceived) {
            resolve();
          } else {
            reject(new Error('WebSocket closed before receiving welcome message'));
          }
        });

        // Timeout after 5 seconds
        setTimeout(5000).then(() => {
          if (!connected) {
            ws.close();
            reject(new Error('WebSocket connection timeout'));
          }
        });
      });
    });
  }

  async testEmergencyStop() {
    await this.test('Emergency Stop Endpoint', async () => {
      const response = await fetch(`${COORDINATION_SERVICE_URL}/emergency-stop`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          reason: 'Test emergency stop'
        })
      });
      
      if (response.status !== 200) {
        throw new Error(`Expected status 200, got ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success || !data.message) {
        throw new Error('Emergency stop did not return success response');
      }

      console.log(`  - Emergency stop message: ${data.message}`);
      console.log(`  - Reason: ${data.reason}`);
    });
  }

  async testInvalidEndpoints() {
    await this.test('Invalid Endpoint Handling', async () => {
      // Test invalid supplier ID
      const response = await fetch(`${COORDINATION_SERVICE_URL}/browsers/start`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          supplierId: 'invalid_supplier'
        })
      });

      if (response.status !== 400) {
        throw new Error(`Expected status 400 for invalid supplier, got ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.error || !data.validSuppliers) {
        throw new Error('Invalid supplier response missing expected fields');
      }

      console.log(`  - Error message: ${data.error}`);
      console.log(`  - Valid suppliers: ${data.validSuppliers.join(', ')}`);
    });
  }

  printResults() {
    const total = this.passed + this.failed;
    const passRate = ((this.passed / total) * 100).toFixed(1);

    console.log('📊 Test Results:');
    console.log(`   Total Tests: ${total}`);
    console.log(`   Passed: ${this.passed} ✅`);
    console.log(`   Failed: ${this.failed} ❌`);
    console.log(`   Pass Rate: ${passRate}%\n`);

    if (this.failed === 0) {
      console.log('🎉 All tests passed! The coordination service is working correctly.');
    } else {
      console.log('⚠️  Some tests failed. Please check the coordination service configuration.');
    }
  }
}

// Run tests if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const tester = new CoordinationServiceTester();
  tester.runAllTests().catch((error) => {
    console.error('❌ Test suite failed:', error);
    process.exit(1);
  });
}

export { CoordinationServiceTester };
