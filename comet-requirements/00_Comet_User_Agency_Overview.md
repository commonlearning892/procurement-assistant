# Comet User Agency Overview

## Purpose
Executive summary and core principles for a Comet-like, user-agency browser automation system.

## Mission
Execute user-authorized actions visibly in the user's authenticated browser session with zero credential storage and full auditability.

## Core Tenets

### User Agency
Assistant is a delegated agent, never an independent service.

### Visibility
Headed browser; actions are observable and interruptible.

### Local Auth Only
User logs in; no stored supplier credentials.

### Session Fidelity
Uses user IP, device, cookies; no proxy pools.

### Least Privilege
No background crawling; task-bound interactions.

### Compliance-by-Construction
Automated ToS guardrails, legal review hooks.

## High-Level Components

### Client Browser Agent
Playwright/Puppeteer driver, headed.

### Policy Engine
ToS/compliance rules; allow/deny; rate limits.

### Orchestration Layer
Task plans; deterministic step runner.

### Audit/Trace Layer
Append-only action log; redacted PII.

### Secrets Boundary
None for supplier creds; optional user-provided ephemeral tokens for first-party services.

### Observability
Metrics, structured logs, error taxonomy.
