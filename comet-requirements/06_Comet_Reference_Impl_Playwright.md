# Comet Reference Implementation - Playwright

## Browser Agent Implementation

### Main Browser Agent

```javascript
// browser-agent.js
const { chromium } = require('playwright');
const { EventEmitter } = require('events');
const auditLogger = require('./audit-logger');
const policyEngine = require('./policy-engine');

class CometBrowserAgent extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.browser = null;
    this.context = null;
    this.page = null;
    this.suppliers = new Map();
    this.killSwitch = false;
  }

  async initialize() {
    this.browser = await chromium.launch({
      headless: false, // Must be headed for user agency
      args: [
        '--disable-blink-features=AutomationControlled',
        '--disable-features=VizDisplayCompositor',
        '--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
      ]
    });

    this.context = await this.browser.newContext({
      viewport: { width: 1920, height: 1080 },
      recordHar: { path: './logs/session.har' }
    });

    this.page = await this.context.newPage();
    this.emit('initialized');
  }

  async executeTask(task) {
    try {
      this.killSwitch = false;
      const policy = await policyEngine.validateTask(task);
      
      if (!policy.approved) {
        throw new Error(`Policy violation: ${policy.reason}`);
      }

      await auditLogger.log('task_started', { taskId: task.id });
      
      for (const step of task.steps) {
        if (this.killSwitch) {
          throw new Error('Task aborted by kill switch');
        }

        const result = await this.executeStep(step);
        await auditLogger.log('step_completed', { step, result });
        
        if (result.status === 'failed') {
          throw new Error(`Step failed: ${result.error}`);
        }
      }

      await auditLogger.log('task_completed', { taskId: task.id });
      return { status: 'success', task };
      
    } catch (error) {
      await auditLogger.log('task_failed', { taskId: task.id, error });
      throw error;
    }
  }

  async executeStep(step) {
    try {
      this.emit('action', { type: step.action, message: step.description });
      
      switch (step.action) {
        case 'navigate':
          return await this.navigateTo(step);
        case 'search':
          return await this.search(step);
        case 'extract':
          return await this.extract(step);
        case 'click':
          return await this.click(step);
        case 'wait':
          return await this.wait(step);
        default:
          throw new Error(`Unknown action: ${step.action}`);
      }
    } catch (error) {
      return { status: 'failed', error: error.message };
    }
  }

  async navigateTo(step) {
    const { url, waitFor } = step;
    
    await this.page.goto(url, { waitUntil: 'networkidle' });
    
    if (waitFor) {
      await this.page.waitForSelector(waitFor);
    }

    return { status: 'success', url };
  }

  async search(step) {
    const { selector, query } = step;
    
    await this.page.fill(selector, query);
    await this.page.keyboard.press('Enter');
    await this.page.waitForLoadState('networkidle');
    
    return { status: 'success', query };
  }

  async extract(step) {
    const { selector, type } = step;
    
    let data;
    
    switch (type) {
      case 'price':
        data = await this.page.textContent(selector);
        data = data.replace(/[^0-9.]/g, '');
        break;
      case 'text':
        data = await this.page.textContent(selector);
        break;
      case 'attribute':
        data = await this.page.getAttribute(selector, step.attribute);
        break;
      default:
        data = await this.page.textContent(selector);
    }

    return { status: 'success', data };
  }

  async click(step) {
    const { selector, waitFor } = step;
    
    await this.page.click(selector);
    
    if (waitFor) {
      await this.page.waitForSelector(waitFor);
    }

    return { status: 'success' };
  }

  async wait(step) {
    const { milliseconds } = step;
    await this.page.waitForTimeout(milliseconds);
    return { status: 'success' };
  }

  triggerKillSwitch() {
    this.killSwitch = true;
    this.emit('kill_switch_activated');
  }

  async cleanup() {
    if (this.page) await this.page.close();
    if (this.context) await this.context.close();
    if (this.browser) await this.browser.close();
  }
}

module.exports = CometBrowserAgent;
```

### Policy Engine

```javascript
// policy-engine.js
const fs = require('fs').promises;

class PolicyEngine {
  constructor() {
    this.policies = null;
    this.loadPolicies();
  }

  async loadPolicies() {
    const data = await fs.readFile('./config/policies.json', 'utf8');
    this.policies = JSON.parse(data);
  }

  async validateTask(task) {
    // Check URL allowlist
    for (const step of task.steps) {
      if (step.action === 'navigate') {
        if (!this.isUrlAllowed(step.url)) {
          return { approved: false, reason: 'URL not in allowlist' };
        }
      }
    }

    // Check action permissions
    for (const step of task.steps) {
      if (!this.isActionAllowed(step.action)) {
        return { approved: false, reason: `Action not permitted: ${step.action}` };
      }
    }

    return { approved: true };
  }

  isUrlAllowed(url) {
    return this.policies.rules.url_allowlist.some(pattern => 
      this.matchesPattern(url, pattern));
  }

  isActionAllowed(action) {
    return this.policies.rules.allowed_actions.includes(action);
  }

  matchesPattern(url, pattern) {
    const regex = pattern.replace(/\*/g, '.*');
    return new RegExp(regex).test(url);
  }

  async getSupplierPolicy(supplier) {
    return this.policies.supplier_policies[supplier];
  }
}

module.exports = new PolicyEngine();
```

### Audit Logger

```javascript
// audit-logger.js
const fs = require('fs').promises;
const path = require('path');

class AuditLogger {
  constructor() {
    this.logDir = path.join(__dirname, '..', 'logs');
    this.initializeLogDir();
  }

  async initializeLogDir() {
    try {
      await fs.mkdir(this.logDir, { recursive: true });
    } catch (error) {
      console.error('Failed to create log directory:', error);
    }
  }

  async log(eventType, data) {
    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      eventType,
      data: this.sanitizeData(data)
    };

    const logFile = path.join(this.logDir, `audit-${new Date().toISOString().split('T')[0]}.json`);
    const logLine = JSON.stringify(logEntry) + '\n';
    
    try {
      await fs.appendFile(logFile, logLine);
      console.log(`[AUDIT] ${eventType}: ${JSON.stringify(logEntry.data)}`);
    } catch (error) {
      console.error('Failed to write audit log:', error);
    }
  }

  sanitizeData(data) {
    // Remove PII and sensitive data
    const sanitized = JSON.parse(JSON.stringify(data));
    
    // Remove common PII fields
    delete sanitized.password;
    delete sanitized.email;
    delete sanitized.creditCard;
    delete sanitized.phone;
    
    return sanitized;
  }

  async getComplianceReport(startDate, endDate) {
    // Implementation for compliance reporting
    return {
      totalActions: 0,
      violations: 0,
      userActions: 0,
      timestamp: new Date().toISOString()
    };
  }
}

module.exports = new AuditLogger();
```

### Orchestrator

```javascript
// orchestrator.js
const CometBrowserAgent = require('./browser-agent');
const TaskPlanner = require('./task-planner');
const auditLogger = require('./audit-logger');

class CometOrchestrator {
  constructor() {
    this.agent = new CometBrowserAgent();
    this.taskPlanner = new TaskPlanner();
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.agent.on('initialized', () => {
      console.log('Browser agent initialized');
    });

    this.agent.on('action', (action) => {
      console.log(`Action: ${action.message}`);
      this.broadcastUpdate(action);
    });

    this.agent.on('kill_switch_activated', async () => {
      console.log('Kill switch activated');
      await auditLogger.log('kill_switch_triggered', {});
      this.broadcastUpdate({ type: 'kill_switch', message: 'Task stopped by user' });
    });
  }

  async execute(userIntent) {
    try {
      const task = await this.taskPlanner.plan(userIntent);
      
      await auditLogger.log('task_planned', { taskId: task.id, intent: userIntent });
      
      this.broadcastUpdate({ type: 'task_started', message: `Starting: ${userIntent}` });
      
      const result = await this.agent.executeTask(task);
      
      this.broadcastUpdate({ type: 'task_completed', message: 'Task completed successfully' });
      
      return result;
      
    } catch (error) {
      this.broadcastUpdate({ type: 'task_failed', message: error.message });
      await auditLogger.log('orchestrator_error', { error: error.message });
      throw error;
    }
  }

  broadcastUpdate(update) {
    // Send to WebSocket clients
    if (global.io) {
      global.io.emit('update', update);
    }
  }

  triggerKillSwitch() {
    this.agent.triggerKillSwitch();
  }

  async shutdown() {
    await this.agent.cleanup();
  }
}

module.exports = CometOrchestrator;
```

### Task Planner

```javascript
// task-planner.js
const { v4: uuidv4 } = require('uuid');

class TaskPlanner {
  async plan(userIntent) {
    const intent = this.parseIntent(userIntent);
    const steps = await this.generateSteps(intent);
    
    return {
      id: uuidv4(),
      intent,
      steps,
      createdAt: new Date().toISOString()
    };
  }

  parseIntent(text) {
    const intents = {
      'search_product': /find|search|look for/gi,
      'compare_prices': /compare|price|cheapest|best price/gi,
      'check_availability': /in stock|availability/gi
    };

    for (const [type, pattern] of Object.entries(intents)) {
      if (pattern.test(text)) {
        return { type, text, parameters: this.extractParameters(text) };
      }
    }

    return { type: 'general', text, parameters: {} };
  }

  extractParameters(text) {
    const parameters = {};
    
    // Extract product name
    const productMatch = text.match(/filter|hvac|paper|socket|tool/gi);
    if (productMatch) {
      parameters.product = productMatch.join(' ');
    }

    // Extract quantity
    const quantityMatch = text.match(/quantity (\d+)|\b(\d+) units?/gi);
    if (quantityMatch) {
      parameters.quantity = parseInt(quantityMatch[0].match(/\d+/)[0]);
    }

    return parameters;
  }

  async generateSteps(intent) {
    switch (intent.type) {
      case 'search_product':
        return this.createSearchSteps(intent.parameters);
      case 'compare_prices':
        return this.createComparisonSteps(intent.parameters);
      default:
        return this.createGenericSteps(intent.parameters);
    }
  }

  createSearchSteps(params) {
    return [
      {
        action: 'navigate',
        url: 'https://www.hdsupplysolutions.com',
        description: 'Opening HD Supply Solutions'
      },
      {
        action: 'wait',
        milliseconds: 2000,
        description: 'Waiting for page load'
      },
      {
        action: 'search',
        selector: 'input[name="search"]',
        query: params.product || 'hvac filter',
        description: 'Searching for product'
      },
      {
        action: 'extract',
        selector: '.price-value',
        type: 'price',
        description: 'Extracting price'
      }
    ];
  }

  createComparisonSteps(params) {
    const steps = [];
    
    for (const supplier of ['hdsupply', 'grainger', 'lowes']) {
      steps.push(
        {
          action: 'navigate',
          url: this.getSupplierUrl(supplier),
          description: `Opening ${supplier}`
        },
        {
          action: 'search',
          selector: this.getSearchSelector(supplier),
          query: params.product,
          description: `Searching ${supplier}`
        },
        {
          action: 'extract',
          selector: this.getPriceSelector(supplier),
          type: 'price',
          description: `Getting price from ${supplier}`
        },
        {
          action: 'wait',
          milliseconds: 3000,
          description: 'Human-like delay'
        }
      );
    }

    return steps;
  }

  getSupplierUrl(supplier) {
    const urls = {
      hdsupply: 'https://www.hdsupplysolutions.com',
      grainger: 'https://www.grainger.com',
      lowes: 'https://www.lowes.com'
    };
    return urls[supplier];
  }

  getSearchSelector(supplier) {
    const selectors = {
      hdsupply: 'input[name="search"]',
      grainger: '#searchInput',
      lowes: '.search-input'
    };
    return selectors[supplier];
  }

  getPriceSelector(supplier) {
    const selectors = {
      hdsupply: '.price-value',
      grainger: '.product-price',
      lowes: '.sr-only + span'
    };
    return selectors[supplier];
  }
}

module.exports = TaskPlanner;
```

### WebSocket Server

```javascript
// websocket-server.js
const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const CometOrchestrator = require('./orchestrator');

class CometWebSocketServer {
  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.io = socketIo(this.server, {
      cors: { origin: "*", methods: ["GET", "POST"] }
    });
    
    this.orchestrator = new CometOrchestrator();
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupWebSocket();
  }

  setupMiddleware() {
    this.app.use(cors());
    this.app.use(express.json());
  }

  setupRoutes() {
    this.app.get('/health', (req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    this.app.post('/execute', async (req, res) => {
      try {
        const { intent } = req.body;
        const result = await this.orchestrator.execute(intent);
        res.json(result);
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
    });

    this.app.post('/kill-switch', (req, res) => {
      this.orchestrator.triggerKillSwitch();
      res.json({ message: 'Kill switch activated' });
    });
  }

  setupWebSocket() {
    this.io.on('connection', (socket) => {
      console.log('Client connected:', socket.id);

      socket.on('execute_task', async (intent) => {
        try {
          await this.orchestrator.execute(intent);
        } catch (error) {
          socket.emit('error', { message: error.message });
        }
      });

      socket.on('kill_switch', () => {
        this.orchestrator.triggerKillSwitch();
      });

      socket.on('disconnect', () => {
        console.log('Client disconnected:', socket.id);
      });
    });

    // Make io globally available to orchestrator
    global.io = this.io;
  }

  async start(port = 3001) {
    await this.orchestrator.agent.initialize();
    this.server.listen(port, () => {
      console.log(`Comet WebSocket server running on port ${port}`);
    });
  }

  async stop() {
    await this.orchestrator.shutdown();
    this.server.close();
  }
}

module.exports = CometWebSocketServer;
```

### Usage Example

```javascript
// index.js
const CometWebSocketServer = require('./websocket-server');

async function main() {
  const server = new CometWebSocketServer();
  
  try {
    await server.start(3001);
    console.log('Comet Browser Agent is ready');
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

main();
```

## Installation

```bash
npm install playwright express socket.io cors uuid
npx playwright install chromium
```

## Running the System

```bash
# Start the server
node index.js

# Or from websocket-server
node websocket-server.js
```

The system will:
1. Launch a headed Chromium browser
2. Start the WebSocket server on port 3001
3. Accept task execution requests
4. Provide real-time updates via WebSocket
5. Log all actions to audit trail
6. Enforce policy compliance
7. Support kill switch activation
