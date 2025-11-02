# Extension Server

A local server that coordinates between AI assistant and browser extension for automated web interactions across multiple suppliers (HD Supply, Grainger, Lowe's).

## Features

- **Express Server**: RESTful API on port 3001
- **WebSocket Communication**: Real-time communication with browser extensions
- **Multi-Supplier Support**: HD Supply, Grainger, Lowe's coordination
- **Command Processing**: AI assistant commands routed to browser extensions
- **Audit Logging**: Complete action logs for compliance and debugging
- **Kill Switch**: Emergency stop for all operations
- **Authentication State Tracking**: Monitor extension authentication status

## Quick Start

1. Install dependencies:
```bash
npm install
```

2. Start the server:
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## API Endpoints

### Health Check
```http
GET /api/health
```
Returns server status and connection metrics.

### Send Command
```http
POST /api/commands
Content-Type: application/json

{
  "type": "navigation",
  "supplier": "hd_supply",
  "action": "navigate",
  "data": {
    "url": "https://www.hdsupply.com"
  },
  "priority": "normal"
}
```

### Command History
```http
GET /api/commands?status=completed&supplier=hd_supply&limit=50
```

### Kill Switch
```http
POST /api/kill-switch
Content-Type: application/json

{
  "reason": "Emergency shutdown"
}
```

### Supplier Status
```http
GET /api/suppliers
```
Returns connection status for all suppliers.

### Authentication States
```http
GET /api/auth-states
```
Returns authentication state for all connected extensions.

## WebSocket Events

### Extension → Server

**Hello Message**
```javascript
{
  "type": "hello",
  "extensionInfo": {
    "id": "ext_123",
    "name": "HD Supply Extension",
    "version": "1.0.0"
  }
}
```

**Authentication**
```javascript
{
  "type": "authenticate",
  "supplier": "hd_supply",
  "credentials": { /* credentials */ },
  "permissions": ["read", "write"]
}
```

**Command Result**
```javascript
{
  "type": "command_result",
  "commandId": "cmd_123",
  "status": "completed",
  "result": { /* result data */ },
  "supplier": "hd_supply"
}
```

**Status Update**
```javascript
{
  "type": "status_update",
  "supplier": "hd_supply",
  "status": "ready",
  "details": { /* status details */ }
}
```

### Server → Extension

**Command**
```javascript
{
  "type": "command",
  "command": {
    "id": "cmd_123",
    "type": "navigation",
    "action": "navigate",
    "data": { "url": "https://example.com" }
  }
}
```

**Kill Switch**
```javascript
{
  "type": "kill_switch",
  "reason": "Emergency shutdown"
}
```

## Command Types

### Navigation
Navigate to a specific URL.
```javascript
{
  "type": "navigation",
  "data": {
    "url": "https://www.hdsupply.com",
    "waitFor": "networkidle",
    "timeout": 10000
  }
}
```

### Search
Search for products or content.
```javascript
{
  "type": "search",
  "data": {
    "query": "electrical supplies",
    "filters": { "category": "electrical" },
    "maxResults": 50
  }
}
```

### Extraction
Extract data using CSS selectors.
```javascript
{
  "type": "extraction",
  "data": {
    "selectors": [
      { "name": "title", "selector": "h1" },
      { "name": "price", "selector": ".price" }
    ],
    "extractType": "text",
    "waitFor": "networkidle"
  }
}
```

### Interaction
Perform user interactions.
```javascript
{
  "type": "interaction",
  "data": {
    "action": "click",
    "selector": ".add-to-cart",
    "value": null,
    "options": {
      "timeout": 5000,
      "waitForElement": true
    }
  }
}
```

### Authentication
Authenticate with a supplier.
```javascript
{
  "type": "authentication",
  "data": {
    "supplier": "hd_supply",
    "action": "login",
    "credentials": { /* credentials */ }
  }
}
```

## Supported Suppliers

- **HD Supply**: `hd_supply`
- **Grainger**: `grainger` 
- **Lowe's**: `lowes`
- **General**: `general` (fallback for multi-supplier operations)

## Logging

All actions are logged to:
- Console output (for important events)
- Daily log files in `logs/extension-server-YYYY-MM-DD.log`

Log entries include:
- Server start/stop events
- WebSocket connections/disconnections
- Command processing
- Authentication events
- Errors and warnings

## Error Handling

The server includes comprehensive error handling:

- **Connection Errors**: Automatic cleanup of stale connections
- **Command Errors**: Validation and error responses
- **Authentication Errors**: Clear error messages and retry logic
- **Network Errors**: Graceful degradation and retry mechanisms

## Security Considerations

- All credentials are redacted in logs
- CORS configured for local development
- No sensitive data stored in memory long-term
- WebSocket connections require authentication
- Kill switch provides emergency stop capability

## Configuration

Environment variables:
- `PORT`: Server port (default: 3001)
- `LOG_LEVEL`: Logging level (default: info)

## Development

### Project Structure
```
extension-server/
├── index.js              # Main server file
├── websocket.js          # WebSocket handling
├── commands.js           # Command processing
├── utils.js              # Utility functions
├── processors/           # Command type processors
│   ├── navigation.js
│   ├── search.js
│   ├── extraction.js
│   ├── interaction.js
│   └── authentication.js
├── logs/                 # Log files
└── package.json
```

### Adding New Command Types

1. Create a new processor in `processors/`
2. Add the processor to `commands.js`
3. Update command validation in `commands.js`
4. Add corresponding API documentation

## Troubleshooting

**No Extensions Connected**
- Check if browser extension is running
- Verify WebSocket connection on port 3001
- Check server logs for connection errors

**Commands Failing**
- Verify extension authentication
- Check command format and required fields
- Review server logs for error details

**Authentication Issues**
- Confirm supplier credentials
- Check if extension supports the supplier
- Verify authentication state via API

## License

MIT License