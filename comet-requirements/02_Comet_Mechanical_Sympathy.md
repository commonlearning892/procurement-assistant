# Comet Mechanical Sympathy

## Deep Internals and Execution Model

### Session Model

#### Browser Context
- Headed Chromium/WebKit/Firefox contexts
- Persistent storage partitioned per supplier domain
- No cookie export between sessions

#### Network Stack
- Bound to user IP
- Disable proxy unless explicitly user-provided for geo-restrictions allowed by ToS

### Step Runner

#### Action Plans
- Deterministic: navigate → wait-for-visible → click → assert → capture artifact
- Timeboxing with idempotent retries
- Human-like pacing
- No parallel DOM scrapes

#### Selector Strategy
- Prefer role, text, and ARIA-based selectors
- Avoid brittle CSS/XPath scraping patterns
- Explicit waits for network idle or specific UI readiness

### Data Boundaries

#### Data Capture
- Only capture user-visible fields tied to the task (e.g., price being read on page)
- Redact PII before logs
- Opt-in for screenshots

### Safety Rails

#### Policy Engine Checks
- URL allowlist enforcement
- Rate-limit per site
- Forbidden actions (bulk listing harvest, crawling)

#### Kill Switch
- Hotkey for user to halt automation instantly

### Extensibility

#### Task Templates
- "Search"
- "Select Product"
- "Capture Price"
- "Add to Cart"
- "Export Quote"

#### Vendor Adapters
- Provide domain hints
- Never bypass UI interactions
