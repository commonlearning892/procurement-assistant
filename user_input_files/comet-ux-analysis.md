# Comet Browser UX Analysis: Autonomous Price Comparison for Home Improvement

## Executive Summary

Comet Browser by Perplexity represents a paradigm shift in how property owners can find the lowest prices for home improvement materials. Through agentic AI capabilities, natural language processing, and multi-tab context awareness, Comet eliminates manual price hunting by autonomously navigating multiple retailer websites, comparing products, and presenting the lowest-cost options with full transparency and real-time visual feedback.

---

## 1. Core UX Philosophy

### Autonomous Agent-First Design
Comet is built from the ground up as an **agentic AI browser**, not merely a traditional browser with AI features bolted on. This fundamental difference manifests in:

- **Natural Language Task Initiation**: Users describe their goal in conversational English rather than clicking through multiple interfaces
- **Multi-Step Task Execution**: Single prompts trigger complex, multi-site workflows without further user intervention
- **Real-Time Progress Visualization**: Users see every action the AI takes, building trust through transparency
- **Interruptible & Clarification-Ready**: The AI can pause mid-task to ask for user input when decisions require human judgment

### Zero-Friction Starting Point
Unlike traditional price comparison requiring multiple browser tabs and manual searches, Comet offers:

- **Single Input Field**: Address bar doubles as natural language interface
- **Context-Aware Sidebar**: Persistent AI assistant accessible via Command+J (Mac) or Ctrl+J (Windows)
- **Voice Input Support**: Verbal commands enable hands-free operation during physical projects

---

## 2. Conversation Flow Architecture

### Phase 1: Task Understanding & Decomposition

**User Input Example:**
> "I need to find the cheapest Prime13 14-inch x 20-inch air filter across Home Depot, Lowe's, and Amazon"

**AI Processing Steps:**
1. **Intent Parsing**: Identifies this as a price comparison task
2. **Entity Extraction**: 
   - Product: Prime13 14-in x 20-in air filter
   - Target Sites: Home Depot, Lowe's, Amazon
   - Objective: Find lowest price
3. **Strategy Formulation**: Creates execution plan visible to user

**Conversation Pattern:**
```
User: [Natural language request]
↓
Comet: "I'll search for [product] on [sites] and compare prices for you."
↓
[Visual Task Breakdown Display]
```

### Phase 2: Parallel Multi-Site Navigation

**Autonomous Actions Visible to User:**

**Step 1: Site Navigation**
- Opens each retailer website in separate background processes
- Displays miniature screen previews in chat interface
- Status updates: "Opening Home Depot..." "Accessing Lowe's catalog..."

**Step 2: Product Search Execution**
- Types product name into each site's search bar
- Handles site-specific search variations automatically
- Manages popups, cookie consent, and regional settings

**Step 3: Results Filtering**
- Identifies correct product matches
- Filters out unrelated items
- Verifies specifications match user requirements

**Conversation Pattern:**
```
Comet: "Searching Home Depot..." [Mini-screen preview]
       "Finding product on Lowe's..." [Mini-screen preview]
       "Checking Amazon inventory..." [Mini-screen preview]
↓
Comet: "Found matching products on all sites. Comparing prices now..."
```

### Phase 3: Data Extraction & Comparison

**Real-Time Reasoning Display:**

The chat interface shows the AI's logical process:

```
[Reasoning]
Home Depot: Prime13 14x20 Air Filter - $18.97 (In Stock)
Lowe's: Prime13 14x20 Air Filter - $19.48 (In Stock)  
Amazon: Prime13 14x20 MERV 13 Filter - $21.99 (Prime shipping)

Lowest price: Home Depot at $18.97
Savings vs highest: $3.02 (14% less than Amazon)
```

**Transparency Features:**
- **Direct Links**: Each price includes clickable link to product page
- **Stock Status**: Real-time availability information
- **Shipping Details**: Factors in delivery costs when relevant
- **Specification Verification**: Confirms exact match to user requirements

### Phase 4: Result Presentation & Action Options

**Structured Output Format:**

Comet presents findings in clean, scannable format:

```
✓ Price Comparison Complete

Lowest Price: $18.97 at Home Depot
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Home Depot   $18.97  [View Product] [Add to Cart]
Lowe's       $19.48  [View Product] 
Amazon       $21.99  [View Product]

Would you like me to add this to your Home Depot cart?
```

**Post-Comparison Actions:**
- **One-Click Add to Cart**: Comet can complete the purchase action
- **Save for Later**: Bookmark across all sites for future reference
- **Set Price Alert**: Monitor for further price drops
- **Compare Alternatives**: "Show me similar filters in this price range"

---

## 3. Chat Experience Design Patterns

### Conversational Continuity

**Follow-Up Query Handling:**
```
User: "What about the 16x20 size?"
Comet: [Automatically re-runs search with new dimensions]

User: "Which one has the best MERV rating?"
Comet: [Extracts and compares filtration specifications]

User: "Add the Home Depot one to my cart"
Comet: [Executes cart addition, displays confirmation]
```

### Visual Feedback Loop

**Three-Layer Transparency:**

1. **Macro View**: Overall task progress bar
   - "Step 2 of 4: Extracting product prices..."

2. **Mini-Screen Previews**: Live browser windows in chat
   - Real-time video thumbnails showing exactly what Comet sees
   - Click to expand any preview to full browser view

3. **Action Log**: Detailed step-by-step transcript
   - "Clicked: Search button on homedepot.com"
   - "Typed: Prime13 14x20 air filter"
   - "Extracted price: $18.97"

### Error Handling & User Intervention

**Intelligent Clarification Requests:**

**Scenario: Multiple Product Matches**
```
Comet: "I found 3 different Prime13 14x20 filters on Home Depot:
       
       1. Prime13 Standard MERV 8 - $15.97
       2. Prime13 Plus MERV 11 - $18.97
       3. Prime13 Ultra MERV 13 - $22.97
       
       Which model are you looking for?"

User: "The MERV 11 version"

Comet: "Got it, focusing on MERV 11 models across all sites..."
```

**Scenario: Site Access Issues**
```
Comet: "I'm having trouble accessing Amazon right now. 
       Would you like me to:
       
       1. Try again
       2. Skip Amazon and compare Home Depot vs Lowe's only
       3. Check alternative sites like Walmart or Menards"
```

### Multi-Tab Context Awareness

**Cross-Tab Intelligence:**

Users can open multiple product pages manually, then:

```
User: "Compare the prices of all my open tabs"

Comet: [Scans tabs, extracts prices]
       "You have 5 home improvement items open:
       
       Tab 1: Air filter - $18.97 (Home Depot)
       Tab 2: Air filter - $19.48 (Lowe's) 
       Tab 3: Furnace filter - $24.99 (Amazon)
       Tab 4: Paint roller - $8.47 (Home Depot)
       Tab 5: Paint roller - $9.99 (Lowe's)
       
       Lowest prices: 
       - Air filter: Home Depot ($18.97)
       - Paint roller: Home Depot ($8.47)
       
       Total savings choosing lowest: $2.53"
```

**@ Mention System:**
```
User: "Compare the warranty between @tab1 and @tab2"
Comet: [Analyzes specific tabs, extracts warranty information]
```

---

## 4. Speed & Performance UX

### Perceived Speed Optimization

**Progressive Disclosure:**
- Shows first results within 3-5 seconds
- Continues background searches for remaining sites
- Updates comparison table in real-time as data arrives

**Parallel Processing Indicators:**
```
[Searching...] Home Depot  ████████████ Complete ✓
[Searching...] Lowe's      ████████░░░░ 75%
[Searching...] Amazon      ████░░░░░░░░ 40%
```

### Actual Performance Metrics

Based on real-world testing patterns:

- **Simple 3-site comparison**: 15-30 seconds total
- **Complex multi-product comparison**: 45-90 seconds
- **Shopping cart additions**: 5-10 seconds per action
- **Manual equivalent time**: 5-15 minutes

**Speed Advantage: 10-20x faster than manual price hunting**

---

## 5. Transparency Mechanisms

### Trust-Building Through Visibility

**Complete Audit Trail:**

Every action Comet takes is logged and reviewable:

```
[Action Log - Expandable]
10:15:32 - Opened homedepot.com
10:15:35 - Clicked search bar
10:15:36 - Typed "Prime13 14x20 air filter"
10:15:37 - Pressed Enter
10:15:40 - Page loaded, found 12 results
10:15:42 - Clicked first matching product
10:15:45 - Extracted price: $18.97
10:15:46 - Verified in-stock status: Available
10:15:47 - Captured product URL
```

**Source Attribution:**
- Every price includes direct link to source page
- Timestamp shows when price was checked
- Warning if cached data is older than 1 hour

### Data Validation Display

**Specification Verification Table:**

When comparing products, Comet shows:

| Attribute | Home Depot | Lowe's | Amazon |
|-----------|------------|--------|---------|
| Brand | Prime13 ✓ | Prime13 ✓ | Prime13 ✓ |
| Size | 14x20 ✓ | 14x20 ✓ | 14x20 ✓ |
| MERV Rating | 11 ✓ | 11 ✓ | 13 ✗ |
| Price | $18.97 | $19.48 | $21.99 |
| Stock | In-stock | In-stock | 2-day ship |

**Confidence Indicators:**
- ✓ Green checkmark: Exact match verified
- ⚠️ Yellow warning: Close match, minor difference
- ✗ Red X: Does not match specifications

---

## 6. Home Improvement-Specific UX Patterns

### Project-Based Workflows

**Bulk Material Shopping:**

```
User: "I'm installing baseboards in 3 rooms. Find me the 
       cheapest place to buy: 
       - 120 linear feet of 5.25" pine baseboard
       - 1 gallon white semi-gloss paint  
       - finishing nails
       - wood filler
       - miter saw blade"

Comet: [Searches all items simultaneously]
       [Aggregates by retailer to optimize shipping]
       [Presents both item-by-item and bundle pricing]
       
       "Best Value Strategy:
       
       Option A: Buy everything at Home Depot
       Total: $247.38 + free in-store pickup
       
       Option B: Mix retailers for lowest per-item
       Total: $234.12 + $18.50 shipping = $252.62
       
       Recommendation: Home Depot saves you $5.24 overall"
```

### YouTube Integration for DIY Projects

**Tutorial-to-Shopping Flow:**

```
User: [Watching "How to Install Baseboards" YouTube video]

User: "Buy the materials shown in this video"

Comet: [Analyzes video, extracts material list]
       "From this video, you'll need:
       
       1. Baseboard molding (exact brand shown: Metrie)
       2. Brad nailer (DeWalt DCN680 shown)
       3. Miter saw (video uses Dewalt DWS779)
       4. Paint & caulk
       
       Searching for lowest prices across Home Depot, 
       Lowe's, and Amazon..."
       
       [Presents comparison with video timestamps]
```

### Specification Extraction from Images

**Photo-Based Product Matching:**

```
User: [Uploads photo of existing furnace filter]
       "Find me this exact filter but cheaper"

Comet: [OCR extracts: Prime13, 14x20, MERV 11]
       "I can see this is a Prime13 14x20 MERV 11 filter.
       
       Searching for exact replacements..."
```

---

## 7. Advanced Features for Property Owners

### Price History & Trends

**Temporal Intelligence:**

```
User: "Is this a good price for this air filter?"

Comet: [Accesses historical data]
       "Current price of $18.97 is 12% below 
       90-day average of $21.54.
       
       Price History (Home Depot):
       - 3 months ago: $22.99
       - 2 months ago: $20.48  
       - 1 month ago: $21.99
       - Today: $18.97 ⬇️
       
       This is the lowest price in 6 months.
       Recommendation: Buy now."
```

### Promo Code Hunting

**Automatic Discount Application:**

```
Comet: "Found 3 active promo codes for Home Depot:
       
       1. SAVE10 - 10% off orders over $50
       2. FREESHIP - Free shipping over $45  
       3. SPRING15 - 15% off outdoor items
       
       Testing codes on your cart...
       
       ✓ SAVE10 applies: New total $17.07 
       (Saved additional $1.90)"
```

### Bulk Purchase Optimization

**Contractor-Level Analysis:**

```
User: "I need 50 of these air filters for my rental properties"

Comet: [Analyzes bulk pricing tiers]
       "Price per unit at different quantities:
       
       Home Depot:
       - 1-9 units: $18.97 each
       - 10-24 units: $17.50 each (8% discount)
       - 25-49 units: $16.25 each (14% discount)
       - 50+ units: $15.00 each (21% discount)
       
       Lowe's:
       - No bulk discount (flat $19.48)
       
       Amazon:
       - Subscribe & Save: $18.68 each (15% off)
       
       Best Deal: Home Depot bulk order
       50 units × $15.00 = $750.00
       You save $224.00 vs buying individually"
```

---

## 8. Interaction Design Patterns

### Command Shortcuts

**Power User Efficiency:**

| Command | Action | Example |
|---------|--------|---------|
| `compare @` | Compare open tabs | `compare @tab1 @tab2 @tab3` |
| `find lowest` | Price hunt specific item | `find lowest 2x4x8 lumber` |
| `add to cart` | Purchase cheapest option | `add to cart at lowest price site` |
| `set alert` | Price monitoring | `set alert if below $15` |
| `summarize video` | Extract materials list | `summarize video materials needed` |

### Voice Commands for Hands-Free Operation

**On-Site Usage Pattern:**

```
[User is physically installing baseboards, hands dirty]

User: "Hey Comet, how much caulk do I need for 120 linear feet?"

Comet: [Voice response] "For 120 linear feet of baseboard, 
       you'll need approximately 3 tubes of caulk, 
       assuming standard application. 
       
       Would you like me to find the cheapest 3-pack?"

User: "Yes, and add it to Home Depot cart for pickup today"

Comet: "Done. Added 3-pack of DAP Alex Plus caulk to 
       Home Depot cart. Total: $11.47. 
       Available for pickup at [nearest store] in 2 hours."
```

---

## 9. Mobile-First Considerations

### On-the-Go Shopping

**Store Aisle Price Checking:**

```
[User standing in Home Depot aisle]

User: "Is this the best price?" [scans product barcode]

Comet: [Instant comparison]
       "This item at current store: $24.99
       
       Same item:
       - Lowe's (1.2 miles away): $22.47 ✓ Cheaper
       - Amazon: $26.99 (2-day shipping)
       - Menards (4.8 miles away): $23.99
       
       You could save $2.52 at Lowe's nearby.
       Would you like directions?"
```

### Progressive Web App Experience

**Offline Capability:**
- Cached recent searches remain accessible
- Price history available without connection
- Queue actions to execute when online

---

## 10. Privacy & Security UX

### Transparent Data Usage

**User Control Center:**

```
Settings → Privacy

☑ Allow Comet to access open tabs
☑ Enable purchase history for better recommendations  
☐ Share shopping patterns (anonymous analytics)
☑ Store price history locally
☐ Sync across devices

Incognito Mode: All actions forgotten after session
```

### Sensitive Information Handling

**Payment Security:**

```
[When proceeding to checkout]

Comet: "I can navigate to checkout, but I'll hand control 
       back to you for payment information.
       
       I never access or store:
       - Credit card numbers
       - CVV codes  
       - Billing addresses
       - Login passwords
       
       Ready to proceed?"
```

---

## 11. Competitive Advantages vs Traditional Price Comparison

### Traditional Comparison Tools (Google Shopping, CamelCamelCamel)

**Limitations:**
- Static product listings
- No cross-site navigation
- Manual cart additions required
- Limited to indexed products
- No specification verification

### Comet Browser Advantages

**Dynamic Superiority:**

| Feature | Traditional Tools | Comet Browser |
|---------|------------------|---------------|
| **Real-time Prices** | Often cached/outdated | Live scraping |
| **Stock Verification** | Not available | Real-time check |
| **Specification Match** | Manual verification | AI-validated |
| **Cart Addition** | Manual process | One-click automated |
| **Promo Codes** | External search required | Auto-tested |
| **Bundle Optimization** | Single-item only | Multi-item strategy |
| **Conversational Interface** | Keyword search | Natural language |
| **Task Execution** | Reference only | End-to-end automation |

---

## 12. Limitations & Edge Cases

### Current Constraints

**Site Compatibility:**
- Works best with major retailers (Home Depot, Lowe's, Amazon)
- Smaller regional suppliers may have limited support
- Custom B2B portals require login credentials

**Product Matching Accuracy:**
- Complex specifications (e.g., electrical components) may need verification
- Generic product names can cause confusion
- Regional availability varies

**Decision-Making Boundaries:**
- Cannot make final purchase without explicit user confirmation
- Shipping cost calculations may vary by location
- Installation/compatibility assessment requires human judgment

### Error Scenarios & Recovery

**Handling Failures Gracefully:**

```
Comet: "I encountered an issue accessing Lowe's website.
       It appears their search function has changed.
       
       Current results:
       ✓ Home Depot: $18.97
       ✗ Lowe's: Unable to access
       ✓ Amazon: $21.99
       
       Options:
       1. Proceed with available data (2/3 sites)
       2. Try Lowe's again in 30 seconds
       3. Check alternative site (Menards/Ace Hardware)
       
       What would you prefer?"
```

---

## 13. Future UX Enhancements (Roadmap Indicators)

### Predictive Shopping

**Maintenance Reminders:**
```
Comet: "Based on your purchase of 6 air filters 6 months ago,
       your furnaces are likely due for filter changes.
       
       Current prices are 8% lower than your last purchase.
       Would you like me to reorder?"
```

### Contractor Network Integration

**Bulk Sourcing for Pros:**
```
User: "I need materials for 5 bathroom renovations"

Comet: [Accesses contractor pricing tiers]
       "Accessing professional accounts at:
       - Home Depot Pro
       - Ferguson Supply
       - Lowe's Pro
       
       With your contractor credentials, you'll save
       an additional 15-25% off retail pricing."
```

### AR Integration

**Visual Product Matching:**
```
[User points phone camera at existing baseboard]

Comet: "I see you have 5.25" colonial-style baseboard.
       
       Exact matches available at:
       - Home Depot: $1.38/linear foot
       - Lowe's: $1.45/linear foot
       - 84 Lumber: $1.29/linear foot
       
       For 120 feet, choose 84 Lumber and save $10.80"
```

---

## 14. Key UX Principles Summary

### The Five Pillars of Comet's Price Comparison Experience

1. **Autonomy**: AI handles the tedious navigation, clicking, and comparison work
2. **Transparency**: Every action visible with real-time mini-screen previews and reasoning logs
3. **Speed**: 10-20x faster than manual price hunting across multiple sites
4. **Accuracy**: AI-validated specification matching ensures apples-to-apples comparisons
5. **Actionability**: From search to cart addition in a single conversational flow

### Design Philosophy

> "The best UX is one that feels invisible. Property owners should think 'I need materials' and have the lowest prices ready to purchase within 30 seconds, without ever consciously navigating websites."

---

## 15. Conclusion: The Paradigm Shift

Comet Browser fundamentally reimagines the home improvement shopping experience by:

- **Eliminating Tab Chaos**: No more juggling 10+ browser tabs across retailer sites
- **Removing Manual Labor**: AI handles all clicking, typing, and navigation
- **Ensuring Best Prices**: Systematic comparison across all major suppliers
- **Maintaining Full Transparency**: Users see exactly how AI reaches conclusions
- **Enabling Instant Action**: From search to purchase in single conversation

For property owners, this means:
- **Time Saved**: Hours of price hunting reduced to minutes
- **Money Saved**: Guaranteed lowest price with automatic promo code testing
- **Confidence Gained**: Transparent validation ensures correct product matches
- **Friction Removed**: Natural language replaces complex website navigation

The chat-based, agentic approach transforms browsers from passive document viewers into active shopping assistants, marking a fundamental evolution in how we interact with commercial web content.

---

## Appendix: Sample Conversation Flows

### Flow A: Simple Single-Item Comparison

```
User: Find me the cheapest 2x4x8 lumber near me

Comet: Searching Home Depot, Lowe's, and Menards in your area...

       [15 seconds later]
       
       Results:
       • Menards: $3.97 (15 in stock at Madison location)
       • Home Depot: $4.28 (200+ in stock at Sun Prairie)  
       • Lowe's: $4.45 (47 in stock at Middleton)
       
       Lowest: Menards at $3.97
       You save $0.48 per board vs Lowe's
       
       How many do you need?

User: 20 boards

Comet: Got it. 20 boards at Menards = $79.40
       
       Menards also has:
       - 10+ quantity discount: $3.75 each = $75.00 (save $4.40)
       - Current promo: 11% rebate on lumber
       
       Final cost after rebate: $66.75
       Total savings vs Lowe's: $22.25
       
       Add to cart for pickup today?
```

### Flow B: Complex Multi-Item Project

```
User: I'm tiling a bathroom. It's 8ft x 5ft. Find me everything I need at the best prices.

Comet: Analyzing bathroom tile installation requirements for 40 sq ft...

       Material List:
       1. Floor tile (44 sq ft with 10% overage)
       2. Thinset mortar
       3. Grout
       4. Tile spacers
       5. Waterproof membrane
       
       Searching across Home Depot, Lowe's, Floor & Decor...
       
       [30 seconds later]
       
       Price Optimization Results:
       
       Strategy A: All items at Home Depot
       • Tile: $89.56 (44 sq ft ceramic)
       • Thinset: $24.98 (50lb bag)
       • Grout: $18.97 (10lb)
       • Spacers: $4.97
       • Membrane: $37.98
       Subtotal: $176.46 + free pickup
       
       Strategy B: Mix retailers for lowest each
       • Tile: $78.40 at Floor & Decor
       • Thinset: $21.99 at Lowe's ($15 shipping)
       • Grout: $18.97 at Home Depot ($7 shipping)
       • Spacers: $4.97 at Home Depot  
       • Membrane: $33.49 at Amazon (free Prime)
       Subtotal: $157.82 + $22 shipping = $179.82
       
       Recommendation: Buy all at Home Depot
       Save $3.36 + avoid coordinating 4 deliveries
       
       Proceed with Home Depot order?
```

### Flow C: Price Alert & Monitoring

```
User: I need 100 air filters but not urgently. Track prices and tell me when there's a deal.

Comet: Setting up price monitoring for:
       Prime13 14x20 MERV 11 Air Filters
       
       Current bulk prices:
       • Home Depot: $15.00 each (50+ quantity)
       • Lowe's: $19.48 each (no bulk discount)
       • Amazon: $18.68 each (Subscribe & Save)
       
       Alert triggers:
       ✓ Price drops below $14.00 per unit
       ✓ Bulk discount promotions announced  
       ✓ Holiday sales (Memorial Day, Labor Day, Black Friday)
       
       I'll check daily and notify you immediately when 
       a better deal appears.
       
       Monitoring activated. Expected savings potential: 10-20%

[2 weeks later]

Comet: 🔔 Price Alert!
       
       Home Depot Labor Day Sale:
       Prime13 14x20 filters now $12.75 each (50+ units)
       
       Previous lowest: $15.00
       New price: $12.75 (15% discount)
       100-unit cost: $1,275.00
       You save: $225.00 vs previous best
       
       Sale ends Monday. Order now?
```

---

**Document Version**: 1.0  
**Last Updated**: October 30, 2025  
**Analysis Based On**: Comet Browser screen recording + comprehensive research across 20+ sources