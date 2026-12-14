# STATE: wasmtk

Updated: 2026-12-14, N3 built and committed on `feat/number-model-n3-2026-12-14`, full gate GREEN

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Branch: `feat/number-model-n3-2026-12-14` (from `main` `e20db2b5`), N3 committed (owner: "yes"
  to "commit"), not pushed. `main`: the number model steps B–E and BG1 (`3422923f`); not released
  (4.0.0 waits on step F and a "review")
- `feat/number-model-c-2026-12-11`: merged and deleted (GitHub and local), 2026-12-14
- `wip/feat/number-model-2026-11-20` on GitHub: an older copy of the number model's branch (step A), kept as a record
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.4.5, Node 24 through fnm

## Now
- N3 (owner 2026-12-14: option (a)): built; number-model-n3.md has what, the as-built choice
  (the tag is an optional `number` parameter's call convention; inside, the existing `__null`
  flag) and what is not built (arrays holding `undefined`, refused today). Exports: WIT
  `option<f64>`, tested from Deno, Bun and Node. Destructuring defaults apply to undefined only.
  Fixed on the way: sw227 (method calls dropped defaults: invalid module), sw228 (unwritten
  nullable fields read as present). README: a Breaking Changes row, a feature row
- Full gate GREEN 2026-12-14: wasi 527 / 527, golden 586 (10 re-recorded, each read), wast
  64,506 / 0 / 22, cross-check 1422 (+3), bindgen 150, every other suite at its count; pncheck
  plain 447 / 461, `--n5` 463 / 478; 4 / 4 mutants killed (testing-2.md)
- Earlier today: BG1 and steps C–E merged (`3422923f`); sw226 OPEN (compiler-bugs.md)
- Owner's order (2026-12-10): finish the work not waiting on other projects, INCLUDING the whole
  number model (B–F, 4.0.0), then the Deno exit's P1 → P4; P6 after the number build

## Review
- Run for: the next release ("review", five classes)
- `Review complete: bc1e0c9e` (2026-12-10, every re-review empty, full gate GREEN, win-x64)
- Since then, not yet re-reviewed: sw218 (`2508ad31`), steps B–E, BG1, N3
- Baseline before step B: corpus_matrix + pncheck + benchmarks on `bc1e0c9e`, raw in
  `cmem/local/baseline-2026-12-10/`; a re-measure needs a worktree at the commit (git needs
  `safe.directory` for a scratch path: GIT_CONFIG_COUNT / KEY_0 / VALUE_0, never global)

## Next
1. The owner's word on N3's branch ("push" / "merge to main")
2. N3's rest: arrays that hold `undefined` (`(number | undefined)[]`, `new Array(n)`, holes as
   the tag); an exported `number | undefined` RESULT as `option<f64>`
3. Step F (the corpus and harnesses move, README, WIT / bindgen docs, the loaders' letter; 4.0.0)
4. H48: the ceiling run, then the answer (memory-model-design.md); P1 (deno-exit-plan.md);
   sw226 with sw221; sw219; the H38 pass; H12 audit round 3; `--self-check` on linux-x64 (WSL)

## Waiting on owner
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md` and `next-work-number-model.md`: the open items; `number-model-n3.md` for N3
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
