# Playbook: Refactoring

Use for structural cleanup, deduplication, or module reorganization while preserving external behaviour.

1. **Establish a behavioural baseline first:** Identify existing unit/integration/E2E tests covering the target area; add missing characterization tests before restructuring if coverage is absent.
2. **Subtract before adding:** Delete dead code, unused branches, and obsolete adapters before introducing any new abstraction. Never create shared abstractions for a single speculative consumer.
3. **Separate structure from behaviour:** Do not mix feature changes or unrelated formatting into a refactoring PR.
4. **Respect module boundaries:** Verify imports satisfy `@nx/enforce-module-boundaries` and platform/scope tags (`docs/architecture/monorepo.md`).
5. **Migrate callers in one coherent wave:** Avoid leaving half-migrated legacy wrappers behind unless an explicit compatibility window is required.
6. **Verify equivalence:** Run affected `lint`, `typecheck`, `test`, `build`, and review `git diff` to confirm zero unintended public API or runtime regressions.
