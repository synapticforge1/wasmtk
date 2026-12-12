# Next-work — the ONE list of what is open

> **Split by size on 2026-11-20 (letter H38): this file is part 1 of 3.** The sections continue in:

- [next-work-2.md](next-work-2.md): from "Open now"
- [next-work-2b.md](next-work-2b.md): continued
- [next-work-3.md](next-work-3.md): from "Open now (continued)"

Only open items, each pointing at its record (workspace `memory-conventions.md`: working memory,
not an archive; git is the archive). Completed work appears below only as dated summaries with
commits. **The full text this file held before 2026-09-30 (1,240 lines: every census, bump log,
branch audit and superseded plan):** `git show 56f96070efb:cmem/next-work.md`.

> Closed sections (13) moved verbatim to [archive/next-work-to-2026-11-20.md](archive/next-work-to-2026-11-20.md) on 2026-11-20 (H38).

## 2026-11-20 — the number model, steps A and B (owner: "N1: yes, build"; PAUSED end of day)

On branch `feat/number-model-2026-11-20`, ALL UNCOMMITTED (no "commit" given). Plan, scope and
decisions: `number-model-and-runtime-plan.md`. Owner decisions 2026-11-20: N1 build (4.0.0), N4
wasMath deprecated when the conversion completes, N5 aliases read as `number`, N6 exports `f64`;
N3 researched (suggestion in the plan's § "N3"), owner's answer pending.
- **Step A DONE:** wasic validates its module before optimizing (`readBinary(…, { validate: true })`
  in `watToOptimisedWasm`); tool_rows case "a type-invalid module is a compile error" (61).
- **Step B (DONE 2026-12-11, merged `ac03c832`).** The check: `deno run -A scripts/migr/pncheck.ts [regex]` (plain-number
  copies vs Deno). Baseline 383 / 447 match, 64 not; ~14 of those are deliberate refusals or
  feature gaps (both modes), 12 are step C's hint-only rules. Fixed so far (each probed vs Deno):
  - returned array literal takes the declared element type (`return [95, 88, 72]` of `number[]`)
  - `emitExpr`: an i32 call result in an f64 slot converts; `watResultType` knows the search
    helpers (`__dynarr_*indexof*`, `__str_indexof…`) and `__promise_await_*`
  - array-callback index declared `number`: the `_ixf` helper passes it as f64 (plain + `_cl`)
  - a class instance's method result (`instanceMethodResult`, also for `arr[i].m()`) in
    `inferExprType` and the comparison's `lhsType`
  - a closure's capture keeps its ARRAY metadata (`captureParam`: element type, 2-D, structs)
  - console: a parenthesised float condition gets truthiness (`condToWat`); `watOuterType` reads
    `call_indirect`; an `i32expr` segment whose code is f64 / i64 is relabelled; wasic's
    `factory().method()` print path uses the call's own type
  - Checkpoints (the last after every fix above): typed wasi 513 / 513, golden 572 / 0 diverged,
    tool_rows 61.
- **Resumed 2026-12-11 on `feat/number-model-b-2026-12-11` (from `2508ad31`; merged `ac03c832`).**
  pncheck at the start 406 / 450. Fixed (each vs Deno; cases in `4o_NumberModelStepB.ts`):
  - `||=` / `&&=` on a double use JavaScript truthiness (`numTruthy`: NaN, ±0 false)
  - promises: `.then(cb)` / `.catch(cb)` convert an i32 value for an f64 callback (`resolveCb`'s
    `p0`); `Promise.all` / `allSettled` widen i32 elements when any is f64 (`promiseElemTypes`)
    — the 8 async corpus programs
  - `new C(…).m(…)` and `call().field` in arithmetic, templates and console arguments
    (`instanceMethodResult`, `hasFloatMemberOperand` in `inferExprType` / both `dotCallLookup`s)
  - `for…of` over a `number[][]`: a row is an i32 pointer (`registerForOfRow`, 3 sites)
  - chained array-method results keep f64 (`watResultType`); console `intArgWat` widens an i32
    argument to an f64 parameter (`sumArray(nums, nums.length)`)
  - console: a module-level array read inside a function uses `global.get` (`arrBaseWat`, 3
    sites; the five "undefined local" IR errors)
  - an `i32`-hinted callback over an f64 array takes f64 (`28_TemplateHoles`'s trap)
  - sw220 (compiler-bugs.md): f64 array literals laid out as i32 words (fields, assignments, 2-D
    arguments) — `6d_Array2DAliases`, `7j_ConsoleObjectWriter`
  - `48_ObjectDestructDefault` / `48_Phase48Combined` are `@allow-output-diff` (the zero
    sentinel, N3): step E, not B.
  Found, not step B: sw219 (a class field array prints its pointer, both versions); indexing a
  call result in a console argument, `console.log(xs.map(f)[1])`, is refused (loud, both).
  - sw217 FIXED (refused, `5e_OneLineBlockRefused.ts`); `__heapPtr()` in a `number` slot
    converts unsigned (`18s_GcFreeList`'s pipeline checks it)
  Checkpoint 2026-12-11 (before sw217 / `__heapPtr`): typed wasi 517 / 517, typed_decl 50,
  tool_rows 61, golden 2 diverged = `29_FieldArraysAndCallResults` (sw220's intended change: an
  `f64[]` field's `= []` now 8-byte slots) + the new `4o`, both re-recorded; **pncheck 425 / 451**
  (from 406 / 450).
  **Full gate GREEN 2026-12-11 (after every fix above; Deno 2.9.9):** wasi 518 / 518, golden 578 / 0
  after re-recording the intended 4 (29_Field…, 4o, 5e_OneLine…, the freelist pipeline), wast
  64,506 / 0 / 22 ALL CLEAN, cross-check 1395 (+4o ×3), every other suite at its count. Committed `52c2fd1d`.
  **After `52c2fd1d`:** a `Float32Array` element prints, and converts in a template, `String()` and a
  concatenation (console `exprToWat` promotes it; `inferExprType` types an f32 array element f32;
  `String()` writes an f32 as a double); -0 in a template hole or a concatenation operand is "0"
  (the out-of-range rewrite kept "-0" there: a `strConv` flag from console_log, `_inStrConv`;
  wrong for any runtime-length float array). Cases in `4o`. **Full gate GREEN** (wasi 518 / 518,
  golden 578 / 0 after re-recording `4o`, wast clean, cross-check 1395); **pncheck 425 / 452**.
  **Step B's list is done:** of the 27 not matching, 11 are deliberate refusals (both modes), 11
  step C's hint-only rules (float-index 5, float-to-int 6), 2 the 2-D printing gap (a feature),
  2 N3 (`48_`, step E), `11c` the harness (an import path in the copy), and `9b_InlineStructArrays`:
  an inline object type maps `number` to i32 (`inlineElementStruct`, "pointer/id semantics").
  Mapping it to f64 fixes 9b but sends `18_Multi-Scope…`'s f64 field into an imported wasm
  function's i32 parameter: an INVALID MODULE (the call path neither refuses, as the float-to-int
  rule does for a local, nor converts). Moved to step C, with the conversion that retires that rule;
  the external call's missing check is a latent bug to fix there (a test: an f64 into an imported
  i32 parameter).
  **Decided to leave for step C:** the f32 asides below exist only through the `f32` hint, which
  N5 reads as `number` in step C; patching them in B would be undone there. NOT step B (closures,
  both versions): a local closure capturing a string (lifted by the inline-arrow pass, Phase 5g,
  not `injectClosureCaptures`); a module-level typed array read inside a function is refused
  (`Unsupported expression: fa[1]`).
- **Step C DONE 2026-12-11 on `feat/number-model-c-2026-12-11` (from `main` `ac03c832`;
  committed `0b85ed27`).** Part 1, the hint-only refusals a plain-number program hits, each now JavaScript's
  conversion (cases in `4p_NumberModelStepC.ts`, `4p_TypedArrayLengthRangeError.ts`):
  - float string index retired: `stringIndexWat` (5 sites); a `number` index goes through
    `$__f64_str_index` (integral → itself, else -1 = out of range = `undefined`; -0 is 0). The
    diagnostic, its class `float-index` and typed_decl's 4 refusal cases are gone; typed_decl has
    an accepted case instead.
  - an integer typed array's element store and `fill` take ToInt32 (`emitToInt32`, the existing
    `$__i32_toint32`); a runtime length is ToIndex (`$__i32_fit_ta_len`: the integer part, NaN 0,
    a RangeError below 0), evaluated once (`$__ta_len`; it was emitted twice).
  - an unannotated returned arrow: its type from the factory's declared function type
    (`): Scaler`), and a call of a closure in scope by what it returns (`parseReturnArrow`'s
    `calleeFns`; `inferInitType`'s rule 3 read the closure's i32 pointer first).
  - `9b`: an inline element type's `number` field is f64 (`inlineElementStruct`); an imported
    `.wasm` function's i32 parameter takes ToInt32 of its argument, as a JS caller's does
    (`isPhase18Import`), which made `18_Multi-Scope…` valid again.
  - harness: `plain_numbers.ts` is the one rewrite (corpus_matrix.ts re-exports it); a variable
    NAMED like a type (`const f32: Float32Array`, 7d) is rewritten only in a type position.
  **pncheck 437 / 454** (from 425 / 452): the 17 left are 12 deliberate refusals, 2 2-D printing,
  2 N3 (`48_`), `11c` (harness). Found, not step C: sw221 (compiler-bugs.md), arrows passed as
  closure values (a capture-free or module-level one traps; an alias-annotated one is three bugs).
  Still typed-only (goes with N5): an f64 field into a user function's `i32` parameter in a
  declaration, `const r: i32 = g(t.a)`, is an invalid module (in `console.log` it is refused).
  **Part 2, N5, staged behind an INTERNAL switch (owner 2026-12-11, plan § C):**
  `WASMTK_NUMBER_MODEL=1` → `src/number_model.ts` `readAliasesAsNumber` (a source pre-pass at both
  `new WasicTranspiler` sites: `i32` / `u32` / `f32` / `f64` in a type position → `number`, alias
  declarations dropped, wasMath calls / imports / strings / comments kept, lines kept). Off by
  default: the gate is unchanged. `pncheck --n5` compiles the corpus AS WRITTEN with it on (and
  copies `src` recursively and a program's `./x.wasm` + `.wit`). 9b's fix (inline-type `number`
  → f64) is on by default: it exposed sw222 (an imported module's own bump region in the shared
  memory met wasic's heap in `18_Multi-Scope…`), now refused at the merge (owner's option (c),
  compiler-bugs.md); `18` expects that refusal.
  First `--n5` sample: 41 / 42 (`30_I32OverflowThrows` gives JavaScript's answer; `18` is sw222).
  Golden after part 1 (re-recorded, intended): 48 entries, all `$__ta_len` (a runtime typed-array
  length evaluated once; the dynrt / json / set / map bundles' libraries), the ToInt32 element
  stores (7d, 31; 145 bytes less data: no `*` RangeError text), 7f's index, the two new `4p`.
  **N5's work list (first full `--n5`: 441 / 471), worked through:**
  - a wasMath i32 parameter takes ToInt32 under N5 (its TypeScript body applies `| 0`): the user
    call path (`fn.wasmathWat && this.numberModel`, with `isPhase18Import`) and the console
    printer's (`setToInt32Resolver` → `intArgWat`, set only under N5); 9 programs + 17.
  - the N5 rewrite's type position no longer counts `(` `,` `[` (`console.log(f32)`, 7d).
  - a tuple element in arithmetic, `p[0] + p[1]` of a `[number, number]`: its field's type on both
    sides (lhsType, rhsDeclFloat); it converted two f64 loads as i32s, an invalid module (23; ON BY
    DEFAULT, a plain-TS bug; case in `4p`).
  - sw223 (host.ts `samePath`, a rounded Windows file ID): FIXED, on by default (1_signals).
  - pncheck copies a program's `./dir/x.ts` imports too (11c, both modes).
  - the f32 asides: under N5 both match Deno (`4 2.5`: a boxed f32 cell shared by closures, a
    factory arrow `: f32`); without the switch they stay refused, as staged.
  - D3 does not fire anywhere in the N5 corpus; it stays as a safety net (a truncation wasic made).
  **Now: `--n5` 454 / 471, plain 438 / 454.** The N5 misses = plain's 16 (12 deliberate refusals,
  2 2-D printing, 2 N3) + `18` (sw222's refusal, deliberate). **Step C is done** (`0b85ed27`).
  Found, not fixed (feature gaps, both loud compile errors; probed 2026-12-11), a counter factory
  `function counter(): () => number { let n: number = 0; … }`:
  - `const c: () => number = counter();` where `counter` returns a closure held in a local
    (`const step = (): number => { n += 1; return n; }; return step;`): "Unsupported
    function-typed initialiser" (the unannotated form is the typed rule's untyped-declaration);
  - returning the block-body arrow directly (`return (): number => { n += 1; return n; };`):
    "Unsupported statement: n += 1;" (a returned arrow's block body writing a captured variable).
  Beside sw221 (compiler-bugs.md).
- **Step D DONE 2026-12-11 (same branch; committed).** Owner: "proceed with step D".
  **Benchmarks with the switch on** (`bun scripts/migr/bench.ts --n5`: a third layout, `n5`, the
  source as written compiled with `WASMTK_NUMBER_MODEL=1`; the switch also on for `number`).
  At `a7de95d2`, median of 5, raw in `cmem/local/stepD-2026-12-11/`: `n5` = `number` (same
  bytes, same times); b4 / b5 now compile (step C) and beat typed (b4 Deno 1136 vs 2410 ms);
  b2, b3, b7 as fast as the TS or faster; **b1 3579 ms (TS 807, typed 2461) and b6 4595 ms (TS
  70)** the outliers. Found and fixed before inference (each vs Deno):
  - sw224: a float `%` evaluated its dividend (and divisor) twice: silent wrong with side
    effects, and b1 computed its whole sum twice. Now `floatRemF64` (console_log.ts, both
    emitters): inline, each side through `local.tee $__clt_f64_rema` / `_remb`, declared by the
    `$__clt_*` body scan (both assemblers). A helper CALL was tried first: Bun 2x faster, Deno 20 %
    SLOWER (V8 did not inline it). Also fixed: `const r: f32 = a % g()` was an invalid module.
    Test `4q_FloatRemainderOnce.ts` (methods, closures, async, nesting). b1 Deno 3579 → 2204 ms
    (typed 2468), Bun 3581 → 1825.
  - `$__f64_to_str` had no integer path: every integral number printed or concatenated ran the
    bignum shortest-digits search. An integer below 2^53 now takes an i64 digit loop (exact; JS
    prints those as plain digits). Test `4q_NumberToStringIntegers.ts` (2^31, 2^32, 2^53 ± 1,
    1e21, -0, a subnormal). **b6 4595 → 240 ms** (TS 72); typed b6 2072 → 244.
  **Integer inference** (item 4): `src/int_infer.ts`, a pass over the WAT before binaryen, on by
  default in both modes (internal off switch `WASMTK_INFER=0`, for measuring). Design in the plan
  § "Step D's inference design". Per function, flow-insensitive intervals (threshold widening
  2^31 - 1 / 2^53 / unbounded, then narrowing), a guarded-loop refinement for counter updates, and
  parameter intervals from every call site of a function only ever called directly. A proven
  local is an i32: reads `f64.convert_i32_s` (exact, so no other semantics change), writes built
  in i32 ops where every intermediate fits; a proven parameter never assigned gets an i32 copy at
  entry (`$n__int`); a truncation / ToInt32 of a value that fits is built in i32 (indexes).
  Found on the way: the float `%` result lacked the dividend's sign (`-4 % 4` was 0, JavaScript
  -0; sw145's -0 part): `floatRemF64` wraps it in `f64.copysign`; the temporaries became
  depth-indexed (`$__clt_f64_rem<d>a`), because the sign read of `a` follows `b`.
  Test `4q_IntegerInference.ts` (counters at 2^31 by `<=` and `<`, down past -2^31, doubling,
  -0 by `%` / `* -1` / negation, a fraction, an accumulator whose product leaves i32, a zero
  modulus, a call site past 2^31, a fractional bound, a counter written in the body, a NaN bound,
  grid indexes, an Int8Array store, printing); every case vs Deno, with the pass on and off.
  Benchmarks (Deno ms, before inference → after; TS): b1 2204 → 1069 (797), b4 1136 → 734 (431),
  b5 578 → 294 (155); Bun b4 377 and b5 149, the TS's speed. b2, b3, b6, b7 unchanged.
- **Step E, the exact float `%` part, DONE 2026-12-11 (same branch).** Owner: "commit and
  proceed". sw145: every float `%` (and `%=`, both emitters) is exact. `floatRemF64`
  (console_log.ts) emits `(if (result f64) <both integral, |a| < 2^53, b finite> (then
  copysign(a - trunc(a / b) * b, a)) (else (call $__f64_fmod a b)))`, the sides through the
  depth temps as before; `$__f64_fmod` (`src/f64_fmod.ts`) is musl's bit-exact fmod in WAT (i64
  mantissa long division), added once by `addF64Fmod` after inference (both hook sites).
  `int_infer.ts`'s `remParts` reads the new `if` form, so an integer `%` still becomes
  `i32.rem_s`. Test `4r_FloatRemainderExact.ts`: a 27 x 27 matrix (-0, ±Infinity, NaN,
  subnormals, 1e17, 2^53 ± 1, 248.143, 5.38) and `%=`, vs Deno, switch on / off, inference on /
  off. Found writing it: sw225 (compiler-bugs.md, FIXED), a literal-led comparison side
  computed in i32. Full gate GREEN 2026-12-12 (wasi 525 / 525; golden 584: 8 changed, each only
  the new `%` form plus the 74-line `$__f64_fmod`, no status changed, re-recorded with the two
  new tests; cross 1410 on baseline, +2 tests, all three engines match); pncheck plain 443 / 459,
  `--n5` 459 / 476 (the same misses). Benchmarks, the committed step D vs now in one session
  (the machine ran slower that night, TS b1 921 ms): b1 n5 Deno 1234 → 1163 ms, b6 unchanged;
  +389 bytes (the helper). Raw in `cmem/local/stepD-2026-12-11/stepE-*.json`.
  Left in step E: BG1 (below); N3 waits on the owner.
- **Found 2026-12-10 (H48 measuring; step A's validation caught both, exit 1, no silent output):**
  the i32 intrinsic `__heapPtr()` stored into a `number` local (`local.set` f64 got i32), and used
  in f64 arithmetic (`(__heapPtr() - h0) / N`: `f64.sub` got an i32, a stray value at function
  end). FIXED 2026-12-11 (`52c2fd1d`). sw217 (a one-line `{ … }` block dropped): FIXED, refused.
  Re-review 5's `Float32Array` print: FIXED after `52c2fd1d` (above).
  Also (re-review 7, loud, in v3-era code too): a boxed f32 cell shared by two factory closures
  is refused (`float-to-int` on `let s: f32 = 1.5`); a factory arrow annotated `: f32` builds an
  invalid module (`f64.promote_f32` of an `i32.trunc_f32_s` around the `call_indirect`).
  From sw218's fix (2026-12-10, loud): an f32 / string capture written after a local closure is
  REFUSED (sw218's diagnostic) until a cell can hold it (an f32 cell, a string pointer cell); and
  a local closure capturing a string at all builds an invalid module (`undefined local $s_ptr`).
- **BG1 — a checked `bigint` (owner, 2026-12-10: throw a RangeError on overflow;
  design-decisions-9.md).** Found building the benchmarks: an LCG `x * 6364136223846793005n`
  printed `-142784n`, Deno `498750800n`. Work, in 4.0.0 (a Breaking Changes row): checked i64
  helpers for `+ - *`, unary `-`, `**` (`$__i64_pow` wraps today), `<<`, and `/` / `%` of
  `-2⁶³ / -1n` (a raw trap today), each throwing a RangeError like the i32 `$__i32_fit_*`
  helpers; both code paths (wasic, console_log's printer); the compound forms (`+=` …); a corpus
  program driving each operation one past each limit, against Deno. Then `BigInt.asIntN(64, x)`
  as the explicit wrap, and a README row. Benchmarks: `b7_bigint` measures the checks' cost.
  Order: after the baseline (so the "before" is today's code), inside the number model.

## 2026-11-20 — review round 7, the first under the final standard (owner: "review", then "push")

On branch `review/2026-11-20`. Five classes, one fresh reviewer each; the full record (every
finding, the owner's answers, each fix and its test) is the gitignored `cmem/review-issues.md`.
- **Owner at triage:** "Fix all, class by class"; P1 "Purge history (3rd time)"; L3's origin is
  battlelinegames/ArtOfWasm (its MIT text now beside the tests).
- **Fixed, each with a test:** basic B1–B8 (module-f64 unary minus and `!`, `**` into an i32 slot,
  library exceptions named, `>>>` unsigned in print / arithmetic / comparison / `%` / `%=`, radix
  literals in console.log, the release gate's version-only rule, no .wat beside `-o NUL`);
  hardening H1–H17 (same-file output, subprocess time limit and process-tree kill, nesting and
  source-size refusals, atomic writes through links, UTF-8 / UTF-16 refusal, unresolvable imports,
  truncated .wit / .js, CLI arity, `repeat` bounds, WASI fd checks, check-privacy linear time);
  licensing L1–L3 (dual licence everywhere, SPDX `OR` in check-licences); security S1–S2
  (launcher quoting, temp names); privacy P1–P3 (`-trimpath`, README § Privacy, history scan).
- **Re-reviews:** two rounds; every fix confirmed by runs; the new findings (RH1, RB1–RB3 and their
  follow-ups) fixed with tests and mutation-checked.
- **OPEN, blocked on binaryang (letter C48):** RH2: a long chain of dependent statements in one
  function is sunk by binaryang's simplify-locals into one tree as deep as the chain: N ≥ 1000 is
  refused (named), N = 20000 aborts V8 out of memory. `Review complete` waits on it.
- **Owner's call (not changed):** `const u: i32 = x >>> 0` stores -1 (the hash idiom relies on it).
- **Full gate:** GREEN, every suite (counts in `testing-2.md`); golden and cross-check re-recorded.
- **P1 purge:** DONE 2026-11-20 — 545 commits rewritten (4 blobs redacted), every ref pushed with leases
  (rulesets lifted by the owner for this action only, then reset); local refs rewritten the same way;
  `--history` clean on GitHub and here. Record + map: `archive/history-purge-2026-11-20.md`; letter C49.

## ⏸ PAUSED 2026-11-12 (end of day) — review round 6 FOUND, NOT FIXED (owner: pause)

Round 6's three reviewers ran on `6be27e5d` (local, unpushed; `origin/main` = `01450ca0`). Their
findings are NOT fixed; since 2026-11-20 they are in the gitignored `cmem/review-issues.md` (H37 (c)).
**Resume:** re-measure R6-L1 yourself, ask the owner which groups to fix (A–D) — H37 (d) / (e)
replace part of what they concern — fix with a test + mutant each, rehearse, commit. The reviewers'
temp folders were gone when checked on 2026-11-20 (H43).

## 2026-11-12 — workspace items for wasmtk (owner: same words as 2026-11-10)

- **H35 (one review process, every project) — DONE:** the three words ("review", "security
  review", "hardening review") in INDEX.md § Owner commands; wasmtk's slots in the new
  [review-process.md](review-process.md) (private data, the worst silent case = a valid module
  printing something JavaScript would not, reference results with dates, CI, five review classes,
  the seven security surfaces, the environment matrix, compiler-bugs.md as the findings ledger);
  `deno task release` refuses unless the version's release.md entry records BOTH reviews, each
  ended by an empty round (guard 0g; `scripts/check_release.ts` 7 cases, 3 mutants; rehearsed
  against a scratch bare origin, 3 cases). **OPEN, the first security review's first question:**
  the producer verbs' and the CLI's subprocess time limits are not measured (review-process.md
  § 2, surface 4). **No review has been RUN yet** — the next release needs both, to an empty round.
- **C45 CLOSED** (wasmtk's row): loader-js and loader-jvm make the page on the tag with no branch,
  re-derived on each `origin/main`.
- **C46** (S3D → workspace) is H35's source, not addressed to wasmtk. H6 (H6.5b), H10, H12 as
  before; H19, H27, H28, H30–H34, C30, C34, C43, C44 answered, waiting on their creators.
- **Pushed** `8d37015a` (CI run 43279478676 green, `checks` only). **Seen in the workspace the same
  day (`projects.md`), re-read here:** binaryang 3.0.3 / 3.0.4 released 2026-11-11 in the owner's
  order — the bot-made tag published to JSR with provenance, which answers wasmtk's U6 caveat
  (publish.yml / workflow.md updated); 3.0.3 and 3.0.4 are the same package as 3.0.2, so the next
  binaryang bump targets **3.0.4** with C43's list unchanged (workflow.md § Bumping). The workspace's
  card for wasmtk in `release-process.md` § 7 still shows the pre-convergence state (measured before
  `c15db785`) — the H33 answer has the per-slot status; the card is the workspace's to refresh.

## 2026-11-10 — workspace items for wasmtk (owner: "review workspace for items needing this project's attention and make the requested fixes")

Every open ledger row naming wasmtk, read; answers in each row's cell.
- **H30 (no `gh`, in CI too) — DONE.** `publish.yml:69` `gh release create` → `scripts/publish-workflow.ts
  release` (REST API, `GITHUB_TOKEN`); the "next diagnostic needs `gh`" notes in
  design-decisions.md re-worded. `gh` in tracked files outside comments and history: 0.
- **H32 (CI makes every new tag's page) — DONE with H30**, in its order: a `release` job after the
  upload, `contents: write` only, sparse checkout of the script; JSR 200 → tag peels to the commit
  → the page ON the tag, or done → read back; per-call time limits. `scripts/check_publish_workflow.ts`
  11 / 11 on a mock API, 4 mutants caught (no peel check → E; existing page not done → B; JSR
  not consulted → F; jsr-has reading a 500 as absent → K); read-only on the real API for `v3.0.0`
  (page there → 0 writes; wrong commit → refused before a write; absent tag → refused).
  Annotated-tag peel: mock only (wasmtk's tags are lightweight). **UNMEASURED on GitHub until the
  next tag** — its first page's `author.login` goes into the H32 row then.
- **C30, C34 (S3D, record-only) — read; both APPLIED:** the one job held `id-token: write` AND
  `contents: write`; now OIDC and repo-write are in different jobs, checkouts don't persist the
  token, every action is pinned to a commit hash (each read from its release tag with
  `git ls-remote`). A failure after `deno publish`'s upload skipped the page; now `release` and
  the provenance check run on `uploaded`. C34 (2)–(4) n/a (no npm, no version handed between
  jobs, no YAML-reading test).
- **The official release process (workspace `release-process.md`; ledger C44, letter H33) —
  ADOPTED in 🔒 the owner's order D1** ("the CI to check first, then push the tag, and then create
  the release page from the tag, then publish the package to the registry"; also "We should be
  releasing on version tag and creating a release page at that time"): the version tag IS the
  release, no `release/<tag>` branch. `deno task release` (`scripts/release.ts`, U4) pushes `main`
  only; publish.yml runs on every push to `main`: `checks` (U5, `is-release`, `--verify-release`)
  → `tag` (U6, CI's annotated tag) → `release` (U7, the page from the tag) → `jsr` (U8, last,
  `jsr-has` skip, Rekor fatal). Every action pinned to a commit hash. Record: **new
  `release.md` § "Release History"** (U11 / D3). Rehearsed: the jsr tree (37 files = a full
  clone's); `release.ts` + CI's `checks` decisions, 11 cases against a scratch bare origin; the
  CI steps 16 cases on a mock API, 6 mutants each caught by its own case. **Pushed 2026-11-10
  (`origin/main` `69499c1d`); the NON-release path MEASURED on GitHub:** run 42846020431 (event
  push) — `checks` green (is-release, type check, the dry run on the jsr tree), the release-candidate
  gate skipped, `tag` / `release` / `jsr` skipped, as for a version already tagged (3.0.0).
  UNMEASURED until wasmtk's first release in this order: its own tag → page → publish half. **The
  U6 question is answered elsewhere (2026-11-12):** binaryang released 3.0.3 / 3.0.4 in this order
  on 2026-11-11 — annotated tags by `github-actions[bot]`, JSR provenance 3814264552 / 3815373888
  (re-read by wasmtk), so a bot-made tag in the same run does publish to JSR. **Not converged, recorded:** U3 `bump` does not refuse a dirty
  tree itself (`release.ts` does, before anything is committed) and does not run the previous
  tag's tests (`check_prev_tests.ts`, ~25 min, stays a manual step 5 — a patch / minor needs it);
  U5 no tests in CI (wasmtk's gate is local; Deno-exit P7); U9 Bun and Deno come through their
  setup actions by version, no sha256 (as binaryang); U11 the per-release logs before 2026-11-10
  stay in roadmap.md § Release status, indexed from release.md, not moved; H6.5b consumer suites
  (🗓️ OWNER). Today's earlier steps (`9d4aa062`, `d36097c1`) built the superseded order — tag
  pushed locally, page after the publish; this replaces them.
- **OPEN, found 2026-11-10: the compatibility gate's own self-test is stale.**
  `bun scripts/check_compat_gate.ts` (run because `api-surface.ts` changed): 15 / 19, red A1, A2
  (a level "below the MAJOR floor" — but the floor against the real last tag `v3.0.0` is PATCH
  now), D1 (the 2026-09-30 reviews match no change since v3.0.0) and F4 (`--verify-tag v3.1.0` "below
  the floor" — a minor is allowed at a PATCH floor). The SAME four are red at `d36097c1`, before
  this change (measured in a scratch clone), so they are expectations written against v2.0.3
  that went stale when 3.0.0 shipped, not a regression. Re-anchor A1 / A2 / D1 / F4 on a scratch
  tag with a KNOWN surface (as C already does), then invert. Must be green before the next bump
  relies on it. **Seen while confirming (read-only, on each `origin/main`):** binaryang and 8
  loaders make the page on the tag with no branch; **loader-js (`scripts/github-release.ts:165`)
  and loader-jvm (`scripts/github-release.main.kts:143`, `:168`) still create `release/<tag>`**
  (jvm also targets the page at it) — reported in the ledger, theirs to change.
- **H31 (Bun notation = latest installed) — conforms:** the two pins are 1.4.4 = installed; dated
  measurement lines stay. Rule recorded in INDEX § tooling (rule 4).
- **C43 (binaryang 3.0.2) — recorded for the bump:** workflow.md § "Bumping the binaryang backend"
  carries their read of our tree and the checks; the bump itself is NOT done (a MAJOR with a full
  gate; owner's call when).
- **No new action from wasmtk:** H6 (H6.5b waits on the owner), H10 and H12 (work items, as
  answered 2026-10-26), H19 / H27 / H28 (wasmtk's parts verified by the workspace).

## 2026-10-26 — H11, H12 round 3, and the owner's number-type direction

Owner, 2026-10-26: "fix H11 and H12 then explain what the consumer suites are waiting on"; scope
chosen by the owner: H11 = the `wasm-bundle` switch, H12 = audit round 3 (not a gate waiver);
then, after round 3's size: "record + worst few", and "land" the switch.

- ✅ **H11: `wasmbundle` runs on binaryang's `bundle()`** (offload-inventory.md, 2026-10-26 note).
  Found measuring it and fixed: sw139 (shared heap at 0), sw140 (a negative CLI argument read as
  a flag), witgen accepting binaryang's `.wit` header, sw178–sw181 on the bundle path. Draft reply
  in `scripts/binaryang-report.md` (SENT 2026-10-26 via the workspace ledger, row C12, with the
  2026-10-23 pin report; one question: is `Module._inner` a
  stable contract). **Answered 2026-10-28, C12 CLOSED 2026-11-05:** yes — `Module._inner` and
  `bundle()` are public surface under binaryang's gate (MAJOR to change), wasmtk recorded as a known
  consumer; the address-0 hazard is in their `bundle.md` § Known gaps; the `delegate` fix below. Open from H11: wasic's relocatable output (exact relocation), offload #1 for
  the wasic MERGE path (sw178 / sw180 still there).
- ⏳ **H12: audit round 3 NOT converged** (compiler-bugs.md § "audit round 3"): 52 silent + ~105
  loud; fixed today sw141, sw142, sw149–sw152, sw160, sw174, sw179, sw181 (+ sw178 / sw180 for the
  bundle). **Open: silent 23 compiler + 20 tool**, then the loud groups ld115–ld118. Phase 1 of
  the modularization stays gated.
- ✅ **MEASURED 2026-10-26 (owner: "proceed with item 1 which should also address items 7 and
  8"; then "I agree" to scoping the Bun transition with it):**
  [number-model-and-runtime-plan.md](number-model-and-runtime-plan.md) — the P0 harness built
  (`scripts/migr/`), the typed baseline, the plain-number measurement, sw146 folded into sw145
  (item 7: no ruling needed), the refreshed Deno-exit order (item 8: P0 done; M2 / M4 reopened).
  **M2 / M4 DECIDED 2026-10-26** (the oracle rule; Bun stays the reference). **Waiting on the
  owner: decisions N1, N3, N4** (N2 decided 2026-10-26: integers by inference only — no legal
  integer hint exists in TypeScript's types).
- 🔒 **Owner's direction, 2026-10-26 (design-decisions.md, top of the number-model section):** no
  type hints, no wasMath; `number` = f64, `bigint` = i64, integers only where the compiler proves
  them (loop counters, indices). Decided in principle, NOT built. **Next, before more i32-typing
  fixes:** measure it (the corpus with every `number` f64 and integer inference for counters /
  indices only: size, speed, which silent rows vanish), then a plan for the owner (`./wasMath` is
  published: Rule 4 deprecation first; corpus and examples migrate).
- **H6.5b, the consumer suites — what they wait on** (asked 2026-10-26): (1) the OWNER's go-ahead,
  recorded since 2026-09-30 and in the workspace's owner-actions list: the step runs the ten
  loaders' fixture suites and LeptonPad against the unpublished wasmtk, in temp copies (never
  writing into those repos), on nine toolchains (Dart, .NET, Go, Rust, Python, JVM, V, Zig, C);
  (2) the fixtures themselves: they are stamped from a wasmtk commit (H7 / drift X8); loader-js
  re-stamps from the pushed post-purge `5ea819768c2` first, then the ports copy, so until that
  the suites test against old fixtures; (3) two loaders have NO suite to run (-v, -zig; H7);
  (4) the workspace rule (layout-and-packaging Rule 3) makes a red consumer suite a release
  BLOCKER for a patch or minor, so it will gate wasmtk's next 3.x release once it exists (3.0.0
  was a major and went out without it).
- **Environment: RESOLVED 2026-10-26** (ledger C9, closed): the owner added a wildcard
  `safe.directory` for the workspace folder to the system config. Verified here the same day: git
  runs with no override, and `go_bindgen` is 7 / 7 without `GOFLAGS=-buildvcs=false`. The overrides
  are no longer used.

## For the workspace review — 2026-10-26 (W6–W12; ledger row C10, answers in the ledger's cells; W6, W7, W12 done the same day)

**C26 (from binaryang, its second history rewrite) ANSWERED 2026-11-05:** `upstream/binaryang`
re-cloned (old clone clean, `main` only, no stash, no local-only commit; moved aside, verified,
then removed): HEAD `62b546e2a` = binaryang `origin/main`, one pack, `maintenance.strategy gc`; the
old HEAD `dad09b225` is absent from it and its new id `4fa777a5c` carries the same subject. The one
stale quoted id translated (`next-work.md`, `v1.15.0` `bc97aa573 (was ae9e871)`); a scan of all
244 tracked text files with an id-like string against binaryang's 398-pair old → new map found no
other. Pins name versions, so nothing else moved. binaryang closes the row.
**Found on the way, FIXED the same day (owner: "yes proceed with the fixes"): `deno task
upstream:link` had been broken since 2026-10-13** — binaryang dropped `deno.json` (B7; `jsr.json`
now) and moved the compat entry points to `src/compat/`, so `scripts/upstream-link.ts` refused
("not checked out", exit 1) on any clone. Now it resolves every `jsr:@jrmarcum/binaryang@…/<sub>`
import through the checkout's `jsr.json` exports: all FOUR specifiers map (bundle and validate
too, so an exploration build no longer mixes the checkout with JSR 2.2.0). **A second defect found
proving it:** a run through `deno.upstream.json` pruned the pinned binaryang entry + integrity hash
from the shared `deno.lock`; the generated config now sets `"lock": false` (re-run: `deno.lock`
untouched). Evidence: `legacy/try_delegate.wast` `validatorAcceptedInvalid` 1 on the pin, 0
through the upstream config (the checkout carries binaryang's `delegate` fix); refusals inverted
(no checkout → exit 1; an export renamed in the checkout's `jsr.json` → exit 1 naming it; restored,
clone clean). workflow.md § "Co-developing" records the guard and the check.

**C10 CLOSED 2026-11-05 by wasmtk** (the creator), after verifying the workspace's fold-in: H11
closed in the ledger, H22's wasmtk ✅ in `handoffs.md`, W10 / W11 in `open-work.md`, the
`projects.md` row at 3.0.0. W8–W11 below stay as written; their outcomes are the workspace's.

- **W6. H22: DONE 2026-10-26** (owner: "fix the not done items"). It had NOT been recorded (the
  2026-10-26 review's "H22 recorded: … wasmtk" and H25's "fully compliant" did not hold); now in
  INDEX.md § Policy "No secrets or personal information" — the path test, the not-public / fine
  lists, the email exception (wasmtk fills neither field), the scan, binaries scanned with `-a`,
  snapshots free of absolute paths.
- **W7. H24 + H27: DONE 2026-10-26; C8 still open.** The ★ block re-copied from the canonical
  file (best-practices.md, stamp `Copied from synapticforge1/cmem/best-practices.md on
  2026-10-26`); compared by TEXT: 1 difference before (5.2), 0 after, the inversion caught a
  one-word change. 6.1 kept VERBATIM with binaryang's pre-purge `b8fafaa3f` (rsxtk's precedent):
  when the workspace fixes the canonical 6.1 (C8), re-copy once more the same way.
- **W12. H18 REOPENED for wasmtk by a binary (found 2026-10-26 making W6's scan include binaries):**
  the committed fixture `tests/module/wasm_mod/fib-zig_mod.wasm` carried Zig DWARF with the
  owner's profile, scoop and AppData paths and the OLD project path; every earlier scan used `-I`
  (binaries skipped), as binaryang's own finding the same day. **Fixed at HEAD 2026-10-26:** its
  seven `.debug_*` custom sections removed byte-exactly (every other section unchanged; 6,225 →
  336 bytes; `mod_tests` 55 / 55); the 68 tracked binaries now scan clean with `-a`. **History
  PURGED and force-pushed 2026-10-26** (owner: "lets get the second history fixed"): every blob of
  every GitHub ref scanned (one leaking blob, older than the v1.2.x tags), 745 commits rewritten,
  148 refs force-pushed with leases, GitHub = the verified mirror; this checkout realigned and
  gc'd. **Every hash from v1.2.x to `main` changed again** — record and map in
  [history-purge-2026-10-26.md](archive/history-purge-2026-10-26.md); the H7 stamp is now `5ea819768c2`.
  🗓️ OWNER: JSR (its provenance for 3.0.0 and earlier names the pre-purge commits) — the owner is
  handling it (2026-10-26: "I will fix the jsr").
- **W8. Stale workspace cells (verified 2026-10-26):** H16 wasmtk done (gc strategy set, 1 pack);
  H17 / H19 force-push done 2026-10-23; H20 done (3.0.0 published from `synapticforge1` with
  provenance); H21 wasmtk's map is pushed (`history-purge-2026-10-23.md`); H7 / X8 stamp
  `5ea819768c2` is on `origin/main`.
- **W9. H11 and H12 status for the table:** H11 — `wasmbundle` switched (this session's commits);
  H12 — round 3 not converged, Phase 1 gated.
- **W10. The owner's number-type direction (2026-10-26)** touches the workspace's I11 / H12 bar
  for `ts2wasm` (wasic's subset changes) and any loader fixture built from typed wasic sources.
- **W11. A cross-repo method note:** golden snapshots must not freeze a checkout's absolute path
  (wasmtk's did; the workspace move made 9 entries "diverge"); worth a line in best-practices if
  another repo keeps snapshots of error text.

