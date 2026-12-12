# STATE: wasmtk

Updated: 2026-12-12, step E's exact float `%` (sw145, sw146) and sw225 done, gate green, not committed; BG1 next

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Working branch: `feat/number-model-c-2026-12-11` (from `main` `ac03c832`, steps C and D, committed, not pushed); step B merged to `main` 2026-12-11; `review/2026-12-10` pushed
- `wip/feat/number-model-2026-11-20` on GitHub: an older copy of the number model's branch (step A), kept as a record
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.9 (V8 15.8), Bun 1.4.5 (Node through fnm)

## Now
- Review round 7: DONE (`bc1e0c9e`). Re-reviews 3–10; RB4–RB8 and F1 fixed and closed;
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
- `Review complete: bc1e0c9e` (the reviewed tree, committed 2026-12-10; Bun pins 1.4.5 in it)
- Platforms passed: win-x64

## Since the review
- sw218 FIXED and pushed (`2508ad31`): full gate GREEN (wasi 516/516, golden 575 / 0, wast
  64,506 / 0 / 22, cross-check 1392). Not yet re-reviewed.
- The baseline before step B is DONE on `bc1e0c9e` (a clean worktree, since removed):
  corpus_matrix both modes + pncheck (2026-12-10) and the benchmarks (2026-12-11, alone after a
  reboot). Numbers: number-model-and-runtime-plan.md § "Before B resumes"; raw files in
  `cmem/local/baseline-2026-12-10/`. A re-measure needs a worktree at the commit; git needs
  `safe.directory` for a scratch path: pass it as GIT_CONFIG_COUNT / KEY_0 / VALUE_0, never global
- Step B: progress and what is left in next-work.md § "the number model" (resumed 2026-12-11);
  new test `4o_NumberModelStepB.ts`; sw219 found (open), sw217 + sw220 fixed; pncheck 425 / 451;
  full gate GREEN 2026-12-11 (wasi 518 / 518, golden 578 / 0, wast clean, cross-check 1395); committed `52c2fd1d`.
  After it (committed as a second commit): Float32Array printing / string conversion, -0 in string conversion;
  full gate GREEN again; pncheck 425 / 452. Step B's list is DONE; the f32 asides and `9b` move to
  step C (next-work.md)
- Step C (next-work.md § "Step C"): part 1 done, the hint-only refusals a plain program hits
  (float string index, typed-array ToInt32 stores and ToIndex lengths, returned-arrow types, an
  import's i32 argument ToInt32, a tuple element's type in arithmetic); tests
  `4p_NumberModelStepC.ts`, `4p_TypedArrayLengthRangeError.ts`. Part 2, N5, behind an internal
  switch (owner 2026-12-11): `WASMTK_NUMBER_MODEL=1`, `src/number_model.ts`; `pncheck --n5`; its
  work list done (wasMath i32 parameters ToInt32, the f32 asides match). **pncheck: plain 438 / 454,
  `--n5` 454 / 471**, the rest refusals / 2-D printing / N3, and `18` = sw222's refusal. sw222
  fixed by refusal (owner's option (c): a merged module with its own bump heap is refused; 9b's
  f64 fields on by default), sw223 fixed, sw221 open. Full gate GREEN 2026-12-11 (wasi 520 / 520,
  golden 579 / 0, wast clean, cross-check 1401, self-check ok); committed `0b85ed27`, not pushed.

## Next
1. Step D: integer inference BUILT and committed (`src/int_infer.ts`, on by default; next-work.md
   § "Step D"): b1 2204 → 1069 ms, b4 1136 → 734, b5 578 → 294 on Deno (Bun b4 / b5 at the TS's
   speed); float `%` takes the dividend's sign (sw145's -0 part). Full gate GREEN (wasi 523 / 523,
   golden 582 re-recorded, every change classified, no status changed; cross 1408); pncheck plain
   441 / 457, `--n5` 457 / 474. Step E, part 1 (2026-12-12, not committed): float `%` exact (`src/f64_fmod.ts`, sw145 / sw146),
   sw225 fixed (a literal-led comparison side in i32); full gate GREEN (wasi 525 / 525, golden
   584, cross 1410), pncheck 443 / 459 and 459 / 476. Next: BG1 checked bigint; N3 waits on the owner. sw218 and steps B / C get their re-review with the next "review"
2. H48: the ceiling run (allocate until the module traps), then the answer (memory-model-design.md)
3. Steps D–F of the number model (E: exact float `%` = sw145/sw146; BG1); then P1 (deno-exit-plan.md)
4. The H38 pass; H12 audit round 3 (43 open silent rows); `--self-check` on linux-x64 (WSL)

## Waiting on owner
- N3 (`undefined` in a number): the suggestion is in the plan's § "N3"
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md`: the open items; `memory-model-design.md` for H48
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
