# Architecture Decision Records (ADRs)

Durable, consequential architectural decisions for the Timmbr monorepo live here. Ephemeral task checkpoints belong in gitignored `.agents/state/checkpoints/`—only sanitized, lasting decisions graduate into an ADR.

## Index

| ADR                                                 | Title                                                         | Status   | Date       |
| :-------------------------------------------------- | :------------------------------------------------------------ | :------- | :--------- |
| [0002](./0002-ai-agent-orchestrator-and-context.md) | Portable AI Agent Orchestrator, Context Strategy & Guardrails | Accepted | 2026-12-28 |
| [0003](./0003-ci-cd-topology-and-release-safety.md) | CI/CD Validation Topology & Release Safety Architecture       | Accepted | 2026-12-28 |

## ADR Template

```markdown
# NNNN — Title

- **Status:** Proposed | Accepted | Superseded
- **Date:** YYYY-MM-DD

## Context

## Decision

## Alternatives Considered

## Consequences

## Rollout & Verification
```
