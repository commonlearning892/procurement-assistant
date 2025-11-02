# Comet Browser BDD: Procurement-Focused Analysis for Agentic, Compliant Automation

## 1. Executive Summary and Scope

This analysis translates Comet Browser’s Behavior-Driven Development (BDD) specification into an implementation-ready blueprint for procurement automation. The purpose is to extract the behavioral requirements that matter for safely automating supplier interactions and to define how Comet’s agentic capabilities, consent mechanisms, and privacy controls should operate within enterprise procurement workflows.

Comet’s BDD centers on four features directly applicable to procurement:

- Contextual AI Assistance for summarizing and researching across multiple tabs.
- Agentic Task Automation for form autofill, data extraction, and multi-step workflows with explicit confirmations.
- Privacy, Security, and User Agency providing device-first handling in private mode, clear cloud processing indicators, and timely data export/deletion within one hour.
- Integrations with granular permissions for first-time connections and revocation.

Procurement relevance stems from how these capabilities translate into real workflows: supplier onboarding and form completion, multi-step RFx (Request for Information/Proposal/Quote) processes, policy-compliant data extraction and reporting, and protected credentials handling. The analysis focuses on three cross-cutting concerns—supplier website interactions, explicit consent, and compliance—to ensure that every automated step is traceable, reversible, and auditable.

Key outcomes include:

- A mapping of each BDD feature to procurement tasks and system behaviors.
- Procurement-specific acceptance criteria that tighten the BDD with enterprise-grade constraints such as audit logging, time-to-completion for data deletion/export, and per-step confirmation for sensitive actions.
- A catalog of test scenarios covering tab-to-tab research, agentic form filling, consent interception, privacy mode boundaries, and integration revocation.
- Compliance-aligned definitions for user agency, explicit consent, and data subject rights (DSR), plus explicit mention of GDPR/CCPA in the BDD as the governing privacy frame.
- Traceability from procurement use cases to features, acceptance criteria, and test scenarios.
- A phased implementation plan that prioritizes consent gating, privacy mode boundaries, and audit logging, followed by supplier site playbooks and integration hardening.

Information gaps in the provided BDD include supplier-specific selectors or site variations, target platform matrices, integration enumeration beyond “Gmail, Notion, Google Drive, Slack,” detailed compliance mappings (e.g., controller/processor roles), storage and encryption specifics, and the data schema for the privacy dashboard and audit logs. These gaps are called out wherever they affect acceptance and testing so they can be resolved by design and governance artifacts before deployment.

## 2. System Capabilities Overview (BDD Features)

Comet’s BDD outlines four features that form a coherent foundation for procurement automation. Each feature carries explicit behaviors and guarantees that, when combined, enable agentic workflows while preserving user agency and compliance.

To ground this translation, Table 1 synthesizes how procurement teams can apply each feature in practice.

Table 1. Feature-to-Procurement Mapping

| BDD Feature | Procurement Use Case | Trigger | Expected Outcome |
|---|---|---|---|
| Contextual AI Assistance | Rapid market scanning and RFx preparation across supplier sites and internal notes | “Summarize” button or multi-tab research query | Source-cited summary within ~2 seconds; unified answer across tabs |
| Agentic Task Automation | Automate supplier onboarding forms, RFx responses, and structured data extraction | Assistant detects required fields or user requests autofill | Prefill with saved details, request confirmation before submission, per-step approvals for sensitive actions |
| Privacy, Security, and User Agency | Controlled automation in privacy mode; DSR handling for supplier-related records | Private session invoked or DSR request in privacy dashboard | No data leaves device without consent; clear cloud-processing indicator; export/deletion within one hour |
| Access to AI Extensions and Integrations | Connect to enterprise tools with least privilege; temporary access for audit packs | First-time tool connection request | Granular permission display; approve, restrict, or revoke at any time; confirm before execution |

These capabilities support procurement workflows that must remain transparent and reversible. Sensitive actions—particularly purchasing, committing to terms, or submitting bids—require explicit confirmations at each step, aligning automation with governance.

### 2.1 Contextual AI Assistance

In procurement research,速度和精度 matter. Comet’s contextual assistant supports two critical scenarios: summarizing a single webpage and researching across multiple tabs. The first ensures fast synthesis of supplier content with citations and metadata. The second composes insights across many open tabs—often a mix of vendor pages, prior RFx responses, and internal documentation—so the assistant returns a unified, source-cited answer.

Practically, this means a procurement analyst can review a supplier’s terms page, then ask the assistant to summarize key obligations, pricing models, or service-level commitments. The assistant delivers within roughly two seconds, with citations embedded. When preparing an RFx, analysts often open dozens of tabs; the assistant must pull relevant signals from all open tabs and harmonize them into a single synthesis without losing traceability.

### 2.2 Agentic Task Automation

Agentic automation in Comet focuses on safe completion of web tasks. Two scenarios stand out for procurement:

- Intelligent Form Autofill: The assistant detects required fields on onboarding or RFx forms, confirms what it intends to fill, and pre-fills with the user’s saved details, stopping short of submission until the user explicitly approves.
- Secure Action Confirmation: For sensitive actions such as sending an email that commits to a purchase or submitting a bid, the assistant requires user approval of each step. This design keeps procurement workflows inside a gate of explicit consent.

Together, these behaviors create a safe envelope for automation: the assistant proposes and acts only where the user has approved the specific action and the specific content.

### 2.3 Privacy, Security, and User Agency

Procurement teams routinely handle sensitive commercial information. Comet’s privacy posture is device-first in private browsing sessions: no data leaves the device without user consent, and cloud processing, if invoked, is clearly indicated. The privacy dashboard must honor data subject rights by exporting or deleting all stored data within one hour and notifying the user upon completion. In practice, this means supplier records, extraction outputs, and integration tokens should be within scope for deletion or export upon request, with transparent timing guarantees.

### 2.4 Access to AI Extensions and Integrations

Integrations extend the assistant’s utility across tools. The BDD specifies first-time connections must display permissions in detail, and users can approve, restrict, or revoke access at any time. For procurement, this controls the flow of data between Comet and systems such as email, collaboration, and document repositories. It also sets a baseline for least privilege: permissions should be granular and revocable, not global or permanent.

## 3. Procurement User Stories and Scenarios

Procurement teams perform repeatable, rules-bound workflows. The stories below frame automation around safety, transparency, and compliance. For each story, triggers and expected outcomes are defined to align with the BDD’s explicit consent and auditability constraints.

### 3.1 Supplier Onboarding Form Autofill

User story: As a procurement coordinator, I want the assistant to complete supplier onboarding forms from saved details, so I can accelerate onboarding while retaining full control and auditability.

Triggers:

- The assistant detects a signup or onboarding form and highlights required fields.
- The user requests autofill with saved details.

Expected outcomes:

- The assistant pre-fills the fields with saved details.
- The assistant requests explicit user confirmation before submission.
- Each step is logged for audit.

### 3.2 Multi-Site Research for RFx Preparation

User story: As a procurement analyst, I want a unified, source-cited summary across multiple supplier tabs, so I can compare offerings quickly and confidently.

Triggers:

- A research query spans multiple open tabs with supplier content.
- The user invokes the assistant’s multi-tab research capability.

Expected outcomes:

- The assistant incorporates relevant content from all tabs.
- The assistant displays a unified, source-cited answer within approximately two seconds.
- Key points and metadata are included.

### 3.3 Sensitive Action Confirmation in Procurement

User story: As a procurement manager, I want explicit step-level approvals for any sensitive action (e.g., sending a committing email or purchasing), so that high-impact actions remain under human control.

Triggers:

- The assistant proposes automating a sensitive action.
- The assistant is about to submit or send an action that commits the organization.

Expected outcomes:

- The assistant requires review and explicit approval per step.
- The user can inspect details (recipients, content, attachments) before confirming.
- Audit logs capture the approvals.

## 4. Acceptance Criteria (Procurement-Focused)

The BDD’s scenarios establish the baseline. For procurement, acceptance criteria must harden these behaviors with enterprise-grade constraints: explicit consent, visibility into processing boundaries, timely DSR handling, and comprehensive audit trails. Table 2 consolidates acceptance criteria mapped to features and supplier workflows.

Table 2. Consolidated Acceptance Criteria

| Feature | Acceptance Criteria | Supplier Workflow Mapping | Compliance Alignment |
|---|---|---|---|
| Contextual AI Assistance | Summaries must be produced in about two seconds; include citations and key points/metadata; multi-tab synthesis must be unified and source-cited | RFx market scan; supplier terms and pricing summary | Auditability (source-cited), transparency |
| Agentic Task Automation | Autofill must use saved details; require explicit confirmation prior to submission; sensitive actions must be approved per step | Onboarding forms; RFx responses; committing communications | User agency; explicit consent |
| Privacy, Security, and User Agency | In private mode, no data leaves device without consent; cloud processing must be clearly indicated; DSR (export/deletion) within one hour with completion notification | Private session automation; DSR handling for supplier records | GDPR/CCPA cited; device-first privacy; timeliness |
| Access to AI Extensions and Integrations | Permissions displayed at first connect; approve/restrict/revoke anytime; execution requires explicit consent | Integration usage in procurement processes | Least privilege; revocability; transparency |

### 4.1 Contextual AI Assistance Acceptance Criteria

To operationalize these criteria, the assistant must produce summaries with citations and metadata within roughly two seconds, and provide unified, source-cited answers for multi-tab research. This is particularly important for RFx analysis, where traceability and speed drive decision quality.

### 4.2 Agentic Task Automation Acceptance Criteria

Agentic automation is allowed only with explicit user consent. Autofill must rely on saved details, and submission requires approval. Sensitive actions—sending emails that commit to purchase or submitting bids—must be approved per step. Every action should produce an audit entry.

### 4.3 Privacy, Security, and User Agency Acceptance Criteria

In privacy mode, data remains on-device unless the user explicitly consents to cloud processing, which must be clearly indicated. The assistant must implement data export/deletion within one hour and notify the user upon completion. These constraints anchor DSR workflows.

### 4.4 Integrations and Permissions Acceptance Criteria

Permissions must be transparent at first connection, and the user can approve, restrict, or revoke at any time. Execution requires explicit consent. These acceptance criteria enforce least privilege and reversibility in procurement integrations.

## 5. Test Scenarios for Supplier Website Interactions

Testing must reflect real-world procurement conditions: varied supplier sites, mixed content across tabs, and clear consent prompts. The matrix below guides test coverage and expected behaviors.

Table 3. Test Scenario Matrix

| Scenario | Setup | Action | Expected Behavior | Audit Verification |
|---|---|---|---|---|
| Summarizing a Webpage | Load a supplier article/terms page | Click “Summarize” | Summary within ~2 seconds; includes citations and metadata | Log shows timestamp, tab context, summary request/response IDs |
| Research Across Multiple Tabs | Open supplier pages plus internal notes across tabs | Ask multi-tab question | Unified, source-cited answer using content from relevant tabs | Log lists tabs referenced and synthesized sources |
| Intelligent Form Autofill | Navigate to onboarding form | Request autofill with saved details | Prefill detected fields; prompt for confirmation before submission | Log records prefilled fields, confirmation prompt, and submission decision |
| Secure Action Confirmation | Page requests sensitive action (send/purchase) | Approve proposed automation | Per-step review and approval enforced; execution only after explicit approval | Log records step approvals and execution details |
| Privacy Mode Invocation | Start private browsing session | Invoke assistant | No data leaves device without consent; cloud processing clearly indicated | Log shows device-only processing flag and any cloud consent events |
| DSR Handling (Export/Delete) | Privacy dashboard with stored data | Request export or deletion | Completion within one hour; user notified upon completion | Log records request time, processing steps, completion time, and notification |
| Integration First Connect | Attempt to connect a tool | Review and approve permissions | Permissions displayed in detail; approval/restriction/revocation available | Log records permission scope, user decision, and revocation events |

## 6. Consent and Compliance Mechanisms

Consent and compliance in Comet’s BDD are operationalized through explicit user approvals, clear indicators of cloud processing, and timely data handling. In procurement contexts, these mechanisms mitigate risk by ensuring sensitive actions cannot occur without human approval, and data subject rights are honored within predictable timelines.

Table 4 maps consent steps to compliance objectives and procurement controls.

Table 4. Consent Step Mapping

| Consent Step | System Behavior | Compliance Objective | Procurement Control |
|---|---|---|---|
| Prefill Confirmation | Assistant pre-fills and pauses before submission | Explicit consent before data use | Human-in-the-loop approval |
| Step-Level Approval (Sensitive Actions) | Review and approve each step for committing actions | Prevent unintended commitments | Manager-level approval gates |
| Cloud Processing Indicator | Clear indication when cloud processing is involved | Transparency of data flows | Device-first processing in private mode |
| Integration Permissions | Detailed permission display; approve/restrict/revoke anytime | Least privilege; reversibility | Limit scopes; time-bound access |
| DSR Request Handling | Export/deletion within one hour; notify user on completion | Timely fulfillment of data rights | Track request-to-completion SLAs |

### 6.1 Consent Flow for Sensitive Actions

Sensitive actions must not be automated without step-level review and explicit approval. The assistant presents each step for inspection—recipients, content, and potential commitments—before executing. This requirement directly addresses the procurement risk of accidental commitments.

### 6.2 Privacy Mode Boundaries

Privacy mode enforces device-first processing. When the assistant is invoked in private mode, no data leaves the device unless the user explicitly consents to cloud processing, which must be clearly indicated. This boundary protects supplier and internal data during sensitive browsing and analysis.

### 6.3 Data Export/Deletion Workflow

Data export or deletion must complete within one hour, and the user must be notified upon completion. For procurement, this means supplier records and extraction outputs are covered by DSR workflows. Audit logs should record request timestamps, processing steps, completion times, and notifications for verification.

### 6.4 Integration Permission Controls

First-time connections require granular permission displays. Users can approve, restrict, or revoke at any time, with execution contingent on explicit consent. In procurement, this controls data movement into and out of enterprise tools and enforces least privilege.

## 7. Traceability and Dependencies

Traceability ensures procurement outcomes map cleanly to Comet features, acceptance criteria, and test scenarios. Dependencies clarify what must be in place for reliable automation across supplier sites.

Table 5 provides a traceability matrix that anchors implementation and test planning.

Table 5. Traceability Matrix

| Procurement Use Case | Feature | Acceptance Criteria | Test Scenario |
|---|---|---|---|
| Supplier onboarding form completion | Agentic Task Automation | Autofill with saved details; confirmation before submission | Intelligent Form Autofill; Secure Action Confirmation |
| RFx market scan | Contextual AI Assistance | Summary within ~2 seconds; citations and metadata; unified multi-tab answer | Summarizing a Webpage; Research Across Multiple Tabs |
| Sensitive communication (purchase/commit) | Agentic Task Automation | Per-step approvals for sensitive actions | Secure Action Confirmation |
| Private-session browsing of supplier content | Privacy, Security, and User Agency | Device-first; clear cloud-processing indicator | Privacy Mode Invocation |
| DSR handling for supplier records | Privacy, Security, and User Agency | Export/deletion within one hour; notification | DSR Handling (Export/Delete) |
| Integration usage in procurement workflows | Access to AI Extensions and Integrations | Granular permissions; approve/restrict/revoke; explicit consent | Integration First Connect |

Key dependencies include:

- Saved user details for autofill.
- Privacy dashboard availability and correct DSR workflows.
- Integration permission models enabling granular scopes and revocation.
- Audit logging infrastructure recording per-step approvals, citations, and DSR timestamps.

## 8. Risks, Edge Cases, and Assumptions

Automating supplier interactions carries inherent risks, particularly around variability in site structures, consent fatigue, and data flow transparency. The BDD does not specify supplier site details or a particular platform matrix, which increases the risk of brittle selectors and workflow divergence. Consent fatigue is a practical concern when step-level approvals are frequent; design must minimize unnecessary prompts without diluting explicit consent. Data flow transparency is critical when cloud processing is invoked, especially in private mode.

Assumptions:

- Saved user details exist and are accessible for autofill under explicit user control.
- Privacy dashboard supports timely export/deletion and notifications within one hour.
- Integration permission models support granular, revocable scopes.
- Audit logs capture sufficient detail to reconstruct actions and approvals.

Mitigations:

- Maintain strict explicit consent gating for sensitive actions.
- Clearly indicate cloud-processing involvement and device-first boundaries.
- Ensure audit logs are comprehensive and immutable.
- Design consent UX to reduce unnecessary prompts while preserving approvals where risk is high.

## 9. Implementation Plan and Priorities

A phased approach ensures the most critical compliance and consent features are delivered first, paving the way for robust supplier automation.

Phase 1: Consent gating and privacy mode boundaries

- Implement per-step confirmations for sensitive actions and autofill confirmation before submission.
- Enforce device-first processing in private mode with cloud-processing indicators.
- Establish audit logging for consent events and privacy boundaries.

Phase 2: DSR workflow and privacy dashboard wiring

- Implement export/deletion within one hour with completion notifications.
- Define data scope for procurement records and extraction outputs.
- Validate end-to-end DSR timing and notification mechanisms.

Phase 3: Multi-tab research and supplier site playbooks

- Deliver unified, source-cited summaries across tabs within ~2 seconds.
- Create site-specific automation playbooks to stabilize form detection and field mapping across supplier variations.

Phase 4: Integration permission hardening

- Implement granular permission displays, approval/restriction/revocation flows.
- Enforce least privilege and explicit execution consent.
- Validate revocation across connected tools and ensure tokens are properly invalidated.

## 10. Appendix: BDD Snippets as Evidence

For traceability and audit purposes, the following BDD snippets are reproduced as evidence of the specified behaviors. Each snippet connects directly to procurement acceptance criteria and test scenarios.

Feature: Contextual AI Assistance

- Scenario: Summarizing a Webpage
  - Given the user is browsing an article page
  - When the user clicks the “Summarize” button
  - Then the AI assistant provides a summary that cites sources within 2 seconds
  - And the summary includes key points and metadata

- Scenario: Researching Across Multiple Tabs
  - Given the user asks the AI a question that requires information from multiple open tabs
  - When the assistant starts its search
  - Then it incorporates relevant content from all tabs contextually
  - And displays a unified, source-cited answer

Feature: Agentic Task Automation

- Scenario: Intelligent Form Autofill
  - Given the user navigates to a signup form
  - When the assistant detects required fields
  - And the user says “fill this form with my info”
  - Then the assistant autofills with saved details
  - And requests user confirmation before submission

- Scenario: Secure Action Confirmation
  - Given a page requests a sensitive action (e.g. sending an email, purchasing)
  - When the assistant proposes automation
  - Then the user must review and approve each step explicitly

Feature: Privacy, Security, and User Agency

- Scenario: Enabling Privacy Mode
  - Given the user starts a private browsing session
  - When the AI assistant is invoked
  - Then no data leaves the device without user consent
  - And the assistant clearly indicates when cloud processing is involved

- Scenario: User Data Export/Deletion
  - Given the user opens the privacy dashboard
  - When they request data export or deletion
  - Then all stored data is deleted/exported within one hour
  - And the user is notified upon completion

Feature: Access to AI Extensions and Integrations

- Scenario: First-Time Tool Connection
  - Given the user wants to connect Google Calendar
  - When the assistant requests access
  - Then the permissions are displayed in detail
  - And the user can approve, restrict, or revoke at any time

These snippets collectively validate the procurement acceptance criteria: the need for explicit confirmations before sensitive actions, device-first privacy with clear cloud-processing indicators, and timely DSR execution. They also underpin the test scenarios that verify real-world supplier interactions and consent flows.

---

Information gaps noted in this analysis include the absence of supplier-specific forms and selectors, integration enumeration beyond the examples provided, detailed GDPR/CCPA operational mappings (e.g., controller/processor distinctions), storage and encryption specifics, and the data schema for the privacy dashboard and audit logs. These must be defined by design, legal, and security artifacts prior to deployment to ensure full compliance and test coverage.