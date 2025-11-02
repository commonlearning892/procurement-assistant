# Comet Compliance and Legal Guardrails

## User Agency Doctrine

The system is a tool the user operates; actions occur in their browser, using their authenticated sessions.

## Prohibited Behaviors

### Content Restrictions
- Scraping/crawling pages beyond the active task flow
- Bypassing paywalls, CAPTCHAs, or access controls
- Replaying credentials or storing supplier usernames/passwords
- Headless bulk data extraction without user observation

## Required Behaviors

### User Visibility
- Headed UI required
- Real-time status banner
- Visible pointer moves (optional)

### Consent Management
- Consent dialog before each supplier session
- ToS knowledge base + rule evaluation before starting tasks

### Records and Retention

#### Action Logging
- Append-only action log with timestamps, URL, action, element descriptor
- Sensitive values masked
- Screenshots optional and encrypted client-side
- Configurable retention; default minimal retention

### Jurisdictional Considerations

#### Data Protection (GDPR)
- Data minimization
- User data portability/export of logs
- Right to delete

#### Special Data Avoidance
- PCI/PHI avoidance: never handle payment card or medical data unless segregated with compliant scope
- Never extract or store financial information beyond user-visible pricing
