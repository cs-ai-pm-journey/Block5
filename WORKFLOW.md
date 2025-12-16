# AI User Story Feedback Loop

This workflow defines how AI-generated stories are validated by humans before entering the Engineering Backlog.

```mermaid
graph TD
    %% Nodes
    Tickets[("🎫 Raw Support Tickets<br>(CSV/Jira)")]
    AI["🤖 AI Product Owner<br>(CLI Tool)"]
    Drafts[("📄 Draft Stories<br>(backlog.md)")]
    Human{"🧑‍💻 PM / Engineering Lead<br>Review"}
    
    Refine["✏️ Refine Prompt/Schema"]
    Approved[("✅ Sprint Backlog<br>(Jira/Linear)")]
    Rejected["❌ Archive / Manual Rewrite"]

    %% Flow
    Tickets --> AI
    AI --> Drafts
    Drafts --> Human
    
    Human -->|Approved| Approved
    Human -->|Rejected (Bad Logic)| Rejected
    Human -->|Systematic Error| Refine
    
    Refine --> AI

    %% Styling
    style AI fill:#cce5ff,stroke:#004085
    style Human fill:#fff3cd,stroke:#856404
    style Approved fill:#d4edda,stroke:#155724