# Quick Deploy Reference Card

## Railway Dashboard Deploy (10 minutes - No CLI needed)

### Backend (5 min)
1. Go to https://railway.app -> New Project -> Empty Project
2. Add service -> Empty Service
3. Settings -> Build & Deploy:
   - Root Directory: `/backend`
   - Build Command: `pip install -r requirements.txt`
   - Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
4. Variables -> Raw Editor -> Paste:
```
SUPABASE_URL=https://vvuxekbdazlgbdzelmpy.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA4MzAsImV4cCI6MjA3NzM0NjgzMH0.xjdAOFWAGm2nfaxvQvCRqy3DGJVvIVpYvd84HlJoi3c
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTc3MDgzMCwiZXhwIjoyMDc3MzQ2ODMwfQ.X0fP8RhPNy-VBXSN5USkxpk11m_cYeAARzD3CoXrwaY
DATABASE_URL=postgresql://postgres.vvuxekbdazlgbdzelmpy:2kGRwKlZdW5wrqWh@aws-0-us-west-1.pooler.supabase.com:6543/postgres?sslmode=require
OPENAI_API_KEY=your_openai_key_here
ANTHROPIC_API_KEY=your_claude_key_here
SECRET_KEY=change-this-to-random-string
ENVIRONMENT=production
DEBUG=false
LOG_LEVEL=INFO
ALLOWED_ORIGINS=["*"]
```
5. Settings -> Networking -> Generate Domain
6. Copy the URL (e.g., `backend-production-abc.up.railway.app`)

### Frontend (5 min)
1. Same project -> New Service -> Empty Service
2. Settings -> Build & Deploy:
   - Root Directory: `/frontend`
   - Build Command: `npm install && npm run build`
   - Start Command: `npm start`
3. Variables -> Add:
```
NEXT_PUBLIC_API_URL=https://[BACKEND_URL_FROM_STEP_6]
NODE_ENV=production
```
4. Settings -> Networking -> Generate Domain
5. Copy the URL

### Update CORS (1 min)
1. Go back to Backend service
2. Variables -> Edit `ALLOWED_ORIGINS`:
```
ALLOWED_ORIGINS=["https://[FRONTEND_URL]","http://localhost:3000"]
```
3. Redeploy

### Test (2 min)
1. Visit frontend URL
2. Login: test@example.com / demo123 / acme
3. Test AI chat

---

## Test Credentials
```
Email: test@example.com
Password: demo123
Company: acme
```

---

## API Keys Needed
- OpenAI: https://platform.openai.com/api-keys
- Anthropic: https://console.anthropic.com/settings/keys

---

## Troubleshooting
- Backend not starting? Check logs in Railway dashboard
- Frontend can't connect? Verify NEXT_PUBLIC_API_URL
- CORS errors? Update ALLOWED_ORIGINS in backend
- Login fails? Check Supabase connection

---

## Expected URLs
- Backend: `https://[random].up.railway.app`
- Frontend: `https://[random].up.railway.app`
- API Docs: `https://[backend-url]/docs`
