# STATE: wasmtk

Updated: 2026-12-14, BG1 (checked bigint) committed on the branch, full gate GREEN, not pushed; N3 decided: option (a), to build

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Working branch: `feat/number-model-c-2026-12-11` (from `main` `ac03c832`): steps C, D and E part 1
  committed, then BG1 (2026-12-14); nothing pushed. Step B merged to `main` 2026-12-11
- `wip/feat/number-model-2026-11-20` on GitHub: an older copy of the number model's branch (step A), kept as a record
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.4.5 (Node through fnm)

## Now
- The number model (4.0.0), steps B–E: the record and counts of each step are in next-work-number-model.md
  (B, C, D, E's exact float `%`, BG1); the plan in number-model-and-runtime-plan.md
- BG1 (2026-12-14, owner: "proceed with BG1"): every bigint operation out of the i64 range throws a
  RangeError (and `/ 0n`, `% 0n`, a negative exponent, as JavaScript); `BigInt.asIntN` / `asUintN`
  wrap on request. Test `4s_BigIntChecked.ts`; 4 / 4 mutants killed; b7_bigint unchanged in speed
  (Deno 260 → 257 ms), +630 bytes. README: a Breaking Changes row, a feature row, an intro line
- Full gate GREEN 2026-12-14 (win-x64): wasi 526 / 526, golden 585 (8 re-recorded, each change
  classified; +1), wast 64,506 / 0 / 22 ALL CLEAN, cross-check 1419 (+3), every other suite at its
  count; pncheck plain 444 / 460, `--n5` 460 / 477
- Found: sw226 (OPEN, pre-existing, loud): a callback capturing a start-function local traps
  (compiler-bugs.md; sw221's family)
- Owner's order (2026-12-10): finish the work not waiting on other projects, INCLUDING the whole
  number model (B–F, 4.0.0), then the Deno exit's P1 → P4; P6 after the number build

## Review
- Run for: the next release ("review", five classes)
- `Review complete: bc1e0c9e` (2026-12-10, every re-review empty, full gate GREEN, win-x64)
- Since then, not yet re-reviewed: sw218 (`2508ad31`), steps B–E and BG1
- Baseline before step B: corpus_matrix + pncheck + benchmarks on `bc1e0c9e`, raw in
  `cmem/local/baseline-2026-12-10/`; a re-measure needs a worktree at the commit (git needs
  `safe.directory` for a scratch path: GIT_CONFIG_COUNT / KEY_0 / VALUE_0, never global)

## Next
1. Push / merge when the owner says so (nothing pushed since step B)
2. N3 (`undefined` in a number): build option (a) (owner 2026-12-14; number-model-n3.md); then step F (the corpus and harnesses move,
   README, WIT / bindgen docs, the loaders' letter; 4.0.0)
3. H48: the ceiling run (allocate until the module traps), then the answer (memory-model-design.md)
4. P1 (deno-exit-plan.md); sw226 with sw221; sw219
5. The H38 pass; H12 audit round 3 (43 open silent rows); `--self-check` on linux-x64 (WSL)

## Waiting on owner
- "push" or "merge to main" for steps C–E and BG1
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md` and `next-work-number-model.md`: the open items; `memory-model-design.md` for H48
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
