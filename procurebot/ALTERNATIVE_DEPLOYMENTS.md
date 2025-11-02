# Alternative Deployment Options for ProcureBot

Since Railway requires manual authentication, here are alternative deployment options for immediate testing:

---

## Option 1: Local Testing with ngrok (Fastest - 2 minutes)

### Setup:

```bash
# Install ngrok
# Visit https://ngrok.com and sign up for free account

# Start backend
cd /workspace/procurebot/backend
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 &

# Expose backend with ngrok
ngrok http 8000

# This will give you a public URL like: https://abc123.ngrok.io
```

### Start Frontend:

```bash
cd /workspace/procurebot/frontend

# Update .env.local
echo "NEXT_PUBLIC_API_URL=https://abc123.ngrok.io" > .env.local

# Start frontend
npm run dev &

# Expose frontend with ngrok (in another terminal)
ngrok http 3000
```

**URLs:**
- Backend: https://[random].ngrok.io (port 8000)
- Frontend: https://[random].ngrok.io (port 3000)

---

## Option 2: Vercel (Frontend) + Railway (Backend)

### Deploy Backend to Railway (Manual):
1. Visit https://railway.app
2. Create new project
3. Upload backend code
4. Set environment variables (see main guide)
5. Deploy and get URL

### Deploy Frontend to Vercel:

```bash
cd /workspace/procurebot/frontend

# Install Vercel CLI
npm install -g vercel

# Login
vercel login

# Set environment variable
vercel env add NEXT_PUBLIC_API_URL production

# Deploy
vercel --prod

# You'll get URL like: https://procurebot.vercel.app
```

---

## Option 3: Render.com (Alternative to Railway)

### Backend Deployment:

1. Visit https://render.com
2. Create new Web Service
3. Connect GitHub repo or upload code
4. Configure:
   - Build: `pip install -r requirements.txt`
   - Start: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables
6. Deploy

### Frontend Deployment:

1. Create new Static Site
2. Configure:
   - Build: `npm run build`
   - Publish: `.next`
3. Add environment variables
4. Deploy

---

## Option 4: Docker + Any Cloud Provider

### Build Docker Images:

**Backend Dockerfile:**
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**Frontend Dockerfile:**
```dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json .
RUN npm ci

COPY . .
RUN npm run build

CMD ["npm", "start"]
```

### Deploy to:
- AWS ECS
- Google Cloud Run
- Azure Container Instances
- DigitalOcean App Platform

---

## Option 5: Supabase Edge Functions (Backend Alternative)

Since you're already using Supabase, you could deploy backend as Edge Functions:

1. Convert FastAPI endpoints to Edge Functions
2. Deploy with `supabase functions deploy`
3. No separate backend hosting needed

**Note:** This requires refactoring the FastAPI app

---

## Recommended Quick Test Solution

**For immediate Playwright testing, I recommend:**

### 1. Use Render.com (No authentication hassle)

**Backend on Render:**
- Go to https://render.com
- Sign up (GitHub login works)
- New Web Service > Public Git Repository
- Paste: Your GitHub repo URL (or upload code)
- Configure as shown above
- Free tier available

**Frontend on Vercel:**
- Go to https://vercel.com
- Import project
- Deploy with one click
- Free tier with generous limits

**Total time: 10 minutes**

---

## For This Task - What I Can Do

Since I don't have Railway CLI access, I can:

1. **Install ngrok** and create public URLs for local testing
2. **Prepare files** for you to manually deploy to Railway
3. **Create Docker containers** for any cloud provider
4. **Generate deployment configs** for other platforms

**Which would you prefer?**

---

## Immediate Action - Let's Use ngrok

I can set this up right now if you want immediate testing:

```bash
# This will:
# 1. Start backend on port 8000
# 2. Start frontend on port 3000
# 3. Give you public URLs for both
# 4. Ready for Playwright testing in 2 minutes
```

Would you like me to proceed with ngrok setup for immediate testing?
