#!/bin/bash

# Initialize Playwright Coordination Service
# This script sets up the environment and installs necessary dependencies

set -e

echo "🚀 Initializing Playwright Coordination Service..."

# Navigate to the service directory
cd "$(dirname "$0")"

# Create logs directory
echo "📁 Creating logs directory..."
mkdir -p logs
chmod 755 logs

# Install Node.js dependencies
echo "📦 Installing Node.js dependencies..."
npm install

# Install Playwright browsers
echo "🌐 Installing Playwright browsers..."
npx playwright install chromium

# Copy environment file if it doesn't exist
if [ ! -f .env ]; then
    echo "⚙️ Creating environment file..."
    cp .env.example .env
    echo "✅ Created .env from .env.example"
    echo "📝 Please review and customize .env file as needed"
else
    echo "✅ Environment file already exists"
fi

# Create a simple startup script
echo "📄 Creating startup scripts..."

cat > start.sh << 'EOF'
#!/bin/bash
echo "Starting Playwright Coordination Service..."
npm start
EOF

cat > dev-start.sh << 'EOF'
#!/bin/bash
echo "Starting Playwright Coordination Service in development mode..."
npm run dev
EOF

chmod +x start.sh dev-start.sh

echo ""
echo "✅ Playwright Coordination Service initialization complete!"
echo ""
echo "📋 Next steps:"
echo "   1. Review and customize the .env file if needed"
echo "   2. Start the service: ./start.sh"
echo "   3. Or start in development mode: ./dev-start.sh"
echo "   4. Test the service: node test-coordination.js"
echo ""
echo "🌐 Service will be available at:"
echo "   - REST API: http://localhost:3001"
echo "   - WebSocket: ws://localhost:8080/ws"
echo ""
echo "📖 API Documentation:"
echo "   - Health: GET http://localhost:3001/health"
echo "   - Status: GET http://localhost:3001/status"
echo "   - Suppliers: GET http://localhost:3001/suppliers"
echo ""
