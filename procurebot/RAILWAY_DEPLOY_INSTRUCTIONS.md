# ProcureBot Railway Deployment Guide

**Status:** Ready for deployment
**Estimated Time:** 15 minutes
**Cost:** Free (Railway free tier)

---

## Prerequisites

1. Railway account (sign up at https://railway.app)
2. All environment variables ready (see below)
3. GitHub repository (optional but recommended)

---

## Deployment Method 1: Railway Dashboard (No CLI Required)

### Step 1: Deploy Backend

1. **Go to Railway Dashboard:**
   - Visit https://railway.app
   - Click "New Project"
   - Select "Deploy from GitHub repo" or "Empty Project"

2. **Upload Backend Code:**
   - If using GitHub: Connect your repository and select the backend directory
   - If using Empty Project: Use Railway's file upload feature

3. **Configure Backend Service:**
   - Root directory: `/backend`
   - Build command: `pip install -r requirements.txt`
   - Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`

4. **Set Environment Variables:**
   ```
   SUPABASE_URL=https://vvuxekbdazlgbdzelmpy.supabase.co
   SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA4MzAsImV4cCI6MjA3NzM0NjgzMH0.xjdAOFWAGm2nfaxvQvCRqy3DGJVvIVpYvd84HlJoi3c
   SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTc3MDgzMCwiZXhwIjoyMDc3MzQ2ODMwfQ.X0fP8RhPNy-VBXSN5USkxpk11m_cYeAARzD3CoXrwaY
   DATABASE_URL=postgresql://postgres.vvuxekbdazlgbdzelmpy:2kGRwKlZdW5wrqWh@aws-0-us-west-1.pooler.supabase.com:6543/postgres?sslmode=require
   OPENAI_API_KEY=[YOUR_OPENAI_KEY]
   ANTHROPIC_API_KEY=[YOUR_CLAUDE_KEY]
   SECRET_KEY=procurebot-production-secret-$(date +%s)
   ENVIRONMENT=production
   DEBUG=false
   LOG_LEVEL=INFO
   ALLOWED_ORIGINS=["*"]
   ```

5. **Deploy:**
   - Click "Deploy"
   - Wait 3-5 minutes for build
   - Copy the generated URL (e.g., `https://procurebot-backend-production.up.railway.app`)

6. **Test Backend:**
   - Visit `https://[your-backend-url]/docs`
   - Check `/health` endpoint

### Step 2: Deploy Frontend

1. **Create New Service in Same Project:**
   - Click "New Service"
   - Select deployment method

2. **Configure Frontend Service:**
   - Root directory: `/frontend`
   - Build command: `npm install && npm run build`
   - Start command: `npm start`

3. **Set Environment Variables:**
   ```
   NEXT_PUBLIC_API_URL=https://[your-backend-url]
   NODE_ENV=production
   ```

4. **Deploy:**
   - Click "Deploy"
   - Wait 5-7 minutes for build
   - Copy the generated URL (e.g., `https://procurebot-production.up.railway.app`)

### Step 3: Update CORS Configuration

1. **Update Backend Environment:**
   - Go back to backend service
   - Update `ALLOWED_ORIGINS` to include your frontend URL:
   ```
   ALLOWED_ORIGINS=["https://[your-frontend-url]","http://localhost:3000"]
   ```
   - Redeploy backend

### Step 4: Test Complete System

1. **Visit Frontend URL**
2. **Login with test credentials:**
   - Email: test@example.com
   - Password: demo123
   - Company Code: acme

3. **Test Features:**
   - AI conversation
   - WebSocket connection
   - Real-time messaging

---

## Deployment Method 2: Railway CLI

### Install Railway CLI:

```bash
# macOS/Linux
brew install railway

# Or via npm
npm install -g @railway/cli

# Windows
scoop install railway
```

### Deploy Backend:

```bash
cd /workspace/procurebot/backend

# Login to Railway
railway login

# Initialize project
railway init

# Set environment variables
railway variables set SUPABASE_URL=https://vvuxekbdazlgbdzelmpy.supabase.co
railway variables set SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA4MzAsImV4cCI6MjA3NzM0NjgzMH0.xjdAOFWAGm2nfaxvQvCRqy3DGJVvIVpYvd84HlJoi3c"
railway variables set SUPABASE_SERVICE_ROLE_KEY="[your-key]"
railway variables set OPENAI_API_KEY="[your-key]"
railway variables set ANTHROPIC_API_KEY="[your-key]"
railway variables set SECRET_KEY="procurebot-secret-$(date +%s)"
railway variables set ENVIRONMENT="production"
railway variables set ALLOWED_ORIGINS='["*"]'

# Deploy
railway up

# Get URL
railway domain
```

### Deploy Frontend:

```bash
cd /workspace/procurebot/frontend

# Create new service
railway init

# Set environment variables
railway variables set NEXT_PUBLIC_API_URL="https://[your-backend-url]"
railway variables set NODE_ENV="production"

# Deploy
railway up

# Get URL
railway domain
```

---

## Test Account Credentials

**For Playwright testing and manual testing:**

```
Email: test@example.com
Password: demo123
Company Code: acme
```

These credentials are already seeded in your Supabase database.

---

## Expected URLs After Deployment

```
Backend API: https://procurebot-backend-production.up.railway.app
Frontend: https://procurebot-frontend-production.up.railway.app
API Docs: https://procurebot-backend-production.up.railway.app/docs
WebSocket: wss://procurebot-backend-production.up.railway.app/api/v1/conversations/ws
```

---

## Troubleshooting

### Backend not starting:
- Check environment variables are set correctly
- Verify Supabase database is accessible
- Check logs: `railway logs` or in dashboard

### Frontend not connecting:
- Verify `NEXT_PUBLIC_API_URL` points to backend URL
- Check CORS settings in backend
- Verify WebSocket endpoint is accessible

### Authentication issues:
- Ensure test account exists in database
- Check JWT secret key is set
- Verify Supabase connection

### WebSocket connection fails:
- Railway supports WebSocket by default
- Ensure backend URL uses `wss://` for WebSocket
- Check firewall/proxy settings

---

## Post-Deployment Checklist

- [ ] Backend health check passes
- [ ] Frontend loads successfully
- [ ] Can login with test credentials
- [ ] AI conversation works
- [ ] WebSocket connection stable
- [ ] Database queries working
- [ ] CORS configured correctly

---

## Playwright Testing

Once deployed, use these URLs in your Playwright tests:

```typescript
const BACKEND_URL = 'https://[your-backend-url]'
const FRONTEND_URL = 'https://[your-frontend-url]'
```

---

## Notes

- Railway free tier includes 500 hours/month
- Both services will auto-sleep after inactivity
- First request may take 5-10 seconds to wake up
- WebSocket connections are fully supported
- HTTPS is automatic on Railway

---

## Need Help?

If you encounter issues during deployment:
1. Check Railway logs in the dashboard
2. Verify all environment variables are set
3. Test backend API endpoints independently
4. Check Supabase connection status
