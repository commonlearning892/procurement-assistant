# Playwright Coordination Service

A comprehensive coordination service that bridges Playwright browser automation with the frontend interface and browser extension. This service manages browser instances, monitors navigation, injects automation scripts, and provides real-time communication via WebSocket.

## Features

- 🚀 **Browser Management**: Start and manage Playwright browsers in headed mode
- 📊 **Real-time Monitoring**: Track user navigation and automation events
- 🔗 **WebSocket Communication**: Real-time updates to frontend interface
- 🛡️ **Kill Switch**: Emergency stop functionality for all automation
- 🔍 **Supplier Detection**: Automatically detect and handle supplier login pages
- 📝 **Automation Scripts**: Inject supplier-specific automation scripts
- 📋 **Comprehensive Logging**: Detailed logging with file rotation

## Architecture

```
┌─────────────────┐    WebSocket    ┌─────────────────┐
│   Frontend UI   │ ←────────────→ │   Coordination │
│   (React/Vue)   │                 │    Service     │
└─────────────────┘                 └─────────────────┘
                                             │
                                             ▼
                                ┌─────────────────┐
                                │   Playwright    │
                                │  Browser Mgmt   │
                                └─────────────────┘
                                             │
                                             ▼
                                ┌─────────────────┐
                                │  Browser Tabs   │
                                │  (Real Browsers)│
                                └─────────────────┘
```

## Installation

1. Navigate to the coordination service directory:
```bash
cd /workspace/comet-procurement/coordination-service
```

2. Install dependencies:
```bash
npm install
```

3. Copy environment configuration:
```bash
cp .env.example .env
```

4. Install Playwright browsers:
```bash
npx playwright install chromium
```

## Usage

### Starting the Service

```bash
# Start in production mode
npm start

# Start in development mode with auto-restart
npm run dev
```

### API Endpoints

#### Health Check
```http
GET /health
```

#### Service Status
```http
GET /status
```

#### Start Browser for Supplier
```http
POST /browsers/start
Content-Type: application/json

{
  "supplierId": "grainger"
}
```

#### Get Active Sessions
```http
GET /browsers/sessions
```

#### Close Browser
```http
DELETE /browsers/{browserId}
```

#### Emergency Stop
```http
POST /emergency-stop
Content-Type: application/json

{
  "reason": "Emergency situation"
}
```

### WebSocket Events

#### Client to Service

**Start Automation**
```json
{
  "type": "start_automation",
  "supplierId": "grainger"
}
```

**Kill Switch**
```json
{
  "type": "kill_switch",
  "reason": "Manual stop"
}
```

**Get Status**
```json
{
  "type": "get_status"
}
```

#### Service to Client

**Automation Log**
```json
{
  "type": "automation_log",
  "supplierId": "grainger",
  "action": "login_page_reached",
  "data": {
    "url": "https://www.grainger.com/customer/login",
    "browserId": "grainger_1234567890"
  },
  "timestamp": "2025-10-31T20:37:12.000Z"
}
```

**Browser Status**
```json
{
  "type": "browser_status",
  "browserId": "grainger_1234567890",
  "status": "started",
  "data": {
    "supplierId": "grainger",
    "url": "https://www.grainger.com",
    "title": "Grainger Industrial Supply"
  },
  "timestamp": "2025-10-31T20:37:12.000Z"
}
```

**Error Notification**
```json
{
  "type": "error",
  "error": "Navigation timeout",
  "context": {
    "supplierId": "grainger",
    "action": "navigate"
  },
  "timestamp": "2025-10-31T20:37:12.000Z"
}
```

**Kill Switch Notification**
```json
{
  "type": "kill_switch_notification",
  "action": "activated",
  "reason": "Manual kill switch triggered",
  "timestamp": "2025-10-31T20:37:12.000Z"
}
```

## Configuration

### Supplier Configuration

Modify `/config/suppliers.js` to add or configure suppliers:

```javascript
export const supplierConfig = {
  suppliers: {
    "newsupplier": {
      name: "New Supplier",
      baseUrl: "https://www.newsupplier.com",
      loginUrl: "https://www.newsupplier.com/login",
      loginPagePattern: /.*newsupplier\.com.*login.*/i,
      navigationPatterns: [
        /.*newsupplier\.com.*/i,
      ],
      selectors: {
        email: 'input[name="email"]',
        password: 'input[name="password"]',
        loginButton: 'button[type="submit"]'
      },
      automationConfig: {
        injectionScript: "newsupplier-automation.js",
        triggerDelay: 2000
      }
    }
  }
};
```

### Browser Configuration

Configure browser behavior in `/config/suppliers.js`:

```javascript
automation: {
  browserConfig: {
    headless: false,        // Headed mode as requested
    devtools: false,
    slowMo: 0,
    timeout: 30000,
    viewport: { 
      width: 1920, 
      height: 1080 
    }
  }
}
```

## Automation Scripts

### Creating Supplier-Specific Scripts

Create automation scripts in `/scripts/` directory:

```javascript
// scripts/newsupplier-automation.js
(function() {
    'use strict';
    
    console.log('[New Supplier Automation] Script injected');
    
    function sendMessageToCoordinator(action, data = {}) {
        window.parent.postMessage({
            type: 'playwright_automation',
            action: action,
            supplier: 'newsupplier',
            data: data,
            timestamp: Date.now()
        }, '*');
    }
    
    // Initialize automation logic
    async function init() {
        sendMessageToCoordinator('script_initialized', {
            url: window.location.href
        });
        
        // Add your automation logic here
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
```

## Kill Switch

The kill switch provides emergency stopping capabilities:

### Via API
```bash
curl -X POST http://localhost:3001/emergency-stop \
  -H "Content-Type: application/json" \
  -d '{"reason": "Emergency situation"}'
```

### Via WebSocket
```json
{
  "type": "kill_switch",
  "reason": "Manual stop"
}
```

### Programmatic
```javascript
await coordinator.emergencyStop('Security incident');
```

## Monitoring and Logging

### Log Files

- **Combined logs**: `/logs/combined.log`
- **Error logs**: `/logs/error.log`

### Log Levels

- `error`: Error messages
- `warn`: Warning messages  
- `info`: Information messages
- `http`: HTTP request logs
- `verbose`: Verbose debug information
- `debug`: Debug information
- `silly`: Very detailed debug information

### Structured Logging

The service provides structured logging with categories:

```javascript
logHelper.automationEvent('starting_browser', { supplierId, browserId });
logHelper.browserAction('navigation', page, { url, browserId });
logHelper.websocketMessage('connection', `Client connected`);
logHelper.killSwitch('activated', 'Emergency stop');
```

## Security Considerations

1. **Kill Switch**: Always accessible for emergency stopping
2. **CORS**: Configure appropriate origins in production
3. **Authentication**: Add authentication middleware for production use
4. **Rate Limiting**: Implement rate limiting for API endpoints
5. **Input Validation**: Validate all inputs and configuration

## Production Deployment

1. Set appropriate environment variables
2. Configure CORS origins
3. Set up proper logging and monitoring
4. Install Playwright browsers in the container/image
5. Configure proper timeout and resource limits

## Troubleshooting

### Browser Launch Issues
```bash
# Check Playwright installation
npx playwright install --dry-run

# Check browser dependencies
npx playwright install-deps chromium
```

### Port Conflicts
```bash
# Check what's using the ports
netstat -tulpn | grep :3001
netstat -tulpn | grep :8080
```

### Permission Issues
```bash
# Ensure proper permissions on log directory
chmod 755 logs/
```

## License

ISC
