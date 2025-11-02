# ProcureBot UI/UX Requirements - Video Analysis

**Source:** Screen Recording 2025-10-30 at 4.09.02 PM.mov  
**Analysis Date:** 2025-10-31 05:32:00  
**Frames Analyzed:** 10 key frames

---

## 1. Overall Layout Architecture

### Split-Screen Design
- **Left Panel (60-70%):** Main e-commerce content area showing vendor websites
- **Right Panel (30-40%):** Dark-themed AI Assistant sidebar (persistent overlay)
- **Overlay Controls:** Floating buttons over main content
  - "Pause Comet Assistant" (bottom left, teal button)
  - "Agent Chat" (bottom right, for human support)

---

## 2. Assistant Sidebar - RIGHT PANEL

### Design Theme: **Dark Mode**
```css
Background: #1a1a1a (dark grey/black)
Text: #ffffff, #e0e0e0 (white/light grey)
Contrast: High contrast for readability
```

### 2.1 Sidebar Header
- **Title:** "Assistant" (centered, white text)
- **Left Icon:** Edit icon (pencil/edit symbol)
- **Right Icon:** "..." menu (three dots, more options)
- **Height:** ~60px
- **Styling:** Clean, minimal, dark background

### 2.2 Chat Conversation Area

#### User Messages
- **Display:** Plain text, no bubble/card styling
- **Font Size:** 14px regular
- **Color:** #e0e0e0 (slightly dimmed white)
- **Alignment:** Left-aligned
- **Example:** "Find the most recommended HVAC filter product, check delivery speed for a quantity of 10, and record the price and shipping speed."

#### AI Response Cards
Each AI response is a **structured card** with multiple components:

**Card Structure:**
```
┌─────────────────────────────────────┐
│ [LOGO] Website Name                 │ ← Source Header
├─────────────────────────────────────┤
│ [THUMBNAIL] Key Information         │ ← Content Body
│             • Bold highlights       │
│             • Regular text          │
│             • Product details       │
├─────────────────────────────────────┤
│ 🔍 Reasoning                        │ ← Expandable Reasoning
│ > AI thought process...             │
├─────────────────────────────────────┤
│ 🔗 Product Link ➜                   │ ← Actionable Links
└─────────────────────────────────────┘
```

**Card Styling:**
- Background: Slightly lighter than sidebar (#2a2a2a)
- Border Radius: 8px
- Padding: 16px
- Margin: 12px between cards
- Box Shadow: Subtle shadow for depth

**Source Header:**
- **Vendor Logo:** 24x24px icon (HD Supply orange, Grainger red "G", Lowe's blue)
- **Website Name:** Bold, 14px, white text
- **Examples:**
  - "hdsupplysolutions" with orange HD Supply logo
  - "Grainger Industrial Supply" with red "G" logo
  - "Lowe's Pro Supply" with blue logo

**Content Body:**
- **Product Images:** Small thumbnails (80x80px) with magnifying glass icon overlay
- **Text Formatting:**
  - **Bold text** for key details (product name, price, part numbers)
  - Regular text for descriptions and explanations
  - Font size: 14-16px
- **Information Hierarchy:**
  - Product name: Bold, larger
  - Price: Bold, highlighted
  - Details: Regular weight
- **Example Content:**
  ```
  Most recommended filter is:
  **16 X 20 X 1" MERV 1 Fiberglass Air Filter, Pkg Of 12**
  - Part # 126160
  - Price: $30.59
  - Shipping: FREE
  
  However, I notice this is for a package of 12 filters.
  The user needs information for 10 quantity.
  Let me click on this product to see more details...
  ```

**Reasoning Section:**
- **Icon:** 🔍 or "Reasoning" label
- **Styling:** 
  - Font: 13px italic
  - Color: #b0b0b0 (dimmed)
  - Expandable/collapsible
- **Purpose:** Shows AI's thought process and decision-making
- **Example:**
  ```
  Reasoning
  > MERV 8 General Purpose filters are prominently displayed.
  > Let me wait for the MERV 8 products to fully load so I can
  > click on a specific product to check its details, pricing
  > for quantity 10, and delivery speed.
  ```

**Actionable Links:**
- **Styling:** Underlined, teal color (#00A7BB)
- **Icon:** ➜ arrow or external link icon
- **Example:** "G Pleated Air Filters - Grainger Industrial Supply ➜"

**Status Indicators:**
- **Display:** Small text below user message
- **Examples:**
  - "🔄 Searching..." (animated)
  - "🖱️ Clicking..." (indicates action)
  - "✓ Task completed"
- **Color:** Teal (#00A7BB) for active, green for complete

### 2.3 Input Area (Bottom)

**Input Field:**
- **Height:** 48px
- **Background:** #3a3a3a (light grey on dark)
- **Border Radius:** 24px (rounded pill shape)
- **Placeholder:** "Add details or clarifications..."
- **Text Color:** White
- **Padding:** 12px 16px

**Action Buttons (Right of Input):**
1. **"+" Icon Button**
   - Purpose: Attach files/media
   - Size: 36x36px
   - Icon: Plus symbol
   - Color: Light grey

2. **Microphone Icon Button**
   - Purpose: Voice input
   - Size: 36x36px
   - Icon: Microphone symbol
   - Color: Light grey
   - State: Clickable, visual feedback on hover

**Layout:**
```
[  Add details or clarifications...    ] [+] [🎤]
```

### 2.4 Scrollable Conversation
- **Behavior:** Auto-scroll to latest message
- **Scroll Bar:** Thin, dark-themed scrollbar
- **Max Height:** Full viewport minus header and input area

---

## 3. Main Content Area - LEFT PANEL

### 3.1 Multi-Vendor Support
System should support seamless navigation across:
- **HD Supply Solutions**
  - Primary color: Orange (#FFA500)
  - Logo: Orange "HDSUPPLY" text
- **Grainger**
  - Primary color: Red (#CC0000)
  - Logo: Red "G" with "GRAINGER" text
- **Lowe's Pro Supply**
  - Primary color: Blue (#0066CC)
  - Logo: Lowe's blue house icon

### 3.2 E-Commerce Interface
The main content area displays full vendor websites with:
- Product listings
- Search functionality
- Category navigation
- Product detail pages
- Shopping cart integration

### 3.3 Overlay Controls

**"Pause Comet Assistant" Button:**
- **Position:** Bottom left of main content, floating
- **Styling:**
  - Background: Teal (#00A7BB)
  - Text: White, bold
  - Padding: 12px 24px
  - Border Radius: 8px
  - Box Shadow: 0 2px 8px rgba(0,0,0,0.3)
- **Functionality:** Pause/resume AI automation

**"Agent Chat" Button:**
- **Position:** Bottom right of main content
- **Purpose:** Switch to human support
- **Styling:** Similar to Pause button

---

## 4. Key User Experience Patterns

### 4.1 Proactive AI Assistance
The AI should:
- ✅ Autonomously navigate vendor websites
- ✅ Extract product information without user intervention
- ✅ Compare products across multiple vendors
- ✅ Identify discrepancies (e.g., package quantity vs. requested quantity)
- ✅ Propose next actions clearly
- ✅ Display reasoning for transparency

### 4.2 Contextual Awareness
- AI understands current vendor website context
- Adapts responses based on page content (product listings vs. detail pages)
- Recognizes when information needs clarification
- Navigates multi-step processes (search → filter → product detail)

### 4.3 Cross-Platform Comparison
```
Task Flow Example:
1. User: "Find HVAC filters, quantity 10, compare price and shipping"
2. AI navigates HD Supply → Extracts data → Displays card
3. AI navigates Grainger → Extracts data → Displays card
4. AI navigates Lowe's → Extracts data → Displays card
5. AI presents comparison summary
```

### 4.4 Transparency Through Reasoning
Every significant AI action includes:
- **What:** Action being taken ("Let me click on this product...")
- **Why:** Reasoning for the action ("I notice this is for a package of 12...")
- **How:** Method used ("Let me wait for the MERV 8 products to fully load...")

### 4.5 Multi-Modal Interaction
- **Text Input:** Primary interaction method
- **Voice Input:** Alternative for hands-free operation
- **Visual Feedback:** Status indicators, animations during processing
- **Manual Control:** Pause/resume AI, switch to human chat

---

## 5. Visual Design System

### 5.1 Color Palette

**Dark Theme (Sidebar):**
```css
--sidebar-bg: #1a1a1a;
--sidebar-card: #2a2a2a;
--text-primary: #ffffff;
--text-secondary: #e0e0e0;
--text-dimmed: #b0b0b0;
```

**Accent Colors:**
```css
--action-teal: #00A7BB;
--hd-supply-orange: #FFA500;
--grainger-red: #CC0000;
--lowes-blue: #0066CC;
--success-green: #4CAF50;
```

**Interactive States:**
```css
--hover-overlay: rgba(255, 255, 255, 0.1);
--active-overlay: rgba(255, 255, 255, 0.2);
--focus-ring: rgba(0, 167, 187, 0.5);
```

### 5.2 Typography

**Font Family:**
```css
font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 
             'Helvetica Neue', Arial, sans-serif;
```

**Font Sizes:**
- Sidebar title: 18px bold
- User message: 14px regular
- AI response heading: 16px bold
- AI response body: 14px regular
- Reasoning text: 13px italic
- Input placeholder: 14px regular

**Font Weights:**
- Regular: 400
- Semi-bold: 600
- Bold: 700

### 5.3 Spacing System
```css
--spacing-xs: 4px;
--spacing-sm: 8px;
--spacing-md: 12px;
--spacing-lg: 16px;
--spacing-xl: 24px;
--spacing-2xl: 32px;
```

### 5.4 Border Radius
```css
--radius-sm: 4px;   /* Small elements */
--radius-md: 8px;   /* Cards, buttons */
--radius-lg: 16px;  /* Large panels */
--radius-pill: 24px; /* Input fields */
```

---

## 6. Animations and Transitions

### 6.1 Message Appearance
- **New messages:** Fade in + slide up (300ms ease-out)
- **AI typing indicator:** Pulsing dots animation
- **Status changes:** Smooth color transition (200ms)

### 6.2 Interactive Elements
- **Button hover:** Scale 1.02, brightness 1.1 (150ms)
- **Card hover:** Subtle lift with shadow increase (200ms)
- **Icon interactions:** Rotation or scale effects

### 6.3 Loading States
- **Searching:** Animated spinner or pulsing icon
- **Clicking:** Brief flash or highlight
- **Processing:** Progress indicator

---

## 7. Responsive Behavior

### Desktop (Primary)
- Sidebar width: 400-500px (fixed)
- Main content: Remaining width (fluid)
- Minimum viewport: 1280px recommended

### Tablet
- Sidebar can collapse to icon bar
- Expandable on demand
- Main content takes full width when sidebar collapsed

### Mobile
- Sidebar becomes bottom sheet
- Swipe up to expand assistant
- Full-screen conversation mode available

---

## 8. Accessibility Requirements

### Keyboard Navigation
- Tab through all interactive elements
- Enter to submit messages
- Esc to close expanded reasoning sections

### Screen Reader Support
- Semantic HTML structure
- ARIA labels for icons and buttons
- Live regions for new messages

### Visual Accessibility
- High contrast mode support
- Text size adjustable
- Focus indicators clearly visible

---

## 9. Implementation Priority

### Phase 1: Core UI (CRITICAL)
1. ✅ Dark-themed sidebar layout
2. ✅ Basic chat interface (user messages + AI responses)
3. ✅ Input field with placeholder
4. ✅ Card-based AI responses

### Phase 2: Rich Content (HIGH)
5. ✅ Vendor logo integration (HD Supply, Grainger, Lowe's)
6. ✅ Product thumbnail display
7. ✅ "Reasoning" expandable sections
8. ✅ Status indicators ("Searching...", "Clicking...")

### Phase 3: Advanced Features (MEDIUM)
9. ⬜ Voice input integration
10. ⬜ Multi-vendor navigation
11. ⬜ Pause/Resume controls
12. ⬜ Agent Chat human handoff

### Phase 4: Polish (LOW)
13. ⬜ Animations and transitions
14. ⬜ Responsive design
15. ⬜ Accessibility enhancements

---

## 10. Technical Specifications

### Frontend Stack
- HTML5 + Tailwind CSS for rapid styling
- Vanilla JavaScript or React for interactivity
- WebSocket for real-time AI communication
- LocalStorage for session persistence

### Key Components
```
components/
├── AssistantSidebar.jsx
│   ├── SidebarHeader
│   ├── ConversationArea
│   │   ├── UserMessage
│   │   └── AIResponseCard
│   │       ├── VendorHeader
│   │       ├── ContentBody
│   │       ├── ReasoningSection
│   │       └── ActionableLinks
│   └── InputArea
├── MainContent.jsx
│   └── OverlayControls
└── VendorIntegration.jsx
```

### State Management
```javascript
{
  conversation: [
    {
      type: 'user',
      content: 'Find HVAC filters...',
      timestamp: '...'
    },
    {
      type: 'ai',
      vendor: 'hdsupply',
      vendorLogo: '/logos/hdsupply.png',
      content: {
        text: 'Most recommended filter...',
        productImage: '/products/filter.jpg',
        keyDetails: {
          product: '16 X 20 X 1" MERV 1...',
          price: '$30.59',
          shipping: 'FREE'
        },
        reasoning: 'MERV 8 filters are...',
        actionableLink: 'https://...'
      },
      status: 'complete', // 'searching', 'clicking', 'complete'
      timestamp: '...'
    }
  ],
  currentVendor: 'grainger',
  assistantPaused: false,
  inputMode: 'text' // 'text' or 'voice'
}
```

---

## 11. Comparison: Current vs. Required

### Current Implementation (production_ready_frontend.html)
❌ Simple light-themed chat interface  
❌ No vendor branding/logos  
❌ No reasoning sections  
❌ No multi-vendor navigation  
❌ No rich media thumbnails  
❌ Basic input field only  
❌ No overlay controls  

### Required Implementation (Video Analysis)
✅ Dark-themed sidebar with high contrast  
✅ Vendor-branded response cards  
✅ Expandable reasoning sections  
✅ Cross-vendor product comparison  
✅ Product thumbnails with zoom  
✅ Multi-modal input (text + voice)  
✅ Pause/Resume + Agent Chat controls  

---

## 12. Success Criteria

The implementation will be considered successful when:

1. ✅ **Visual Match:** UI matches video frames pixel-perfectly
2. ✅ **Functionality Match:** All interactions from video are replicated
3. ✅ **User Experience:** Seamless multi-vendor navigation and comparison
4. ✅ **Performance:** Smooth animations, fast response times
5. ✅ **Accessibility:** Keyboard navigation and screen reader support
6. ✅ **Responsiveness:** Works across desktop, tablet, mobile

---

**End of Requirements Document**
