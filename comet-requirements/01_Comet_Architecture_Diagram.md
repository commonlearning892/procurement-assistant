# Comet Architecture Diagram

```mermaid
flowchart TD
  U[User] -->|Grants intent & watches| OA[Orchestrator]
  OA --> PE[Policy Engine (ToS & Legal Rules)]
  PE -->|approve| OA
  PE -->|deny| U

  OA --> BA[Browser Agent (Headed, Local Session)]
  BA -->|Interactive Login| SUP1[Supplier Site A]
  BA -->|Interactive Login| SUP2[Supplier Site B]
  BA -->|Interactive Login| SUP3[Supplier Site C]

  subgraph Client Machine / User Environment
    U
    BA
  end

  subgraph Control Plane
    OA
    PE
    AL[Audit Logger (Append-only)]
    OM[Observability/Monitoring]
  end

  OA --> AL
  BA --> AL
  PE --> AL
  AL --> OM

  style BA fill:#e7f7ff,stroke:#2b92d0
  style PE fill:#fff3cd,stroke:#c59a06
  style AL fill:#f2f2f2,stroke:#555
  style OA fill:#eef9f1,stroke:#3c9b53
```

## Component Description

- **User**: Initiates tasks and monitors automation
- **Orchestrator**: Coordinates tasks and manages flow
- **Policy Engine**: Enforces compliance and legal rules
- **Browser Agent**: Executes actions in headed browser
- **Audit Logger**: Records all actions for compliance
- **Observability**: Monitors system health and performance
