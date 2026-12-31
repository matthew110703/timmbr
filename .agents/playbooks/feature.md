# Playbook: Feature Development

Use for new capabilities across one or more apps, services, or shared packages.

1. **Restate goal & acceptance criteria** in concrete, observable terms before editing code.
2. **Scope & model first:**
   - Identify owning Nx project(s) and downstream consumers (`pnpm exec nx show projects`).
   - Choose the simplest domain data shape and boundary contract before writing control flow.
   - Check for existing shared utilities, UI primitives, or DTOs—reuse before creating new ones.
3. **Plan verifiable units (Tier 2/3):**
   - Break work into small increments where each unit ends in a concrete check.
   - For Tier 3 (cross-project, auth, payments, inventory, migrations, security), create a gitignored checkpoint (`.agents/state/checkpoints/<slug>.md`) and assign explicit non-overlapping file ownership if delegating.
4. **Implement minimal coherent diff:** Keep edits focused; subtract obsolete paths instead of layering redundant wrappers.
5. **Verify on real surfaces:**
   - Run targeted project tests, `lint`, `typecheck`, and `build`.
   - Verify actual runtime behaviour (UI render/interaction, HTTP API response, DB state, or worker execution) rather than build success alone.
   - For Tier 3 / high-risk features, run an Independent Verifier (`.agents/roles/independent-verifier.md`) against original acceptance criteria and the actual git diff.
6. **Close out:** Update affected docs/tests, remove the completed checkpoint after graduating any ADR to `docs/decisions/`, and report exact commands, results, and remaining risks.
