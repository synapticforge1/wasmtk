# STATE: wasmtk

Updated: 2026-12-15, step F committed as `04d6a50e` on `feat/number-model-f-2026-12-15` (owner: "commit"), gate GREEN; pushed (owner: "push")

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Branch: `feat/number-model-f-2026-12-15` from `main` `07df49f1`; steps B–E, BG1, N3 merged on
  `main`; not released (4.0.0 waits on step F's merge and a "review")
- `wip/feat/number-model-2026-11-20` on GitHub: an older copy of the number model's branch (step A), kept as a record
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.4.5, Node 24 through fnm

## Now
- Step F (owner: "continue"; asked, chose "Internal typed build", design-decisions-9.md): N5 is
  the default; wasmtk's own runtime libraries build typed (`// @typed-runtime`, an internal env
  switch, never a user option); typed_decl / tool_rows / 30_ / 5h_ moved to JavaScript's results;
  golden re-recorded (N6: an `i32` export is `f64`); wasMath `@deprecated` (N4); README 4.0.0
  Breaking Changes and WIT rows. Record: next-work-number-model.md § "Step F BUILT"
- Found and fixed: sw232 (row push with a `number` index), sw233 (N5 diagnostics lost the
  location), wasMath f32 calls and `number[][]` printing under N5 (compiler-bugs.md)
- Gate GREEN through the new `bun scripts/gate.ts` (26 min): wasi 528, golden 587 / 0, wast clean,
  cross-check 1431, typed_decl 48, pncheck 450 / 462 and 466 / 479; 4 / 5 mutants, M2 equivalent
  (its code removed). Counts: testing-2.md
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
1. Step F: "merge to main" on the owner's word; then "review"; 4.0.0 is the owner's release
2. The stale embedded caps bytes (next-work.md, owner: a separate item)
3. H48: the ceiling run, then the answer (memory-model-design.md); P1 (deno-exit-plan.md);
   sw231; sw226 with sw221; sw219; the H38 pass; H12 audit round 3; `--self-check` on linux-x64 (WSL)

## Waiting on owner
- The word to merge step F; C69 to commit in workspace (drafted at the owner's word)
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49; C69 at 4.0.0); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md` and `next-work-number-model.md`: the open items; `run-times.md` before a long run
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
