#!/bin/bash

# Comet Extension Server - Quick Start Script
# This script automates the setup and start of the extension server

echo "🚀 Comet Extension Server - Quick Start"
echo "========================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed"
    echo "   Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "✅ Node.js $(node --version) detected"
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: package.json not found"
    echo "   Please run this script from the extension-server directory"
    exit 1
fi

echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed"
echo ""

echo "🔧 Starting extension server..."
echo "   - WebSocket: ws://localhost:3001/ws"
echo "   - Health: http://localhost:3001/api/health"
echo ""
echo "   Press Ctrl+C to stop the server"
echo ""

# Start the server
npm start
