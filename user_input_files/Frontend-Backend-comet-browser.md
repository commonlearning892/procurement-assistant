# Comet Browser Frontend & Backend Technical Blueprint

---

## 1. Frontend Architecture
- **Browser Core**: Chromium, leveraging Blink engine for rendering, V8 for JavaScript.
- **UI Framework**: React with TypeScript. Tailwind CSS for design system.
- **AI Panel**: React-based sidebar component with cross-tab, contextual state. Context provider for per-tab AI context/history. Hotkey and voice command integrations (Web Speech API).
- **Extension Support**: Chrome extensions fully supported via Chromium layer. Custom extension API for direct AI plugin hooks.
- **Accessibility**: ARIA standards; keyboard/voice navigation; custom scaling and color themes.
- **Real-time Communication**: WebSockets for in-browser/cloud AI communication with fallback to REST.
- **Security**: CSP injection, DOM sanitization, Shadow DOM encapsulation for plugins/AI content, fine-grained permission and consent UIs.

---

## 2. Backend Architecture
- **Microservices** on Node.js and Python, deployed via Kubernetes. All services behind API Gateway, with mTLS and OAuth2.
- **AI Inference Cluster**: Nvidia Triton (H100 GPU pools) orchestrates LLMs (Llama, R1, GPT-4/5) and small classifier/embedding models. Each user action routed to the optimal model per type/urgency/privacy. Context and document chunking handled by coordinator microservice.
- **Authentication & Identity**: OIDC-based auth (Google, professional SSO/federated ID).
- **Data Layer**: Encrypted data at rest (Postgres, Redis, IndexedDB local for cache/offline use), client-side and server-side sharding for privacy control. Full GDPR/CCPA compliance.
- **Privacy/Compliance**: Dedicated compliance microservice manages region, age, consent, UOOM/GPC headers, and privacy requests. Access logs/anonymized telemetry events for audits (opt-in only).
- **Observability**: Central logging, metrics, tracing stack (ELK/Prometheus-Alertmanager, Sentry for errors, dedicated privacy/incident logs).

---

## 3. Key Workflows Example
1. **User triggers AI summary**: React sidebar submits request through in-browser context manager → backend orchestrator routes to cloud LLM or local model → AI result streamed back via WebSockets → Rendered in sidebar with citations, undo, share options.
2. **Agentic Automation**: User approves assistant to fill forms → DOM content extracted & validated, AI plans action → explicit user consent dialog with preview → automation executes step-by-step in sandboxed background worker, logs action for audit.
3. **Third-party API Integration**: User connects Google Drive → OAuth2 handshake on backend, token stored in keychain → AI agent can access only-scoped data with per-tab, per-request permission.

---
