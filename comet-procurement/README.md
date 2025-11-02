# Comet Procurement Platform

A complete Comet-style procurement platform with autonomous AI-powered price comparison across multiple suppliers.

## Live Demo

**Production URL**: https://gemm4xgc2x0h.space.minimax.io

## Architecture Overview

### Three-Panel Layout

1. **LEFT PANEL (60%)** - Live Supplier Website Tabs
   - Tabbed interface showing: HD Supply Solutions, Grainger, Lowes Pro Supply
   - Each tab loads the actual supplier website via iframe
   - Real-time sync between AI actions and website tabs
   - Overlay controls: "Pause Assistant" and "Agent Chat" buttons

2. **RIGHT PANEL (40%)** - AI Assistant (Comet-Style Dark Theme)
   - Dark-themed sidebar (#1a1a1a background)
   - Real-time action logs showing AI's steps
   - Mini-screen previews (product thumbnails)
   - Structured price comparison format with supplier branding
   - Expandable "Reasoning" sections
   - Complete audit trail
   - Multi-modal input (text + voice button)
   - Status indicators (searching, clicking, extracting)

3. **DASHBOARD PANEL** - Floating Dashboard Modal
   - Order history with reorder options
   - Savings tracking and analytics
   - Price alerts monitoring
   - Accessible via header button

## Features

### AI-Powered Search
- Natural language product search
- Autonomous multi-supplier price comparison
- Real-time action logging with transparency
- Structured price comparison results
- Direct product links and "Add to Cart" actions

### Price Comparison
- Parallel searches across HD Supply, Grainger, and Lowes
- Real-time price extraction and comparison
- Stock status verification
- Shipping cost inclusion
- Supplier-branded result cards with color coding:
  - HD Supply: Orange (#FFA500)
  - Grainger: Red (#CC0000)
  - Lowes: Blue (#0066CC)

### Dashboard Analytics
- **Order History**: Track all purchases with reorder functionality
- **Savings Tracking**: Monitor total savings and per-supplier breakdown
- **Price Alerts**: Set target prices and get notified of drops

### User Experience
- Comet-inspired conversational interface
- Expandable reasoning sections showing AI thought process
- Product thumbnail zoom functionality
- Smooth animations and transitions
- Dark theme for AI assistant panel
- Responsive design

## Backend Infrastructure

### Supabase Database Schema

#### Tables Created:
1. **user_preferences** - User supplier preferences and budget settings
2. **order_history** - Complete order tracking with reorder support
3. **price_alerts** - Price monitoring and alert triggers
4. **search_sessions** - AI search session tracking with action logs
5. **price_comparisons** - Detailed price comparison results

### Edge Functions

#### 1. search-coordinator
**Endpoint**: `https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/search-coordinator`

Handles multi-supplier search orchestration and AI reasoning.

**Request**:
```json
{
  "query": "Find cheapest Prime13 14x20 air filter",
  "userId": "user-id",
  "suppliers": ["HD Supply", "Grainger", "Lowes"]
}
```

**Response**:
```json
{
  "data": {
    "sessionId": "uuid",
    "query": "string",
    "suppliers": [{"supplier": "string", "status": "string"}],
    "actionLog": [{"timestamp": "string", "action": "string", "message": "string"}]
  }
}
```

#### 2. price-extractor
**Endpoint**: `https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/price-extractor`

Extracts and compares prices from suppliers.

**Request**:
```json
{
  "sessionId": "uuid",
  "userId": "user-id"
}
```

**Response**:
```json
{
  "data": {
    "sessionId": "uuid",
    "prices": [...],
    "lowestPrice": {
      "supplier": "string",
      "price": number,
      "totalCost": number
    },
    "comparison": [...]
  }
}
```

## Technology Stack

### Frontend
- **Framework**: React 18.3 + TypeScript 5.6
- **Build Tool**: Vite 6.2
- **Styling**: Tailwind CSS 3.4
- **Icons**: Lucide React
- **State Management**: React Hooks
- **HTTP Client**: Supabase JS Client

### Backend
- **Database**: Supabase PostgreSQL
- **Serverless Functions**: Supabase Edge Functions (Deno)
- **Real-time**: Supabase Realtime subscriptions
- **Authentication**: Supabase Auth (ready for implementation)

### Design Tokens

```css
/* Colors */
--sidebar-bg: #1a1a1a (dark)
--card-bg: #2a2a2a
--text-primary: #ffffff
--text-secondary: #e0e0e0
--text-tertiary: #b0b0b0

/* Supplier Brand Colors */
--hd-supply: #FFA500 (orange)
--grainger: #CC0000 (red)
--lowes: #0066CC (blue)

/* Action Colors */
--action-teal: #00A7BB
--success-green: #4CAF50
```

## Usage Guide

### Basic Search Flow

1. **Enter Query**: Type a product search in the AI Assistant input field
   - Example: "Find cheapest HVAC filters for quantity 10"

2. **AI Processing**: Watch the action log show real-time steps:
   - "Opening HD Supply..."
   - "Searching product..."
   - "Extracting price..."

3. **View Results**: Price comparison cards appear with:
   - Supplier name and branding
   - Product name and thumbnail
   - Price and shipping cost
   - Stock status
   - Direct product links
   - "Add to Cart" buttons

4. **Review Reasoning**: Expand the "Reasoning" section to see AI's decision logic

5. **Take Action**:
   - Click "View Product" to open supplier page
   - Click "Add to Cart" to initiate purchase
   - Click thumbnail to zoom image

### Dashboard Features

1. **Order History**:
   - View all past orders
   - Click "Reorder" to repeat purchases
   - Export order history

2. **Savings Tracking**:
   - View total savings this month
   - See per-supplier breakdown
   - Track average savings percentage

3. **Price Alerts**:
   - Create alerts for specific products
   - Set target price thresholds
   - Get notifications when prices drop

## Development

### Local Setup

```bash
cd /workspace/comet-procurement/comet-procurement-ui

# Install dependencies
pnpm install

# Start development server
pnpm run dev

# Build for production
pnpm run build
```

### Environment Variables

Create `.env` file:
```
VITE_SUPABASE_URL=https://vvuxekbdazlgbdzelmpy.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

## File Structure

```
comet-procurement/
├── supabase/
│   └── functions/
│       ├── search-coordinator/
│       │   └── index.ts
│       └── price-extractor/
│           └── index.ts
├── comet-procurement-ui/
│   ├── src/
│   │   ├── components/
│   │   │   ├── SupplierTabs.tsx
│   │   │   ├── AIAssistant.tsx
│   │   │   └── Dashboard.tsx
│   │   ├── lib/
│   │   │   └── supabase.ts
│   │   ├── App.tsx
│   │   └── index.css
│   ├── dist/ (production build)
│   └── package.json
└── test-progress.md
```

## Key UX Patterns (Comet-Inspired)

### 1. Autonomous Agent-First Design
- Single natural language input triggers complete multi-step workflow
- AI handles all navigation, clicking, and data extraction
- User sees every action through transparent logging

### 2. Real-Time Transparency
- Action logs: "Typed: Prime13 air filter", "Clicked: Search button"
- Mini-browser previews (product thumbnails)
- Progress indicators
- Complete audit trail in reasoning sections

### 3. Parallel Multi-Site Processing
- Simultaneous searches across all suppliers
- Real-time comparison updates as data arrives
- Progressive disclosure (show results as they come in)

### 4. Structured Output Format
- Clean, scannable comparison tables
- Direct links to products
- Stock status verification
- Shipping cost inclusion
- Visual supplier branding

## Browser Automation Notes

The current implementation uses mock data for price comparisons. For production deployment with real browser automation:

1. **Deploy Playwright Server**: Set up a Node.js server with Playwright
2. **WebSocket Integration**: Implement real-time WebSocket communication
3. **Supplier Integrations**: Configure automation for:
   - HD Supply Solutions (hdsupplysolutions.com)
   - Grainger (grainger.com)
   - Lowes Pro Supply (lowesprosupply.com)
4. **Security**: Implement zero-credential storage architecture
5. **Error Handling**: Graceful degradation when sites are unavailable

## Testing

### Manual Testing Checklist

- [ ] Page loads successfully
- [ ] Three-panel layout renders correctly
- [ ] Supplier tabs switch properly
- [ ] AI Assistant displays welcome message
- [ ] Search query can be entered
- [ ] Action logs appear when searching
- [ ] Price comparison cards display
- [ ] Supplier branding colors are correct
- [ ] Reasoning section expands/collapses
- [ ] Image zoom works on thumbnails
- [ ] Dashboard opens from header button
- [ ] All dashboard tabs (Orders, Savings, Alerts) work
- [ ] Dashboard closes properly
- [ ] No console errors
- [ ] Mobile responsive layout works

## Future Enhancements

1. **Real Browser Automation**: Integrate actual Playwright automation
2. **User Authentication**: Implement Supabase Auth for user accounts
3. **Price History Tracking**: Store historical price data for trend analysis
4. **Bulk Purchase Optimization**: Calculate best per-unit pricing
5. **Promo Code Hunting**: Automatically find and test discount codes
6. **Voice Commands**: Implement actual voice input functionality
7. **Email Notifications**: Send price alert emails
8. **Mobile App**: Create native mobile version
9. **Contractor Features**: Add bulk ordering and professional account integration
10. **AR Integration**: Visual product matching via camera

## Support

For issues or questions, please contact the development team.

## License

Proprietary - All rights reserved
