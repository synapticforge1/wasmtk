# testing — part 5 of 5

Continues [testing.md](testing.md) (split by size on 2026-11-20, letter H38). Sections:

- Conventions
- Single-test quick loop
- Older pass counts (moved from testing-2.md)

## Conventions

- **File naming:** `NN_Label.ext` (phase number first) so listings sort by phase.
- **Stress-test batches (owner workflow, 2026-07-28).** The owner supplies hand-written stress
  programs to probe a phase for latent bugs. Each lands in `tests/wasi/wasm_wasi/` as
  `NN_DescriptiveLabel.ts`, where `NN` is the phase whose feature is under test (pick the phase that
  owns the core mechanic — e.g. a nullable-return test crossing tuples and `??` is Phase 24, because
  nullable returns are the mechanic). Run the batch with the phase filter (`"^25_"`) first. **Escalate
  to the FULL suite only if the batch forced a `src/` fix** — a fix in shared codegen regresses other
  phases (the 2026-07-28 batch regressed two Phase 24/25 tests mid-fix). **If every test passed as
  written, the phase filter ends the batch** (see the corollary under "Which suites to run" above).
  Confirm any newly-failing adjacent suite against a clean tree
  (`git stash` + reinstall + re-run) before attributing it to the batch. Record the batch as ONE
  unit in `compiler-bugs.md`; update the counts here; and add **per-phase** rows to the README table
  — see the placement/labelling directive at the top of [roadmap.md](roadmap.md).
- **Generated artifacts are NOT tracked (2026-07-01):** the `.wasm`/`.wat`/`.wit` in
  `tests/wasi/wasm_wasi/` that pair 1:1 with a `.ts` are BUILD OUTPUTS (the runner regenerates them
  from the `.ts` on every run) and are `.gitignore`d — committing them had pushed the folder past
  GitHub's **1,000-file-per-directory** display cap (was 1,380 files → now ~402 tracked) and bloated
  the repo/pack (the `geometric-repack` errors). **When adding a NEW input fixture** (a `.wasm`/
  `.wat`/`.wit` with NO same-named `.ts` — e.g. an imported module like `18_symbol_table.wasm`, a
  `.wat`-runner source, or a prebuilt rust/zig output), add a `!tests/wasi/wasm_wasi/<name>`
  un-ignore line to `.gitignore`, else it won't be tracked and the test breaks on a fresh clone. A
  fresh clone has only the `.ts` + ~21 fixtures; the first suite run regenerates all outputs.
- **Extended 2026-07-02 to the bundle / bindgen / dync outputs:** `tests/wasi/wasm_wasi_bundle/**`,
  `tests/module/bindgen_fixtures/*`, `tests/wasi/wasm_wasi_dync/*` `.wasm`/`.wat`/`.wit` are ALSO
  `.gitignore`d — the `@test-pipeline` (modc→wasic→run steps), `bindgen_tests.ts`
  (`modc fixture -n …`), and the dync gate recompile them from their `.ts` every run. **Verified by
  clean regeneration** (deleted all 214, re-ran the suites → 375/375 + bindgen 131/131) so nothing
  among them was a silent INPUT. INPUT fixtures that tests READ are deliberately still tracked:
  `tests/module/wasm_mod/**` (mod_tests iterates the prebuilt `.wasm`), `tests/module/wasm_wast/**`
  (hand-authored WAT / Art-of-WebAssembly samples), and `tests/hybrid/hybrid_fixtures/**` (no test
  regenerates them). **These outputs double as cross-runtime validation fixtures** — always
  regenerate with a green suite before validating another wasm runtime against them, so you compare
  against current-compiler output (a stale committed binary would be a false positive). The
  canonical math fixtures (`src/wasm/mathlib.wasm` + `.wat`, `caps_bytes.ts`) stay tracked under
  `src/` and are the primary CR-math validation targets.
- **Markers** (`// @…`) are read at the start of a line, anywhere in the file. Until 2026-12-22 only the
  first 10 or 40 lines were read, and a marker below that was dropped in silence (18j passed empty).
- **`@expect-fail: compile|run-ts|run-wasm`** → failure counts as PASS.
  ⚠️ It also switches OFF the run-ts vs run-wasm output comparison.
- **`@expect-exit: N`** (added 2026-09-28) → both run steps must exit
  **exactly N**, and the output comparison STILL runs. Use it for programs that die on purpose
  (an uncaught throw exits 1 since the exit-code parity fix). Today: `15_panic`,
  `15_Trap-On-Error`, `13_SecureMatrixManagerIntegration`.
- **`@test-pipeline` + `@step <subcmd> <args…>`** (comment header) → run custom wasmtk sub-commands
  instead of the standard compile/run-ts/run-wasm flow; paths resolve relative to the test file.
  Used by the capability pipelines and Phase 18 bundle tests.
- **Self-checking driver pattern** (capability fixtures): a `guard: i32[] = [0]` + `check(cond)`
  that does `guard[5000000]` (OOB read → trap → nonzero exit) on failure. A passing `run` proves
  semantics. (Written when a wasic uncaught `throw` exited 0; since sw01, 2026-09-29, it exits 1,
  but the guard pattern is still the one the fixtures use.)
- **Integer division** in tests (2026-10-09): `i32.div(a, b)` (wasMath) for the truncated
  quotient, `f64.div(a, b)` or f64 operands for the fraction. A plain `/` between integers,
  `(a / b) | 0` included, is a COMPILE ERROR since the owner's decision (design-decisions.md §
  "Wasm types in TypeScript"). The old `(a / b) | 0` convention is gone from the corpus.

## Single-test quick loop

```bash
wasmtk wasic tests/wasi/wasm_wasi/MyTest.ts && wasmtk run tests/wasi/wasm_wasi/MyTest.wasm
# For a capability: wasmtk modc <lib> ; wasmtk wasic <driver> ; wasmtk run <driver>.wasm
```

## Older pass counts (moved from testing-2.md)

> **2026-12-15: the stale capability bytes re-embedded, the typed runtime traps (owner,
> "Trap, no throw"), on `fix/caps-bytes-2026-12-15`, full gate (g10), then wasi and golden again
> (g11): every run passed.** New suite `caps_bytes_tests.ts` **19** (3 / 3 mutants killed) · wasi
> **545/545** (g10 failed 1: `18zz_LibraryRangeErrorCaught` was `@typed-runtime`, so it trapped;
> rewritten as a user's N5 library with a bigint check, BG1's same throw path, data-less) · golden
> **604** / 0 (51 pipe entries re-recorded, every line read: throw → `unreachable` in the typed
> runtime; the sw119 checks in the 3 programs on the embedded bytes; 18zz) · dync_cross_runtime 3/3
> (wazero runs dync again; 0/3 with the throwing bytes) · every other suite at its count.

> **2026-12-22/23: sw250 and the compatibility self-test, on
> `fix/compat-gate-shadow-2026-12-22`: every run passed, in lanes.** wasi **547/547** (+2
> `5e_Shadowed*`) · golden **606** / 0 (5 re-recorded, read whole: 4 a renamed block variable; in
> `5e_BlockScopedDeclarations` the old recording HELD the bug, `main` printing the module's `x`) ·
> cross-check **498** modules, 1485 · `api-surface --check` new in the gate · self-test 21 / 21.

> **2026-12-22: letter H49 (headers on every own source, notices), on
> `fix/h49-attribution-2026-12-22`: every run passed, in lanes (run-times.md).** wasi **545/545** ·
> golden **604** / 0 (2 re-recorded: refusals naming a line, moved by 2) · cross-check 497 modules on
> baseline · mod **65** (new: `vector2d_wat_mod`) · check-headers new, 840 files. **Found: the marker
> readers looked at a file's first 10 or 40 lines**, so the header cut steps off 18j and 18f, and 18j
> passed on an empty program (on main its last two steps never ran either). They read the whole file now.

> **2026-12-15: step F (N5 the default; the typed runtime internal), full gate GREEN on
> `feat/number-model-f-2026-12-15` (`04d6a50e`), through `bun scripts/gate.ts` (26 min, every run under its
> usual time).** wasi **528/528** (30_ ×2 and 5h_ renamed and rewritten; 44 `@typed-runtime`
> pipelines built typed) · golden **587** / 0 (321 re-recorded: no entry flipped success; the
> change is N6, an `i32` export is `f64`; the typed pipelines unchanged; 3 renamed) · wast 64,506 /
> 0 / 22 ALL CLEAN · cross-check **1431** (re-baselined for the renames only) · typed_decl **48**
> (21 retired refusals now ACCEPTED, each = Deno) · tool_rows 61 (2 rows to JS results) · bindgen
> 151 · wasmath_lower 199 exact under N5 (was 28 invalid modules) · host gate green · pncheck plain
> **450 / 462**, `--n5` **466 / 479** (the misses are deliberate refusals and sw222) · 4 / 5
> mutants killed; M2 (a promote of a wasMath f32 result) was equivalent, so the promote was
> removed. The typed runtime's build is byte-identical to main's compiler (a HEAD worktree).

> **2026-11-18: binaryang 2.2.0 → 4.0.0 pinned, full gate GREEN, ONE number moved, as predicted**
> (2.2.2's `delegate` depth check): wast `legacy/try_delegate.wast` accepted-invalid 1 → 0, so
> `KNOWN_ACCEPTED_INVALID` is now empty; wast 64,506 / 0 / 16 ALL CLEAN. Everything else
> unchanged: wasi **509/509** · golden-WAT **568** byte-identical (also run on 2.2.0 just before the
> pin: 568, 0 diverged) · `-Oz` guard 42 / 42 · cross-check **1374** on baseline · go 7 / 7 / 12 ·
> merge_layout 17 · tool_rows 37 · outpath 14 · witgen 24 · typed_decl 50 · bindgen 142 · mod 55 ·
> hybrid + wasmmerge_guard 17 · wasMath L1 151 / L2 199 exact · zig 20 · rust 10 · every other
> suite green. 3.0.x's optimizer fixes (tail-call inlining, SimplifyLocals in a `try`) moved no
> golden; 4.0.0's 256-level nesting limit and refusals met nothing in the corpus.

> **2026-11-20: binaryang 4.0.0 → 4.1.1 pinned, full gate GREEN, NOTHING moved, as predicted**
> (4.1.0: CLI device writes, `--self-check`; 4.1.1: an `-O2`+ RemoveUnusedBrs fix that only changes
> modules it used to refuse, and the validator refusing more than one supertype). Counts identical
> to 2026-11-18 below: wasi 509/509 · golden 568 byte-identical · wast 64,506 / 0 / 16 ALL CLEAN ·
> cross-check 1374 · `-Oz` guard 42 / 42 · go 7 / 7 / 12 · every other suite at its count.
