# User Agency Model Setup Guide
## Following Comet Browser's Architecture

### 🎯 What This Implements

Following the PropertyPro screenshot, this system operates as your **authorized agent** where:
- ✅ **User authentication only** - You log into supplier websites yourself
- ✅ **Zero credentials stored** - Backend NEVER stores any supplier credentials
- ✅ **Client agent model** - Browser extension runs locally on your machine
- ✅ **User IP & Sessions** - All actions appear from your device/session
- ✅ **Real-time visibility** - You see every automation step
- ✅ **Kill switch** - You can instantly stop any automation
- ✅ **Audit trails** - Complete logging for legal compliance

### 🚀 Quick Setup (5 minutes)

#### Step 1: Install Browser Extension
```bash
# Open Chrome and go to: chrome://extensions/
# Enable "Developer mode" (top right)
# Click "Load unpacked" and select: chrome-extension/
```

#### Step 2: Start Extension Server
```bash
cd extension-server
npm install
npm start
```
Server starts on `http://localhost:3001`

#### Step 3: Start Frontend
```bash
cd comet-procurement
npm run dev
```
Frontend starts on `http://localhost:5173`

#### Step 4: Test User Authentication
1. Open supplier websites in new tabs:
   - https://www.hdsupplysolutions.com
   - https://www.grainger.com
   - https://www.lowesprosupply.com
2. Log into each website with YOUR credentials
3. The extension will auto-focus to login pages when needed

### 🔧 How It Works

#### User Agency Flow:
1. **You initiate request**: "Find cheapest Prime13 14x20 air filter for quantity 10"
2. **Extension auto-focuses**: If not logged in, auto-focuses to login page
3. **You authenticate**: Enter credentials directly on supplier website
4. **AI orchestrates**: Assistant coordinates navigation within your logged-in sessions
5. **Real-time monitoring**: You see every action in real-time
6. **You control**: Kill switch available to stop anytime
7. **Audit trail**: All actions logged with your IP/session

#### What the AI Assistant Does:
- **Navigation**: "Open HD Supply", "Search for air filter"
- **Data extraction**: "Get price", "Check delivery timeline"  
- **Cart operations**: "Add to cart", "Update quantity"
- **Comparison**: Compare across all three suppliers
- **Recommendations**: Suggest best price/delivery options

#### What YOU Do:
- **Authentication**: Log into supplier websites (local credentials)
- **Control**: Monitor automation and stop if needed
- **Review**: Check extracted prices and delivery info
- **Approve**: Make final purchasing decisions

### 🔒 Security & Privacy

**What the Extension Stores:**
- ❌ Zero supplier credentials
- ❌ Zero user passwords  
- ❌ Zero authentication tokens
- ✅ Temporary session state (cleared on browser close)
- ✅ Connection status
- ✅ Kill switch settings

**What Happens to Your Data:**
- Actions appear to suppliers as coming from YOUR IP address
- Browser sessions belong to YOUR account
- No backend processing of sensitive data
- All automation happens in YOUR browser

### 📊 Testing the Demo

#### Test Query:
"Find cheapest Prime13 14x20 air filter for quantity 10"

#### Expected Results:
1. **Extension Status**: Shows "Connected" with extension
2. **Auto-focus**: Extension focuses to HD Supply login (if not logged in)
3. **Authentication**: You log in, extension continues
4. **Real-time Actions**: See live logs in AI assistant panel:
   - "Opening HD Supply..."
   - "Searching for Prime13 14x20 air filter..."
   - "Extracting prices..."
   - "Comparing with Grainger..."
   - "Comparing with Lowe's..."
5. **Price Comparison**: Structured results with your logged-in pricing
6. **Kill Switch**: Can stop automation anytime with red button

### 🛠️ Troubleshooting

#### Extension Not Connecting:
1. Check extension is loaded: `chrome://extensions/`
2. Verify server is running: `curl http://localhost:3001/health`
3. Restart extension: Disable/enable in Chrome

#### Login Issues:
1. Clear browser cookies for supplier sites
2. Manually navigate to login page first
3. Extension will detect and continue automation

#### Automation Stopped:
1. Check kill switch status (red = stopped, green = active)
2. Click kill switch to re-enable
3. Verify supplier websites are accessible

### 📝 Legal Compliance

This implementation provides:
- **User Consent**: Every action requires user initiation
- **Transparency**: All automation visible in real-time
- **Audit Trail**: Complete logging of user-initiated actions
- **User Control**: Instant stop capability
- **Data Protection**: Zero credential storage
- **IP Attribution**: Actions appear from user device

### 🎉 Benefits of This Approach

**vs. Backend Scraping:**
- ✅ **More Secure**: User controls their credentials
- ✅ **More Reliable**: No anti-bot detection
- ✅ **More Accurate**: Real-time pricing from logged-in sessions
- ✅ **Legal Compliance**: User agency model reduces liability
- ✅ **Better UX**: Seamless within user's browser

**vs. Manual Process:**
- ⚡ **Faster**: AI coordinates across multiple suppliers
- 🎯 **Better Prices**: Compares in real-time
- 📊 **Data Rich**: Extracts delivery timelines, stock status
- 🔄 **Reusable**: Saves search results for reordering
- 💰 **Cost Tracking**: Dashboard shows savings over time

---

## 🚀 Ready to Test!

The system is now ready with the correct user agency model. Follow the setup steps above and try the demo query to see the AI assistant coordinate automation across your logged-in supplier sessions!
