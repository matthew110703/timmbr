# Playbook: Read-Only Investigation

Use for "how does X work?", architecture walkthroughs, root-cause exploration without edits, or ownership/layering questions.

## Strict Read-Only Invariant

- **ZERO workspace mutations:** Never create, modify, or delete repository files.
- **ZERO checkpoint mutations:** Never create, modify, or delete files in `.agents/state/checkpoints/`.
- **ZERO state-changing commands:** Run only read-only inspection commands (`git status`, `git log`, `nx show`, `read_file`, search).

## Procedure

1. **Locate scope tightly:** Identify target Nx projects and entry files via `.agents/INDEX.md` and targeted searches—do not dump unrelated directories.
2. **Delegate bulk exploration when justified:** If tracing spans many files/packages, delegate read-only reading to an `investigator` (`.agents/roles/investigator.md`) and synthesize its cited summary rather than flooding context.
3. **Verify claims from source:** Read actual definitions, call sites, schemas, and tests; never infer behaviour from filenames or stale comments alone.
4. **Deliver a concise, cited brief:** Explain the control/data flow, ownership boundaries, and key invariants with exact `file:line` references, plus any confirmed discrepancies or unknowns.
