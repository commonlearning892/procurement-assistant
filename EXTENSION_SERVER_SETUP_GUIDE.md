# Extension Server Setup Guide

## Problem
Browser extension shows "Connection error" and "Status: Disconnected" because the WebSocket server is not running.

## Solution
Run the extension server locally on your machine to enable communication between the browser extension and the Comet Procurement platform.

---

## Prerequisites
- Node.js v16 or higher installed
- npm (comes with Node.js)
- Chrome browser with the Comet extension installed

---

## Setup Instructions

### Step 1: Download the Extension Server

Download the extension server package:
- **File**: `/workspace/extension-server-package.tar.gz` (1.4 MB)
- **Alternative**: Download the extension-server folder from the workspace

### Step 2: Extract and Navigate

```bash
# Extract the package
tar -xzf extension-server-package.tar.gz

# Navigate to the directory
cd extension-server
```

### Step 3: Install Dependencies

```bash
npm install
```

This will install:
- express (web server)
- ws (WebSocket library)
- cors (cross-origin support)
- axios (HTTP client)

### Step 4: Start the Server

```bash
npm start
```

**Expected Output:**
```
[Utils] Logger initialized: logs/extension-server-2025-11-01.log
Extension Server running on port 3001
WebSocket server ready on ws://localhost:3001/ws
Health check: http://localhost:3001/api/health
```

### Step 5: Verify Server is Running

Open a new terminal and run:
```bash
curl http://localhost:3001/api/health
```

**Expected Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-11-01T12:47:53.503Z",
  "connections": 0,
  "activeCommands": 0
}
```

### Step 6: Test the Extension

1. Open Chrome browser
2. Navigate to: https://9zsvrpkc08bl.space.minimax.io
3. Click the Comet extension icon
4. You should now see:
   - ✅ Status: **Connected**
   - ✅ WebSocket: ws://localhost:3001
   - ✅ Green indicator

---

## Troubleshooting

### Issue: "Port 3001 already in use"

**Solution:**
```bash
# Find the process using port 3001
lsof -i :3001

# Kill the process (replace PID with actual process ID)
kill -9 PID

# Or use a different port
PORT=3002 npm start
```

Then update the extension settings to use the new port.

### Issue: "Cannot find module 'express'"

**Solution:**
```bash
# Delete node_modules and reinstall
rm -rf node_modules package-lock.json
npm install
```

### Issue: Extension still shows "Disconnected"

**Solutions:**
1. **Refresh the extension**: Click the extension icon → Click "Reconnect"
2. **Reload the extension**: Go to `chrome://extensions/` → Click reload on the Comet extension
3. **Check server logs**: Look for connection attempts in the terminal
4. **Verify WebSocket URL**: Extension should connect to `ws://localhost:3001/ws`

### Issue: "ECONNREFUSED" error

**Possible causes:**
1. Server is not running → Start it with `npm start`
2. Wrong port → Check server output for correct port
3. Firewall blocking → Allow port 3001 in your firewall
4. Wrong WebSocket URL in extension → Should be `ws://localhost:3001/ws`

---

## Running in Background

### Option 1: Using PM2 (Recommended for production)

```bash
# Install PM2 globally
npm install -g pm2

# Start the server
pm2 start index.js --name extension-server

# View status
pm2 status

# View logs
pm2 logs extension-server

# Stop the server
pm2 stop extension-server

# Restart the server
pm2 restart extension-server
```

### Option 2: Using nohup

```bash
nohup npm start > server.log 2>&1 &

# View logs
tail -f server.log

# Stop the server
ps aux | grep node
kill -9 PID
```

### Option 3: Using screen/tmux

```bash
# Using screen
screen -S extension-server
npm start
# Press Ctrl+A then D to detach

# Reattach later
screen -r extension-server

# Or using tmux
tmux new -s extension-server
npm start
# Press Ctrl+B then D to detach

# Reattach later
tmux attach -t extension-server
```

---

## API Endpoints

### Health Check
```bash
GET http://localhost:3001/api/health
```

### Send Command to Extension
```bash
POST http://localhost:3001/api/commands
Content-Type: application/json

{
  "type": "navigation",
  "supplier": "hd_supply",
  "action": "navigate",
  "data": {
    "url": "https://www.hdsupply.com"
  }
}
```

### View Command History
```bash
GET http://localhost:3001/api/commands?status=completed
```

### Check Extension Connections
```bash
GET http://localhost:3001/api/suppliers
```

### Emergency Stop (Kill Switch)
```bash
POST http://localhost:3001/api/kill-switch
Content-Type: application/json

{
  "reason": "Emergency shutdown"
}
```

---

## Server Configuration

### Environment Variables

Create a `.env` file in the extension-server directory:

```env
# Server Port
PORT=3001

# Logging Level (debug, info, warn, error)
LOG_LEVEL=info

# CORS Origins (comma-separated)
CORS_ORIGINS=http://localhost:3000,https://9zsvrpkc08bl.space.minimax.io
```

### Custom Port

To run on a different port:

```bash
PORT=3002 npm start
```

Then update the extension WebSocket URL to `ws://localhost:3002/ws`.

---

## Log Files

Logs are stored in the `logs/` directory:
- Format: `extension-server-YYYY-MM-DD.log`
- Daily rotation
- Includes all server events, WebSocket connections, and command processing

View recent logs:
```bash
tail -f logs/extension-server-$(date +%Y-%m-%d).log
```

---

## Security Notes

1. **Local Development Only**: This server is designed for local development
2. **No Authentication**: WebSocket connections require extension handshake
3. **Credential Handling**: All credentials are redacted in logs
4. **CORS Protection**: Configured for specific origins
5. **Kill Switch**: Emergency stop capability included

---

## Architecture Overview

```
Browser Extension (Chrome)
        ↓ WebSocket (ws://localhost:3001/ws)
Extension Server (Node.js)
        ↓ HTTP/REST API
Comet Procurement Platform (https://9zsvrpkc08bl.space.minimax.io)
        ↓
Supabase Backend (Database, Auth, Edge Functions)
        ↓
Supplier Websites (HD Supply, Grainger, Lowe's)
```

---

## Development Mode

For development with auto-reload:

```bash
npm run dev
```

This uses nodemon to automatically restart the server when files change.

---

## Success Indicators

✅ Server starts without errors  
✅ Health check returns `{"status": "healthy"}`  
✅ WebSocket server shows "ready"  
✅ Extension shows "Connected" status  
✅ Extension icon shows green indicator  
✅ Automation dashboard shows "Ready"  

---

## Next Steps

1. ✅ Start the extension server
2. ✅ Verify the connection
3. 🎯 Test automation by starting a procurement task
4. 🎯 Monitor real-time updates in the dashboard
5. 🎯 Review action logs and command history

---

## Support

If you encounter issues:

1. Check the server logs in `logs/`
2. Verify the health endpoint is responding
3. Ensure no firewall is blocking port 3001
4. Confirm Node.js version is v16 or higher
5. Try restarting both the server and browser

---

## Summary

The extension server is a critical component that:
- Provides WebSocket communication for real-time updates
- Coordinates commands between the AI assistant and browser extension
- Handles authentication and security
- Logs all actions for compliance and debugging
- Enables the Comet-style automation experience

Once running, the extension will show "Connected" and you can start using the procurement automation features.
