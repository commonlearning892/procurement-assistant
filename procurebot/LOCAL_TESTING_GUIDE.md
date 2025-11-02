# 🧪 Local Testing Guide - Complete Step-by-Step

**Created:** 2025-10-30 15:41:18  
**Objective:** Test complete ProcureBot system locally before deployment  
**Estimated Time:** 30-45 minutes

---

## 🎯 **TESTING PHASES**

### **Phase 1: Backend Setup (5 minutes)**
### **Phase 2: Frontend Setup (5 minutes)**  
### **Phase 3: Client Agent Setup (5 minutes)**
### **Phase 4: Integration Testing (20 minutes)**
### **Phase 5: Performance & Security (10 minutes)**

---

## 📋 **PREREQUISITES CHECK**

**Before we start, verify you have:**

```bash
# Check Python version (need 3.9+)
python3 --version

# Check Node.js version (need 18+)
node --version

# Check if all files exist
ls -la /workspace/procurebot/
```

**Expected output:**
- Python 3.11+ 
- Node.js 18+
- Directory should contain: `backend/`, `frontend/`, `client-agent/`

---

## 🚀 **PHASE 1: BACKEND SETUP**

### **Step 1.1: Open Terminal 1 (Backend)**

```bash
# Navigate to backend directory
cd /workspace/procurebot/backend

# Check if API keys are set (CRITICAL)
echo "OPENAI_API_KEY: $OPENAI_API_KEY"
echo "CLAUDE_API_KEY: $CLAUDE_API_KEY"
```

**If keys are empty, set them now:**
```bash
export OPENAI_API_KEY="your-openai-api-key-here"
export CLAUDE_API_KEY="[your-claude-api-key]"
```

### **Step 1.2: Start Backend Server**

```bash
# Make script executable
chmod +x start_backend.sh

# Start the backend
./start_backend.sh
```

**Expected Output (look for these):**
```
✅ Environment variables configured
✅ OpenAI API Key: sk-proj-LLNkiog1Nf7A...EBAA
✅ Claude API Key: sk-ant-... 
✅ Supabase URL: https://vvuxekbdazlgbdzelmpy.supabase.co
🎯 Starting FastAPI server...
📡 API Docs: http://localhost:8000/docs
🔌 WebSocket: ws://localhost:8000/api/v1/conversations/ws
INFO:     Uvicorn running on http://0.0.0.0:8000
```

### **Step 1.3: Verify Backend is Working**

**Open a NEW terminal and test:**
```bash
# Test health endpoint
curl http://localhost:8000/health

# Expected output:
# {"status":"healthy","checks":{"api":"ok",...}}
```

**Open browser: http://localhost:8000/docs**
- You should see FastAPI Swagger documentation
- Try expanding any endpoint to see API details

---

## 🌐 **PHASE 2: FRONTEND SETUP**

### **Step 2.1: Open Terminal 2 (Frontend)**

```bash
# Navigate to frontend directory
cd /workspace/procurebot/frontend

# Install dependencies (first time only)
npm install
```

**This will install:**
- Next.js 14
- React 18  
- TypeScript
- Tailwind CSS
- Testing libraries

### **Step 2.2: Start Frontend Server**

```bash
# Start development server
npm run dev
```

**Expected Output:**
```
> procurebot-frontend@0.1.0 dev
> next dev

   ▲ Next.js 14.0.0
   - Local:        http://localhost:3000
   - Network:      http://0.0.0.0:3000

 ✓ Ready in 2.3s
 ○ Compiling / ...
 ✓ Compiled / in 1.8s
```

### **Step 2.3: Verify Frontend is Working**

**Open browser: http://localhost:3000**
- You should see the ProcureBot login screen
- **This proves:** Frontend is working, authentication is enabled

---

## 🖥️ **PHASE 3: CLIENT AGENT SETUP**

### **Step 3.1: Open Terminal 3 (Client Agent)**

```bash
# Navigate to client agent directory
cd /workspace/procurebot/client-agent

# Install dependencies (first time only)
npm install
```

**This will install:**
- Electron
- Playwright
- Browser automation libraries

### **Step 3.2: Install Playwright Browsers**

```bash
# Install Chromium browser for automation
npx playwright install chromium
```

**Expected Output:**
```
Downloading Chromium 119.0.6045.9
✓ Chromium downloaded to ~/.cache/ms-playwright
```

### **Step 3.3: Start Client Agent**

```bash
# Start the Electron client agent
npm start
```

**Expected Output:**
```
> procurebot-client-agent@1.0.0 start
> electron .

🖥️  ProcureBot Client Agent Started
📡 Connecting to backend: ws://localhost:8000/api/v1/agents/ws
🔐 Security Manager: Active
✅ Zero Credential Storage: Enforced
🌐 Playwright browsers ready
✅ Connected to backend WebSocket
⏳ Waiting for tasks...
```

**You should see:**
- Electron window opens
- System tray icon appears  
- Status shows "Connected"

---

## 🧪 **PHASE 4: INTEGRATION TESTING**

### **Test 4.1: Authentication Flow**

**On frontend (http://localhost:3000):**

1. **Login Screen should appear**
2. **Enter any email** (e.g., `test@example.com`)
3. **Enter password:** `demo123`
4. **Enter company code:** `acme` (or any string)
5. **Click "Sign in"**

**Expected Result:**
- Should redirect to main chat interface
- Header should show your email and tenant ID
- No "Demo Mode" label

### **Test 4.2: WebSocket Connection**

**Look at the sidebar in chat interface:**
- Should show green dots next to "Lowe's Pro", "Grainger", "HD Supply"
- Should show "✅ Connected" for WebSocket status
- If red dots appear, backend connection failed

### **Test 4.3: AI Conversation**

**In the chat interface, type:**
```
I need 5 commercial toilets for Building A
```

**Expected AI Response (within 2-3 seconds):**
```
I understand you need 5 commercial toilets for Building A. 
Let me help you find the best options across our suppliers.

I'll search:
- Lowe's Pro
- Grainger  
- HD Supply

Would you like me to start the search?
```

**If AI responds:** ✅ Backend + AI integration working!
**If no response:** Check backend logs for errors

### **Test 4.4: Supplier Search**

**Continue conversation by typing:**
```
Yes, please search now
```

**Expected Behavior:**
1. **Frontend shows:** "Searching..." status
2. **Client agent should:** Open browser tabs automatically  
3. **Results should appear** in chat within 30 seconds

**Expected Results Format:**
```
🔍 Search Results for "commercial toilets":

Lowe's Pro (5 results):
- American Standard Cadet 3 - $234.99
- Kohler Highline Classic - $289.00
- TOTO Drake II - $312.50

Grainger (4 results):
- Sloan Flushmate Pressure - $299.99
- Zurn Z5572 ADA Compliant - $345.00

HD Supply (3 results):
- Gerber Ultra Flush - $199.99
- Mansfield Pro-Fit 3 - $224.95
```

### **Test 4.5: Multi-Tenant Isolation**

**In a different browser/incognito window:**
1. **Login with different company code** (e.g., `xyz123`)
2. **Make same request:** "I need industrial HVAC filters"  
3. **Verify:** You don't see the previous company's data
4. **Verify:** Each session is isolated

### **Test 4.6: Error Recovery**

**Test WebSocket reconnection:**
1. **Stop backend** (CTRL+C in Terminal 1)
2. **Frontend should show:** "Disconnected - Reconnecting..."  
3. **Restart backend:** `./start_backend.sh`
4. **Frontend should reconnect** automatically within 5 seconds
5. **Continue conversation** - data should be preserved

---

## 📊 **PHASE 5: PERFORMANCE & SECURITY**

### **Test 5.1: Load Testing**

**Generate multiple requests:**
```bash
# In Terminal 4, test API directly
for i in {1..10}; do
  curl -X POST http://localhost:8000/health &
done
wait
```

**Expected:** All requests should complete quickly (< 1 second each)

### **Test 5.2: Database Security**

**Verify zero credential storage:**
```bash
# Connect to Supabase and check
psql "postgresql://postgres:[password]@db.vvuxekbdazlgbdzelmpy.supabase.co:5432/postgres"

# Run these queries:
SELECT * FROM client_agents WHERE supplier_credentials IS NOT NULL;
# Should return 0 rows

SELECT * FROM agent_sessions WHERE session_data LIKE '%password%';
# Should return 0 rows
```

### **Test 5.3: Session Management**

**Test session persistence:**
1. **Login successfully**
2. **Refresh browser** - should stay logged in
3. **Close browser and reopen** - should stay logged in
4. **Click "Sign Out"** - should redirect to login

---

## 🐛 **TROUBLESHOOTING**

### **Issue: Backend won't start**
**Error:** `OPENAI_API_KEY is not set`
**Solution:** 
```bash
export OPENAI_API_KEY="your-key"
export CLAUDE_API_KEY="your-key"
```

### **Issue: Frontend can't connect to backend**
**Check:**
- Backend running on http://localhost:8000?
- No CORS errors in browser console?
- WebSocket endpoint accessible?

### **Issue: Client agent browser automation fails**
**Solution:**
```bash
cd /workspace/procurebot/client-agent
npx playwright install chromium --force
```

### **Issue: AI not responding**
**Check:**
- OpenAI/Claude API keys valid?
- Backend logs show API calls?
- Supabase database accessible?

---

## ✅ **SUCCESS CRITERIA**

**Your local testing is successful when:**

- [ ] Backend starts without errors
- [ ] Frontend login screen loads
- [ ] Authentication works (demo credentials)
- [ ] WebSocket connection established  
- [ ] AI responds to messages
- [ ] Supplier search completes
- [ ] Multi-tenant isolation verified
- [ ] Error recovery works
- [ ] Database security validated

---

## 🎯 **AFTER LOCAL TESTING**

**Once all tests pass:**

1. **✅ Ready for Railway deployment** - All components working locally
2. **✅ Confidence in production** - System tested end-to-end
3. **✅ Debugging capability** - You can troubleshoot issues locally
4. **✅ Feature validation** - All AI and integration features work

**If any tests fail, we debug locally before deployment.**

---

## 📞 **READY TO START?**

**I'll guide you through each phase step-by-step.**

**Say "start local testing" and I'll help you through Phase 1: Backend Setup**
