# Playbook: Architecture & Design

Use for system design, service/package boundary decisions, shared contracts, or major technical tradeoffs.

1. **Ground in current reality:** Inspect existing modules, Nx tags (`eslint.config.mjs`), schemas, and `docs/architecture/*` before proposing changes.
2. **Model the domain first:** Define canonical data structures, ownership boundaries, failure modes, and invariants before choosing frameworks or helpers.
3. **Evaluate concrete alternatives:** Compare at least two viable options across complexity, migration risk, runtime cost, and operational recovery—prefer existing Timmbr tooling (`Nx`, `pnpm`, `Docker Compose`, `NestJS`, `Rust/Axum`, `Prisma`, `Redis`).
4. **Check enforcement:** Identify which invariants will be enforced mechanically (types, DB constraints, Nx boundaries, CI checks) vs. documented only.
5. **Record durable decisions as ADRs:** For consequential architectural decisions, write or update an ADR in `docs/decisions/` (following `docs/decisions/README.md`) covering Context, Decision, Alternatives, Consequences, and Rollout.
6. **Do not implement without alignment** on irreversible changes (schema drops, public API breaks, new services, or hosting changes).
