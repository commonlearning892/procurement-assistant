/**
 * Client Agent README
 * 
 * ProcureBot Desktop Agent - Electron + Playwright Browser Automation
 */

# ProcureBot Client Agent

**Zero-credential desktop automation agent for supplier procurement**

## Architecture

### Core Components

1. **Electron Main Process** (`src/main.js`)
   - WebSocket connection to backend
   - System tray integration
   - Task orchestration

2. **Browser Automation** (`src/automation/browser-automation.js`)
   - Playwright-based automation
   - Multi-supplier support
   - Session management

3. **Supplier Automations**
   - `src/automation/suppliers/lowes.js` - Lowe's Pro
   - `src/automation/suppliers/grainger.js` - Grainger
   - `src/automation/suppliers/hdsupply.js` - HD Supply

4. **Security Manager** (`src/security/security-manager.js`)
   - Zero credential storage enforcement
   - User confirmation for sensitive actions
   - Security audit logging

## Security Features

### Zero Credential Storage
- **NO supplier passwords stored anywhere**
- Browser sessions managed in local persistent context
- User logs in manually once per supplier
- Sessions maintained by browser (cookies/localStorage)

### User Agency
- All browser automation is **visible** (not headless)
- User sees exactly what the agent is doing
- Sensitive actions require user confirmation
- User can intervene at any time

### Security Audit
- Continuous monitoring for credential storage violations
- All actions logged for compliance
- Device fingerprinting for agent identification (not authentication)

## Installation

```bash
npm install
```

## Dependencies

- `electron` - Desktop application framework
- `playwright` - Browser automation
- `ws` - WebSocket client for backend communication
- `uuid` - Unique identifier generation

## Running the Agent

```bash
# Development mode (with dev tools)
npm run dev

# Production mode
npm start

# Build for distribution
npm run build
```

## Configuration

Set environment variables:

```bash
# Backend WebSocket URL
BACKEND_URL=ws://localhost:8000

# Agent ID (auto-generated if not provided)
AGENT_ID=agent-custom-id
```

## How It Works

### 1. Connection
- Agent connects to backend via WebSocket
- Registers capabilities and supported suppliers
- Sends heartbeat every 30 seconds

### 2. Search Workflow
```
Backend → search_request → Agent
Agent → Opens supplier websites → Extracts product data
Agent → search_results → Backend
```

### 3. Order Workflow
```
Backend → order_request → Agent
Agent → Adds items to cart
Agent → request_user_confirmation → User
User → confirms → Agent
Agent → Prepares checkout page
Agent → order_result (ready_for_checkout) → Backend
User → Completes checkout manually
```

### 4. Session Management
- Agent checks if user is logged in to each supplier
- If not logged in, opens login page for user
- User completes authentication manually
- Browser maintains session (cookies)
- NO credentials stored by agent

## API Messages

### From Backend to Agent

**Search Request**
```json
{
  "type": "search_request",
  "data": {
    "request_id": "req-123",
    "suppliers": ["lowes.com", "grainger.com"],
    "query": "commercial toilet",
    "filters": {
      "max_price": 500,
      "min_rating": 4.0
    }
  }
}
```

**Order Request**
```json
{
  "type": "order_request",
  "data": {
    "request_id": "req-456",
    "supplier": "lowes.com",
    "items": [
      {
        "product_url": "https://...",
        "quantity": 5
      }
    ]
  }
}
```

### From Agent to Backend

**Search Results**
```json
{
  "type": "search_results",
  "request_id": "req-123",
  "results": [
    {
      "name": "Commercial Toilet",
      "price": 299.99,
      "currency": "USD",
      "supplier": "lowes.com",
      "product_url": "https://...",
      "availability": "in_stock"
    }
  ],
  "status": "completed"
}
```

**Agent Status**
```json
{
  "type": "agent_status",
  "agent_id": "agent-xyz",
  "platform": "win32",
  "version": "0.1.0",
  "capabilities": ["product_search", "order_placement"],
  "supported_suppliers": ["lowes.com", "grainger.com", "hdsupply.com"]
}
```

## Testing

```bash
# Run unit tests
npm test

# Run integration tests
npm run test:e2e
```

## Security Audit

Run security audit to verify no credentials are stored:

```bash
node -e "const {SecurityManager} = require('./src/security/security-manager'); const sm = new SecurityManager(); sm.auditStorage().then(result => console.log(result))"
```

Expected output:
```
✅ Storage audit passed - no credentials detected
```

## Troubleshooting

### Browser doesn't launch
- Ensure Playwright is installed: `npx playwright install chromium`
- Check system permissions

### WebSocket connection fails
- Verify backend is running
- Check `BACKEND_URL` environment variable
- Review network/firewall settings

### Login detection not working
- Supplier websites change frequently
- Update selectors in supplier automation files
- Report issues with specific suppliers

## Production Deployment

### Windows
```bash
npm run build:win
# Output: dist/ProcureBot-Setup.exe
```

### macOS
```bash
npm run build:mac
# Output: dist/ProcureBot.dmg
```

### Linux
```bash
npm run build:linux
# Output: dist/ProcureBot.AppImage
```

## Contributing

When adding new suppliers:

1. Create new file in `src/automation/suppliers/`
2. Implement required methods:
   - `searchProducts(page, query, filters)`
   - `placeOrder(page, items)`
   - `checkLogin(page)`
   - `navigateToLogin(page)`
3. Add to `BrowserAutomation` suppliers map
4. Test thoroughly with real supplier website

## License

MIT

---

**CRITICAL SECURITY REMINDER**: This agent NEVER stores supplier credentials. All authentication occurs locally in the user's browser session.
