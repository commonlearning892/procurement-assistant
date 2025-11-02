# Comet n8n Workflow Specifications

## n8n Integration Overview

Comet Browser integrates with n8n for workflow automation and orchestration, enabling complex multi-step procurement processes.

## Workflow 1: Price Comparison Automation

### Workflow Definition (JSON)

```json
{
  "name": "Comet Price Comparison",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "resourcePath": "price-comparison",
        "responseMode": "responseNode"
      },
      "name": "Webhook - Price Request",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [240, 300],
      "webhookId": "price-comparison"
    },
    {
      "parameters": {
        "jsCode": "const productQuery = $input.first().json.query;\nconst suppliers = ['hdsupply', 'grainger', 'lowes'];\n\nconst tasks = suppliers.map(supplier => ({\n  supplier,\n  product: productQuery,\n  priority: 1\n}));\n\nreturn [{ json: { tasks, timestamp: new Date().toISOString() } }];"
      },
      "name": "Generate Search Tasks",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [460, 300]
    },
    {
      "parameters": {
        "authentication": "predefinedCredentialType",
        "nodeCredentialType": "httpHeaderAuth",
        "url": "http://localhost:3001/execute",
        "options": {
          "timeout": 60000
        }
      },
      "name": "Execute Browser Task",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4,
      "position": [680, 300]
    },
    {
      "parameters": {
        "jsCode": "const results = $input.first().json;\n\n// Aggregate prices from all suppliers\nconst priceComparison = {\n  timestamp: new Date().toISOString(),\n  lowest_price: null,\n  highest_price: null,\n  savings_opportunity: 0,\n  results: []\n};\n\n// Process each supplier result\nif (results.task && results.task.steps) {\n  results.task.steps.forEach(step => {\n    if (step.action === 'extract' && step.result && step.result.data) {\n      priceComparison.results.push({\n        supplier: step.supplier,\n        price: parseFloat(step.result.data),\n        status: 'found'\n      });\n    }\n  });\n}\n\n// Find lowest and highest prices\nconst prices = priceComparison.results.map(r => r.price);\npriceComparison.lowest_price = Math.min(...prices);\npriceComparison.highest_price = Math.max(...prices);\npriceComparison.savings_opportunity = priceComparison.highest_price - priceComparison.lowest_price;\n\nreturn [{ json: priceComparison }];"
      },
      "name": "Aggregate Results",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [900, 300]
    },
    {
      "parameters": {
        "conditions": {
          "string": [
            {
              "value1": "={{ $json.savings_opportunity }}",
              "operation": "larger",
              "value2": "10"
            }
          ]
        }
      },
      "name": "Check Savings Opportunity",
      "type": "n8n-nodes-base.if",
      "typeVersion": 2,
      "position": [1120, 300]
    },
    {
      "parameters": {
        "functionCode": "const results = $input.first().json;\n\nconst email = {\n  to: 'procurement@company.com',\n  subject: `Price Alert: $${results.savings_opportunity.toFixed(2)} Savings Available`,\n  html: `\n    <h2>Price Comparison Results</h2>\n    <p>Lowest Price: $${results.lowest_price}</p>\n    <p>Highest Price: $${results.highest_price}</p>\n    <p><strong>Potential Savings: $${results.savings_opportunity.toFixed(2)}</strong></p>\n    <h3>All Results:</h3>\n    <ul>\n      ${results.results.map(r => `<li>${r.supplier}: $${r.price} (${r.status})</li>`).join('')}\n    </ul>\n  `\n};\n\nreturn [{ json: email }];"
      },
      "name": "Create Alert Email",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [1340, 200]
    },
    {
      "parameters": {
        "fromEmail": "noreply@company.com",
        "toEmail": "={{ $json.to }}",
        "subject": "={{ $json.subject }}",
        "emailFormat": "html",
        "message": "={{ $json.html }}"
      },
      "name": "Send Alert Email",
      "type": "n8n-nodes-base.emailSend",
      "typeVersion": 2,
      "position": [1560, 200]
    },
    {
      "parameters": {
        "conditions": {
          "string": [
            {
              "value1": "={{ $json.lowest_price }}",
              "operation": "isNotEmpty"
            }
          ]
        }
      },
      "name": "Validate Results",
      "type": "n8n-nodes-base.if",
      "typeVersion": 2,
      "position": [900, 500]
    },
    {
      "parameters": {
        "url": "http://localhost:3001/kill-switch",
        "options": {
          "timeout": 5000
        }
      },
      "name": "Error: Kill Switch",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4,
      "position": [1340, 400]
    },
    {
      "parameters": {
        "respondWith": "json",
        "responseBody": "={{ $json }}",
        "options": {}
      },
      "name": "Return Results",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1780, 300]
    }
  ],
  "connections": {
    "Webhook - Price Request": {
      "main": [
        [
          {
            "node": "Generate Search Tasks",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Generate Search Tasks": {
      "main": [
        [
          {
            "node": "Execute Browser Task",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Execute Browser Task": {
      "main": [
        [
          {
            "node": "Aggregate Results",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Aggregate Results": {
      "main": [
        [
          {
            "node": "Check Savings Opportunity",
            "type": "main",
            "index": 0
          },
          {
            "node": "Validate Results",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Check Savings Opportunity": {
      "main": [
        [
          {
            "node": "Create Alert Email",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Create Alert Email": {
      "main": [
        [
          {
            "node": "Send Alert Email",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Validate Results": {
      "main": [
        [
          {
            "node": "Error: Kill Switch",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Send Alert Email": {
      "main": [
        [
          {
            "node": "Return Results",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Error: Kill Switch": {
      "main": [
        [
          {
            "node": "Return Results",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  },
  "pinData": {},
  "settings": {
    "executionOrder": "v1"
  },
  "staticData": null,
  "tags": [],
  "triggerCount": 1,
  "updatedAt": "2025-01-01T00:00:00.000Z",
  "versionId": "1"
}
```

## Workflow 2: Procurement Approval Chain

### Workflow Definition

```json
{
  "name": "Comet Procurement Approval",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "resourcePath": "procurement-request",
        "responseMode": "responseNode"
      },
      "name": "Webhook - Procurement Request",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [240, 300]
    },
    {
      "parameters": {
        "jsCode": "const request = $input.first().json;\n\n// Extract request details\nconst procurementRequest = {\n  id: `PROC-${Date.now()}`,\n  requester: request.user,\n  items: request.items,\n  totalAmount: request.items.reduce((sum, item) => sum + (item.price * item.quantity), 0),\n  urgency: request.urgency || 'normal',\n  createdAt: new Date().toISOString()\n};\n\n// Determine approval chain based on amount\nconst approvalChain = [];\nif (procurementRequest.totalAmount < 1000) {\n  approvalChain.push({ role: 'manager', limit: 1000 });\n} else if (procurementRequest.totalAmount < 10000) {\n  approvalChain.push(\n    { role: 'manager', limit: 1000 },\n    { role: 'director', limit: 10000 }\n  );\n} else {\n  approvalChain.push(\n    { role: 'manager', limit: 1000 },\n    { role: 'director', limit: 10000 },\n    { role: 'vp', limit: null }\n  );\n}\n\nprocurementRequest.approvalChain = approvalChain;\n\nreturn [{ json: procurementRequest }];"
      },
      "name": "Parse Request",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [460, 300]
    },
    {
      "parameters": {
        "conditions": {
          "number": [
            {
              "value1": "={{ $json.totalAmount }}",
              "operation": "larger",
              "value2": 5000
            }
          ]
        }
      },
      "name": "Check for Auto-Approval",
      "type": "n8n-nodes-base.if",
      "typeVersion": 2,
      "position": [680, 300]
    },
    {
      "parameters": {
        "jsCode": "const request = $input.first().json;\n\n// Search for best prices using Comet\nconst searchTasks = request.items.map(item => ({\n  product: item.name,\n  quantity: item.quantity,\n  priority: request.urgency === 'urgent' ? 1 : 3\n}));\n\nreturn [{ json: { searchTasks, requestId: request.id } }];"
      },
      "name": "Prepare Price Comparison",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [900, 200]
    },
    {
      "parameters": {
        "url": "http://localhost:3001/execute",
        "options": {
          "timeout": 120000
        }
      },
      "name": "Execute Price Search",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4,
      "position": [1120, 200]
    },
    {
      "parameters": {
        "url": "={{ $json.webhook }}",
        "authentication": "predefinedCredentialType",
        "nodeCredentialType": "httpHeaderAuth",
        "sendBody": true,
        "bodyContentType": "json",
        "jsonBody": "={{ $json }}",
        "options": {
          "timeout": 30000
        }
      },
      "name": "Send Approval Request",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4,
      "position": [1340, 300]
    },
    {
      "parameters": {
        "httpMethod": "POST",
        "resourcePath": "approval-webhook",
        "responseMode": "responseNode"
      },
      "name": "Webhook - Approval Response",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [900, 500]
    },
    {
      "parameters": {
        "conditions": {
          "string": [
            {
              "value1": "={{ $json.status }}",
              "operation": "equal",
              "value2": "approved"
            }
          ]
        }
      },
      "name": "Check Approval Status",
      "type": "n8n-nodes-base.if",
      "typeVersion": 2,
      "position": [1120, 500]
    },
    {
      "parameters": {
        "functionCode": "const approval = $input.first().json;\nconst request = approval.request;\n\nconst order = {\n  id: `ORDER-${Date.now()}`,\n  procurementId: request.id,\n  supplier: approval.recommendedSupplier,\n  items: request.items,\n  totalAmount: request.totalAmount,\n  status: 'processing',\n  createdAt: new Date().toISOString(),\n  expectedDelivery: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()\n};\n\nreturn [{ json: order }];"
      },
      "name": "Create Purchase Order",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [1340, 400]
    },
    {
      "parameters": {
        "functionCode": "const order = $input.first().json;\n\nconst email = {\n  to: 'purchasing@company.com',\n  subject: `Purchase Order Created: ${order.id}`,\n  html: `\n    <h2>New Purchase Order</h2>\n    <p><strong>Order ID:</strong> ${order.id}</p>\n    <p><strong>Supplier:</strong> ${order.supplier}</p>\n    <p><strong>Total Amount:</strong> $${order.totalAmount.toFixed(2)}</p>\n    <p><strong>Expected Delivery:</strong> ${new Date(order.expectedDelivery).toLocaleDateString()}</p>\n    <h3>Items:</h3>\n    <ul>\n      ${order.items.map(item => `<li>${item.name} (Qty: ${item.quantity}) - $${item.price}</li>`).join('')}\n    </ul>\n  `\n};\n\nreturn [{ json: email }];"
      },
      "name": "Send Order Confirmation",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [1560, 400]
    },
    {
      "parameters": {
        "respondWith": "json",
        "responseBody": "={{ $json }}",
        "options": {}
      },
      "name": "Return Order Details",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1780, 500]
    }
  ],
  "connections": {
    "Webhook - Procurement Request": {
      "main": [
        [
          {
            "node": "Parse Request",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Parse Request": {
      "main": [
        [
          {
            "node": "Check for Auto-Approval",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Check for Auto-Approval": {
      "main": [
        [
          {
            "node": "Prepare Price Comparison",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Prepare Price Comparison": {
      "main": [
        [
          {
            "node": "Execute Price Search",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Execute Price Search": {
      "main": [
        [
          {
            "node": "Send Approval Request",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Webhook - Approval Response": {
      "main": [
        [
          {
            "node": "Check Approval Status",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Check Approval Status": {
      "main": [
        [
          {
            "node": "Create Purchase Order",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Create Purchase Order": {
      "main": [
        [
          {
            "node": "Send Order Confirmation",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Send Order Confirmation": {
      "main": [
        [
          {
            "node": "Return Order Details",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

## Workflow 3: Scheduled Price Monitoring

### Workflow Definition

```json
{
  "name": "Comet Price Monitoring",
  "nodes": [
    {
      "parameters": {
      },
      "name": "Schedule Trigger",
      "type": "n8n-nodes-base.cron",
      "typeVersion": 1,
      "position": [240, 300]
    },
    {
      "parameters": {
        "jsCode": "// Load monitored products from database or config\nconst monitoredProducts = [\n  { name: 'HVAC Filter Prime13 14x20', minPrice: 15, maxPrice: 25, category: 'HVAC' },\n  { name: 'Industrial Socket 20A', minPrice: 8, maxPrice: 15, category: 'Electrical' },\n  { name: 'Safety Gloves Nitrile', minPrice: 12, maxPrice: 20, category: 'Safety' }\n];\n\nconst searchTasks = monitoredProducts.map(product => ({\n  product: product.name,\n  category: product.category,\n  minPrice: product.minPrice,\n  maxPrice: product.maxPrice,\n  priority: 2,\n  scheduleTime: new Date().toISOString()\n}));\n\nreturn [{ json: { searchTasks, timestamp: new Date().toISOString() } }];"
      },
      "name": "Load Monitored Products",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [460, 300]
    },
    {
      "parameters": {
        "url": "http://localhost:3001/execute",
        "options": {
          "timeout": 180000
        }
      },
      "name": "Execute Batch Price Check",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4,
      "position": [680, 300]
    },
    {
      "parameters": {
        "jsCode": "const results = $input.first().json;\nconst alerts = [];\n\n// Check each product against thresholds\nif (results.task && results.task.steps) {\n  results.task.steps.forEach(step => {\n    if (step.action === 'extract' && step.result && step.result.data) {\n      const price = parseFloat(step.result.data);\n      \n      // Check for price alerts\n      if (price < step.minPrice) {\n        alerts.push({\n          type: 'price_drop',\n          product: step.product,\n          currentPrice: price,\n          threshold: step.minPrice,\n          savings: step.minPrice - price,\n          supplier: step.supplier\n        });\n      } else if (price > step.maxPrice) {\n        alerts.push({\n          type: 'price_increase',\n          product: step.product,\n          currentPrice: price,\n          threshold: step.maxPrice,\n          increase: price - step.maxPrice,\n          supplier: step.supplier\n        });\n      }\n    }\n  });\n}\n\nreturn [{ json: { alerts, timestamp: new Date().toISOString() } }];"
      },
      "name": "Process Price Alerts",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [900, 300]
    },
    {
      "parameters": {
        "conditions": {
          "number": [
            {
              "value1": "={{ $json.alerts.length }}",
              "operation": "larger",
              "value2": 0
            }
          ]
        }
      },
      "name": "Check for Alerts",
      "type": "n8n-nodes-base.if",
      "typeVersion": 2,
      "position": [1120, 300]
    },
    {
      "parameters": {
        "functionCode": "const alerts = $input.first().json.alerts;\n\nconst email = {\n  to: 'procurement-alerts@company.com',\n  subject: `Price Alert: ${alerts.length} item(s) need attention`,\n  html: `\n    <h2>Price Alert Report</h2>\n    <p>Generated: ${new Date().toLocaleString()}</p>\n    <h3>Alerts:</h3>\n    <ul>\n      ${alerts.map(alert => `\n        <li>\n          <strong>${alert.type.toUpperCase()}</strong><br>\n          Product: ${alert.product}<br>\n          Supplier: ${alert.supplier}<br>\n          Current Price: $${alert.currentPrice}<br>\n          Threshold: $${alert.threshold}<br>\n          ${alert.savings ? `Savings: $${alert.savings.toFixed(2)}` : `Increase: $${alert.increase.toFixed(2)}`}\n        </li>\n      `).join('')}\n    </ul>\n    <p><a href=\"http://localhost:3000/dashboard\">View Dashboard</a></p>\n  `\n};\n\nreturn [{ json: email }];"
      },
      "name": "Create Alert Email",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [1340, 200]
    },
    {
      "parameters": {
        "fromEmail": "noreply@company.com",
        "toEmail": "={{ $json.to }}",
        "subject": "={{ $json.subject }}",
        "emailFormat": "html",
        "message": "={{ $json.html }}"
      },
      "name": "Send Alert Email",
      "type": "n8n-nodes-base.emailSend",
      "typeVersion": 2,
      "position": [1560, 200]
    },
    {
      "parameters": {
        "functionCode": "const alerts = $input.first().json.alerts;\n\n// Log alerts to database for historical tracking\nconst logEntry = {\n  timestamp: new Date().toISOString(),\n  alerts: alerts.length,\n  types: alerts.map(a => a.type),\n  processed: true\n};\n\nreturn [{ json: logEntry }];"
      },
      "name": "Log Monitoring Results",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [900, 500]
    }
  ],
  "connections": {
    "Schedule Trigger": {
      "main": [
        [
          {
            "node": "Load Monitored Products",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Load Monitored Products": {
      "main": [
        [
          {
            "node": "Execute Batch Price Check",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Execute Batch Price Check": {
      "main": [
        [
          {
            "node": "Process Price Alerts",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Process Price Alerts": {
      "main": [
        [
          {
            "node": "Check for Alerts",
            "type": "main",
            "index": 0
          },
          {
            "node": "Log Monitoring Results",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Check for Alerts": {
      "main": [
        [
          {
            "node": "Create Alert Email",
            "type": "main",
            "index": 0
          }
        ]
      ]
    },
    "Create Alert Email": {
      "main": [
        [
          {
            "node": "Send Alert Email",
            "type": "main",
            "index": 0
          }
        ]
      ]
    }
  }
}
```

## Workflow 4: Compliance Monitoring

### Workflow Definition

```json
{
  "name": "Comet Compliance Monitoring",
  "nodes": [
    {
      "parameters": {
        "httpMethod": "POST",
        "resourcePath": "compliance-check",
        "responseMode": "responseNode"
      },
      "name": "Webhook - Compliance Check",
      "type": "n8n-nodes-base.webhook",
      "typeVersion": 1,
      "position": [240, 300]
    },
    {
      "parameters": {
        "url": "http://localhost:3001/audit-log",
        "options": {
          "timeout": 30000
        }
      },
      "name": "Fetch Audit Logs",
      "type": "n8n-nodes-base.httpRequest",
      "typeVersion": 4,
      "position": [460, 300]
    },
    {
      "parameters": {
        "jsCode": "const auditLog = $input.first().json;\n\n// Analyze compliance metrics\nconst complianceReport = {\n  timestamp: new Date().toISOString(),\n  totalActions: 0,\n  policyViolations: [],\n  userInitiatedActions: 0,\n  killSwitchActivations: 0,\n  complianceScore: 100,\n  recommendations: []\n};\n\n// Process audit log entries\nif (auditLog.entries) {\n  auditLog.entries.forEach(entry => {\n    complianceReport.totalActions++;\n    \n    if (entry.eventType === 'policy_violation') {\n      complianceReport.policyViolations.push(entry);\n      complianceReport.complianceScore -= 10;\n    }\n    \n    if (entry.eventType === 'user_initiated') {\n      complianceReport.userInitiatedActions++;\n    }\n    \n    if (entry.eventType === 'kill_switch_triggered') {\n      complianceReport.killSwitchActivations++;\n    }\n  });\n}\n\n// Generate recommendations\nif (complianceReport.policyViolations.length > 0) {\n  complianceReport.recommendations.push('Review and address policy violations');\n}\n\nif (complianceReport.killSwitchActivations > 3) {\n  complianceReport.recommendations.push('High kill switch usage - consider user training');\n}\n\nreturn [{ json: complianceReport }];"
      },
      "name": "Analyze Compliance",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [680, 300]
    },
    {
      "parameters": {
        "conditions": {
          "number": [
            {
              "value1": "={{ $json.complianceScore }}",
              "operation": "smaller",
              "value2": 80
            }
          ]
        }
      },
      "name": "Check Compliance Threshold",
      "type": "n8n-nodes-base.if",
      "typeVersion": 2,
      "position": [900, 300]
    },
    {
      "parameters": {
        "functionCode": "const report = $input.first().json;\n\nconst email = {\n  to: 'compliance@company.com',\n  subject: `⚠️ Compliance Alert: Score ${report.complianceScore}`,\n  html: `\n    <h2>Compliance Alert</h2>\n    <p><strong>Compliance Score:</strong> ${report.complianceScore}/100</p>\n    <p><strong>Total Actions:</strong> ${report.totalActions}</p>\n    <p><strong>Policy Violations:</strong> ${report.policyViolations.length}</p>\n    <p><strong>Kill Switch Activations:</strong> ${report.killSwitchActivations}</p>\n    \n    ${report.recommendations.length > 0 ? `\n      <h3>Recommendations:</h3>\n      <ul>\n        ${report.recommendations.map(rec => `<li>${rec}</li>`).join('')}\n      </ul>\n    ` : ''}\n    \n    <p><a href=\"http://localhost:3000/compliance\">View Full Report</a></p>\n  `\n};\n\nreturn [{ json: email }];"
      },
      "name": "Create Compliance Alert",
      "type": "n8n-nodes-base.code",
      "typeVersion": 2,
      "position": [1120, 200]
    },
    {
      "parameters": {
        "fromEmail": "noreply@company.com",
        "toEmail": "={{ $json.to }}",
        "subject": "={{ $json.subject }}",
        "emailFormat": "html",
        "message": "={{ $json.html }}"
      },
      "name": "Send Compliance Alert",
      "type": "n8n-nodes-base.emailSend",
      "typeVersion": 2,
      "position": [1340, 200]
    },
    {
      "parameters": {
        "respondWith": "json",
        "responseBody": "={{ $json }}",
        "options": {}
      },
      "name": "Return Compliance Report",
      "type": "n8n-nodes-base.respondToWebhook",
      "typeVersion": 1,
      "position": [1120, 500]
    }
  ]
}
```

## n8n Setup Instructions

### Installation

```bash
# Install n8n
npm install n8n -g

# Start n8n
n8n start

# Access n8n interface
# http://localhost:5678
```

### Environment Configuration

```bash
export N8N_BASIC_AUTH_ACTIVE=true
export N8N_BASIC_AUTH_USER=admin
export N8N_BASIC_AUTH_PASSWORD=password

export WEBHOOK_URL=http://localhost:5678
```

### Comet Integration Setup

1. **Import Workflows**: Upload the JSON workflow definitions to n8n
2. **Configure Credentials**: Set up HTTP Basic Auth for Comet API calls
3. **Activate Workflows**: Enable the workflows you want to use
4. **Test Webhooks**: Verify webhook endpoints are accessible
5. **Monitor Execution**: Check workflow execution logs

### Webhook Endpoints

- **Price Comparison**: `POST http://localhost:5678/webhook/price-comparison`
- **Procurement Request**: `POST http://localhost:5678/webhook/procurement-request`
- **Compliance Check**: `POST http://localhost:5678/webhook/compliance-check`

### Monitoring and Maintenance

```bash
# Check workflow status
n8n workflow:list

# Execute workflow manually
n8n workflow:execute --id=<workflow-id>

# View execution history
n8n execution:list --workflow-id=<workflow-id>
```

## Benefits of n8n Integration

1. **No-Code Workflows**: Visual workflow designer for non-developers
2. **Extensive Integrations**: Connect to 400+ services and APIs
3. **Scheduled Execution**: Automated price monitoring and reporting
4. **Error Handling**: Built-in retry logic and error notifications
5. **Scalability**: Handle multiple workflows simultaneously
6. **Audit Trail**: Complete logging of all workflow executions
7. **API Integration**: Easy integration with existing systems
8. **Notifications**: Multi-channel alerting (email, Slack, etc.)

## Best Practices

1. **Workflow Design**:
   - Keep workflows focused on single responsibilities
   - Use error handling nodes for resilience
   - Implement proper timeout configurations

2. **Security**:
   - Use environment variables for credentials
   - Enable basic authentication
   - Restrict webhook access

3. **Monitoring**:
   - Set up alerts for failed executions
   - Monitor workflow performance
   - Regular compliance checks

4. **Maintenance**:
   - Version control workflow definitions
   - Regular backup of workflows
   - Update dependencies periodically
