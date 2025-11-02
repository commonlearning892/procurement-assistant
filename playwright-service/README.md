# Comet Playwright Automation Service

A production-ready Node.js service for automated supplier website scraping using Playwright, following the user agency model for legal compliance.

## Features

- ✅ Real browser automation with Playwright
- ✅ Support for 3 major suppliers: HD Supply, Grainger, Lowe's
- ✅ User agency model compliance (transparent, user-controllable)
- ✅ Rate limiting and respectful scraping
- ✅ Screenshot capture for audit trails
- ✅ WebSocket real-time updates
- ✅ REST API for automation
- ✅ Health checks and monitoring
- ✅ Emergency stop functionality
- ✅ Production-ready with Docker

## Architecture

```
Frontend (React)
    ↓ WebSocket/REST API
Playwright Service (Node.js + Browser)
    ↓ Real Browser Automation
Supplier Websites (Full JavaScript execution)
```

## Quick Start

### Local Development

1. **Install dependencies:**
```bash
npm install
```

2. **Install Playwright browsers:**
```bash
npx playwright install chromium
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start the service:**
```bash
npm run dev
```

The service will be available at `http://localhost:3001`

### Testing the Service

**Health Check:**
```bash
curl http://localhost:3001/health
```

**List Supported Suppliers:**
```bash
curl http://localhost:3001/suppliers
```

**Test Search:**
```bash
curl -X POST http://localhost:3001/search \
  -H "Content-Type: application/json" \
  -d '{
    "suppliers": ["hdsupply.com", "grainger.com"],
    "query": "air filter",
    "sessionId": "test-123"
  }'
```

## Deployment Options

### Option A: Railway (Recommended)

Railway provides the easiest deployment with automatic builds and scaling.

1. **Install Railway CLI:**
```bash
npm install -g @railway/cli
```

2. **Login and Initialize:**
```bash
railway login
railway init
```

3. **Configure Environment Variables:**
```bash
railway variables set PLAYWRIGHT_HEADLESS=true
railway variables set NODE_ENV=production
```

4. **Deploy:**
```bash
railway up
```

**Railway Configuration (railway.toml):**
```toml
[build]
builder = "NIXPACKS"

[deploy]
healthcheckPath = "/health"
healthcheckTimeout = 300
restartPolicyType = "ON_FAILURE"
```

### Option B: Render

1. **Create account at render.com**

2. **Create Web Service:**
   - Connect your GitHub repository
   - Build Command: `npm install && npx playwright install chromium`
   - Start Command: `npm start`
   - Instance Type: Standard or higher (required for headless browser)

3. **Environment Variables:**
   - `PLAYWRIGHT_HEADLESS: true`
   - `NODE_ENV: production`
   - `PORT: 10000` (Render assigns this)

### Option C: Fly.io

1. **Install Fly CLI:**
```bash
curl -L https://fly.io/install.sh | sh
```

2. **Launch Application:**
```bash
fly launch
```

3. **Deploy:**
```bash
fly deploy
```

**Fly.io Configuration (fly.toml):**
```toml
[build]
  dockerfile = "Dockerfile"

[[services]]
  internal_port = 3001
  protocol = "tcp"

  [[services.ports]]
    handlers = ["http"]
    port = 80

  [[services.ports]]
    handlers = ["tls", "http"]
    port = 443

[env]
  PORT = "3001"
```

### Option D: Docker Deployment

1. **Build Docker Image:**
```bash
docker build -t comet-playwright-service .
```

2. **Run Container:**
```bash
docker run -p 3001:3001 \
  -e PLAYWRIGHT_HEADLESS=true \
  -e NODE_ENV=production \
  comet-playwright-service
```

## API Reference

### REST Endpoints

#### Health Check
```http
GET /health
```
Returns service status and browser connectivity.

#### List Suppliers
```http
GET /suppliers
```
Returns list of supported supplier websites.

#### Search Products
```http
POST /search
Content-Type: application/json

{
  "suppliers": ["hdsupply.com", "grainger.com", "lowes.com"],
  "query": "air filter",
  "sessionId": "optional-session-id"
}
```

#### Scrape Specific Supplier
```http
POST /scrape/{supplier}
Content-Type: application/json

{
  "query": "air filter",
  "sessionId": "optional-session-id"
}
```

#### Emergency Stop
```http
POST /emergency-stop
```
Immediately stops all automation operations.

### WebSocket Events

#### Client → Server

**Execute Search:**
```javascript
socket.emit('execute_search', {
  sessionId: 'unique-id',
  suppliers: ['hdsupply.com', 'grainger.com'],
  query: 'air filter'
});
```

#### Server → Client

**Progress Updates:**
```javascript
socket.on('progress', (data) => {
  console.log(`Progress: ${data.progress}% - ${data.message}`);
});
```

**Supplier Complete:**
```javascript
socket.on('supplier_complete', (data) => {
  console.log(`${data.supplier} completed:`, data.result);
});
```

**Search Complete:**
```javascript
socket.on('search_complete', (data) => {
  console.log('All suppliers completed:', data.results);
});
```

## Integration with Supabase

Update existing Supabase Edge Functions to use the Playwright service:

```typescript
// In scrape-hdsupply/index.ts
const playwrightUrl = Deno.env.get('PLAYWRIGHT_SERVICE_URL');

// Call Playwright service
const response = await fetch(`${playwrightUrl}/scrape/hdsupply`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${Deno.env.get('PLAYWRIGHT_API_KEY')}`
  },
  body: JSON.stringify({ query, sessionId })
});

const data = await response.json();
```

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Service port | `3001` |
| `PLAYWRIGHT_HEADLESS` | Run browser headless | `true` |
| `NODE_ENV` | Environment | `development` |
| `ALLOWED_ORIGINS` | CORS origins | `*` |
| `PLAYWRIGHT_API_KEY` | API authentication | - |
| `SUPABASE_URL` | Supabase project URL | - |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service key | - |

## Monitoring and Logs

### Health Monitoring
- Endpoint: `/health`
- Returns: Service status, browser connectivity, uptime
- Use for: Load balancer health checks

### Logging
- Application logs: Console output
- Screenshots: `./screenshots/` directory
- Request logs: Include session IDs for tracing

### Error Handling
- Automatic retry logic for transient failures
- Graceful degradation when suppliers are unavailable
- Comprehensive error reporting

## Security Considerations

1. **API Authentication:** Require API keys for production use
2. **Rate Limiting:** Built-in rate limiting prevents abuse
3. **Input Validation:** Sanitize all search queries
4. **HTTPS Only:** Use HTTPS in production
5. **Browser Sandboxing:** Run in isolated browser contexts
6. **Transparent User Agent:** Identify automation respectfully

## Troubleshooting

### Common Issues

**Browser initialization fails:**
- Check system resources (memory, disk space)
- Verify Docker has sufficient resources (for containerized deployments)
- Check browser compatibility

**Suppliers blocking requests:**
- Increase delays between requests
- Implement CAPTCHA solving if necessary
- Consider rotating user agents

**Performance issues:**
- Enable resource blocking for images/media
- Use headless mode for faster execution
- Implement connection pooling

### Debug Mode
```bash
DEBUG=playwright:* npm start
```

## Production Checklist

- [ ] Configure environment variables
- [ ] Set up monitoring and alerting
- [ ] Configure rate limiting
- [ ] Enable HTTPS
- [ ] Set up log aggregation
- [ ] Configure auto-scaling (if using cloud platform)
- [ ] Test emergency stop functionality
- [ ] Verify all supplier integrations
- [ ] Load test with concurrent requests
- [ ] Set up backup/recovery procedures

## Support

For issues and questions:
1. Check the troubleshooting section
2. Review application logs
3. Test individual supplier endpoints
4. Verify environment configuration
5. Test health check endpoint

## License

Proprietary - Comet Procurement System