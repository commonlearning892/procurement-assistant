# 🚀 Quick Reference Card - Extension Server Setup

## The Problem
```
❌ Browser Extension shows: "Connection error"
❌ Status: Disconnected
❌ WebSocket: ws://localhost:3001
```

## The Solution (5 Steps)

### 1️⃣ Download & Extract
```bash
# Download extension-server-package.tar.gz from workspace
tar -xzf extension-server-package.tar.gz
cd extension-server
```

### 2️⃣ Install Dependencies
```bash
npm install
```

### 3️⃣ Start Server
```bash
npm start
```

**Expected Output:**
```
✅ Extension Server running on port 3001
✅ WebSocket server ready on ws://localhost:3001/ws
✅ Health check: http://localhost:3001/api/health
```

### 4️⃣ Verify Server
```bash
curl http://localhost:3001/api/health
```

**Expected Response:**
```json
{"status": "healthy", "connections": 0}
```

### 5️⃣ Test Extension
1. Refresh Chrome browser
2. Click extension icon
3. Status should show: **✅ Connected**

---

## Common Issues & Fixes

### Port 3001 Already in Use
```bash
lsof -i :3001          # Find process
kill -9 <PID>          # Kill process
npm start              # Restart server
```

### Extension Still Disconnected
1. Click extension icon → "Reconnect"
2. Reload extension at `chrome://extensions/`
3. Check server is running: `curl localhost:3001/api/health`

### Server Won't Start
```bash
rm -rf node_modules package-lock.json
npm install
npm start
```

---

## Keep Server Running (Background)

### Using PM2 (Recommended)
```bash
npm install -g pm2
pm2 start index.js --name extension-server
pm2 logs extension-server
```

### Using nohup
```bash
nohup npm start > server.log 2>&1 &
tail -f server.log
```

---

## Quick Test Commands

```bash
# Health check
curl http://localhost:3001/api/health

# View connections
curl http://localhost:3001/api/suppliers

# View command history
curl http://localhost:3001/api/commands

# Stop server (if not using PM2)
ps aux | grep node | grep extension-server
kill -9 <PID>
```

---

## Files Location

📦 **Package**: `/workspace/extension-server-package.tar.gz` (1.4 MB)  
📄 **Full Guide**: `/workspace/EXTENSION_SERVER_SETUP_GUIDE.md`  
📄 **PDF Guide**: `/workspace/Extension_Server_Setup_Guide.pdf`  
🚀 **Quick Start Script**: `/workspace/extension-server/start-server.sh`

---

## Architecture

```
Chrome Extension
      ↓ WebSocket
Extension Server (localhost:3001)
      ↓ HTTP/REST
Comet Platform (https://9zsvrpkc08bl.space.minimax.io)
      ↓
Supabase + Suppliers
```

---

## Success Checklist

- [ ] Server starts without errors
- [ ] Health endpoint returns `{"status": "healthy"}`
- [ ] Extension shows "Connected" (green)
- [ ] WebSocket connects to `ws://localhost:3001/ws`
- [ ] Automation dashboard shows "Ready"

---

## Need Help?

1. Check logs: `tail -f logs/extension-server-*.log`
2. Verify Node.js: `node --version` (needs v16+)
3. Check firewall settings for port 3001
4. Ensure no other process uses port 3001

---

**🎯 Bottom Line**: Run the server locally on your machine so the browser extension can connect to it via WebSocket on port 3001.
