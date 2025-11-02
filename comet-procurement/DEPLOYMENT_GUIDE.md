# Comet Browser User-Agency Features - Deployment Guide

## Quick Start (Once Token Refreshed)

### Prerequisites
- Supabase access token (refreshed)
- Node.js 18+ and pnpm installed
- Existing procurement app running

### Deployment Steps

#### Step 1: Apply Database Migration
```bash
cd /workspace/comet-procurement

# Apply the user agency tables migration
# This creates 5 new tables: user_agency_compliance, automation_sessions, 
# policy_rules, supplier_profiles, session_monitoring
supabase db push
```

**Expected Result**:
- 5 tables created with indexes
- RLS policies enabled
- 3 supplier profiles inserted (HD Supply, Grainger, Lowes)
- 12 policy rules inserted
- Triggers set up for updated_at fields

**Verification**:
```sql
-- Check tables exist
SELECT tablename FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename LIKE '%agency%' OR tablename LIKE '%automation%';

-- Should return: user_agency_compliance, automation_sessions, 
-- policy_rules, supplier_profiles, session_monitoring

-- Check supplier profiles loaded
SELECT supplier_name, display_name FROM supplier_profiles;

-- Should return: HD Supply, Grainger, Lowes
```

#### Step 2: Deploy Edge Functions
```bash
# Deploy audit logger
cd /workspace/comet-procurement
supabase functions deploy audit-logger

# Deploy KPI dashboard
supabase functions deploy kpi-dashboard

# Verify policy-engine (should already exist)
supabase functions list
```

**Expected Output**:
```
✓ audit-logger deployed successfully
✓ kpi-dashboard deployed successfully
✓ policy-engine already deployed
```

**Test Edge Functions**:
```bash
# Test audit-logger
curl -X POST https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/audit-logger \
  -H "Content-Type: application/json" \
  -H "apikey: YOUR_ANON_KEY" \
  -d '{
    "sessionId": "test-session",
    "userId": "demo-user",
    "eventType": "APPROVAL",
    "action": "test-action",
    "details": {"test": true}
  }'

# Should return: {"data":{"logId":"...","timestamp":"...","retained":true}}

# Test kpi-dashboard
curl https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/kpi-dashboard \
  -H "apikey: YOUR_ANON_KEY"

# Should return: {"data":{"metrics":{...},"aggregateStatus":"PASS"}}
```

#### Step 3: Integrate UI Components
**File**: `comet-procurement-ui/src/App.tsx`

**Add Imports**:
```typescript
import { UserAgencyControls } from './components/UserAgencyControls';
import { ConsentDialog } from './components/ConsentDialog';
import { useUserAgency } from './hooks/useUserAgency';
```

**Add State**:
```typescript
function App() {
  // Add user agency hook
  const userAgency = useUserAgency('demo-user');
  
  // Existing state...
  const [activeTab, setActiveTab] = useState('hd-supply');
  
  return (
    <div className="h-screen flex flex-col bg-gray-100">
      {/* Existing header */}
      {/* Existing content */}
      
      {/* ADD: User Agency Controls */}
      <UserAgencyControls
        sessionId={userAgency.sessionId}
        onKillSwitch={userAgency.activateKillSwitch}
        onPause={userAgency.pauseAutomation}
        onResume={userAgency.resumeAutomation}
        automationActive={userAgency.automationActive}
        isPaused={userAgency.isPaused}
      />
      
      {/* ADD: Consent Dialog */}
      <ConsentDialog
        request={userAgency.pendingConsent}
        onApprove={userAgency.approveAction}
        onDeny={userAgency.denyAction}
      />
    </div>
  );
}
```

**Initialize Session on Search**:
```typescript
// In AIAssistant.tsx or wherever search is triggered
const handleSearch = async (query: string) => {
  // Initialize user agency session
  const sessionId = await userAgency.initializeSession(searchSessionId);
  
  // Request consent before starting automation
  const approved = await userAgency.requestConsent(
    'Multi-supplier price search',
    'HD Supply, Grainger, Lowes',
    {
      description: `Search for "${query}" across all suppliers`,
      riskLevel: 'medium',
      dataAccess: ['Product prices', 'Stock status', 'Supplier websites'],
      affectedSystems: ['HD Supply', 'Grainger', 'Lowes']
    }
  );
  
  if (!approved) {
    console.log('User denied automation');
    return;
  }
  
  // Proceed with search...
};
```

#### Step 4: Update Browser Manager for Headed Mode
**File**: `coordination-service/src/browser-manager.js`

**Change Line 35** (remove headless property):
```javascript
// OLD:
const browser = await chromium.launch({
  ...this.config,
  // Remove headless since we want headed mode
});

// NEW:
const browser = await chromium.launch({
  headless: false,  // CRITICAL: Must be headed for user agency
  slowMo: 50,       // Add slight delay for user visibility
  devtools: false,  // Don't open devtools automatically
  args: [
    '--start-maximized',
    '--disable-blink-features=AutomationControlled'
  ]
});
```

**Add Kill Switch Listener**:
```javascript
// In BrowserManager constructor
this.on('killSwitch', async (browserId) => {
  const browser = this.browsers.get(browserId);
  if (browser) {
    await browser.browser.close();
    this.browsers.delete(browserId);
    this.emit('browserClosed', { browserId, reason: 'killSwitch' });
  }
});
```

**Add Consent Gate Before Actions**:
```javascript
async performAction(browserId, action) {
  // Check if action requires consent
  const requiresConsent = this.shouldRequestConsent(action);
  
  if (requiresConsent) {
    // Emit event to frontend
    this.emit('consentRequired', {
      browserId,
      action: action.type,
      details: action.description
    });
    
    // Wait for approval
    const approved = await this.waitForConsent(action.id);
    if (!approved) {
      this.emit('actionDenied', { browserId, action });
      return { success: false, reason: 'User denied consent' };
    }
  }
  
  // Proceed with action...
}
```

#### Step 5: Build and Deploy
```bash
cd /workspace/comet-procurement/comet-procurement-ui

# Install dependencies (if not already)
pnpm install

# Build production bundle
pnpm run build

# Deploy to production
# (Deployment command depends on your setup)
```

#### Step 6: Verify Deployment
**Checklist**:
- [ ] Visit production URL
- [ ] Kill switch visible when search starts
- [ ] Consent dialog appears before search
- [ ] Approve search → automation proceeds
- [ ] Deny search → automation stops
- [ ] Pause button halts automation
- [ ] Resume button continues automation
- [ ] Kill switch stops everything
- [ ] Audit logs visible in database

**Database Verification**:
```sql
-- Check automation sessions created
SELECT * FROM automation_sessions ORDER BY created_at DESC LIMIT 5;

-- Check user agency compliance
SELECT * FROM user_agency_compliance ORDER BY validation_timestamp DESC LIMIT 5;

-- Check audit trail
SELECT * FROM automation_sessions WHERE audit_trail IS NOT NULL LIMIT 1;
```

---

## Testing Procedures

### Test 1: User Agency Initialization
1. Open application
2. Enter search query
3. Verify consent dialog appears
4. Click "Approve Action"
5. Verify search proceeds
6. Check database for automation_session record

**Expected**:
- Consent dialog shows action details
- Approval logs to user_agency_compliance
- automation_sessions created with user_id

### Test 2: Consent Denial
1. Open application
2. Enter search query
3. Consent dialog appears
4. Click "Deny Action"
5. Enter denial reason
6. Click "Confirm Denial"

**Expected**:
- Search does not proceed
- Veto logged to session_monitoring
- User sees "Action denied" message

### Test 3: Kill Switch
1. Start a search (approve consent)
2. Wait for automation to begin
3. Click "STOP ALL" button
4. Confirm in modal

**Expected**:
- All browser automation stops within 1 second
- kill_switch_active = true in database
- Veto logged with severity=CRITICAL
- UI shows "Stopped" state

### Test 4: Pause/Resume
1. Start a search
2. Click "Pause" button
3. Verify automation stops
4. Click "Resume" button
5. Verify automation continues

**Expected**:
- Pause sets compliance_status='PAUSED'
- Resume sets compliance_status='ACTIVE'
- Audit trail logs both actions

### Test 5: Policy Engine Rate Limiting
1. Start multiple searches quickly
2. Exceed rate limit (e.g., 15 requests/min for HD Supply)

**Expected**:
- Policy engine returns allowed=false
- Reason: "Rate limit exceeded"
- Search blocked until window resets

### Test 6: Audit Trail Completeness
1. Perform full search workflow (approve → complete)
2. Query automation_sessions.audit_trail

**Expected**:
```json
{
  "audit_trail": [
    {
      "timestamp": "2025-10-31T22:15:27Z",
      "action": "search_initiated",
      "supplier": "HD Supply",
      "details": {...},
      "userConsent": true
    },
    {
      "timestamp": "2025-10-31T22:15:30Z",
      "action": "price_extracted",
      "supplier": "HD Supply",
      "details": {...},
      "userConsent": true
    }
  ]
}
```

### Test 7: KPI Dashboard
1. Trigger kpi-dashboard edge function
2. Verify metrics returned

**Expected**:
```json
{
  "data": {
    "metrics": {
      "decisionLatency": {"status": "PASS", "p95": 1234},
      "vetoIncidents": {"status": "PASS", "critical": 0},
      "rollbackFrequency": {"status": "PASS", "total": 2},
      "testCoverage": {"status": "PASS", "percentage": 85},
      "complianceScore": {"status": "PASS", "overall": 95}
    },
    "aggregateStatus": "PASS"
  }
}
```

---

## Troubleshooting

### Issue: Consent dialog doesn't appear
**Symptoms**: Search proceeds without asking for approval
**Causes**:
1. useUserAgency hook not integrated
2. requestConsent() not called before search
3. ConsentDialog component not rendered

**Fix**:
1. Verify App.tsx has `useUserAgency` hook
2. Verify search handler calls `await userAgency.requestConsent()`
3. Verify ConsentDialog is in render tree

### Issue: Kill switch doesn't work
**Symptoms**: Clicking "STOP ALL" doesn't halt automation
**Causes**:
1. activateKillSwitch not updating database
2. Browser manager not listening for kill switch
3. Database connection failure

**Fix**:
1. Check browser console for errors
2. Verify Supabase connection
3. Check browser-manager kill switch listener
4. Verify kill_switch_active column updated

### Issue: Audit logs not appearing
**Symptoms**: Database tables empty after actions
**Causes**:
1. audit-logger edge function not deployed
2. Edge function not called
3. RLS policies blocking inserts

**Fix**:
```bash
# Redeploy audit-logger
supabase functions deploy audit-logger

# Test directly
curl -X POST https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/audit-logger \
  -H "Content-Type: application/json" \
  -H "apikey: YOUR_ANON_KEY" \
  -d '{"sessionId":"test","userId":"demo-user","eventType":"APPROVAL","details":{}}'
```

### Issue: Policy engine blocks all actions
**Symptoms**: All searches fail with "Rate limit exceeded"
**Causes**:
1. Rate counters not resetting
2. Window calculation incorrect
3. Too many recent requests

**Fix**:
```sql
-- Check recent sessions
SELECT user_id, COUNT(*), MAX(created_at) 
FROM automation_sessions 
WHERE created_at > NOW() - INTERVAL '1 minute'
GROUP BY user_id;

-- Reset if needed (development only)
DELETE FROM automation_sessions WHERE created_at < NOW() - INTERVAL '1 hour';
```

### Issue: Headed browser not visible
**Symptoms**: Browser automation works but window not shown
**Causes**:
1. headless: true still set
2. Browser minimized on launch
3. Wrong display configuration

**Fix**:
```javascript
// In browser-manager.js, verify:
const browser = await chromium.launch({
  headless: false,  // Must be false
  args: ['--start-maximized']  // Ensure visible
});
```

---

## Rollback Procedure

If deployment causes issues, rollback:

### Step 1: Disable Edge Functions
```bash
# Remove audit-logger
supabase functions delete audit-logger

# Remove kpi-dashboard
supabase functions delete kpi-dashboard
```

### Step 2: Revert Frontend
```bash
cd /workspace/comet-procurement/comet-procurement-ui

# Revert App.tsx changes
git checkout HEAD -- src/App.tsx

# Remove new components (if causing issues)
rm src/components/UserAgencyControls.tsx
rm src/components/ConsentDialog.tsx
rm src/hooks/useUserAgency.ts

# Rebuild
pnpm run build
```

### Step 3: Rollback Database (CAREFUL)
```sql
-- Drop new tables (loses all user agency data)
DROP TABLE IF EXISTS session_monitoring CASCADE;
DROP TABLE IF EXISTS automation_sessions CASCADE;
DROP TABLE IF EXISTS user_agency_compliance CASCADE;
DROP TABLE IF EXISTS policy_rules CASCADE;
DROP TABLE IF EXISTS supplier_profiles CASCADE;
```

### Step 4: Verify Rollback
- Visit application
- Verify original functionality works
- No user agency controls visible
- No consent dialogs
- Automation works as before

---

## Production Checklist

Before deploying to production:

### Database
- [ ] Migration applied successfully
- [ ] All 5 tables created
- [ ] Indexes created
- [ ] RLS policies enabled
- [ ] Supplier profiles loaded
- [ ] Policy rules loaded
- [ ] Triggers working

### Edge Functions
- [ ] audit-logger deployed
- [ ] kpi-dashboard deployed
- [ ] policy-engine deployed
- [ ] All functions tested
- [ ] Error handling verified
- [ ] CORS configured

### Frontend
- [ ] UserAgencyControls integrated
- [ ] ConsentDialog integrated
- [ ] useUserAgency hook connected
- [ ] Kill switch functional
- [ ] Pause/resume working
- [ ] Consent flow tested

### Browser Manager
- [ ] Headed mode enforced (headless: false)
- [ ] Kill switch listener added
- [ ] Consent gates implemented
- [ ] Window visibility verified

### Testing
- [ ] User agency initialization works
- [ ] Consent approval/denial works
- [ ] Kill switch stops automation < 1s
- [ ] Pause/resume functional
- [ ] Rate limiting enforced
- [ ] Audit trail complete
- [ ] KPI dashboard accessible

### Compliance
- [ ] GDPR audit trail (1-year retention)
- [ ] CCPA opt-out (kill switch)
- [ ] User consent logged
- [ ] Data minimization enforced
- [ ] Privacy notices visible

### Performance
- [ ] Decision latency p95 < 5s
- [ ] No memory leaks
- [ ] Database queries optimized
- [ ] Edge functions respond < 2s

### Security
- [ ] RLS policies tested
- [ ] No SQL injection vulnerabilities
- [ ] XSS protection verified
- [ ] CSRF tokens if applicable
- [ ] Credentials not stored

### Documentation
- [ ] README updated
- [ ] API documentation
- [ ] User guide
- [ ] Admin guide
- [ ] Incident response plan

---

## Monitoring & Alerts

### Set Up Monitoring
1. **KPI Dashboard**: Call every 5 minutes
2. **Alert on FAIL status**: Any KPI fails → page on-call
3. **Alert on critical vetos**: session_monitoring.severity='CRITICAL' → alert
4. **Alert on high rollback rate**: > 20 rollbacks/hour → investigate

### Example Alert Configuration (pseudo-code)
```javascript
setInterval(async () => {
  const kpis = await fetch('https://vvuxekbdazlgbdzelmpy.supabase.co/functions/v1/kpi-dashboard');
  const data = await kpis.json();
  
  if (data.data.aggregateStatus === 'FAIL') {
    sendAlert('KPI Dashboard FAIL', data.data.metrics);
  }
  
  if (data.data.metrics.vetoIncidents.critical > 0) {
    sendAlert('Critical veto incident', data.data.metrics.vetoIncidents);
  }
}, 5 * 60 * 1000); // Every 5 minutes
```

---

## Support Contacts

For deployment issues:
1. Check troubleshooting section above
2. Review logs in Supabase dashboard
3. Check browser console for frontend errors
4. Review edge function logs for backend errors

---

*Last Updated*: 2025-10-31 22:15:27
*Version*: 1.0.0
*Author*: MiniMax Agent
