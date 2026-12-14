# STATE: wasmtk

Updated: 2026-12-14, N3's arrays built on `feat/number-model-n3b-2026-12-14` (uncommitted, gate GREEN); next: the option result, then step F

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Branch: `feat/number-model-n3b-2026-12-14` from `main` `b4cc914e`; main has the number model
  steps B–E, BG1 and N3 (B 2026-12-11, C–E and BG1 `3422923f`, N3 `fbb185cf`, 2026-12-14); not
  released (4.0.0 waits on step F and a "review")
- `wip/feat/number-model-2026-11-20` on GitHub: an older copy of the number model's branch (step A), kept as a record
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.4.5, Node 24 through fnm

## Now
- N3's arrays (owner: "proceed"): built, NOT committed. `(number | undefined)[]`,
  `Array<number | undefined>`, `new Array(n)` (`.fill(v)`); the tag lives in the array's memory;
  tests, `typeof a[i]`, printing, for-of and element arguments see it; any other computed
  argument to an optional number is untagged (`$__f64_untag`), so arithmetic on undefined is NaN.
  Documented, not built: holes print `undefined` (Deno `<n empty items>`); `x as number` is a
  number. number-model-n3.md § "Arrays built"
- Found: sw229 (`a[i] as number`, invalid module), sw230 (`q[0]! - 2` refused): FIXED;
  sw231 (`.map(cb)` on an array LITERAL ignores cb): OPEN, pre-existing (compiler-bugs.md)
- Full gate GREEN: wasi 528 / 528, golden 587 (13 re-recorded, each read), wast 64,506 / 0 / 22,
  cross-check 1425 (+3), bindgen 150, every other suite at its count; pncheck plain 448 / 462,
  `--n5` 464 / 479; 6 / 6 mutants killed (testing-2.md). README: a feature row
- Owner's order (2026-12-10): finish the work not waiting on other projects, INCLUDING the whole
  number model (B–F, 4.0.0), then the Deno exit's P1 → P4; P6 after the number build

## Review
- Run for: the next release ("review", five classes)
- `Review complete: bc1e0c9e` (2026-12-10, every re-review empty, full gate GREEN, win-x64)
- Since then, not yet re-reviewed: sw218 (`2508ad31`), steps B–E, BG1, N3 and its arrays
- Baseline before step B: corpus_matrix + pncheck + benchmarks on `bc1e0c9e`, raw in
  `cmem/local/baseline-2026-12-10/`; a re-measure needs a worktree at the commit (git needs
  `safe.directory` for a scratch path: GIT_CONFIG_COUNT / KEY_0 / VALUE_0, never global)

## Next
1. Commit N3's arrays when the owner says so
2. N3's last piece: an exported `number | undefined` RESULT as WIT `option<f64>`
3. Step F (the corpus and harnesses move, README, WIT / bindgen docs, the loaders' letter; 4.0.0)
4. H48: the ceiling run, then the answer (memory-model-design.md); P1 (deno-exit-plan.md);
   sw231; sw226 with sw221; sw219; the H38 pass; H12 audit round 3; `--self-check` on linux-x64 (WSL)

## Waiting on owner
- "commit" / "push" / "merge to main" for N3's arrays
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md` and `next-work-number-model.md`: the open items; `number-model-n3.md` for N3
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
