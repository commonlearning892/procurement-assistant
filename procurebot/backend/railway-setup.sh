#!/bin/bash
# Railway Deployment Setup Script for ProcureBot
# This script prepares the application for Railway deployment

set -e

echo "🚀 Setting up ProcureBot for Railway deployment..."

# Navigate to backend directory
cd "$(dirname "$0")"

echo "📦 Installing Poetry (if not installed)..."
if ! command -v poetry &> /dev/null; then
    pip install poetry
fi

echo "📋 Generating requirements.txt from pyproject.toml..."
poetry export -f requirements.txt --output requirements.txt --without-hashes

echo "✅ Railway configuration prepared"

# Check if we're in the correct directory
if [ ! -f "railway.toml" ]; then
    echo "❌ Error: railway.toml not found. Please run this script from the backend directory."
    exit 1
fi

if [ ! -f "app/main.py" ]; then
    echo "❌ Error: app/main.py not found. Please run this script from the backend directory."
    exit 1
fi

echo ""
echo "✅ Deployment preparation complete!"
echo ""
echo "📋 Next steps:"
echo "1. railway login"
echo "2. railway init"
echo "3. railway up"
echo ""
echo "🔧 Required environment variables:"
echo "- SUPABASE_URL"
echo "- SUPABASE_ANON_KEY" 
echo "- SUPABASE_SERVICE_ROLE_KEY"
echo "- OPENAI_API_KEY"
echo "- ANTHROPIC_API_KEY"
echo "- SECRET_KEY"
echo ""
echo "🎯 To set environment variables:"
echo "railway variables set SUPABASE_URL=https://vvuxekbdazlgbdzelmpy.supabase.co"
echo "railway variables set OPENAI_API_KEY=your_openai_key"
echo "railway variables set ANTHROPIC_API_KEY=your_claude_key"
echo "railway variables set SECRET_KEY=your-secret-jwt-key"
