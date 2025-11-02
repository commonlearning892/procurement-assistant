# Comet Browser Procurement Implementation: Foundational Research Synthesis

## Executive Summary & Narrative Arc

Comet Browser, as conceived across the analyzed sources, establishes a coherent foundation for agentic, headed browser automation in procurement: the user-visible browser session remains the locus of control; the assistant proposes and acts only with explicit, stepwise approvals; privacy is enforced through device-first processing and transparent cloud-processing indicators; and integrations operate under granular, revocable permissions. These design choices align with the realities of supplier interactions—varied portals, multi-step forms, and cross-origin workflows—while grounding automation in human judgment and auditability. The architecture layers a React assistant panel over Chromium, uses an event-driven API gateway to coordinate agents, orchestrates hybrid local/cloud artificial intelligence (AI), and standardizes action execution through a consent-gated worker. The result is an automation substrate that is both powerful and governable, engineered for traceability and reversibility.

For procurement leaders, the narrative arc is straightforward. Existing workflows rely heavily on manual navigation and data entry across supplier websites and internal tools. Comet reframes these into assisted research, structured extraction, and step-guided execution that always preserves user agency. Sensitive actions—onboarding submissions, RFx responses, purchase commitments—are protected by explicit confirmations. The assistant streams rationale and citations, not just outcomes, enabling faster, more confident decisions. Privacy-first defaults ensure device-first processing in private mode, with clear indicators and controls when cloud models are invoked. In short, Comet provides the scaffolding for automation that is transparent, reversible, and defensible in audits.

Cross-cutting patterns underpin this approach. Legal-safe automation patterns incorporate Terms of Service (ToS) respect and Global Privacy Control (GPC) honoring; multi-process isolation and sandboxing reduce the blast radius of errors; hybrid AI routing balances performance with privacy; and audit logging ties every action to user approvals and system decisions. Taken together, these controls form an operational blueprint that reduces risk while increasing throughput, with explicit consent gating and observability as the bedrock for trust and scale[^18][^19][^29].

Scope note. The synthesis spans eight inputs: Behavior-Driven Development (BDD), architecture, UX/UI, patents/IP and legal safeguards, security and legal compliance, product requirements (PRD), agent coordination, and frontend/backend integration. The report is optimized for procurement implementation and multi-agent consensus building. Where details remain unspecified, information gaps are acknowledged, and implementation-ready placeholders are proposed for governance artifacts, performance baselines, and operational playbooks.

## Methodology & Evidence Map

We synthesized procurement requirements from eight analyses that collectively define behaviors, system architecture, UI patterns, legal safeguards, compliance controls, agent roles, and deployment practices. The mapping approach traced end-to-end procurement scenarios—onboarding forms, RFx workflows, data extraction, sensitive actions—onto Comet features and controls. Acceptance criteria and test scenarios were derived directly from BDD scenarios; security and privacy obligations were anchored in recognized frameworks; and agent coordination and runtime guardrails were aligned to compliance-first patterns.

Evidence was consolidated with minimal citation density. We relied on established standards and reference materials to support specific claims—browser security models, automation stacks, privacy signals, and agentic product context—ensuring the procurement implications are clear without over-documentation[^13][^14][^29][^19][^18].

Traceability principles guided synthesis. Each procurement use case maps to a feature, acceptance criteria, and test scenario; each legal requirement maps to enforcement points and audit artifacts; and each agent role maps to governance gates and operational guardrails. This ensures that design decisions translate into testable, auditable behaviors rather than abstract aspirations.

To orient readers to the breadth and intent of the inputs, Table 1 summarizes the evidence base.

Table 1. Evidence Base Overview

| Input Source | Core Insights | Procurement Relevance |
|---|---|---|
| BDD Analysis | Contextual assistant behaviors; explicit confirmations; device-first privacy; granular integration permissions; acceptance criteria and test scenarios | Governs how agentic steps must be proposed, confirmed, and logged; anchors auditability and consent gating |
| Architecture Analysis | Layered, event-driven system; hybrid AI orchestration; standardized Actions API; sandboxing and site isolation; encrypted local-first storage and zero-knowledge cloud sync | Provides the technical substrate for safe automation, routing models, and standardized execution under audit |
| UX/UI Analysis | Progressive disclosure; step breakdown views; undo/rollback; privacy timeline; source citations; keyboard-first workflows | Ensures human-centered automation that remains transparent, accessible, and reversible |
| Patents/IP & Legal Safeguards | Detection risks; content summarization boundaries; extension/testing patterns; prior art baselines; privacy regimes and GPC | Guides legal-safe design and differentiation; avoidance of deceptive automation; prior art anchoring |
| Security & Legal Compliance | GDPR/CCPA/COPA/GPC mappings; ToS compliance strategies; audit mechanisms; threat-to-control mapping; risk registers | Establishes enforceable guardrails, evidence artifacts, and real-time compliance behaviors |
| PRD Analysis | Performance thresholds; KPIs; roadmap alignment; persona-to-procurement mapping; feature-to-capability mapping | Grounds feasibility, scale, and operational expectations in procurement scenarios |
| Agents Analysis | Multi-agent roles; topic taxonomy and eventing; decision gates; concurrency and throttling; operational KPIs; RACI | Implements separation of duties, veto/rollback, explainability, and safe coordination |
| Frontend/Backend Analysis | React/Tailwind UI; WebSockets streaming; microservices; mTLS; OAuth2/OIDC; GPU-based inference; compliance services | Details real-time execution, secure integrations, model routing, and audit-ready logging |

Limitations. Several information gaps were explicit across analyses: supplier site selectors and site-specific playbooks; target platform matrices; LLM provider details; resource quotas and performance baselines; message schemas for the event bus; cloud provider topology and SLO/SLA targets; browser instance pooling strategies; UI component-level specifications; rate limiting/backpressure patterns; incident playbooks; DPIA specifics; storage/encryption schemas; and data governance for audit logs. These gaps are called out in later sections with proposals for resolution in governance and technical artifacts prior to deployment.

## Synthesis of Critical Features & Patterns

Comet’s capabilities for procurement coalesce around five priorities: user-agency headed automation, legal compliance and ToS safety, cost-effective maintenance architecture, security protocols, and multi-agent coordination patterns. The features below represent the implementation-ready kernel that must be present for procurement scenarios to be both effective and defensible.

User-agency headed browser automation. Automation occurs in visible, headed sessions with stepwise approvals. The assistant provides pre-action breakdowns, inline citations, and undo/rollback across all automated steps. Sensitive actions require per-step confirmations, and the automation worker executes within sandboxed boundaries while logging each operation for audit[^29].

Legal compliance and ToS safety. Privacy frameworks are enforced at runtime: GPC signals are detected and honored; consent is granular and revocable; scraping respects site policies and robots directives; data minimization is enforced; and telemetry is opt-in with suppression when required. Audit mechanisms produce evidence artifacts suitable for regulatory review[^19].

Cost-effective maintenance architecture. The system uses layered separation of concerns, event-driven coordination, standardized Actions API, canary releases, fast rollback, signed builds, and hybrid AI routing to balance performance and privacy. Microservices enable targeted scaling; zero-knowledge cloud sync reduces trust burdens; and extension hooks provide modular enhancements[^13][^14].

Security protocols. The architecture implements multi-process sandboxing, site isolation, strict Content Security Policy (CSP), mutual TLS (mTLS), OAuth2/OpenID Connect (OIDC), secure credential stores, output filtering, and prompt-injection mitigations. Isolation and credential hygiene are first-class controls to reduce blast radius and prevent unauthorized access[^29].

Multi-agent coordination patterns. Specialized agents operate under clear roles with veto power, orchestrated via a secure, auditable message bus. Decision gates enforce separation of duties; concurrency controls prevent race conditions; and operational KPIs embed compliance into daily operations. Rollback mechanisms are tied to incident alerts and postmortems.

### Feature-to-Requirement Matrix

Table 2 synthesizes each priority into controls, procurement workflows, and evidence artifacts.

Table 2. Feature-to-Requirement Matrix

| Priority | Control | Procurement Workflow | Audit Evidence |
|---|---|---|---|
| User-Agency Headed Automation | Stepwise approvals; pre-action breakdowns; undo/rollback | Onboarding forms; RFx submissions; sensitive communications | Timestamped approvals; action logs; rollback records |
| Legal Compliance & ToS Safety | GPC honoring; robots/TOS checks; data minimization; opt-in telemetry | Cross-site research; content extraction; integration usage | Preference logs; policy checks; minimization records; suppression proofs |
| Maintenance Architecture | Event-driven Actions API; canary releases; fast rollback; hybrid AI routing | Multi-tab research; form automation; scale-out inference | Release notes; rollback reports; model routing logs |
| Security Protocols | Sandboxing; site isolation; CSP; mTLS; OAuth2/OIDC; credential hygiene | Headed automation; integration connect flows; token exchanges | Isolation verifications; token lifecycle logs; CSP violation reports |
| Multi-Agent Coordination | Topic taxonomy; decision gates; veto/rollback; throttling | Supplier portal flows; submission; data capture | Gate decisions; veto incidents; rollback frequency reports |

## User-Agency Headed Browser Automation

Automation in headed mode is the keystone of safe procurement execution. The assistant proposes actions through structured previews; users approve each step; and execution occurs in a visible session with real-time feedback. The automation worker emulates user events—click, fill, submit—only after explicit consent. Progress is streamed and logged, and every step is undoable, keeping procurement workflows within human control.

Safe completion of web tasks is achieved through two complementary behaviors: intelligent form autofill and secure action confirmation. Autofill uses saved details and pauses before submission for explicit approval. Sensitive actions require per-step review—recipients, content, attachments, commitments—ensuring organizational risk is managed at the point of action. Privacy mode enforces device-first processing; cloud processing, if invoked, is clearly indicated[^29].

Table 3 consolidates acceptance criteria that harden these behaviors for procurement.

Table 3. Automation Acceptance Criteria

| Behavior | Acceptance Criteria | Procurement Workflow Mapping | Compliance Alignment |
|---|---|---|---|
| Summarization | ~2 seconds; citations and metadata; unified multi-tab answers | RFx market scans; supplier terms analysis | Auditability; transparency |
| Autofill | Uses saved details; pauses before submission; per-step approvals | Onboarding forms; RFx response forms | User agency; explicit consent |
| Privacy Mode | No data leaves device without consent; clear cloud-processing indicator | Sensitive browsing; private research | Device-first privacy; transparency |
| Integrations | Granular permissions; approve/restrict/revoke anytime; explicit execution consent | Tool connections; document intake | Least privilege; reversibility; transparency |
| DSR Handling | Export/delete within one hour; user notification upon completion | Privacy dashboard operations | Timely data rights fulfillment; auditability |

### Automation Journey Map

Procurement journeys hinge on transparency and reversibility. The following map summarizes triggers, actions, feedback surfaces, controls, and transparency elements across three representative journeys.

Table 4. Automation Journey Map

| Journey | Trigger | Key Actions | Feedback Surfaces | User Controls | Transparency Elements |
|---|---|---|---|---|---|
| Morning Briefing | Browser opening; daily schedule | Summarize unread emails, calendar, deadlines; timeline card | Toasts; assistant panel | Undo summaries; privacy timeline | Inline citations; rationale |
| Research Project Flow | Multi-tab research | Group tabs; synthesize; export/share | Panel grouping; toasts | Undo synthesis; merge/split groups | Citations; step breakdown |
| Task Automation (Government Form) | Form page visit | Opt-in pre-fill; guided submission; download record | Toasts; panel guidance | Undo submission; pause during breakdown | Consent dialogs; inline rationale |

The significance is twofold: first, automation steps remain explainable and linked to sources; second, users can pause, inspect, and reverse actions without friction. This trust scaffold is essential for high-impact procurement activities.

## Legal Compliance & ToS Safety

Compliance is operationalized as a set of live controls, not just policy statements. Regulatory frameworks—General Data Protection Regulation (GDPR), California Consumer Privacy Act (CCPA), Children’s Online Privacy Protection Rule (COPPA), and Global Privacy Control—are enforced through consent services, preference centers, runtime detection of privacy signals, and enforcement agents that can block or rollback actions. Accessibility requirements under the Web Content Accessibility Guidelines (WCAG) 2.1 AA are integrated into design and QA processes[^19].

Table 5 maps obligations to enforcement points and audit artifacts.

Table 5. Regulatory Requirement Matrix

| Regulation/Requirement | Key Obligations | Implemented Controls | Enforcement Point | Audit Evidence |
|---|---|---|---|---|
| GDPR | Consent; DSRs; minimization; DPIA; DPO contact | Granular consent; dashboard visibility; DPIA workflow | Preference center; consent service; enforcement agents | Consent logs; processing records; DPIA artifacts; erasure requests |
| CCPA/CPRA | Notice at collection; right to know/delete; opt-out of sale/share; GPC support; designated officer | Notice flows; opt-out service; GPC detection; officer designation | Collection endpoints; preference service; enforcement agents | Notice records; opt-out logs; GPC logs; officer designation |
| COPPA | Age gating; disable tracking/retention for minors | Age gate; child-mode restrictions; telemetry suppression | Onboarding flow; policy engine; telemetry pipeline | Age gate logs; suppression proofs |
| GPC/UOOMs | Detect and honor universal opt-outs | Signal detection; global opt-out application | Preference service; request interceptors | GPC detection logs; opt-out application records |
| WCAG 2.1 AA | Accessible interfaces and flows | Accessibility reviews; WCAG testing | Design/QA processes | Accessibility test reports; remediation logs |

ToS compliance strategies are similarly concrete, focusing on conservative behavior, minimization, and user-visible controls.

Table 6. ToS Compliance Strategy Matrix

| ToS Area | Risk | Control | Enforcement Mechanism | Audit Telemetry |
|---|---|---|---|---|
| Automated scraping | ToS violation; rate abuse | Honor robots; conservative rate limits | Policy engine; rate limiters; interceptors | Request logs; rate counters; policy notes |
| Data collection | Over-collection/misuse | Minimization; purpose limitation | Preference service; enforcement agents | Collection logs; purpose tags; minimization checks |
| Redistribution | Unauthorized sharing | Consent gating; destination checks | Consent prompts; policy enforcement | Consent records; destination validation |
| AI-assisted actions | Cross-origin access | Explicit confirmation; origin scoping | Confirmation dialogs; sandbox checks | Confirmation logs; scope records |
| Third-party integrations | Scope creep; token misuse | OAuth2/OIDC scoping; short-lived tokens; mTLS | Token manager; expirations; mTLS | Token logs; scope audits |

Legal-safe automation patterns emphasize consent-first gating, origin scoping, revocation controls, telemetry suppression, and fully local operation where feasible. Operational playbooks guide consent verification, preference enforcement, and rollback workflows, producing auditable records suitable for regulatory scrutiny[^19].

## Cost-Effective Maintenance Architecture

Cost-effectiveness arises from a deliberate architecture that separates concerns, standardizes interfaces, and enables resilient operations. Event-driven coordination via an API gateway and standardized Actions API allows agents and workers to interoperate without tight coupling. Hybrid AI orchestration routes privacy-sensitive tasks to on-device models and scale tasks to cloud models, balancing performance and cost. Microservices, containerization, Kubernetes orchestration with autoscaling, GPU pools, canary releases, signed builds, and fast rollback provide operational leverage[^13][^14][^29].

Table 7 outlines operational levers, costs, benefits, and risk impacts.

Table 7. Operational Levers vs Cost/Benefit/Risk

| Lever | Cost Implication | Benefit | Risk Impact |
|---|---|---|---|
| Event-driven Actions API | Lower integration cost across agents | Faster iteration; standardized execution | Reduced integration risk; clearer auditability |
| Hybrid AI routing | Optimized inference cost | Privacy protection; latency reduction | Lower privacy risk; predictable performance |
| Microservices & autoscaling | Granular scaling cost | Resilience; targeted performance | Reduced blast radius; faster incident containment |
| GPU pools | Shared compute costs | High utilization for inference | Cost control through pooling; predictable capacity |
| Canary releases | Moderate overhead | Early detection of issues | Lower rollout risk; faster rollback |
| Signed builds & SLSA | Minimal overhead | Supply chain integrity | Reduced tampering risk; trust in artifacts |
| Zero-knowledge cloud sync | Additional implementation effort | Reduced trust burden on cloud | Lower data exposure; compliance alignment |

Model routing decisions are central to both cost and privacy. Table 8 presents a high-level decision guide.

Table 8. Model Routing Decision Guide

| Task Type | Data Sensitivity | Model Location | SLA/Latency Expectation |
|---|---|---|---|
| Page summarization | Low to medium | Local or cloud (balanced) | ~2 seconds |
| Multi-tab synthesis | Medium | Cloud (scale) | ~2–5 seconds |
| Form autofill planning | Medium to high | Local (privacy-first) | Near-instant UI preview |
| Sensitive procurement actions | High | Local-only routing | Immediate consent gating |
| Complex RFx analysis | Medium | Cloud (reasoning) | Under 5 seconds |

The maintenance architecture is designed to minimize long-term operational toil while preserving privacy and performance. The combination of standardized interfaces, hybrid routing, and resilient DevOps practices ensures sustainable cost profiles without compromising compliance[^13][^14].

## Security Protocols

Security is defense-in-depth. The browser core employs multi-process sandboxing and site isolation to strictly separate renderer, browser engine, and plugin processes, significantly reducing cross-origin risk. Strict CSP policies constrain resource loads and script execution, especially for AI plugins and extensions. Communications use HTTPS externally and mTLS internally; identity and access follow OAuth2/OIDC; tokens are short-lived, regularly refreshed, and stored in secure credential stores; output filtering and prompt-injection mitigations enforce human-in-the-loop control for agentic actions[^29].

Table 9 maps threats to controls, verification methods, and audit checks.

Table 9. Security Threat-to-Control Map

| Threat | Control | Verification Method | Audit Check |
|---|---|---|---|
| Cross-origin data leaks | Site isolation; CSP | Isolation policy verification; CSP violation reports | Logs of isolation enforcement; CSP reports |
| Prompt injection | Output filtering; confirmation gates; UI banners | Negative test suites; adversarial prompts | Filter logs; banner events; confirmation records |
| Credential theft | Secure keychain storage; mTLS; token expiry | Token lifecycle reviews; mTLS handshake verification | Issuance/refresh logs; mTLS verification logs |
| Rate abuse | Rate limiting; conservative scraping | Throttling logs; 429/403 monitoring | Rate-limit counters; policy adherence records |
| Unauthorized actions | User agency model; explicit consent | Action log reviews; revocation tracking | Approval records; rollback evidence |

### Security Controls Catalog

Security controls must be visible, testable, and tied to audit evidence. Table 10 catalogs primary controls across procurement scenarios.

Table 10. Security Controls Catalog

| Control | Purpose | Procurement Scenario | Audit Evidence |
|---|---|---|---|
| Site isolation & sandboxing | Reduce cross-origin risk | Multi-supplier portals; cross-tab synthesis | Isolation policy verifications |
| CSP enforcement | Limit script/resource origins | Extension-based plugins; AI hooks | CSP violation logs |
| mTLS & OAuth2/OIDC | Secure service and user identity | Microservices; integrations | Handshake logs; scope audits |
| Keychain credential storage | Eliminate plaintext credentials | Supplier portal logins; tokens | Access logs; refresh records |
| Output filtering & sanitization | Prevent unsafe agent outputs | Form autofill; sensitive actions | Filter logs; sanitization records |
| Consent gating & audit logs | Preserve user agency | Step approvals; submission | Approval logs; reversal records |

These controls are pragmatic and aligned with established browser security models and identity protocols[^29].

## Multi-Agent Coordination Patterns

Procurement automation benefits from a modular agent architecture with clear roles: Spec Agent, Builder/QA, Fuzzer/Pentest, Legal, Privacy/Consent, Responsible AI, Observability, Deployment/CI, Feedback, and Community agents. Coordination occurs via a secure, auditable message bus with topic taxonomy and event types. Decision gates enforce separation of duties; veto power is binding; rollback is automated on incident alerts; concurrency is governed by single-writer ownership and throttling; and operational KPIs make compliance observable[^10][^13][^14].

Table 11 maps agent roles to procurement responsibilities and data scopes.

Table 11. Agent Roles vs Procurement Responsibilities

| Agent | Domain | Responsibilities | Compliance Notes |
|---|---|---|---|
| Spec Agent | Planning & knowledge orchestration | Author PRDs/BDDs; acceptance criteria | Traceability to controls and tests |
| Builder/QA | Development & testing | Implement flows; E2E tests | Avoid hard-coded credentials; privacy gates |
| Fuzzer/Pentest | Security assurance | Adversarial testing; vulnerability scans | Blocks unsafe deployments; severity SLAs |
| Legal | Compliance | GDPR/CCPA/COPPA/GPC oversight; DPIA triggers | Executive gate for high-risk steps |
| Privacy/Consent | Safety | Real-time policy enforcement; block/notify | Data minimization; region flags |
| Responsible AI | Model governance | Bias/hallucination oversight; rollback/redress | Prevent model-driven errors |
| Observability | Operations | Dashboards; alerts; postmortems | End-to-end traceability |
| Deployment/CI | Release management | Canary; rollback; GPU pool orchestration | Tied to veto signals and incident alerts |
| Feedback | Continuous improvement | User sentiment; bug analysis | Close loop with safety improvements |
| Community | Enablement | Documentation; best practices | Align to compliance-first automation |

Table 12 defines the coordination topology with producers, consumers, events, and guards.

Table 12. Coordination Topology

| Message Topic | Producer Agents | Consumer Agents | Event Types | Guards |
|---|---|---|---|---|
| procurement.flow.start | Spec, Builder | QA, Legal, Privacy, Observability | FlowStart | Privacy pre-flight; Legal sign-off |
| procurement.flow.update | Builder, QA | Observability, Privacy | StepUpdate, TestResult | Policy checks; incident alerts |
| procurement.flow.escalate | QA, Observability | Legal, Responsible AI, CI | Escalation | Veto; rollback |
| compliance.veto | Legal, Privacy, Responsible AI | Orchestrator, All | Block, Notify | Hard stop; notify; rollback |
| deployment.release | CI | Observability, Legal, Privacy | Release, Rollback | Pre-release gates; automated rollback |

### Decision Gates for Critical Actions

Critical procurement actions require multi-party approvals and explicit pre-conditions. Table 13 outlines typical gates.

Table 13. Decision Gates for Critical Actions

| Action | Inputs | Approvers | Pre-conditions | Post-conditions | Rollback Triggers |
|---|---|---|---|---|---|
| Create Account | Spec, BDD, consent flags | Legal, Privacy, Responsible AI | DPIA if high risk; GPC honored | Retention rules; audit logs | Policy violation; anomaly detection |
| Submit PO | Spec, BDD, DPIA sign-off | Legal, Privacy, QA | Tests pass; no critical findings | Confirmation logged; scope fixed | Incident alert; post-submit anomaly |
| Data Capture | Spec, minimization plan | Privacy, Legal | Consent verified; region rules enforced | Quarantine dataset; retention timer | Missing consent; privacy veto |

### Operational KPIs for Multi-Agent Systems

Operations embed compliance and safety into daily performance. Table 14 proposes KPIs.

Table 14. Operational KPIs

| Metric | Definition | Measurement Source | Alert Thresholds |
|---|---|---|---|
| Decision Latency | Proposal-to-gate time | Bus logs; orchestrator metrics | Exceeds policy SLA |
| Veto Incidents | Count of compliance/privacy/RAI vetoes | Compliance topic logs | Any critical veto escalates |
| Rollback Frequency | Rollbacks per release | CI logs | Spike triggers RCA |
| Test Coverage | % flows with E2E/API/security tests | QA dashboards | Below threshold triggers remediation |
| Pentest Severity | Highest severity unresolved | Fuzzer/Pentest reports | Critical findings block release |

These patterns reflect multi-agent orchestration practices and prior art for automation stacks and browser-use projects[^10][^13][^14].

## Procurement Traceability & Test Coverage

Traceability must be concrete and testable. Each procurement scenario maps to features, acceptance criteria, and test scenarios; integration permission flows are gated; and DSR operations complete within one hour with notifications. Table 15 consolidates traceability.

Table 15. Traceability Matrix

| Procurement Use Case | Feature | Acceptance Criteria | Test Scenario |
|---|---|---|---|
| Supplier onboarding completion | Agentic Task Automation | Autofill with saved details; confirmation before submission | Intelligent Form Autofill; Secure Action Confirmation |
| RFx market scan | Contextual AI Assistance | ~2 second summaries; citations; unified multi-tab answer | Summarizing a Webpage; Research Across Multiple Tabs |
| Sensitive communication | Agentic Task Automation | Per-step approvals for committing actions | Secure Action Confirmation |
| Private-session browsing | Privacy, Security, and User Agency | Device-first; clear cloud-processing indicator | Privacy Mode Invocation |
| DSR operations | Privacy, Security, and User Agency | Export/delete within one hour; user notification | DSR Handling (Export/Delete) |
| Integration usage | Access to AI Extensions and Integrations | Granular permissions; revocation anytime | Integration First Connect |

### Acceptance Criteria Catalog

To avoid drift, acceptance criteria are enumerated by feature and linked to workflows and compliance alignment. Table 16 provides a consolidated view.

Table 16. Acceptance Criteria Catalog

| Feature | Criteria | Workflow Mapping | Compliance Alignment |
|---|---|---|---|
| Contextual AI Assistance | Fast summaries with citations; multi-tab synthesis | RFx preparation | Auditability; transparency |
| Agentic Task Automation | Autofill; explicit approvals; per-step confirmations | Onboarding; RFx responses | User agency; consent |
| Privacy, Security, and User Agency | Device-first privacy; cloud indicators; DSR in one hour | Private browsing; DSR | GDPR/CCPA timeliness |
| Integrations | Permission display; revoke anytime; execution consent | Tool connections | Least privilege; reversibility |

## Implementation Roadmap & Readiness Gates

A phased roadmap ensures compliance-first delivery and operational resilience. Readiness gates tie artifacts to roles and verification steps. Table 17 outlines phases and go/no-go criteria.

Table 17. Phased Plan with Readiness Gates

| Phase | Prerequisites | Deliverables | Verification Steps | Owners |
|---|---|---|---|---|
| Design | Requirements; initial risk assessment | DPIA draft; privacy design notes | Legal/privacy review | Product/Legal/Privacy |
| Build | Approved design; control specs | Implemented controls; test plans | Unit/integration/security tests | Engineering/Security |
| Verify | Built features; test results | Audit artifact set | Compliance sign-off; accessibility checks | Compliance/QA |
| Launch | Verified controls; signed artifacts | Release notes; monitoring dashboards | Go/No-Go review | Product/Security/Legal |
| Post-launch | Live monitoring; incident readiness | Audit exports; periodic reviews | Third-party audits; bug bounty | Security/Compliance |

Readiness requires audit artifact completeness: consent logs, incident logs, preference records, and policy versions. Accessibility verification and incident playbooks must be in place prior to release.

## Risk Register & Compliance Decision Guide

Risks are tracked and mitigated with block/fallback behaviors. Compliance conflicts trigger immediate block and notify patterns; rollback follows incident alerts; DPIAs are required for high-risk features; and accessibility reviews remediate barriers in consent flows. Table 18 presents the risk register.

Table 18. Risk Register

| Risk | Likelihood | Impact | Mitigations | Owner | Status | Review Date |
|---|---|---|---|---|---|---|
| Unauthorized cross-origin access | Medium | High | Site isolation; confirmation gates | Security | Open | YYYY-MM-DD |
| Over-collection of personal data | Medium | High | Minimization; consent checks | Privacy | Open | YYYY-MM-DD |
| Prompt injection leading to unsafe actions | Medium | High | Output filtering; banners; human-in-the-loop | Product | Open | YYYY-MM-DD |
| Token misuse or leakage | Low | High | Secure store; mTLS; expiry/refresh | Security | Open | YYYY-MM-DD |
| GPC/UOOM signals not honored | Low | Medium | Signal detection; global opt-out | Compliance | Open | YYYY-MM-DD |
| Accessibility barriers in consent flows | Medium | Medium | WCAG reviews; remediation | Design/QA | Open | YYYY-MM-DD |

The compliance decision guide in Table 19 maps context to controls, prohibited actions, and evidence.

Table 19. Compliance Decision Guide

| Context | Required Controls | Prohibited Actions | Audit Evidence |
|---|---|---|---|
| Single-site automation | Consent check; isolation; rate limits | Cross-origin transfer without consent | Consent logs; isolation verification |
| Cross-site automation | Explicit confirmation; origin scoping; output filtering | Unconfirmed permissioned actions | Confirmation logs; scope records; filter logs |
| Third-party API integration | OAuth2/OIDC scoping; mTLS; token expiry | Long-lived tokens; plaintext credentials | Token lifecycle logs; mTLS verification |
| AI-assisted form autofill/booking | Human-in-the-loop confirmation; sanitization | Autofill without confirmation | Confirmation records; sanitization logs |
| Behavioral data collection | Opt-in; minimization; opt-out | Collection without consent/post-opt-out | Consent logs; suppression proofs |
| Child mode operation | Age gate; telemetry suppression | Tracking/retention for minors | Age gate logs; suppression records |

## Appendices: Glossary & Reference Mapping

Glossary. Agentic: system that performs tasks on behalf of a user with autonomy. Audit log: structured record of actions and outcomes. Global Privacy Control (GPC): signal indicating do-not-sell/share preferences. Headless: browser without visible UI. Human prints: human-like interaction signals. OS keychain: operating system facility for secure credentials. Process isolation/sandboxing: mechanisms separating execution contexts to limit faults or malicious code.

Reference mapping anchors prior art and standards to procurement implications: Selenium and Puppeteer as open automation baselines[^13][^14]; Chromium security models and process isolation[^29]; privacy signals via GPC[^19]; agentic product framing[^18].

Information gaps acknowledgment. Supplier-specific selectors/playbooks, platform matrices, LLM provider specifics, resource quotas and performance baselines, message schemas, cloud provider topology and SLO/SLA targets, browser instance pooling strategies, UI component-level specifications, rate limiting/backpressure patterns, incident playbooks, DPIA specifics, storage/encryption schemas, and audit log data governance require definition in design, security, and governance artifacts before deployment.

---

## References

[^18]: IBM analysis of Comet’s agentic browser launch. https://www.ibm.com/think/news/comet-perplexity-take-agentic-browser  
[^19]: Global Privacy Control (GPC). https://globalprivacycontrol.org/  
[^29]: Chromium Security—Process Isolation. https://www.chromium.org/developers/design-documents/process-models  
[^13]: Selenium Official. https://www.selenium.dev/  
[^14]: Puppeteer. https://pptr.dev/  
[^10]: Executing artificial intelligence agents in an operating environment (WO2021084510A1). https://patents.google.com/patent/WO2021084510A1/en

---

## Acknowledged Information Gaps

Several implementation details remain unspecified and must be resolved prior to deployment:

- Supplier-specific forms, selectors, and site variation playbooks.
- Target platform matrices and device profiles.
- Explicit LLM provider lists and model catalogs; model routing strategies beyond conceptual hybrid orchestration.
- Concrete resource quotas, concurrency ceilings, and performance baselines.
- Detailed sequence and message schemas for Actions API and event bus beyond high-level capabilities.
- Cloud provider selection, Kubernetes topology, SLO/SLA targets, and incident response playbooks.
- Browser instance pooling, orchestration, and scheduling strategies for multi-instance coordination.
- UI component-level specifications and consent UX beyond stated capabilities.
- Rate limiting, backpressure, and failure recovery patterns for cloud agent communications.
- Jurisdictional breach notification timelines, statutory text citations, and cross-border transfer specifics beyond general GDPR alignment.
- Scraping policies, per-site permissions, rate limits, and robots directive handling standards.
- Token lifetimes, mTLS deployment specifics, rotation schedules, and key management choices.
- Data retention durations for logs, telemetry, consent records, and DPIA artifacts.
- Vendor risk management, subprocessor lists, and data processing agreements.
- Accessibility test methodologies, tools, and remediation SLAs.
- Telemetry baselines, collection defaults, opt-in/out defaults, and GPC/UOOM detection logic.
- Audit log schemas and privacy dashboard data governance.

---

## Closing Remarks

The synthesis articulates a practical, compliance-first blueprint for procurement automation on Comet Browser. It emphasizes user agency in headed sessions, explicit consent, privacy-first routing, sandboxed execution, auditable logs, and multi-agent governance. These foundations are both implementable and defensible, aligning the power of agentic automation with the risk profile and regulatory obligations of procurement. By institutionalizing the readiness gates, decision gates, and operational KPIs outlined here, organizations can pilot and scale automation with confidence, backed by traceability and continuous improvement.