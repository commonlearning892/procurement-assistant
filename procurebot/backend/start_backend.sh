#!/bin/bash
# ProcureBot Backend Startup Script with AI Integration
# This script properly configures environment variables and starts the FastAPI backend

set -e  # Exit on error

echo "🚀 Starting ProcureBot Backend with AI Integration..."

# Navigate to backend directory
cd "$(dirname "$0")"

# Export AI API keys from system environment
export OPENAI_API_KEY="${OPENAI_API_KEY}"
export CLAUDE_API_KEY="${CLAUDE_API_KEY}"
export ANTHROPIC_API_KEY="${CLAUDE_API_KEY}"

# Export Supabase credentials
export SUPABASE_URL="https://vvuxekbdazlgbdzelmpy.supabase.co"
export SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA4MzAsImV4cCI6MjA3NzM0NjgzMH0.xjdAOFWAGm2nfaxvQvCRqy3DGJVvIVpYvd84HlJoi3c"
export SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ2dXhla2JkYXpsZ2JkemVsbXB5Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MTc3MDgzMCwiZXhwIjoyMDc3MzQ2ODMwfQ.X0fP8RhPNy-VBXSN5USkxpk11m_cYeAARzD3CoXrwaY"

# Verify critical environment variables
if [ -z "$OPENAI_API_KEY" ]; then
    echo "❌ ERROR: OPENAI_API_KEY is not set"
    echo "Please provide your OpenAI API key"
    exit 1
fi

if [ -z "$CLAUDE_API_KEY" ]; then
    echo "❌ ERROR: CLAUDE_API_KEY is not set"
    echo "Please provide your Anthropic Claude API key"
    exit 1
fi

echo "✅ Environment variables configured"
echo "✅ OpenAI API Key: ${OPENAI_API_KEY:0:20}...${OPENAI_API_KEY: -4}"
echo "✅ Claude API Key: ${CLAUDE_API_KEY:0:20}...${CLAUDE_API_KEY: -4}"
echo "✅ Supabase URL: $SUPABASE_URL"

# Install dependencies if needed
if [ ! -d "venv" ]; then
    echo "📦 Creating virtual environment..."
    python3 -m venv venv
fi

# Activate virtual environment
source venv/bin/activate

# Install/upgrade dependencies
echo "📦 Installing dependencies..."
pip install -q fastapi uvicorn websockets sqlalchemy pydantic httpx openai anthropic redis python-dotenv

echo ""
echo "🎯 Starting FastAPI server..."
echo "📡 API Docs: http://localhost:8000/docs"
echo "🔌 WebSocket: ws://localhost:8000/api/v1/conversations/ws"
echo ""

# Start the server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
