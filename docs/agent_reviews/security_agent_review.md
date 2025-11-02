# Security Agent Review Blueprint: Comet Browser Foundational Research for Procurement Implementation

## Executive Assessment and Decision Recommendation

Procurement requires automation that is auditable, reversible, and governable at the point of action. Comet Browser’s foundational research proposes a user-agency headed model layered over Chromium, reinforced by privacy-first defaults, consent gating, sandboxing and site isolation, identity and transport protections, and multi-agent coordination that embeds legal and operational guardrails. The design aligns with procurement realities—complex forms, multi-origin workflows, and sensitive commitments—without relinquishing control to autonomous agents.

From a security standpoint, the proposed architecture is directionally sound. It anchors automation in visible, headed sessions; enforces stepwise approvals; couples execution with real-time rationale and citations; and binds integration actions to granular, revocable permissions. Privacy is prioritized through device-first processing and explicit indicators when cloud processing is invoked. Multi-process isolation and conservative Content Security Policy (CSP) limits reduce cross-origin risks, while mutual TLS (mTLS), OAuth2/OpenID Connect (OIDC), and strict token hygiene protect service-to-service and user-to-service interactions[^29].

At the same time, material gaps remain. The research does not define mTLS topology, certificate rotation, or key management; incident playbooks are referenced but not specified; data retention and storage encryption schemas are incomplete; event bus message schemas are high-level; and operational telemetry and observability baselines are not enumerated. Performance ceilings, platform matrices, and vendor risk management artifacts (subprocessors, DPAs) are also absent. These omissions prevent a fully evidence-backed risk assessment and must be closed before go-live.

Confidence level: 72/100. Confidence reflects strong alignment to defense-in-depth principles and compliance-first automation, tempered by missing operational specifics (mTLS deployment, retention policies, incident response runbooks) and unquantified performance baselines.

Recommendation: Conditional approval for a scoped pilot in procurement with defined constraints and governance gates. Authorization to proceed contingent on closure of critical information gaps, formalization of incident response playbooks and rollback automation, and validation of telemetry coverage for approvals, consent, and isolation enforcement. Prohibit cross-site orchestration and external cloud model routing until rate limiting, backpressure controls, and provider DPAs are in place.

Readiness gates before pilot expansion:
- Governance artifacts completed: DPIA, data retention schedules, audit log schema and governance.
- Incident response playbooks documented and tested: detection, triage, escalation, communication, rollback.
- Identity and transport controls fully specified: mTLS certificate rotation, key management, token lifetimes, scope audits.
- Observability and telemetry verified: approval logs, consent enforcement, CSP violation and isolation verification, policy veto signals.
- ToS safety and rate control policies operationalized: robots directive handling, per-site permissioning, throttling baselines.

The architecture demonstrates disciplined intent: human control, sandboxed execution, auditability, and compliance-aware routing. With the gaps addressed, it can underpin defensible, scalable procurement automation.

To anchor the evaluation, the table below summarizes strengths, weaknesses, and evidence anchors, followed by an at-a-glance risk overview.

Table 1. Strengths, Weaknesses, and Evidence Anchors

| Area | Strengths | Weaknesses | Evidence Anchors |
|---|---|---|---|
| User agency and consent | Stepwise approvals; undo/rollback; explicit confirmations | UI component-level specifications absent | Research synthesis; acceptance criteria |
| Privacy-by-default | Device-first processing; cloud indicators; GPC honoring | Cloud provider specifics, routing policies incomplete | Compliance and privacy sections; GPC[^19] |
| Isolation and CSP | Multi-process sandboxing; site isolation; strict CSP | Isolation verification methodology not detailed | Security protocols; Chromium isolation[^29] |
| Identity and transport | OAuth2/OIDC; mTLS; secure credential stores | mTLS topology, rotation, key management unspecified | Security controls catalog |
| Multi-agent governance | Decision gates; veto/rollback; KPIs | Message schemas and taxonomy details missing | Agent roles; event bus descriptions |
| Auditability and DSR | Timestamped approvals; DSR in ~1 hour | Retention durations; log schema governance unspecified | Regulatory matrices; DSR acceptance criteria |
| ToS safety and scraping | Robots/TOS checks; minimization; rate limits | Per-site playbooks and enforcement policies not defined | ToS compliance matrix |
| Operational resilience | Canary releases; signed builds; rollback | Incident playbooks; SLO/SLA targets absent | Roadmap; readiness gates |

Table 2. Risk Heatmap and Decision Implications

| Risk | Likelihood | Impact | Current Mitigations | Decision Implication |
|---|---|---|---|---|
| Cross-origin leaks | Medium | High | Site isolation; CSP | Pilot okay with isolation verification; full rollout requires coverage proof |
| Prompt injection | Medium | High | Output filtering; confirmation gates | Pilot okay; expand only with adversarial testing evidence |
| Credential theft | Low | High | Secure store; mTLS; token expiry | Pilot okay; full rollout requires mTLS deployment details |
| Rate abuse | Medium | Medium | Rate limiting; conservative scraping | Pilot okay; expand after per-site policy enforcement |
| Over-collection | Medium | High | Minimization; consent checks | Pilot okay; require DPIA and retention schedules |
| ToS violations | Low | Medium | Robots/TOS checks | Pilot okay; require enforcement telemetry |
| Accessibility barriers | Medium | Medium | WCAG 2.1 AA reviews | Pilot okay; require remediation SLAs |

### Summary Rationale

The architecture’s core design choices are compatible with procurement’s risk profile: user-agency headed automation keeps high-impact actions under explicit human control; isolation and CSP reduce cross-origin exposure; and identity and transport protections raise the bar for credential misuse[^29]. Compliance mappings are explicit—consent, data subject rights (DSRs), minimization, and Global Privacy Control (GPC) signal handling are treated as runtime behaviors, not abstract policies[^19]. The multi-agent model ties decision gates, vetoes, and rollback triggers to operational KPIs, which is appropriate for critical procurement actions. However, operational artifacts that translate intent into predictable outcomes—mTLS deployment specifics, retention schedules, incident playbooks, and telemetry schemas—are not defined. These omissions limit confidence in incident readiness and long-term governance. Closing them should precede broader rollout.

### Scope and Constraints of Approval

Conditional approval applies to:
- Pilot procurement workflows in headed mode with stepwise approvals.
- Device-first privacy defaults; cloud processing only with explicit indicators and opt-in.
- GPC honoring and ToS conservative automation; robots directives respected.
- Granular integration permissions with revocation controls.

Constraints:
- No cross-site orchestration beyond single-origin flows during pilot.
- No external cloud model routing for sensitive actions; local-only routing for high-sensitivity tasks.
- Enforced rate limits and throttling on all external interactions pending per-site policy enforcement.
- Comprehensive audit logging required for approvals, consent, isolation verification, CSP violations, and token lifecycles.

## Security Architecture Validation

The security architecture is layered to minimize blast radius and enforce human control at each sensitive step. Automation executes in headed sessions over Chromium with multi-process sandboxing and site isolation separating renderer, browser engine, and plugin contexts. Strict CSP constrains resource loads and script execution, particularly for AI plugins and extensions. Service-to-service and user-to-service identity is governed by OAuth2/OIDC; transport security uses HTTPS externally and mTLS internally; tokens are short-lived and stored in secure credential stores. Output filtering and prompt-injection mitigations ensure the assistant cannot initiate or complete sensitive actions without human approval and sanitized outputs.

The approach is consistent with established browser isolation models and automation stacks, providing a credible substrate for safe, governed execution[^29][^13][^14]. Event-driven coordination via an Actions API gateway aligns with modular orchestration and auditability goals.

To demonstrate how threats map to implemented controls and how those controls are verified and audited, the following table consolidates the threat-to-control posture.

Table 3. Threat-to-Control Mapping

| Threat | Control | Verification Method | Audit Check |
|---|---|---|---|
| Cross-origin data leaks | Site isolation; strict CSP | Isolation policy checks; CSP violation report analysis | Isolation enforcement logs; CSP report archives |
| Prompt injection | Output filtering; confirmation gates; UI banners | Negative adversarial test suites; banner event telemetry | Filter logs; banner occurrences; confirmation records |
| Credential theft | Secure keychain storage; mTLS; token expiry | Token lifecycle reviews; mTLS handshake verification | Issuance/refresh logs; mTLS verification artifacts |
| Rate abuse | Rate limiting; conservative scraping policies | Throttling metrics; 429/403 monitoring | Rate-limit counters; policy adherence logs |
| Unauthorized actions | Explicit approvals; consent gating; revocation | Action log reviews; revocation tracking | Approval logs; rollback evidence; revocation events |

### Architectural Layers & Trust Boundaries

User-level actions occur in headed Chromium sessions, preserving visibility and consent. The assistant proposes steps and waits for approvals. Before execution, the worker validates consent gates and origin scoping, and after execution, it logs each action with rationale and citations. Identity and session boundaries are established via OAuth2/OIDC, with tokens scoped and short-lived. Internally, microservices communicate over mTLS, and externally, HTTPS ensures transport security. Data handling respects device-first privacy and minimizes cloud exposure. Where cloud processing is necessary for scale, routing is explicit, consent-driven, and aligned to minimization and opt-out signals, including GPC[^19]. These boundaries keep trust burdens low while preserving functionality.

### Controls Catalog and Audit Evidence

Controls must be visible, testable, and auditable. The catalog below maps controls to procurement scenarios and the expected artifacts.

Table 4. Security Controls Catalog

| Control | Purpose | Procurement Scenario | Audit Evidence |
|---|---|---|---|
| Site isolation & sandboxing | Contain cross-origin risks | Multi-supplier portals; cross-tab synthesis | Isolation verification logs |
| Strict CSP enforcement | Limit resource/script origins | Extension plugins; AI hooks | CSP violation reports |
| mTLS & OAuth2/OIDC | Secure identity and transport | Microservices; integration connect flows | Handshake logs; scope audits |
| Secure keychain storage | Eliminate plaintext credentials | Supplier portal logins; token refresh | Keychain access logs; refresh records |
| Output filtering & sanitization | Prevent unsafe agent outputs | Form autofill; sensitive actions | Filter logs; sanitization records |
| Consent gating & audit logs | Preserve user agency | Step approvals; submissions | Approval records; reversal logs |

## Vulnerability Risk Assessment

Residual risks remain where isolation boundaries are stressed, AI-assisted actions can be manipulated, credentials are mishandled, or automation exceeds site policy tolerances. The system’s design explicitly mitigates these through sandboxing, confirmation gates, conservative rate limits, short-lived tokens, and secure stores. Nonetheless, proof of effectiveness depends on verification artifacts and operational telemetry that are not fully defined.

Table 5. Residual Risk Matrix

| Risk | Likelihood | Impact | Current Mitigations | Additional Actions | Owner |
|---|---|---|---|---|---|
| Cross-origin leaks via plugins/AI hooks | Medium | High | Site isolation; strict CSP | Expand CSP test coverage; isolate plugin origins; adversarial cross-origin probes | Security |
| Prompt injection through page content | Medium | High | Output filtering; confirmation gates | Harden filters; run adversarial suites; require human-in-the-loop for sensitive steps | Product/Security |
| Token leakage/misuse | Low | High | Secure store; mTLS; short-lived tokens | Define lifetimes/rotation; enforce scope audits; device-bound storage policies | Security |
| Rate abuse of supplier portals | Medium | Medium | Conservative rate limits | Implement per-site throttling; backpressure patterns; enforce robots directives | Engineering |
| Over-collection/misuse of data | Medium | High | Minimization; consent checks | DPIA; retention limits; processing purpose tags; opt-out telemetry | Privacy/Legal |
| Unauthorized cross-site orchestration | Medium | High | Origin scoping; explicit approvals | Restrict to single-origin flows during pilot; expand only with coverage proof | Product/Security |
| ToS violations | Low | Medium | Robots/TOS checks | Publish per-site policy records; monitor enforcement telemetry | Legal/Compliance |
| Accessibility barriers in consent flows | Medium | Medium | WCAG reviews | Define remediation SLAs; automate accessibility tests | Design/QA |

### Credential & Token Hygiene

Token lifetimes, refresh patterns, secure storage, and scope enforcement are critical to preventing misuse. The research asserts short-lived tokens, secure stores, and OAuth2/OIDC with mTLS. However, concrete lifetimes, rotation schedules, and certificate authority (CA) choices are not defined. These omissions should be closed via policy and implementation artifacts: explicit token TTLs per integration type, rotation cadence, mTLS certificate rotation and pinning policies, scope audits for integrations, and device-bound key storage standards.

Table 6. Token Lifecycle Risks and Controls

| Stage | Risk | Control | Audit Artifact |
|---|---|---|---|
| Issuance | Over-broad scopes | Scoped OAuth2/OIDC; least privilege | Issuance logs; scope records |
| Storage | Credential theft | OS keychain; device-bound storage | Keychain access logs; storage policy evidence |
| Use | Unauthorized actions | Confirmation gates; origin scoping | Approval logs; scope validation telemetry |
| Refresh | Token fixation | Short TTL; automated rotation | Refresh logs; rotation cadence records |
| Revocation | Residual access | Revocation controls; immediate invalidation | Revocation logs; invalidation proof |

## Threat Modeling Evaluation

The system targets procurement scenarios involving multi-origin supplier portals, sensitive form submissions, and orchestrated agent actions. Primary attack vectors include cross-origin leaks, prompt injection, token misuse, and rate abuse. Mitigations—site isolation, CSP, output filtering, human approvals, conservative rate limits, and secure token management—are conceptually appropriate. However, evidence artifacts and test coverage that demonstrate robust enforcement under realistic multi-origin stress are not yet available. A structured verification plan should enumerate adversarial scenarios, expected protections, and telemetry that confirms guardrails.

Table 7. STRIDE-Lite Assessment

| Threat Category | Example Scenario | Mitigation | Verification Method | Residual Risk |
|---|---|---|---|---|
| Spoofing | Malicious site impersonation | OAuth2/OIDC identity checks | Identity scope audits | Low |
| Tampering | Script injection altering actions | Output filtering; CSP | CSP violation reports; filter logs | Medium |
| Repudiation | User denies approvals | Audit logs; timestamps | Approval log completeness checks | Low |
| Information Disclosure | Cross-origin data exfiltration | Site isolation; CSP | Isolation verification; probe tests | Medium |
| Denial of Service | Rate abuse causing outages | Throttling; backpressure | Rate-limit metrics; 429/403 analysis | Medium |
| Elevation of Privilege | Unauthorized action execution | Consent gates; origin scoping | Approval records; scope enforcement | Medium |

### Agentic Threat Considerations

Agentic orchestration introduces unique risks. Prompt injection can bias or mislead actions; cross-origin scope creep can expose data; and integration tokens can be misused if scopes are lax. The multi-agent governance pattern anticipates these risks by enforcing decision gates, veto authority, and rollback automation tied to incident alerts. Governance agents (Legal, Privacy, Responsible AI) operate as hard stops, preventing unsafe deployments or operations when policies are violated[^18][^10]. Verification requires telemetry for veto signals, rollback triggers, and gate decisions, with postmortems linked to continuous improvement. This approach is sound; its effectiveness will hinge on message taxonomy clarity, guardrail definitions, and evidence capture.

## Compliance Framework Adequacy

The research aligns with key regulations and privacy signals. General Data Protection Regulation (GDPR), California Consumer Privacy Act (CCPA/CPRA), Children’s Online Privacy Protection Rule (COPPA), and Global Privacy Control (GPC) are treated as runtime controls. Consent is granular and revocable; DSRs are supported through dashboards with export/delete in about one hour; minimization and telemetry suppression are enforced; and accessibility is integrated via Web Content Accessibility Guidelines (WCAG) 2.1 AA[^19]. ToS safety strategies emphasize conservative automation, robots directives, and origin scoping. While mappings are clear, DPIA specifics, retention durations, subprocessor lists, and jurisdictional breach timelines remain open.

Table 8. Regulatory Requirement Matrix

| Regulation/Requirement | Obligations | Implemented Controls | Enforcement Point | Audit Evidence |
|---|---|---|---|---|
| GDPR | Consent; DSRs; minimization; DPIA; DPO | Granular consent; DPIA workflow; dashboards | Preference center; enforcement agents | Consent logs; processing records; DPIA artifacts; erasure requests |
| CCPA/CPRA | Notice; right to know/delete; opt-out sale/share; GPC; officer | Notice flows; opt-out service; GPC detection; officer designation | Collection endpoints; preference service | Notice records; opt-out logs; GPC logs; officer designation |
| COPPA | Age gating; disable tracking for minors | Age gate; child-mode restrictions; telemetry suppression | Onboarding; policy engine | Age gate logs; suppression proofs |
| GPC/UOOMs | Detect and honor universal opt-outs | Signal detection; global opt-out application | Preference service; request interceptors | GPC detection logs; opt-out application records |
| WCAG 2.1 AA | Accessible interfaces | Accessibility reviews; testing | Design/QA processes | Accessibility test reports; remediation logs |

### ToS Compliance and Privacy-by-Design

ToS strategies are integral to safe automation. Respecting robots directives, rate limiting, and origin scoping reduces policy friction. Minimization and explicit consent prevent over-collection. Privacy-first defaults keep sensitive operations local, and telemetry suppression aligns with opt-outs. Operationally, these choices require clear enforcement telemetry to demonstrate compliance during audits[^19].

Table 9. ToS Compliance Strategy Matrix

| ToS Area | Risk | Control | Enforcement Mechanism | Audit Telemetry |
|---|---|---|---|---|
| Scraping | ToS violation; rate abuse | Honor robots; conservative rates | Policy engine; rate limiters | Request logs; rate counters; policy notes |
| Data collection | Over-collection/misuse | Minimization; purpose limitation | Preference service; enforcement agents | Collection logs; purpose tags; minimization checks |
| Redistribution | Unauthorized sharing | Consent gating; destination checks | Consent prompts; policy enforcement | Consent records; destination validation |
| AI-assisted actions | Cross-origin access | Explicit confirmation; origin scoping | Confirmation dialogs; sandbox checks | Confirmation logs; scope records |
| Integrations | Scope creep; token misuse | OAuth2/OIDC scoping; mTLS; short-lived tokens | Token manager; expirations; mTLS | Token logs; scope audits |

## Incident Response Readiness

Incident response must be formalized and practiced. The research references veto signals, rollback mechanisms tied to incident alerts, and postmortems, but does not provide playbooks. Readiness requires roles and responsibilities (RACI), decision gates for block/notify and rollback, communication protocols, and thresholds for escalation. Observability must cover approval logs, consent enforcement, CSP violations, isolation verification, and policy veto events. Testing via tabletop exercises and game days should validate escalation paths and rollback automation prior to pilot expansion.

Table 10. Incident Response RACI Matrix

| Phase | Roles | Responsibilities | Artifacts |
|---|---|---|---|
| Detect | Security, Observability | Monitor alerts; triage anomalies | Alert definitions; dashboards |
| Triage | Security, Product, Privacy, Legal | Assess severity; determine containment | Triage checklists; severity criteria |
| Escalate | Legal, Privacy, Responsible AI | Apply veto; approve block/notify | Escalation logs; veto records |
| Contain/Rollback | CI, Engineering | Execute rollback; isolate affected flows | Rollback logs; isolation proofs |
| Communicate | Product, Compliance | Notify stakeholders; document decisions | Communication templates; status updates |
| Recover | Engineering, QA | Restore services; validate controls | Recovery reports; validation logs |
| Postmortem | All | Root cause analysis; corrective actions | Postmortem documents; action trackers |

### Evidence Artifacts Required for Readiness

- Incident logs with decision gates, timestamps, and rollback evidence.
- Audit logs covering approvals, consent enforcement, isolation verification, CSP violations, and token lifecycle events.
- Postmortem templates and remediation tracking records.

These artifacts should be captured in a standardized audit log schema and governed through retention and privacy policies to be defined.

## Observability, Telemetry, and Auditability

Observability must translate security and compliance intent into measurable signals. Core telemetry includes approval logs, consent events, CSP violation reports, isolation enforcement verification, rate-limit counters, token lifecycle logs, and compliance veto signals. Dashboards should track decision latency, veto incidents, rollback frequency, test coverage, and pentest severities. A well-defined audit log schema, retention policy, and privacy dashboard governance are required to ensure completeness and integrity of evidence.

Table 11. Telemetry Coverage Map

| Signal | Purpose | Source | Storage | Retention | Privacy Impact |
|---|---|---|---|---|---|
| Approval logs | User agency evidence | Assistant panel; Actions API | Audit log store | To be defined (DPIA input) | Low (metadata only) |
| Consent enforcement | Compliance verification | Preference service | Audit log store | To be defined | Medium (personal data) |
| CSP violation reports | Resource control monitoring | Browser core | Security logs | To be defined | Low |
| Isolation verification | Cross-origin containment | Browser core | Security logs | To be defined | Low |
| Rate-limit counters | Policy adherence | Gateways; interceptors | Ops metrics store | To be defined | Low |
| Token lifecycle logs | Credential hygiene | Token manager | Security logs | To be defined | Medium (scoped identifiers) |
| Veto signals | Compliance gate monitoring | Compliance agents | Compliance logs | To be defined | Medium (incident metadata) |

## Approval Conditions and Go/No-Go Criteria

Approval is granted for a scoped pilot subject to the following conditions. Prior to expansion to broader procurement flows, artifacts must be complete, tests must demonstrate control effectiveness, and readiness gates must be passed with evidence.

Table 12. Go/No-Go Readiness Checklist

| Phase | Deliverables | Verification Steps | Owners | Status |
|---|---|---|---|---|
| Design | DPIA draft; privacy design notes | Legal/privacy review | Product/Legal/Privacy | Pending |
| Build | Control specs implemented; test plans | Unit/integration/security tests | Engineering/Security | Pending |
| Verify | Audit artifact set; accessibility checks | Compliance sign-off; WCAG verification | Compliance/QA | Pending |
| Launch | Release notes; monitoring dashboards | Go/No-Go review | Product/Security/Legal | Pending |
| Post-launch | Live monitoring; incident readiness | Third-party audits; bug bounty | Security/Compliance | Pending |

Table 13. Approval Conditions Summary

| Condition | Rationale | Evidence Required | Due Date | Risk if Deferred |
|---|---|---|---|---|
| Formal incident playbooks | Ensure predictable response | Playbooks; test reports | Prior to pilot | Uncontrolled escalation |
| mTLS deployment details | Secure transport and identity | CA choices; rotation policies; handshake logs | Prior to pilot | Credential/tampering risk |
| Retention and storage schemas | Governance and audit integrity | Retention schedules; log schema; governance policy | Prior to pilot | Compliance exposure |
| Event bus schemas | Guardrail clarity and auditability | Topic taxonomy; message schemas | Prior to pilot | Operational ambiguity |
| Per-site ToS enforcement | Avoid policy violations | Robots handling; rate policies; telemetry | Prior to pilot | Legal exposure |
| DPIA completion | High-risk processing assessment | DPIA artifact; sign-offs | Prior to pilot | Regulatory risk |
| Observability coverage | Detect and prove control effectiveness | Telemetry dashboards; alert thresholds | Prior to pilot | Blind spots |
| Accessibility remediation SLAs | Inclusive design | Test reports; remediation plan | Prior to pilot | Consent barriers |

## Appendices

### Consolidated Security Controls Catalog

Table 14. Consolidated Controls

| Control | Threat Addressed | Procurement Scenario | Audit Artifact |
|---|---|---|---|
| Site isolation & sandboxing | Cross-origin leaks | Multi-supplier portals | Isolation verification logs |
| Strict CSP | Resource/script abuse | Extensions; AI hooks | CSP violation reports |
| mTLS & OAuth2/OIDC | Credential theft; spoofing | Microservices; integrations | Handshake logs; scope audits |
| Keychain storage | Credential exposure | Supplier logins; token refresh | Keychain access logs |
| Output filtering & sanitization | Prompt injection | Autofill; sensitive actions | Filter logs; sanitization records |
| Consent gating & audit logs | Unauthorized actions | Submissions; approvals | Approval records; rollback proofs |

### Traceability Matrix for Procurement Use Cases

Table 15. Traceability Matrix

| Use Case | Feature | Acceptance Criteria | Test Scenario |
|---|---|---|---|
| Supplier onboarding | Agentic Task Automation | Autofill with confirmations | Secure Action Confirmation |
| RFx market scan | Contextual AI Assistance | ~2s summaries; citations | Multi-tab synthesis |
| Sensitive communications | Agentic Task Automation | Per-step approvals | Confirmation gates |
| Private browsing | Privacy-first defaults | Device-first; cloud indicators | Privacy Mode Invocation |
| DSR operations | Privacy dashboards | Export/delete ~1 hour; notifications | DSR handling |
| Integrations | Permissions | Granular; revocable; execution consent | First Connect flows |

### KPI Definitions for Multi-Agent Compliance

Table 16. Operational KPIs

| Metric | Definition | Source | Thresholds |
|---|---|---|---|
| Decision latency | Proposal-to-gate time | Bus logs; orchestrator | Policy SLA |
| Veto incidents | Count of compliance/privacy/RAI vetoes | Compliance logs | Any critical escalates |
| Rollback frequency | Rollbacks per release | CI logs | Spike triggers RCA |
| Test coverage | % flows with E2E/API/security tests | QA dashboards | Below threshold triggers remediation |
| Pentest severity | Highest unresolved severity | Fuzzer/Pentest reports | Critical blocks release |

## References

[^29]: Chromium Security—Process Isolation. https://www.chromium.org/developers/design-documents/process-models  
[^13]: Selenium Official. https://www.selenium.dev/  
[^14]: Puppeteer. https://pptr.dev/  
[^19]: Global Privacy Control (GPC). https://globalprivacycontrol.org/  
[^18]: IBM analysis of Comet’s agentic browser launch. https://www.ibm.com/think/news/comet-perplexity-take-agentic-browser  
[^10]: Executing artificial intelligence agents in an operating environment (WO2021084510A1). https://patents.google.com/patent/WO2021084510A1/en

---

## Information Gaps Requiring Closure Before Broader Rollout

- Incident response playbooks: detection, triage, escalation, communication, rollback.
- mTLS deployment specifics: CA choices, rotation schedules, certificate pinning.
- Token lifetimes, scopes, refresh policies, and key management choices.
- DPIA artifacts: risk assessments, mitigations, sign-offs.
- Data retention durations and storage/encryption schemas for logs, telemetry, consent records.
- Event bus message schemas and topic taxonomy details.
- Operational telemetry and observability coverage (approval logs, consent enforcement, isolation verification, CSP reports, rate limiting).
- Rate limiting, backpressure, and failure recovery patterns for cloud agent communications.
- Performance baselines and resource quotas for security decisioning and isolation enforcement.
- Platform matrices, browser instance pooling and orchestration strategies.
- Vendor risk management: subprocessors, DPAs, breach notification timelines by jurisdiction.
- Accessibility methodologies, tooling, and remediation SLAs.
- ToS enforcement policies: robots directive handling, per-site permissions, rate limits, telemetry suppression defaults.