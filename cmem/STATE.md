# STATE: wasmtk

Updated: 2026-12-23 (owner: "merge to main"). sw251-sw278 and holes as `undefined` ("Full A") are MERGED to main and
pushed (gate green on the branch head; compiler-bugs-1c.md); branch deleted. Not released. Owner: the remaining fixes queue from main

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Branch: `main`; steps B–F, BG1, N3, the compiler-bug fixes, the capability bytes, H49, sw250, sw251-sw278 merged; not released
  (4.0.0 waits on a "review"). `feat/number-model-f-2026-12-15` is in main, kept on GitHub (not asked to delete)
- `wip/feat/number-model-2026-11-20` on GitHub: an older copy of the number model's branch (step A), kept as a record
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.5.0 (was 1.4.5 until 2026-12-22), Node 24 through fnm

## Now
- sw250: a function's own names hide the module's (compiler-bugs.md). `api-surface.json` was stale, so
  any `bump` would have refused: re-baselined, and `api-surface --check` is in the gate
- sw251-sw278 fixed, on main (compiler-bugs-1c.md): shared arrays, 2D / string / enum arrays, fresh literals,
  element stores, tuple strings, holes as `undefined`. sw276 is binaryang's: worked around, letter C74
- H49: a copyright + SPDX header on every own source file (`check-headers`, in the gate),
  `THIRD-PARTY-NOTICES.md`, two `PROVENANCE.md`; AssemblyScript's 4 built files removed, replaced by
  `vector2d_wat_mod`. H12 answered: NOT converged, Phase 1 still gated
- Capability bytes re-embedded, on main: the typed runtime traps, never throws (asked, chose "Trap,
  no throw"; design-decisions-9.md), so wazero runs dync; `caps_bytes_tests.ts` guards the bytes
- Merged to main: items 4 and 5 (sw238-sw249; round 3's sw143-sw193, ld115-ld117; compiler-bugs.md)
  and before them sw219, sw221, sw226, sw231, sw234-sw237 (compiler-bugs-1b.md). Pitfall
  (workflow.md): never `deno fmt` src whole (format only the changed hunks)
- Step F (owner: "continue"; asked, chose "Internal typed build", design-decisions-9.md): N5 is
  the default; wasmtk's own runtime libraries build typed (`// @typed-runtime`, an internal env
  switch, never a user option); typed_decl / tool_rows / 30_ / 5h_ moved to JavaScript's results;
  golden re-recorded (N6); wasMath `@deprecated` (N4); README 4.0.0 rows; sw232, sw233 fixed.
  Record: next-work-number-model.md § "Step F BUILT"; gate GREEN, counts: testing-2.md
- Owner's order (2026-12-10): finish the number model (B–F, 4.0.0), then the Deno exit's P1 → P4;
  P6 after the number build

## Review
- Run for: the next release ("review", five classes)
- `Review complete: bc1e0c9e` (2026-12-10, every re-review empty, full gate GREEN, win-x64)
- Since then, not yet re-reviewed: sw218 (`2508ad31`), steps B–F, BG1, N3 (arrays, option result),
  the compiler-bug merges (`51c9d4b5`, `af720736`) the capability bytes (`5e0bc798`, owner's trap rule), H49 (`48c6c06c`), sw250 (`67065f12`), sw251-sw278 (`0c3df004`)
- Baseline before step B: corpus_matrix + pncheck + benchmarks on `bc1e0c9e`, raw in
  `cmem/local/baseline-2026-12-10/`; a re-measure needs a worktree at the commit (git needs
  `safe.directory` for a scratch path: GIT_CONFIG_COUNT / KEY_0 / VALUE_0, never global)

## Next
1. "review" (steps B–F and the compiler-bug fixes); 4.0.0 is the owner's release
2. binaryang's next release (owner: it fixes C74 and more): move to it, test, drop sw276's workaround. Queue from main: ld118, c93, the differences left (compiler-bugs.md)
3. H48: the ceiling run, then the answer (memory-model-design.md); P1 (deno-exit-plan.md);
   the H38 pass; `--self-check` on linux-x64 (WSL)

## Waiting on owner
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49; C69 at 4.0.0); binaryang: its next release (sw276, C74); platform checks: the drive (H46)

## Read next
- `next-work.md` and `next-work-number-model.md`: the open items; `run-times.md` before a long run
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
