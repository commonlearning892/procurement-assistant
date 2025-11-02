# Comet Browser Frontend & Backend Blueprint: Headed Browser Automation for Procurement with Extension Integration

## Executive Summary

Comet Browser is conceived as a Chromium-based platform that integrates an AI assistant, a composable extension model, and a secure, microservices-backed orchestration layer to enable compliant, real-world automation in headed mode—where a user is present and actively controlling a session. This report translates that vision into an actionable architecture for procurement teams: automating tasks such as vendor onboarding, purchase order (PO) creation, three-way match approvals, and contract intake, while preserving governance, consent, and auditability.

The core platform choices are pragmatic and production-oriented. Chromium’s Blink rendering engine and V8 JavaScript engine provide a standards-compliant, controllable substrate for DOM-level automation and extension support. The frontend is built with React and TypeScript, styled with Tailwind CSS, and organized around an AI Panel and a context manager that binds assistant state to individual tabs. This design is extended by a custom extension API that exposes secure “AI plugin hooks.” Real-time assistant responses stream over WebSockets with REST fallback. Accessibility is a first-class concern, and security controls—Content Security Policy (CSP), DOM sanitization, Shadow DOM encapsulation, and explicit consent flows—guard both user experience and data integrity.

On the backend, Comet adopts microservices in Node.js and Python behind an API Gateway. Service-to-service traffic is protected with mutual TLS (mTLS), and user-facing access uses OAuth2 and OpenID Connect (OIDC). An AI inference cluster based on NVIDIA Triton on H100 GPU pools hosts a portfolio of models (e.g., Llama, R1, GPT-4/5) plus small classifiers and embeddings. A coordinator service slices user actions into the optimal model paths, chunks documents, and handles observability signals in line with privacy requirements (General Data Protection Regulation, GDPR; California Consumer Privacy Act, CCPA). Centralized logging, metrics, and tracing (e.g., ELK, Prometheus-Alertmanager, Sentry) are complemented by privacy/incident logs. The data layer blends PostgreSQL, Redis, and client-side IndexedDB for offline caching and per-tab privacy, with compliance services managing consent, region-based policies, and signals such as Global Privacy Control (GPC).

For procurement, these foundations translate into a stepwise, auditable automation approach. The assistant plans actions using DOM understanding and domain-aware validation, presents a preview for user consent, and then executes steps in a sandboxed worker with detailed logging. The model routing pipeline prioritizes urgency and privacy—small classifiers for triage, local models for sensitive data, and larger models for complex synthesis. Extension integration uses a permission-aware bridge that enforces least privilege while supporting task-specific plugins. Third-party integrations such as Google Drive are handled via scoped OAuth2, enabling document intake and evidence collection under strict per-request permissions.

Strategically, this roadmap reduces operational toil and compliance risk while improving cycle times for routine procurement tasks. The emphasis on headed sessions, explicit consent, region-aware routing, and fine-grained tokens elevates trust and safety, aligning procurement actions with enterprise governance. The platform’s observability and incident logging close the loop, enabling continuous improvement through controlled experiments, release gating, and thorough incident review. The result is an assistant that augments human judgment rather than replacing it—automating steps with clarity and control.

### Scope and Objectives

This report describes the frontend and backend technologies, architectural patterns, API design principles, real-time communication strategies, and deployment and operational practices relevant to implementing procurement automation with browser extension integration in headed mode. It outlines the workflows and controls required to automate DOM-centric tasks (form fills, navigations, multi-page wizards) with explicit user consent and auditable steps. Where details are unspecified (e.g., exact DOM selectors, model endpoint SLAs, compliance matrices), the report flags information gaps to be addressed during implementation hardening.

## Frontend Architecture Deep Dive

Comet’s frontend layers a modern React UI and a context-rich AI Panel over the Chromium engine. The AI Panel is tab-scoped and stateful, designed to reason about the current page, available actions, and user permissions. Extensions are first-class citizens: they can contribute tools, rendering surfaces, and AI plugin hooks while honoring Chromium’s extension model and Comet’s custom bridging API. Real-time updates flow through WebSockets; REST endpoints serve as fallbacks or for idempotent operations. Accessibility is built into the design system, enabling keyboard-first and voice-enabled flows without sacrificing performance.

### Browser Core (Chromium/Blink/V8) & Extension Compatibility

Chromium offers robust DOM APIs and a well-documented extension ecosystem, which is essential for stable selector strategies and cross-site consistency. The V8 engine underpins high-performance JavaScript execution required for real-time UI updates and inference-driven components. Comet leverages Chromium’s extension APIs to host plugins and expose a custom extension API with AI plugin hooks. These hooks allow extensions to register capabilities—such as parsing a vendor form or enriching a contract snippet—while the core AI Panel coordinates how and when those capabilities are invoked. The extension model ensures separation of concerns: extensions contribute domain-specific logic, Comet provides orchestration, permissions, and audit.

### UI Stack: React + TypeScript + Tailwind CSS

React with TypeScript provides predictable componentization and type safety across a complex interface. Tailwind CSS standardizes styling and theming and supports fast iteration for accessibility improvements such as scaling, color contrast adjustments, and keyboard focus outlines. The AI Panel is implemented as a sidebar that is “tab-aware,” using a per-tab Context provider to keep assistant history, DOM snapshots, and user preferences scoped to the active session. This approach improves determinism and reduces leakage across tabs or windows, which is particularly important in procurement contexts where multi-account sessions and confidentiality matter.

### Real-time Communication: WebSockets with REST Fallback

Assistant responses stream over WebSockets to minimize latency and enable incremental updates. This is crucial for summarization, entity extraction, and step-by-step automation plans that unfold in the sidebar. REST endpoints remain essential for idempotent commands, retries, and offline queuing. Comet’s context manager—running in the browser—coordinates message ordering, deduplication, and per-tab multiplexing so that events in one tab do not interfere with another. This design supports continuity across transient network issues and allows users to resume sessions with context intact.

### Security & Accessibility Controls

Security is woven into the UI. CSP headers reduce script injection risk; DOM sanitization and Shadow DOM isolate plugin-rendered content; and a fine-grained permission and consent UI informs users about assistant actions and data access. Accessibility standards (ARIA roles, keyboard navigation, and voice commands via the Web Speech API) ensure that procurement users can steer automation with confidence—even when performing hands-free review steps. Taken together, these controls promote trust: users understand what the assistant will do, why, and with which data.

## Backend Architecture Deep Dive

Comet’s backend follows a microservices pattern in Node.js and Python, orchestrated behind an API Gateway. The gateway terminates external traffic, applies OAuth2 for user-facing access, and enforces mTLS for service-to-service calls. The AI inference layer uses NVIDIA Triton on H100 GPU pools to host LLMs and small models. A coordinator service determines model routing based on task type, urgency, and privacy constraints. Compliance services implement GDPR/CCPA obligations, and observability is centralized across logs, metrics, traces, and privacy-focused incident logs.

### Microservices Topology & Gateway Security

The microservices topology isolates concerns: orchestration, inference routing, compliance, data access, and integration adapters. An API Gateway fronts all services, mediating authentication and authorization, providing rate limits, and shaping traffic. OAuth2 governs user access; mTLS ensures internal calls are authenticated and encrypted. This pattern improves resilience and evolvability: teams can ship changes to individual services while the gateway maintains a consistent security posture.

### AI Inference Cluster & Model Routing

The AI inference cluster employs NVIDIA Triton on H100 GPU pools. This platform supports multiple LLMs—including Llama and R1, and commercial options such as GPT-4/5—plus small classifiers and embeddings for triage and enrichment. The coordinator microservice decomposes a user action into sub-tasks, applies privacy-aware routing (e.g., local model for sensitive content, cloud model for open-domain synthesis), and chunks documents to fit model constraints. This pipeline balances quality, cost, and latency while preserving compliance.

### Authentication & Identity via OIDC

OIDC enables single sign-on and federation, including Google and enterprise identity providers. Identity tokens propagate to the gateway and services via standard flows, enabling fine-grained authorization at the method and resource level. For third-party integrations such as Google Drive, OAuth2 scopes constrain access, and tokens are stored securely. In procurement, this means the assistant can read only the documents the user explicitly approves, for the duration required, and nothing more.

### Data Layer & Privacy Compliance

Data at rest is encrypted in PostgreSQL and Redis; client-side IndexedDB provides local caching and offline support. Sharding on both client and server supports privacy boundaries and performance scaling. A dedicated compliance microservice manages region constraints, consent state, age-related policies, and GPC signals. Audit trails record anonymized telemetry and access events; incident logs capture privacy-sensitive operations with sufficient detail for forensic review and regulatory reporting.

### Observability & Incident Logging

Observability includes central logging, metrics, and tracing with a privacy lens. Errors and performance issues flow to tools such as Sentry and an ELK stack, while Prometheus and Alertmanager drive alerting. Privacy/incident logs are segregated and access-controlled, aligning operational readiness with regulatory obligations. This foundation supports compliance reporting and continuous improvement of the assistant’s reliability and safety.

## API Design Principles

Comet’s APIs prioritize security, privacy, and operability. Gateway-mediated access, OAuth2/OIDC, and mTLS establish strong identity and transport guarantees. Streaming interfaces and consistent eventing enable real-time UX, while REST endpoints provide predictable, idempotent behavior for automation steps. Compliance services expose interfaces to record consent and route requests by region and policy, and privacy-preserving telemetry powers anomaly detection without overexposing personal data.

### Gateway-Mediated Access & OAuth2/OIDC

All external traffic flows through the gateway. OAuth2 scopes and OIDC claims drive authorization decisions, ensuring least-privilege access at the service and method level. Tokens follow standard lifecycles and rotation policies, and internal calls are secured with mTLS. This consistent approach reduces the blast radius of credential compromise and simplifies policy audits.

### Streaming & Idempotent Design

WebSockets support server-to-client streaming for assistant responses and action logs. REST endpoints act as a fallback or for commands that benefit from idempotent semantics and explicit retries. Structured events—complete with identifiers and timestamps—allow the frontend to correlate streaming updates with user actions and service responses. This design improves reliability and observability in multi-step automations.

### Compliance & Audit Interfaces

Compliance services provide endpoints to record consent, store region constraints, and signal GPC preferences. Audit interfaces emit privacy-aware events for model inferences, data access, and automation steps. These interfaces enable external oversight and internal reviews while preserving user privacy through anonymization and opt-in controls.

## Real-time Communication Patterns

Comet’s real-time architecture optimizes for responsiveness and resilience. WebSockets power assistant streaming and live action previews; REST ensures predictable retries and offline queuing. The in-browser context manager sequences events per tab, maintaining consistent state even under fluctuating network conditions. The goal is to keep the user informed, in control, and able to pause or roll back actions without losing context.

### Session Context & Multiplexing

Each browser tab maintains its own context provider, scoping assistant history and DOM snapshots to the active session. The context manager orders events, de-duplicates messages, and ensures that only the relevant tab processes automation events. This approach reduces cross-tab interference and supports parallel workflows—such as reviewing a vendor profile in one tab while automating a PO in another—without risk of state leakage.

### Fallback & Offline Support

When WebSockets are unavailable, REST endpoints allow the assistant to queue requests locally (e.g., in IndexedDB) and synchronize when connectivity returns. Idempotency keys prevent duplicate actions, ensuring that retries do not create unintended side effects. For procurement workflows, this pattern is critical: a network handoff during a multi-step automation should not result in duplicate records or inconsistent approvals.

## Headed Browser Automation Implementation

Comet’s automation model is designed for transparency and control. The assistant observes and interprets the DOM to plan actions, validates input, and executes steps with explicit consent. It streams progress, presents previews, and maintains audit trails—enabling rollbacks and reviews. Small classifiers and local models augment the assistant when privacy is paramount, while larger models handle complex synthesis and reasoning.

### DOM Extraction, Planning & Validation

The assistant extracts page elements and content via DOM APIs, constructing an action plan for form fills, navigations, and uploads. Validation checks—such as matching vendor IDs or verifying PO totals—guard against erroneous submissions. For procurement tasks, these checks are essential: the assistant must confirm that a contract term matches a policy threshold or that a vendor’s tax ID is valid before it proposes an automation step.

### Consent & Sandbox Execution

Every automation action begins with a consent dialog that shows a preview—highlighting fields, describing the rationale, and listing data sources. The user approves each step or pauses, edits, and resumes. Execution occurs in a sandboxed background worker to isolate side effects from the main UI thread. This worker logs every action in detail, including timestamps, selectors, and input values (sanitized), forming the basis for audits and rollbacks.

### Extension Hooks & Capability Plugins

Custom extension API hooks enable capability plugins to register parsers, validators, and tools. For procurement, plugins might map supplier portal fields or integrate with contract analysis engines. The extension bridge enforces permissions so that plugins only access the data and actions they require. This keeps the core assistant lightweight while enabling domain-specific enhancements without compromising security or governance.

### Audit Trail & Undo/Redo

The assistant captures a comprehensive log of automation events with identifiers, timestamps, and sanitized payloads. Undo/redo semantics roll back state changes in the application and, where feasible, in third-party systems through compensating actions. For procurement, this design reduces risk: if an approval was issued in error, the assistant can present a clear, reviewable history and help the user initiate remediation.

## Procurement Automation Scenarios

Comet’s design aligns naturally with common procurement workflows. It brings order to multi-step, cross-page tasks, enforces consent at each decision point, and leaves a clear audit trail. The assistant acts as an expert co-pilot: planning steps, validating inputs, and performing DOM-level actions while deferring to the user for final approvals and exceptions.

### Vendor Onboarding

Vendor onboarding often involves scanning a supplier’s website, completing profile forms, and uploading certifications. The assistant parses the vendor’s portal, proposes mapped fields, and asks for consent before submission. It then executes steps, including file uploads and attestations, while logging the entire process. When connecting third-party data sources, the assistant uses scoped tokens and presents the user with per-request permissions to maintain control.

### Purchase Order Creation

For PO creation, the assistant extracts line items, prices, and tax details from source documents, validates totals, and presents a draft for approval. It can push the draft to an ERP or supplier portal, streaming status updates. Where policy thresholds apply, the assistant highlights them and escalates for manual review if needed. The automation respects privacy boundaries by routing sensitive data to local models and using cloud models only when necessary.

### Three-way Match & Approval

The assistant compares invoice details to PO and goods receipt notes, highlighting discrepancies such as price mismatches or missing fields. It proposes approvals or escalations based on configured thresholds and policy rules, providing clear citations and references. The user reviews the match, overrides as needed, and approves or rejects with full context recorded for audit.

### Contract Intake & Review

Contract intake involves ingesting documents from sources like Google Drive, extracting clauses and entities, and summarizing obligations. The assistant streams an analysis with citations and highlights risky terms. Before submitting for legal review or storing in a repository, it requests explicit consent and includes a complete audit trail—document versions, extracted entities, and model summaries—so that reviewers can trace every inference.

## Deployment Strategies

Comet’s platform deploys as containerized microservices on Kubernetes, fronted by an API Gateway. Release practices prioritize stability: canary and blue/green deployments, feature flags, and staged rollouts reduce risk. Observability hooks—logs, metrics, traces, and alerts—are integrated into each service. Privacy and incident logs are segregated for controlled access. The environment supports experiment-driven optimization with A/B testing for model choices, prompt strategies, and automation heuristics.

### Kubernetes & Service Mesh Considerations

Stateless services scale horizontally, while stateful components rely on persistent volumes and carefully managed failover. API Gateway policies enforce routing, rate limits, and authentication. Secrets are handled via dedicated mechanisms with rotation policies; all traffic between services is protected by mTLS. This baseline yields a resilient, evolvable platform that can absorb growth in automation demand without sacrificing security posture.

## Integration with Third-Party Systems

Comet integrates with third-party systems through secure OAuth2 flows that constrain scope and duration. Tokens are stored securely, and permissions are visible and revocable. For procurement, this enables controlled access to documents, ERP actions, and supplier portals. The assistant requests the minimum access needed for each task and transparently records the scope and duration of data use.

### Google Drive Integration Example

During a Google Drive connect flow, the backend completes OAuth2 with the user’s consent, stores tokens in a secure keychain, and exposes only the required scopes. The AI agent can retrieve or analyze documents with explicit per-request permissions. The assistant records an audit trail of every access and action, aligning operational utility with privacy governance. If the user revokes access, subsequent requests fail gracefully, and the system informs the user of the impact on running automations.

## Security, Privacy, and Compliance

Comet embeds security and privacy into every layer. CSP, sanitization, and Shadow DOM isolate untrusted content and reduce attack surface. OAuth2/OIDC and mTLS ensure robust authentication and encrypted transport. Consent UIs make automation decisions clear and reversible. Compliance services govern region-specific policies and respond to privacy requests. Audit logs and anonymized telemetry support regulatory reporting and continuous improvement.

### Consent, Data Minimization, and Region-Aware Policies

The platform collects only the data necessary for each task and presents a minimal set of choices for consent. Compliance services route requests to the appropriate region and apply local constraints. Telemetry is opt-in where possible and anonymized when used for performance analysis. Region-aware routing ensures that sensitive procurement data is processed on compliant infrastructure, preserving user trust and regulatory alignment.

## Observability and Incident Response

Operational readiness is achieved through unified logging, metrics, and tracing. Alerts route issues to on-call responders, while privacy/incident logs record sensitive events with strong access controls. Release gates, canary deployments, and feature flags limit the blast radius of changes. After any incident, postmortems produce concrete improvements in automation reliability, model routing, and security posture.

## Risks and Mitigations

Headless mode offers speed but sacrifices human judgment. In procurement, the risks of misinterpretation or silent failures outweigh the benefits. Headed mode, with explicit consent and live previews, reduces those risks. Model drift and inference errors are mitigated through staged actions, human-in-the-loop checkpoints, and domain-specific validators. Privacy risks are reduced through region-aware routing, anonymized telemetry, and token minimization. Operational risks—deployment regressions or service degradation—are contained through canary releases, observability, and rapid rollbacks. Finally, extension APIs introduce an integration surface; strict permission boundaries and audits keep that surface secure and manageable.

## Information Gaps

Several details require clarification before production hardening:

- Precise DOM selectors, action libraries, and step granularity for procurement flows (e.g., ERP portals, supplier websites).
- Concrete API contracts for extension hooks (method names, permission scopes, event payloads).
- Detailed performance SLOs (latency, throughput) and model endpoint SLAs.
- Compliance implementation specifics (data retention windows, regional routing policies, DSR workflows).
- Token storage details (key management, rotation cadence) and secrets management tooling.
- Kubernetes resource profiles (GPU/CPU quotas, autoscaling thresholds) and release strategies beyond high-level guidance.
- Concrete observability instrumentation (traces, metrics, logs) and alert thresholds.
- Model routing criteria and privacy controls per data type and region.
- Incident response playbooks and postmortem templates.

Addressing these gaps will strengthen governance, reduce operational risk, and accelerate adoption across procurement teams.

## Conclusion

Comet Browser’s blueprint unites headed browser automation, a secure extension ecosystem, and a privacy-first backend to deliver reliable procurement automation. The platform’s architecture—grounded in Chromium, React, WebSockets, microservices, and an AI inference cluster—creates the conditions for safe, transparent, and auditable automation. The result is an assistant that understands context, asks for permission, and logs every step: a co-pilot that aligns with enterprise governance and delivers tangible efficiency gains in procurement workflows.