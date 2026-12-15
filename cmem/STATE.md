# STATE: wasmtk

Updated: 2026-12-15, the compiler bugs fixed on `fix/compiler-bugs-2026-12-15` (from `570199f8`,
step F's head), gate GREEN, committed `5411ce5c` (owner: "commit"), pushed (owner: "push");
step F pushed, not merged

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Branch: `feat/number-model-f-2026-12-15` from `main` `07df49f1`; steps B–E, BG1, N3 merged on
  `main`; not released (4.0.0 waits on step F's merge and a "review")
- `wip/feat/number-model-2026-11-20` on GitHub: an older copy of the number model's branch (step A), kept as a record
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.4.5, Node 24 through fnm

## Now
- Compiler bugs (owner: "fix the compiler buges"), committed on `fix/compiler-bugs-2026-12-15`:
  FIXED sw219, sw221 + sw226 (a function value's two conventions told apart at run time,
  `$__fn_split`; a top-level scalar a function uses is a global), sw231 (a literal receiver bound
  to a temporary); found and fixed sw234-sw237; found OPEN sw238-sw242 (compiler-bugs.md). 4 new
  `4v_` tests; gate GREEN (testing-2.md). Pitfall: never `deno fmt` src/wasic.ts or console_log.ts
  (HEAD is not fmt-clean; format only the changed hunks)
- Step F (owner: "continue"; asked, chose "Internal typed build", design-decisions-9.md): N5 is
  the default; wasmtk's own runtime libraries build typed (`// @typed-runtime`, an internal env
  switch, never a user option); typed_decl / tool_rows / 30_ / 5h_ moved to JavaScript's results;
  golden re-recorded (N6); wasMath `@deprecated` (N4); README 4.0.0 rows; sw232, sw233 fixed.
  Record: next-work-number-model.md § "Step F BUILT"; gate GREEN, counts: testing-2.md
- New (owner: "a time log for each run"): `tests/run_times.json`, run-times.md; scripts/ formatted
  and lint-clean (owner: "better to fix now than later")
- Letter C69 drafted in workspace (uncommitted there): the loaders re-stamp at 4.0.0
- Owner's order (2026-12-10): finish the number model (B–F, 4.0.0), then the Deno exit's P1 → P4;
  P6 after the number build

## Review
- Run for: the next release ("review", five classes)
- `Review complete: bc1e0c9e` (2026-12-10, every re-review empty, full gate GREEN, win-x64)
- Since then, not yet re-reviewed: sw218 (`2508ad31`), steps B–F, BG1, N3 (arrays, option result)
- Baseline before step B: corpus_matrix + pncheck + benchmarks on `bc1e0c9e`, raw in
  `cmem/local/baseline-2026-12-10/`; a re-measure needs a worktree at the commit (git needs
  `safe.directory` for a scratch path: GIT_CONFIG_COUNT / KEY_0 / VALUE_0, never global)

## Next
1. The compiler-bug branch: "merge to main" on the owner's word (it sits on
   step F's head, so merging it after step F's merge, or with it)
2. Step F: "merge to main" on the owner's word; then "review"; 4.0.0 is the owner's release
3. The stale embedded caps bytes (next-work.md, owner: a separate item); sw238-sw242
4. H48: the ceiling run, then the answer (memory-model-design.md); P1 (deno-exit-plan.md);
   the H38 pass; H12 audit round 3; `--self-check` on linux-x64 (WSL)

## Waiting on owner
- The word to merge step F; C69 to commit in workspace (drafted at the owner's word)
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49; C69 at 4.0.0); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md` and `next-work-number-model.md`: the open items; `run-times.md` before a long run
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
