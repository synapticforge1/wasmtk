# STATE: wasmtk

Updated: 2026-12-10, review round 7 finished (uncommitted)

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Working branch: `review/2026-12-10` (from `main` `a9578a4a`; renamed from `chore/letters-2026-12-10`)
- `wip/feat/number-model-2026-11-20` on GitHub: the number model's branch, = `main` in content
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.4.5 (Node through fnm)

## Now
- Review round 7: DONE in the working tree. Re-reviews 3–10; RB4–RB8 and F1 fixed and closed;
  RB7b by the owner's option A (README makes no exactness claim for float `%`, sw145 stays in step E)
- Deno 2.9.9 (V8 15.8) renamed `--experimental-wasm-<name>` to `--wasm-<name>`: RB8 / F1 fixed
  `src/engine.ts` (V8's own wording only) and the wast gate's flags; 4 custom-descriptors files
  re-baselined (V8 refuses 6 assembled modules of a newer proposal revision)
- Owner's order (2026-12-10): finish the work not waiting on other projects, INCLUDING the whole
  number model (B–F, 4.0.0), then the Deno exit's P1 → P4; P6 after the number build

## Review
- Run for: the next release ("review", five classes)
- Position: every re-review empty; full gate GREEN on win-x64 2026-12-10 (Deno 2.9.9): wasi 514/514,
  golden 573 / 0 diverged, wast 64,506 / 0 / 22 ALL CLEAN, cross-check 1389, every suite at its count
- `Review complete:` is set to the commit that records this tree (it is still `none` until then)
- Platforms passed: win-x64

## Next
1. Commit this tree; set `Review complete: <that commit>`; the Bun pins in `publish.yml`
   1.4.4 → 1.4.5 (rule 4)
2. Baseline the typed layout (owner, 2026-12-10): `corpus_matrix.ts` + `pncheck.ts` and
   `bun scripts/migr/bench.ts` on a quiet machine
3. sw218 (a variable shared with a local closure is two copies; silent; in 3.0.0 too), then step B
   (`next-work.md` § "the number model", + sw217, the `__heapPtr` gaps, the loud f32 asides)
4. H48: the ceiling run (allocate until the module traps), then the answer (memory-model-design.md)
5. Steps C–F of the number model (E: exact float `%` = sw145/sw146; BG1); then P1 (deno-exit-plan.md)
6. The H38 pass; H12 audit round 3 (43 open silent rows); `--self-check` on linux-x64 (WSL)

## Waiting on owner
- N3 (`undefined` in a number): the suggestion is in the plan's § "N3"
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md`: the open items; `memory-model-design.md` for H48
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
