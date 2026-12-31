# Timmbr Engineering Principles

Curated operational principles applied across Tier 2/3 tasks (non-duplicative with domain rules):

1. **Minimal changes:** Prefer the smallest coherent diff that solves the root problem; avoid speculative abstractions and unrelated edits.
2. **Foundational thinking:** Choose canonical data shapes, schemas, and ownership boundaries before writing control flow.
3. **Subtract before adding:** Delete dead paths, unused adapters, and obsolete wrappers before layering new code.
4. **Root-cause debugging:** Reproduce and trace failures to their root cause before patching. After two failed attempts, stop and test the shared assumption directly.
5. **Boundary discipline:** Validate untrusted inputs at HTTP, BFF, webhook, env, and queue boundaries; keep internal TypeScript and Rust types strict.
6. **Idempotency:** Design webhooks, payment/reward/inventory operations, migrations, queue handlers, and scripts so retries converge on the same end state.
7. **Sequence verifiable units:** Break substantial work into small steps where each unit ends in a concrete check before moving to the next.
8. **Behaviour-focused testing:** Assert observable outcomes for users and callers rather than private implementation details.
9. **Proof of correctness:** Verify the actual runtime artifact (browser, API, database, worker, workflow)—never mistake a clean build alone for working behaviour.
10. **Context-window management:** Load only relevant files via `.agents/INDEX.md`; route bulk read-only exploration to an `investigator` returning concise `file:line` summaries.
11. **Encode lessons in structure:** When a mistake or review comment repeats, turn it into a lint rule, type constraint, script, or CI check rather than another paragraph of prose.
