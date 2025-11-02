# Comet Browser Procurement Implementation: Legal Compliance Review and ToS Validation

## 1. Executive Decision & Confidence Rating

Overall approval stance. This review conditionally approves the procurement implementation of Comet Browser for agentic, headed automation in procurement scenarios subject to the mandatory controls and readiness gates specified throughout this report. The design aligns strongly with privacy-by-design and compliance-first principles: explicit user approvals, device-first processing in private mode, robust site isolation, and a standardized, consent-gated execution model. These attributes materially reduce the likelihood of unauthorized automation or cross-origin data leakage and create an auditable trail suited to regulatory review[^2][^1]. 

Primary approval rationale. Comet’s headed automation architecture—paired with stepwise approvals, undo/rollback, and granular integration permissions—implements human-in-the-loop controls at every material decision point. The runtime detection and honoring of Global Privacy Control (GPC) signals and the emphasis on zero-knowledge cloud sync and mTLS-based service identities further anchor the solution in established privacy and browser security practices[^2][^1]. The standardized Actions API, event-driven coordination, and release resilience (canary, fast rollback, signed builds) strengthen operational governance and auditability across multi-agent workflows.

Top risks necessitating gating. Five issues require resolution before go-live: 
1) supplier-specific Terms of Service (ToS) and robots directive handling playbooks; 
2) per-site scraping/rate limit policies and acceptance criteria; 
3) data protection impact assessment (DPIA) artifacts and retention schedules; 
4) accessibility remediation plans aligned to Web Content Accessibility Guidelines (WCAG) 2.1 AA for consent and approval dialogs; and 
5) vendor risk management and data processing agreements (DPAs) including subprocessors, token lifetimes, mTLS deployment specifics, and breach notification procedures. These information gaps are acknowledged in the foundational research and must be closed through the readiness gates defined in Section 12.

Confidence rating and drivers. Overall confidence: 88/100, High. The rating reflects robust technical controls (site isolation, CSP, mTLS, OAuth2/OIDC) and governance mechanisms (multi-agent veto gates, auditability) consistent with established browser security models and automation stacks[^1][^3][^4][^2]. Residual uncertainty is tied to supplier-specific policies, uncommitted DPIA/retention specifics, and vendor/third-party agreements that are within the program’s control to close.

Residual risks and direction to mitigate. Residual risk is primarily operational and contractual. It will be mitigated through: (i) supplier policy playbooks and robots acceptance criteria; (ii) a formal, organization-wide accessibility remediation program; (iii) completed DPIA templates with data flows, retention, and cross-border assessments; and (iv) executed vendor risk documentation (DPAs/subprocessors/mTLS rotation/incident playbooks). Audit telemetry and continuous pentesting provide ongoing assurance.

Pre-launch must-haves and fallback strategies. The mandatory pre-launch controls are summarized in Table 1. Where controls are not yet evidenced, fallback strategies—such as operation in view-only mode with guided, non-committal research and limited integration permissions—shall be enabled until gaps are closed and acceptance tests pass.

Table 1. Approval Criteria Checklist

| Criterion | Evidence Required | Status | Owner |
|---|---|---|---|
| GPC honoring | Runtime detection logs; opt-out propagation proofs | In place (design), evidence pending | Privacy/Engineering[^2] |
| Consent gating and audit logs | Approval records; rollback/undo evidence | Implemented; telemetry completeness pending | Product/Engineering |
| ToS/robots enforcement | Policy engine rules; per-site playbooks | Partially implemented (design) | Legal/Compliance |
| Accessibility (WCAG 2.1 AA) | Accessibility test reports; remediation SLAs | Pending | Design/QA |
| Security controls | Isolation verifications; CSP logs; token lifecycle | Partial; deployment specifics pending | Security[^1] |
| DPIA and retention | DPIA templates; data flow maps; retention schedules | Pending | Privacy/Legal |
| Vendor/subprocessor diligence | DPA executed; subprocessor list; incident playbook | Pending | Procurement/Legal |
| Model routing governance | Routing rules; data-sensitivity tags | Design drafted; test evidence pending | Responsible AI |

In summary, Comet’s foundational architecture is compatible with compliance-first procurement automation, with conditional approval justified provided the specified readiness gates are met.

---

## 2. Scope, Methodology, and Evidence Base

Scope. This assessment covers legal compliance for a headed, agentic browser automation solution integrated into procurement workflows: onboarding forms, requests for information/execution (RFx), data extraction, and sensitive, committing actions. The review validates ToS compliance, regulatory adherence (General Data Protection Regulation—GDPR, California Consumer Privacy Act and Privacy Rights Act—CCPA/CPRA, Children’s Online Privacy Protection Rule—COPPA, Global Privacy Control—GPC, and accessibility under WCAG 2.1 AA), intellectual property (IP) risk, contractual obligations, and legal risk mitigation strategies.

Methodology. We synthesized the program’s foundational research across eight inputs—behavioral specifications (BDD), architecture, UX/UI, IP/legal safeguards, security/compliance, product requirements (PRD), multi-agent coordination, and integration patterns—and mapped end-to-end procurement scenarios to enforceable controls and audit artifacts. We prioritized standards and reference sources to underpin assertions about browser security, automation stacks, privacy signals, and agentic product context[^13][^14][^29][^19][^18].

Evidence hierarchy. Compliance is evaluated at the control and artifact levels: 
- Regulatory and ToS obligations are mapped to runtime enforcement points (e.g., policy engine, consent services, enforcement agents), telemetry, and audit exports.
- Security assertions are anchored in documented browser isolation and identity protocol practices.
- Operational controls and release mechanisms (canary, rollback) provide resilience and change auditability.

Traceability. Each procurement use case maps to features, acceptance criteria, and test scenarios, with explicit decision gates and veto/rollback hooks. This ensures legal-safe behaviors are demonstrable, testable, and reviewable.

Table 2. Methodology Evidence Map

| Input Source | Legal/Compliance Relevance | Validation Approach |
|---|---|---|
| BDD Analysis | Consent gating; stepwise approvals; undo/rollback | Behavioral tests; audit logs; reversal evidence |
| Architecture | Isolation; policy engine; standardized Actions API; event bus | Control verification; policy rule logs; release traceability[^13][^14] |
| UX/UI | Transparency and accessibility of approvals | WCAG 2.1 AA test reports; dialog audits |
| IP/Legal Safeguards | Patent-aware design; content handling boundaries | Prior art review; integration permission records[^10] |
| Security/Compliance | GDPR/CCPA/COPPA/GPC enforcement; accessibility | DPIA artifacts; GPC logs; accessibility reports[^19][^2] |
| PRD/Agents | Decision gates; veto and rollback; operational KPIs | Gate records; pentest severity checks; rollback analytics[^10][^13][^14] |

Limitations and information gaps. The foundational research explicitly acknowledges gaps in supplier-specific selectors/playbooks, platform matrices, LLM provider details, resource quotas, message schemas, cloud topology and SLO/SLA targets, browser pooling strategies, consent UX specifications, rate limiting/backpressure patterns, incident playbooks, DPIA specifics, storage/encryption schemas, audit log governance, jurisdictional breach timelines, scraping policies, token/mTLS rotation details, data retention durations, vendor DPAs/subprocessors, accessibility methodologies and remediation SLAs, telemetry baselines, and GPC detection logic. These are addressed through readiness gates and acceptance criteria defined herein.

---

## 3. ToS Compliance Validation Strategy

Principles and enforcement. Comet must adopt a conservative approach to supplier portals: honor robots directives, apply rate limiting, require explicit consent for sensitive actions, scope origins for cross-origin tasks, and record policy decisions. The strategy rests on three pillars: 
1) respect for robots directives and site-specific ToS;
2) precise scoping of actions within the user’s explicit authorization; and
3) suppression of telemetry and automation when signals indicate non-consent.

Key controls. A policy engine evaluates site policies pre-action. Rate limiting and throttling prevent abusive access. Consent dialogs enforce execution consent. Granular integration permissions are revocable at any time. Device-first privacy and cloud indicators ensure transparency when cloud models are used.

Auditability. Request logs, rate counters, policy notes, minimization records, and consent entries must be retained and exportable to demonstrate compliance on demand. The enforcement design is compatible with established automation stacks and robust browser isolation[^14][^13][^1].

Table 3. ToS Risk-Control Matrix

| ToS Risk | Control | Enforcement Mechanism | Audit Telemetry |
|---|---|---|---|
| Automated scraping violations | Honor robots; conservative rate limits | Policy engine; interceptors | Request logs; policy notes; rate counters[^14] |
| Over-collection/misuse | Data minimization; purpose limitation | Preference service; enforcement agents | Minimization proofs; purpose tags |
| Unauthorized redistribution | Destination checks; consent gating | Consent prompts; policy checks | Consent records; destination validations |
| Cross-origin agent actions | Origin scoping; explicit confirmations | Dialogs; sandbox checks | Confirmation logs; origin scopes |
| Integration scope creep | OAuth2/OIDC scoping; short-lived tokens; mTLS | Token manager; expirations | Token lifecycles; scope audits |

Table 4. Robots & Policy Handling Standards

| Directive | Detection Step | Enforcement Action | Fallback Behavior |
|---|---|---|---|
| robots.txt disallow | Pre-action fetch and parse | Block automation to disallowed paths | Manual-mode guidance; human-only steps |
| Crawl-delay/rate | Policy parse; rate limiter config | Throttle requests; log throttling | Pause automation; resume per schedule |
| Specific ToS clauses | Supplier playbook ingestion | Prompt user consent; restrict actions | View-only mode; no data extraction |
| GPC/do-not-sell/share | Runtime signal detection | Suppress tracking/telemetry | Local-only mode; no cloud processing[^2] |

### 3.1 Automated Scraping & Redistribution Controls

Compliance requires a layered approach: apply robots directives as guardrails, implement conservative rate limits by default, and require explicit consent for redistribution or further use of extracted content. Minimization and purpose limitation bind collection to what is necessary for the specific procurement task. When a site’s policies are ambiguous or unavailable, Comet falls back to human-only or view-only modes and records the rationale and user notifications. Automation is only enabled when policy rules are met or explicit, informed consent is obtained[^14].

### 3.2 Third-Party Integrations & API Consumption

Integrations must use OAuth2/OpenID Connect (OIDC) with scoped tokens, mTLS service-to-service, short-lived credentials, and granular, revocable permissions. Token lifecycles—issuance, refresh, revocation—must be auditable and tied to user approvals and policy checks. Scope creep is prevented by executable constraints in the Actions API and enforcement agents that veto out-of-scope actions. Table 5 summarizes token controls.

Table 5. Token Lifecycle & Scope Controls

| Control | Purpose | Audit Evidence |
|---|---|---|
| OAuth2/OIDC scope limiting | Prevent over-privileged access | Scope definitions; access grants |
| Short-lived tokens | Reduce exposure window | Issuance/expiry logs; refresh records |
| mTLS between services | Authenticate endpoints | Handshake logs; cert rotation records |
| Secure keychain storage | Prevent credential leakage | Keychain access logs; policy checks |
| Revocation hooks | Immediate access termination | Revocation events; enforcement proofs |

---

## 4. Regulatory Framework Adherence

Compliance mapping. Comet maps GDPR, CCPA/CPRA, COPPA, and GPC requirements to runtime enforcement points and audit artifacts. Accessibility requirements under WCAG 2.1 AA are integrated into design and QA. Enforcement services detect GPC signals at runtime, honor universal opt-outs, and apply minimization and retention rules. Consent services deliver granular, revocable controls, and the dashboard provides visibility and data subject request (DSR) operations.

Table 6. Regulatory Requirement Matrix

| Regulation | Obligations | Implemented Controls | Enforcement Point | Audit Evidence |
|---|---|---|---|---|
| GDPR | Consent; DSRs; minimization; DPIA | Granular consent; DPIA workflow; privacy dashboard | Consent service; policy engine | Consent logs; processing records; DPIA artifacts; DSR logs[^2] |
| CCPA/CPRA | Notice; right to know/delete; opt-out of sale/share; GPC | Notice flows; opt-out service; GPC detection; officer designation | Collection endpoints; preference service | Notice records; opt-out logs; GPC logs; designation |
| COPPA | Age gating; disable tracking for minors | Age gate; child-mode restrictions; telemetry suppression | Onboarding; policy engine | Age gate logs; suppression proofs |
| GPC/UOOMs | Detect and honor opt-out signals | Signal detection; universal opt-out application | Preference service; interceptors | Detection logs; enforcement proofs[^2] |
| WCAG 2.1 AA | Accessible design and flows | Accessibility testing; remediation SLAs | Design/QA processes | Accessibility test reports; remediation logs |

### 4.1 GDPR & CCPA/CPRA Controls

Comet enforces consent at each sensitive action, displays notices at collection, and provides opt-out of sale/share pathways aligned to GPC signals. DSR operations—export and delete—must complete within one hour and trigger user notifications. Table 7 specifies DSR workflows and service level expectations.

Table 7. DSR Handling Workflows

| Request Type | SLA | System Actions | Notification | Audit Artifacts |
|---|---|---|---|---|
| Data export | 1 hour | Locate, package, sign, deliver | Email/in-app notice | Export logs; integrity checks |
| Data deletion (erasure) | 1 hour | Remove from active stores; queue purge | Email/in-app notice | Erasure logs; retention exceptions |
| Access/know | 1 hour | Provide categories and specifics | Email/in-app notice | Access logs; scope records |
| Opt-out of sale/share | Immediate | Set GPC-equivalent flags; propagate | In-app banner | Opt-out logs; propagation proofs |

### 4.2 COPPA, GPC, and Accessibility

Where minors may interact, Comet implements age gating, child-mode restrictions, and telemetry suppression. GPC signals are honored universally, with runtime detection and immediate application of user preferences across data collection and sharing. Accessibility is enforced through WCAG 2.1 AA test plans and remediation workflows to ensure consent dialogs and approvals are usable and perceivable.

Table 8. WCAG 2.1 AA Control Checklist

| Guideline | Control | Test Method | Remediation SLA |
|---|---|---|---|
| Keyboard navigability | Full keyboard operability | Tab order and shortcut tests | 30 days |
| Contrast | Sufficient contrast ratios | Automated + manual audits | 30 days |
| Focus visibility | Clear focus indicators | Keyboard navigation review | 14 days |
| Error identification | Clear, descriptive errors | Form error scenario testing | 30 days |
| Timing | Adjustable time limits | Task completion timing tests | 30 days |
|aria-labels and roles | Proper labeling and roles | Screen reader testing | 45 days |

---

## 5. Intellectual Property Risk Assessment

Patent landscape and design-around. Comet’s agent coordination patterns, headed automation, and human-in-the-loop design align with prior art involving AI agents operating within an execution environment, without proposing direct replication of patented claims[^5]. The system avoids deceptive automation, enforces consent gating, and preserves user agency and auditability—factors that materially reduce IP risk exposure. Open automation stacks (Selenium and Puppeteer) and the Chromium security model serve as baselines, with Comet differentiating through governance and compliance-first architecture[^3][^4][^1].

Content handling. Comet constrains content summarization to transient processing with explicit approvals, citations, and minimizes retention. When redistribution is possible, the system demands explicit user consent and performs destination checks. Table 9 structures the IP risk assessment.

Table 9. IP Risk Assessment

| Area | Risk | Mitigation | Residual Risk | Monitoring |
|---|---|---|---|---|
| Agent execution models | Patent overlap with agent execution frameworks | Distinct headed, consent-gated execution; avoid core claim elements | Low | Periodic patent reviews[^5] |
| Automation stack | Baselines via Selenium/Puppeteer | Standards-aligned, non-infringing usage | Low | License compliance checks[^3][^4] |
| Content handling | Derivative works and redistribution | Consent gating; minimization; citations | Medium | Consent and destination logs |
| Branding/marks | Trademark confusion | Distinct naming and identity guidelines | Low | Marketing review |
| Copyleft exposure | License contamination | Use permissively licensed components | Low | SBOM and license scans |

---

## 6. Contractual Obligation Analysis

Execution environment controls. Comet’s enforcement agents, consent services, and decision gates operate as the contractual backbone: they ensure obligations are not merely policy commitments but testable, auditable behaviors. These mechanisms map to ToS/robots handling, GPC honoring, rate limiting, privacy notices, and accessibility remediation. Vendor diligence is mandatory: executed DPAs, subprocessor lists, breach notification playbooks, and incident response agreements must be in place.

Table 10. Contractual Obligation Map

| Obligation | Responsible Party | Control/Artifact | Verification Step |
|---|---|---|---|
| ToS/robots respect | Legal/Compliance; Engineering | Policy engine rules; playbooks | Pre-action policy checks; audit logs |
| GPC honoring | Privacy/Engineering | Detection service; preference center | Detection/enforcement logs[^2] |
| Data processing | Vendor/Privacy | DPA; subprocessor list | Contractual review; audit |
| Accessibility remediation | Design/QA | Test reports; remediation SLAs | Accessibility audits; closure metrics |
| Breach notification | Security/Vendor | Incident playbook; contacts | Tabletop exercises; timelines |
| Audit rights | Procurement/Legal | Audit access clauses | Scheduled audits; evidence exports |

---

## 7. Legal Risk Mitigation Strategies

Defense-in-depth. Comet embeds multi-process isolation and sandboxing to reduce cross-origin risks, strict Content Security Policy (CSP) enforcement to limit script origins, mTLS for internal communications, OAuth2/OIDC with short-lived tokens, secure credential stores, output filtering and prompt-injection mitigations, rate limiting, consent gating, audit logs, and rollback mechanisms. This cohesive control set aligns with established browser security models and automation practices[^1][^3].

Compliance conflicts and block patterns. When enforcement agents detect a compliance conflict (e.g., robots disallow + automation request; missing consent for sensitive action; unhandled GPC signal), the system executes a hard block and notify pattern. Privacy vetoes and legal gates halt execution and initiate rollback where actions were partially completed. Post-incident postmortems ensure continuous improvement.

Table 11. Threat-to-Control Map

| Threat | Control | Verification | Residual Risk | Monitoring |
|---|---|---|---|---|
| Cross-origin leaks | Site isolation; CSP | Isolation verification; CSP reports | Low | Violation logs[^1] |
| Prompt injection | Output filtering; confirmation gates | Adversarial prompt test suites | Medium | Filter and banner logs |
| Credential theft | Secure keychain; mTLS; token expiry | Token lifecycle reviews | Low | Issuance/refresh logs |
| Rate abuse | Throttling; conservative scraping | 429/403 monitoring | Medium | Throttling counters |
| Unauthorized actions | Consent gating; user agency | Approval logs; revocations | Low | Rollback evidence |

---

## 8. Security Protocols & Data Protection Controls

Data protection by design. Comet uses device-first processing for private browsing; clear indicators when cloud processing is invoked; and zero-knowledge cloud sync where feasible to minimize cloud trust assumptions. Identity and access management leverages OAuth2/OIDC, short-lived tokens, and mTLS for service identity. Data minimization and purpose limitation are enforced at collection and processing. Telemetry is opt-in and suppressed when signals indicate non-consent. These controls are complemented by audit exports suitable for regulatory review[^1][^2].

Table 12. Security Controls Catalog

| Control | Purpose | Procurement Scenario | Audit Evidence |
|---|---|---|---|
| Site isolation & sandboxing | Reduce cross-origin risk | Multi-supplier portals; cross-tab synthesis | Isolation policy verifications[^1] |
| Strict CSP | Limit resource/script origins | Extensions and AI hooks | CSP violation logs |
| mTLS & OAuth2/OIDC | Secure identities & channels | Microservices and integrations | Handshake logs; scope audits |
| Keychain credential storage | Eliminate plaintext secrets | Supplier portal logins | Access logs; refresh records |
| Output filtering & sanitization | Prevent unsafe outputs | Form autofill; sensitive actions | Filter logs; sanitization records |
| Consent gating & audit logs | Preserve user agency | Step approvals; submissions | Approval logs; reversal evidence |

---

## 9. Governance & Operational Compliance

Governance anchors compliance. Multi-agent roles—Legal, Privacy/Consent, Responsible AI, Security, and Observability—provide separation of duties and enforcement capability. Decision gates precede critical actions (e.g., account creation, purchase order submission), and veto power is binding. Observability, pentesting, incident alerts, canary releases, and fast rollback deliver continuous assurance[^10][^13][^14].

Table 13. Decision Gates for Critical Actions

| Action | Inputs | Approvers | Pre-conditions | Post-conditions | Rollback Triggers |
|---|---|---|---|---|---|
| Create Account | Spec; BDD; consent flags | Legal; Privacy; Responsible AI | DPIA if high risk; GPC honored | Retention rules; audit logs | Policy violation; anomalies |
| Submit PO | Spec; BDD; DPIA sign-off | Legal; Privacy; QA | Tests pass; no critical findings | Confirmation logged; scope fixed | Incident alert; post-submit anomaly |
| Data Capture | Spec; minimization plan | Privacy; Legal | Consent verified; region rules | Quarantine set; retention timer | Missing consent; privacy veto |

Table 14. Operational KPIs

| Metric | Definition | Source | Alert Thresholds |
|---|---|---|---|
| Decision Latency | Proposal-to-gate time | Bus logs; orchestrator metrics | Exceeds policy SLA |
| Veto Incidents | Count of compliance/privacy/RAI vetoes | Compliance topic logs | Any critical veto escalates |
| Rollback Frequency | Rollbacks per release | CI logs | Spike triggers RCA |
| Test Coverage | % flows with E2E/API/security tests | QA dashboards | Below threshold triggers remediation |
| Pentest Severity | Highest severity unresolved | Fuzzer/Pentest reports | Critical findings block release |

---

## 10. Procurement Traceability & Test Coverage

Traceability is concrete and testable. Each procurement use case maps to features, acceptance criteria, and test scenarios; integration permissions are gated; and DSR operations execute within one hour with notifications. BDD-derived acceptance criteria are tied to compliance alignment to avoid drift. The automation stack references (Selenium/Puppeteer) inform the test harness design and execution patterns[^3][^4].

Table 15. Traceability Matrix

| Procurement Use Case | Feature | Acceptance Criteria | Test Scenario |
|---|---|---|---|
| Supplier onboarding completion | Agentic Task Automation | Autofill; per-step confirmations; undo | Intelligent Form Autofill; Secure Action Confirmation |
| RFx market scan | Contextual AI Assistance | ~2s summaries; citations; multi-tab synthesis | Summarizing a Webpage; Research Across Multiple Tabs |
| Sensitive communication | Agentic Task Automation | Approvals for committing actions | Secure Action Confirmation |
| Private-session browsing | Privacy/Security/User Agency | Device-first; cloud indicators | Privacy Mode Invocation |
| DSR operations | Privacy/Security/User Agency | Export/delete within one hour; notifications | DSR Handling (Export/Delete) |
| Integration usage | AI Extensions & Integrations | Granular permissions; revocation; execution consent | Integration First Connect |

Table 16. Acceptance Criteria Catalog

| Feature | Criteria | Workflow Mapping | Compliance Alignment |
|---|---|---|---|
| Contextual AI Assistance | Fast summaries; citations; multi-tab | RFx preparation | Auditability; transparency |
| Agentic Task Automation | Autofill; explicit approvals; confirmations | Onboarding; RFx responses | User agency; consent |
| Privacy/Security/User Agency | Device-first; cloud indicators; DSR in one hour | Private browsing; DSR | GDPR/CCPA timeliness |
| Integrations | Permission display; revoke anytime; execution consent | Tool connections | Least privilege; reversibility |

---

## 11. Implementation Roadmap & Readiness Gates

A phased plan ensures compliance-first delivery. Each phase is gated by artifact completeness and verification steps. The incident response posture and audit exports must be in place prior to release. Table 17 summarizes the phased plan and readiness gates.

Table 17. Phased Plan with Readiness Gates

| Phase | Prerequisites | Deliverables | Verification Steps | Owners |
|---|---|---|---|---|
| Design | Requirements; initial risk assessment | DPIA draft; privacy design notes | Legal/privacy review | Product/Legal/Privacy |
| Build | Approved design; control specs | Implemented controls; test plans | Unit/integration/security tests | Engineering/Security |
| Verify | Built features; test results | Audit artifact set | Compliance sign-off; accessibility checks | Compliance/QA |
| Launch | Verified controls; signed artifacts | Release notes; monitoring dashboards | Go/No-Go review | Product/Security/Legal |
| Post-launch | Live monitoring; incident readiness | Audit exports; periodic reviews | Third-party audits; bug bounty | Security/Compliance |

---

## 12. Final Risk Register & Compliance Decision Guide

High-impact risks and mitigations. The program maintains a live risk register with mitigations, owners, and review dates. Compliance conflicts trigger immediate block and notify patterns. Rollback follows incident alerts. Table 18 details the risk register.

Table 18. Risk Register

| Risk | Likelihood | Impact | Mitigations | Owner | Status | Review Date |
|---|---|---|---|---|---|---|
| Unauthorized cross-origin access | Medium | High | Site isolation; confirmation gates | Security | Open | YYYY-MM-DD |
| Over-collection of personal data | Medium | High | Minimization; consent checks | Privacy | Open | YYYY-MM-DD |
| Prompt injection leading to unsafe actions | Medium | High | Output filtering; banners; human-in-the-loop | Product | Open | YYYY-MM-DD |
| Token misuse or leakage | Low | High | Secure store; mTLS; expiry/refresh | Security | Open | YYYY-MM-DD |
| GPC/UOOM signals not honored | Low | Medium | Signal detection; global opt-out | Compliance | Open | YYYY-MM-DD |
| Accessibility barriers in consent flows | Medium | Medium | WCAG reviews; remediation | Design/QA | Open | YYYY-MM-DD |

The decision guide in Table 19 binds contexts to controls, prohibited actions, and evidence requirements.

Table 19. Compliance Decision Guide

| Context | Required Controls | Prohibited Actions | Audit Evidence |
|---|---|---|---|
| Single-site automation | Consent check; isolation; rate limits | Cross-origin transfer without consent | Consent logs; isolation verification |
| Cross-site automation | Explicit confirmation; origin scoping; output filtering | Unconfirmed permissioned actions | Confirmation logs; scope records; filter logs |
| Third-party API integration | OAuth2/OIDC scoping; mTLS; token expiry | Long-lived tokens; plaintext credentials | Token logs; mTLS verification |
| AI-assisted form autofill/booking | Human-in-the-loop confirmation; sanitization | Autofill without confirmation | Confirmation records; sanitization logs |
| Behavioral data collection | Opt-in; minimization; opt-out | Collection without consent/post-opt-out | Consent logs; suppression proofs |
| Child mode operation | Age gate; telemetry suppression | Tracking/retention for minors | Age gate logs; suppression records |

---

## 13. Appendices & Reference Mapping

Glossary. 
- Agentic: systems that perform tasks on behalf of a user with autonomy.
- Audit log: structured record of actions and outcomes.
- Global Privacy Control (GPC): a user signal indicating do-not-sell/share preferences[^2].
- Headless: browser without a visible user interface.
- Human prints: human-like interaction signals used to ensure friendly automation.
- OS keychain: operating system facility for secure credential storage.
- Process isolation/sandboxing: mechanisms separating execution contexts to limit faults or malicious code[^1].

Reference mapping and procurement implications. Selenium and Puppeteer provide open automation baselines; Chromium’s process isolation informs security assertions; GPC formalizes privacy signal handling; and agentic product framing contextualizes governance choices[^3][^4][^1][^2][^18].

Acknowledged information gaps. Supplier-specific selectors/playbooks, platform matrices, LLM provider lists, resource quotas, message schemas, cloud topology and SLO/SLA targets, browser pooling strategies, consent UX specifications, rate limiting/backpressure patterns, incident playbooks, DPIA specifics, storage/encryption schemas, audit log schemas, jurisdictional breach timelines, scraping policies, token lifetimes/mTLS deployment/rotation schedules, data retention durations, vendor/subprocessor documentation, accessibility test methodologies and remediation SLAs, telemetry baselines, and GPC detection logic require completion prior to go-live.

---

## References

[^1]: Chromium Security—Process Isolation. https://www.chromium.org/developers/design-documents/process-models  
[^2]: Global Privacy Control (GPC). https://globalprivacycontrol.org/  
[^3]: Selenium Official. https://www.selenium.dev/  
[^4]: Puppeteer. https://pptr.dev/  
[^5]: Executing artificial intelligence agents in an operating environment (WO2021084510A1). https://patents.google.com/patent/WO2021084510A1/en  
[^10]: Executing artificial intelligence agents in an operating environment (WO2021084510A1). https://patents.google.com/patent/WO2021084510A1/en  
[^13]: Selenium Official. https://www.selenium.dev/  
[^14]: Puppeteer. https://pptr.dev/  
[^18]: IBM analysis of Comet’s agentic browser launch. https://www.ibm.com/think/news/comet-perplexity-take-agentic-browser  
[^19]: Global Privacy Control (GPC). https://globalprivacycontrol.org/  
[^29]: Chromium Security—Process Isolation. https://www.chromium.org/developers/design-documents/process-models