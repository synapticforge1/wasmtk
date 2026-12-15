# Next-work — the number model (steps A–E, BG1)

Last verified: 2026-12-14. Moved out of [next-work.md](next-work.md) on 2026-12-14 (the file passed
25 KB; split by subject). The number model's open items and the dated record of each step, with
commits and counts. The plan, scope and decisions: [number-model-and-runtime-plan.md](number-model-and-runtime-plan.md).

## 2026-11-20 — the number model, steps A and B (owner: "N1: yes, build"; PAUSED end of day)

On branch `feat/number-model-2026-11-20`, ALL UNCOMMITTED (no "commit" given). Plan, scope and
decisions: `number-model-and-runtime-plan.md`. Owner decisions 2026-11-20: N1 build (4.0.0), N4
wasMath deprecated when the conversion completes, N5 aliases read as `number`, N6 exports `f64`;
N3 researched; owner 2026-12-14: option (a), the reserved NaN (number-model-n3.md).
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
  Left in step E then: BG1 (DONE 2026-12-14, below); N3 waits on the owner.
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
- **BG1 — a checked `bigint`, DONE 2026-12-14 (same branch, committed, owner: "commit").** Owner: "proceed with
  BG1"; the decision and the choices made: design-decisions-9.md. `+ - * / % **`, unary `-`,
  `<<` / `>>`, the compound forms and `++` / `--` throw a RangeError out of the i64 range (and on
  `/ 0n`, `% 0n`, a negative exponent, with V8's messages); helpers `$__big_*` beside the i32 ones
  (`BIG_HELPERS`, `bigBinary` / `bigUnary` / `numStep`); console_log reaches them through
  `setBigCheckedOp` (its own operands, wasic's helper). `BigInt.asIntN(bits, e)` /
  `asUintN(bits < 64, e)` with a literal `bits` (`emitBigWrapped`: ring operations wrap, the rest
  stays exact). Literal operands: no check for a divisor other than 0n / -1n, `$__big_mulk`'s two
  compares for a product. Fixed on the way (loud before): `x <<= n` / `>>=` of a bigint built an
  invalid module (i32 ops), and so did a comparison with a `-x` or `BigInt.asIntN` side; a
  closure-captured f32 `++` was `i32.add` of an f32 (one `numStep` for every step site now). Test
  `4s_BigIntChecked.ts` (120 lines vs Deno, Deno's side through a `fit` guard); 4 / 4 mutants
  killed. b7_bigint (median of 7, same session): Deno 260 → 257 ms, Bun 238 → 231, 573 → 1203
  bytes; before the literal paths it was 370 ms. Full gate GREEN 2026-12-14: wasi 526 / 526,
  golden 585 re-recorded (8 changed, each only the checked calls, the new helpers, the old
  `$__i64_pow` / shift helpers gone and string addresses moved; +1 new), wast 64,506 / 0 / 22,
  cross-check 1419 (+3, 4s: wasmtime and wasmer match, wazero rejects, as every module with a
  tag), every other suite at its count; pncheck plain 444 / 460, `--n5` 460 / 477 (+1 each, the
  same misses). Found: sw226 (compiler-bugs.md, OPEN, pre-existing).
  Left in step E then: N3, option (a) decided 2026-12-14 (number-model-n3.md).
- **N3 BUILT 2026-12-14 on `feat/number-model-n3-2026-12-14` (`fc3c0411`, merged `fbb185cf`).** Owner:
  "commit, then merge to main then proceed". What was built, the as-built choice and what is not
  built (arrays holding `undefined`): number-model-n3.md. Found: sw227, sw228 (compiler-bugs.md,
  FIXED). Counts: testing-2.md.
- **N3 arrays BUILT 2026-12-14 on `feat/number-model-n3b-2026-12-14` (`de6fd931`, merged `6cdcb895`).** Owner:
  "proceed". `(number | undefined)[]`, `new Array(n)` (`.fill(v)`), the barrier at the sink
  (`$__f64_untag`), for-of; holes print `undefined` (documented): number-model-n3.md. Found:
  sw229, sw230 (FIXED), sw231 (OPEN, `.map` on a literal). Counts: testing-2.md.
  Left in N3: an exported `number | undefined` RESULT as `option<f64>`; then step F (4.0.0).
- **N3's option result BUILT 2026-12-14 on `feat/number-model-n3c-2026-12-14` (`08938ef0`, merged `9b14f67e`).**
  Owner: "commit, then merge to main then proceed". An exported nullable-number result returns
  a 16-byte area (discriminant byte, f64 at 8) + `cabi_post_`; bindgen reads it (its WIT parser
  dropped generic results silently; fixed). A README Breaking Changes row. number-model-n3.md
  § "Option result"; counts: testing-2.md. N3 is complete; next: step F (4.0.0).
- **Step F BUILT 2026-12-15 on `feat/number-model-f-2026-12-15` (`04d6a50e`, owner: "commit").** Owner:
  "continue"; asked, chose "Internal typed build" (design-decisions-9.md). N5 is the default
  (`numberModelOn()`: off only for `WASMTK_NUMBER_MODEL=0`). Moved with it: typed_decl (21
  retired refusals now ACCEPTED, each = Deno), tool_rows (2 rows to JS results), 30_ x2 and 5h_
  rewritten and renamed, 44 `@typed-runtime` pipelines (wasi_tests and golden build them typed),
  golden 587 re-recorded (321 changed, none flipped success; an i32 export is f64, N6), the
  cross-check baseline (renames). Fixed: sw232, sw233, wasMath f32 calls, 2-D `number[][]`
  printing (compiler-bugs.md). README: a 4.0.0 Breaking Changes row, the WIT types row; wasMath
  `@deprecated` (N4). Letter C69 drafted in workspace (the loaders, act at 4.0.0). pncheck plain
  450 / 462, `--n5` 466 / 479 (only deliberate refusals and sw222). Found, separate: the embedded
  caps bytes are stale since 2026-10-21 (all six libraries rebuild larger, same WIT; owner: a
  separate item). Also: `bun scripts/gate.ts`, run times (run-times.md); scripts/ formatted and
  lint-clean (phase0 repros and the stamped check-cmem.ts excluded). Left: 4.0.0 (the owner's).
