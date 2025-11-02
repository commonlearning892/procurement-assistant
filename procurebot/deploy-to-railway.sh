#!/bin/bash

# ProcureBot Railway Deployment Script
# This script automates Railway CLI deployment

set -e

echo "========================================"
echo "ProcureBot Railway Deployment Script"
echo "========================================"
echo ""

# Check if Railway CLI is installed
if ! command -v railway &> /dev/null; then
    echo "ERROR: Railway CLI is not installed"
    echo ""
    echo "Install it with one of these methods:"
    echo "  - macOS/Linux: brew install railway"
    echo "  - npm: npm install -g @railway/cli"
    echo "  - Windows: scoop install railway"
    echo ""
    exit 1
fi

# Check if user is logged in
if ! railway whoami &> /dev/null; then
    echo "You need to login to Railway first"
    railway login
fi

echo "Step 1: Deploying Backend..."
echo "----------------------------"
cd backend

# Check if already linked to a project
if [ ! -f ".railway" ]; then
    echo "Creating new Railway project..."
    railway init
fi

# Set environment variables
echo "Setting backend environment variables..."
railway variables set SUPABASE_URL="https://vvuxekbdazlgbdzelmpy.supabase.co"
railway variables set SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA4MzAsImV4cCI6MjA3NzM0NjgzMH0.xjdAOFWAGm2nfaxvQvCRqy3DGJVvIVpYvd84HlJoi3c"
railway variables set SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTc3MDgzMCwiZXhwIjoyMDc3MzQ2ODMwfQ.X0fP8RhPNy-VBXSN5USkxpk11m_cYeAARzD3CoXrwaY"
railway variables set DATABASE_URL="postgresql://postgres.vvuxekbdazlgbdzelmpy:2kGRwKlZdW5wrqWh@aws-0-us-west-1.pooler.supabase.com:6543/postgres?sslmode=require"
railway variables set ENVIRONMENT="production"
railway variables set DEBUG="false"
railway variables set LOG_LEVEL="INFO"
railway variables set SECRET_KEY="procurebot-secret-$(date +%s)"
railway variables set ALLOWED_ORIGINS='["*"]'

# Prompt for API keys
echo ""
echo "Please provide your API keys:"
read -p "OpenAI API Key: " OPENAI_KEY
read -p "Anthropic API Key: " ANTHROPIC_KEY

railway variables set OPENAI_API_KEY="$OPENAI_KEY"
railway variables set ANTHROPIC_API_KEY="$ANTHROPIC_KEY"

# Deploy backend
echo "Deploying backend..."
railway up

# Get backend URL
BACKEND_URL=$(railway domain)
echo "Backend deployed at: $BACKEND_URL"

echo ""
echo "Step 2: Deploying Frontend..."
echo "-----------------------------"
cd ../frontend

# Create new service for frontend
if [ ! -f ".railway" ]; then
    echo "Creating new Railway service for frontend..."
    railway init
fi

# Set frontend environment variables
echo "Setting frontend environment variables..."
railway variables set NEXT_PUBLIC_API_URL="https://$BACKEND_URL"
railway variables set NODE_ENV="production"

# Deploy frontend
echo "Deploying frontend..."
railway up

# Get frontend URL
FRONTEND_URL=$(railway domain)
echo "Frontend deployed at: $FRONTEND_URL"

echo ""
echo "Step 3: Updating CORS Configuration..."
echo "---------------------------------------"
cd ../backend

# Update CORS to include frontend URL
railway variables set ALLOWED_ORIGINS="[\"https://$FRONTEND_URL\",\"http://localhost:3000\"]"

echo ""
echo "========================================"
echo "Deployment Complete!"
echo "========================================"
echo ""
echo "Backend URL:  https://$BACKEND_URL"
echo "Frontend URL: https://$FRONTEND_URL"
echo "API Docs:     https://$BACKEND_URL/docs"
echo "WebSocket:    wss://$BACKEND_URL/api/v1/conversations/ws"
echo ""
echo "Test Credentials:"
echo "  Email: test@example.com"
echo "  Password: demo123"
echo "  Company: acme"
echo ""
echo "Next steps:"
echo "1. Visit https://$FRONTEND_URL"
echo "2. Login with test credentials"
echo "3. Test AI conversation features"
echo "4. Run Playwright tests with these URLs"
echo ""
