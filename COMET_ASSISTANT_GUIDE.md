# ProcureBot - Comet/Atlas Style Assistant

## Overview
ProcureBot is a conversational AI procurement assistant that searches multiple retail sites, displays results, and helps users add items to cart - similar to Comet or Atlas assistant.

## Architecture

### Components
1. **Frontend** (Next.js on port 3003)
   - Chat interface for natural language queries
   - Product results grid with add-to-cart
   - Shopping cart sidebar
   - Real-time WebSocket communication

2. **Backend** (FastAPI on port 8011)
   - AI conversation processing (OpenAI GPT-4)
   - Intent classification & entity extraction
   - WebSocket routing between users and agents
   - Agent task orchestration

3. **Client Agent** (Electron + Playwright)
   - Headed browser automation
   - Auto-detecting Chrome extensions
   - Multi-supplier product search
   - Cart management on retail sites

## How It Works

### 1. User Types a Query
```
User: "I need 5 LED light bulbs"
```

### 2. AI Processing
- Backend classifies intent: `PRODUCT_SEARCH`
- Extracts entities: `{item_name: "LED light bulbs", quantity: 5}`
- Generates response: "I'll search for LED light bulbs across our suppliers..."

### 3. Agent Search
- Backend sends search request to connected Electron agent
- Agent opens headed Chromium browser
- Searches Lowe's, Grainger, HD Supply simultaneously
- Extracts product data (name, price, image, rating, availability)

### 4. Results Display
- Agent sends results back to backend
- Backend forwards to user's WebSocket
- Frontend displays product grid with:
  - Product images
  - Prices and ratings
  - Supplier badges
  - Quantity selectors
  - Add to Cart buttons

### 5. Cart Management
- User clicks "Add to Cart"
- Item added to cart sidebar
- Shows quantity, price, total
- "Checkout" button to complete purchase

## Running the System

### Prerequisites
```bash
# Install dependencies
cd backend && pip install -r requirements.txt
cd ../frontend && npm install
cd ../client-agent && npm install

# Install Playwright browsers
cd client-agent && npx playwright install chromium
```

### Start Services

#### 1. Backend (Terminal 1)
```bash
cd /Users/venkubabugollapudi/Downloads/package-latest/procurebot/backend
ENVIRONMENT=development ALLOWED_ORIGINS='["http://localhost:3000","http://localhost:3003"]' python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8011
```

#### 2. Frontend (Terminal 2)
```bash
cd /Users/venkubabugollapudi/Downloads/package-latest/procurebot/frontend
npm run dev -- -p 3003
```

#### 3. Client Agent (Terminal 3)
```bash
cd /Users/venkubabugollapudi/Downloads/package-latest/procurebot/client-agent
npm run dev
```

### Access Points
- **Frontend UI**: http://localhost:3003
- **Backend API**: http://localhost:8011/docs
- **Agent Status**: Check Electron window

## Usage Flow

### 1. Login
- Open http://localhost:3003
- Enter any email
- Password: `demo123`
- Company code: any (e.g., "acme")

### 2. Search Products
Type natural language queries:
- "Find LED light bulbs"
- "I need 10 toilets"
- "Search for industrial cleaning supplies"
- "Show me safety equipment"

### 3. Browse Results
- View products from multiple suppliers
- Compare prices and ratings
- Check availability
- Adjust quantities

### 4. Add to Cart
- Click "Add to Cart" on desired products
- View cart in sidebar
- See running total
- Modify quantities

### 5. Checkout
- Click "Checkout" button
- Agent opens supplier sites
- Complete purchase manually (secure)

## Features

### Headed Browser Experience
- Always-visible Chromium browser
- See automation in real-time
- Manual intervention possible
- Extension support

### Auto-Detecting Extensions
- Scans Chrome extension directories
- Loads popular extensions:
  - Ad blockers (uBlock Origin, AdBlock Plus)
  - Password managers (LastPass, 1Password, Bitwarden)
  - Shopping helpers (Honey)
  - Crypto wallets (MetaMask)

### Multi-Supplier Search
- Lowe's Pro
- Grainger
- HD Supply
- Parallel search execution
- Unified results display

### AI-Powered Conversations
- Natural language understanding
- Intent classification
- Entity extraction
- Context-aware responses
- Proactive suggestions

### Zero-Credential Storage
- No passwords stored
- Browser session management
- User logs in manually
- Secure by design

## API Endpoints

### Backend
- `GET /` - API status
- `GET /health` - Health check
- `GET /docs` - Swagger UI
- `WS /api/v1/conversations/ws` - User WebSocket
- `WS /api/v1/agents/ws` - Agent WebSocket
- `GET /api/v1/agents` - List connected agents

### WebSocket Messages

#### User → Backend
```json
{
  "type": "user_message",
  "content": "I need LED bulbs",
  "conversation_id": "conv-123"
}
```

#### Backend → User
```json
{
  "type": "ai_response",
  "message": "I'll search for LED bulbs...",
  "intent": "search_products",
  "entities": {"item_name": "LED bulbs"}
}
```

```json
{
  "type": "search_results",
  "results": [
    {
      "name": "LED Bulb 60W",
      "price": 12.99,
      "supplier": "lowes.com",
      "image_url": "...",
      "availability": "in_stock"
    }
  ]
}
```

## Troubleshooting

### Agent Not Connecting
- Check backend is running on port 8011
- Verify `BACKEND_URL` in agent (default: ws://localhost:8011)
- Look for "Agent Connected" in agent logs

### No Search Results
- Ensure agent is connected (green status in UI)
- Check agent browser window for errors
- Verify supplier site selectors in automation code

### WebSocket Errors
- Check CORS settings in backend
- Verify `NEXT_PUBLIC_API_URL` in frontend .env.local
- Ensure ports are not blocked

### Extensions Not Loading
- Run agent with `npm run dev` to see extension logs
- Check Chrome extension directories exist
- Verify manifest.json in extension folders

## Development

### Adding New Suppliers
1. Create automation class in `client-agent/src/automation/suppliers/`
2. Implement `searchProducts()`, `placeOrder()`, `checkLogin()`
3. Register in `browser-automation.js`

### Customizing AI Responses
- Edit `backend/app/services/conversational_ai.py`
- Modify prompts and intent classification
- Add new intents in `app/models/schemas.py`

### Styling Frontend
- Uses Tailwind CSS
- Edit components in `frontend/components/`
- Modify `tailwind.config.js` for theme

## Security

### Zero-Credential Design
- No supplier passwords stored anywhere
- Browser sessions in user's local profile
- Manual login required
- All sensitive actions require confirmation

### Data Privacy
- Conversations stored in Redis (24hr TTL)
- No PII in logs
- Tenant isolation
- Encrypted local storage for agent settings

## Performance

### Optimization Tips
- Use persistent browser context (faster subsequent searches)
- Parallel supplier searches
- Cache product data
- Lazy load images
- Debounce search requests

## Roadmap

- [ ] Add more suppliers (Amazon, Home Depot, etc.)
- [ ] Implement price comparison
- [ ] Add bulk ordering
- [ ] Email notifications
- [ ] Order tracking
- [ ] Budget management
- [ ] Approval workflows
- [ ] Analytics dashboard

## Support

For issues or questions:
1. Check agent logs in Electron window
2. Check backend logs in terminal
3. Verify all services are running
4. Review this guide

## License
MIT
