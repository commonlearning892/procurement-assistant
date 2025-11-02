# Comet Sequence Flows

## System Operation Sequences

### Primary Task Execution Flow

```mermaid
sequenceDiagram
    participant U as User
    participant O as Orchestrator
    participant P as Policy Engine
    participant B as Browser Agent
    participant S as Supplier Site
    participant A as Audit Logger

    U->>O: Task: "Find cheapest HVAC filter"
    O->>P: Validate task & get approval
    P-->>O: Task approved with constraints
    O->>B: Execute task plan
    B->>S: Navigate to supplier site
    S-->>B: Login page displayed
    B->>U: Prompt for authentication
    U->>S: Login (direct, no credential storage)
    S-->>B: Session established
    B->>S: Search for product
    S-->>B: Search results
    B->>S: Extract price & details
    S-->>B: Product data
    B->>A: Log action (redacted)
    B->>O: Return results
    O->>U: Display comparison
```

### Multi-Supplier Comparison Flow

```mermaid
sequenceDiagram
    participant U as User
    participant O as Orchestrator
    participant B as Browser Agent
    participant H as HD Supply
    participant G as Grainger
    participant L as Lowes Pro

    U->>O: Compare prices: "Prime13 filter"
    O->>B: Parallel execution across 3 suppliers
    par B to H
        B->>H: Search & extract
        H-->>B: $18.97, in stock
    and B to G
        B->>G: Search & extract
        G-->>B: $21.99, in stock
    and B to L
        B->>L: Search & extract
        L-->>B: $19.48, 2-day ship
    end
    B->>O: Aggregate results
    O->>U: Show lowest: $18.97 (14% savings)
```

### Error Recovery Flow

```mermaid
sequenceDiagram
    participant O as Orchestrator
    participant B as Browser Agent
    participant S as Supplier Site
    participant U as User

    B->>S: Execute action
    S-->>B: Error: Anti-bot detected
    B->>O: Report failure
    O->>B: Retry with human-like delay
    B->>S: Retry with new timing
    alt Still failing
        B->>U: Alert: Manual intervention needed
        U->>B: Provide guidance or cancel
    else Success
        S-->>B: Continue task
    end
```

### User Agency Compliance Flow

```mermaid
sequenceDiagram
    participant U as User
    participant O as Orchestrator
    participant P as Policy Engine
    participant K as Kill Switch

    U->>O: Start automation
    O->>P: Check legal compliance
    P-->>O: Approved
    O->>U: Begin visible automation
    U->>K: Press kill switch (optional)
    K->>O: Halt all actions
    O->>U: Task stopped by user
    Note over U,O: Full audit trail maintained
```

## Task Execution States

### State Machine

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Validating: Task submitted
    Validating --> Approved: Policy check passed
    Validating --> Denied: Policy violation
    Denied --> [*]
    Approved --> Running: Browser launched
    Running --> Waiting: Authentication needed
    Waiting --> Running: User logged in
    Running --> Paused: User paused
    Paused --> Running: Resume
    Running --> Succeeded: Task complete
    Running --> Failed: Error occurred
    Failed --> Retrying: Retry logic
    Retrying --> Running: Retry attempt
    Retrying --> Failed: Max retries exceeded
    Succeeded --> [*]
    Failed --> [*]
```

## Data Flow

### Audit Log Stream

```mermaid
graph LR
    A[Browser Agent] -->|Action Events| B[Audit Logger]
    C[Policy Engine] -->|Decision Events| B
    D[Orchestrator] -->|Task Events| B
    B --> E[Compliance Dashboard]
    B --> F[Analytics]
    B --> G[Compliance Review]
```

### Real-Time Updates

```mermaid
sequenceDiagram
    participant B as Browser Agent
    participant W as WebSocket Server
    participant C as Client UI
    participant U as User

    B->>W: Action: "Opening HD Supply"
    W->>C: Update: "Opening HD Supply"
    U<-C: See live progress
    B->>W: Action: "Searching products..."
    W->>C: Update: "Searching..."
    B->>W: Result: "Found 15 results"
    W->>C: Update: "Found 15 results"
```
