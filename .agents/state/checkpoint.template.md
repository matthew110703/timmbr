# Task Checkpoint: <task-slug>

<!--
  Usage rules:
  - Active checkpoints live in gitignored `.agents/state/checkpoints/<task-slug>.md`.
  - Create ONLY for Tier 3 / substantial / multi-step / delegated tasks.
  - NEVER create for Tier 1 trivial edits or strictly read-only investigations.
  - NEVER store secrets, credentials, tokens, PII, or raw private transcripts.
  - Cleanup & retention:
      * Delete upon task completion / PR merge (after graduating durable architectural
        decisions to committed `docs/decisions/` ADRs).
      * Mark paused/dropped work `status: abandoned` and prune local files older than
        14 days or belonging to deleted branches.
-->

- **Status:** `in_progress` | `paused` | `blocked` | `abandoned`
- **Updated (UTC):** YYYY-MM-DDTHH:MM:SSZ
- **Branch / Head Commit SHA:** `<branch>` @ `<short-sha>`
- **Affected Nx Projects:** `<e.g. @timmbr/core, @timmbr/storefront>`

## 1. Goal & Original Acceptance Criteria

- Goal:
- Acceptance criteria:
  - [ ] Criterion 1
  - [ ] Criterion 2

## 2. Key Decisions Made

- Decision + brief rationale (graduate durable architectural decisions to `docs/decisions/`).

## 3. Agent / Role Ownership (File Slices)

| Role         | Owned Paths (Writable / Read-Only) | Status |
| :----------- | :--------------------------------- | :----- |
| Orchestrator | Coordination, final diff & report  | Active |

## 4. Changed Files (On Disk)

- `path/to/file` — brief summary

## 5. Verification Evidence (Completed — Do Not Repeat Unless Files Changed)

| Check / Command   | Scope               | Result          | Head SHA |
| :---------------- | :------------------ | :-------------- | :------- |
| `<exact command>` | `<project/surface>` | `PASS` / `FAIL` | `<sha>`  |

## 6. Remaining Work & Exact First Action on Resume

1. Next concrete atomic step:
2. Open blockers / limitations:
