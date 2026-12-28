# Playbook: Bug Investigation & Fix

Use for defects, regressions, unexpected errors, or failing tests.

1. **Reproduce before editing:** Confirm the failure with a failing test, minimal reproduction command, or exact runtime trace. Do not guess-patch symptoms.
2. **Trace to root cause:** Read call sites, inputs, state transitions, and boundary contracts.
   - If two consecutive fix attempts fail, stop and explicitly test the shared assumption behind both attempts before writing a third patch.
3. **Add a regression test first** (when practical) that asserts the observable user/API/DB behaviour and fails before the fix.
4. **Apply the smallest root-cause fix:**
   - Avoid sweeping refactors in the same diff.
   - Never weaken or delete an existing failing test to turn checks green.
5. **Verify & check blast radius:**
   - Confirm the new regression test passes and related suites pass (`nx affected -t lint typecheck test`).
   - Verify the fixed behaviour on the actual runtime surface (browser, HTTP endpoint, DB, or worker).
   - For bugs in auth, payments, inventory, or data integrity, require an Independent Verifier (`.agents/roles/independent-verifier.md`).
6. **Encode recurring lessons:** If the bug class could recur easily, note a follow-up lint rule, type constraint, or CI check.
