# number-model-and-runtime-plan.md — plain TypeScript numbers + the Bun transition (2026-10-26)

**Status: MEASURED, nothing built.** The owner's direction of 2026-10-26 (design-decisions.md, top of
the number-model section): no type hints, no wasMath — `number` is f64 in wasm, `bigint` is i64,
loop counters and indices are integers in wasm. And the owner, the same day: scope the Bun
transition with it ("I agree"), so the corpus and the harnesses change ONCE. This file holds the
measurement, what a build needs, the refreshed Deno-exit order, and the decisions that are the
owner's. Every number has a date; re-measure before acting on one.

## The harness (Deno-exit P0, built 2026-10-26)

`scripts/migr/` (TypeScript on Bun, `node:` builtins):

- **`wasi_host.ts`** — ONE WASI preview-1 host that runs a compiled module the same way under
  Deno, Bun and Node (erasable TypeScript only, so Node strips it). Refuses non-WASI imports.
- **`corpus_matrix.ts`** — for every program of a corpus (a COPY in a temp dir, the repo's layout
  kept so `../../../src/…` imports resolve): the TypeScript reference on Deno, Bun and Node 24,
  `wasic` through the repo's `main.ts`, the module through the host on all three; outputs, exit
  codes, sizes, times, stderr. `--mode number` rewrites the copy to plain numbers (every
  `i32`/`u32`/`f32`/`f64` type → `number`, `i64`/`u64` → `bigint`, the aliases and type-only
  wasMath imports dropped; a program that CALLS wasMath is skipped). `--summary a.json b.json`
  compares two runs program by program. Classes it separates: `@allow-output-diff` files and
  modules that need host imports (the host refuses them; the wasi suite supplies them).
- **`survey.ts`** — `Deno.*` / `Bun.*` / `Deno.test` / `jsr:`-`npm:` / `enum`-`namespace` per area,
  `upstream/` excluded.

## The P0 baseline (typed corpus as it is, 2026-10-26)

Deno 2.9.8, Bun 1.4.4, Node 24.21.0 (fnm), binaryang 2.2.0, wasmtk `main` after the second purge.

- 509 programs; 49 pipelines (tool steps, not single programs); **460 measured, 449 compile**
  (the 11 others are the corpus's deliberate refusals); **437 match Deno**, and the 12 others are
  all explained: 8 need host imports (harness), 2 are rule 4 by design (`30_I32Overflow*`: a
  checked store throws where JavaScript gives 4294967296), 2 are `@allow-output-diff` (wasic's
  zero-sentinel destructuring defaults).
- **The module runs the same on Deno, Bun and Node 24: 449 / 449.**
- **The TypeScript reference:** Bun matches Deno on 448 / 460, Node 24 on 435 / 460 (Node strips
  types only: `enum` / `namespace` fail before running, as on 2026-10-13).
- **Survey:** shipped code calls `Deno.*` in 5 files for real (`main.ts`, `rt.ts`, `jstyper.ts`,
  `wast.ts`, and new since 2026-10-13 `outpath.ts`, `Deno.build.os`); the other two hits are the
  Deno binding bindgen GENERATES and a comment. `rt.ts` still has 6 `Bun.*` lines (the guide's rule
  is `node:` builtins). Test harnesses: 295 `Deno.*` lines in 31 files, `Deno.test` in 2.

## The number-type measurement (the corpus rewritten to plain numbers, TODAY's compiler)

- 509 programs; 66 skipped (pipelines + the 18 that CALL wasMath); **443 measured, 413 compile, 371
  match Deno**; the module still runs identically on Deno, Bun and Node (413 / 413).
- **Right only as plain numbers: 2** — the rule-4 programs, now JavaScript's answer.
  **Right only as typed: 51.** Size, where both compiled: **+16 %** (corpus); +15 % / +61 % / +33 %
  on round 3's console / codegen / fall-through repros.
- **Speed: not measurable on this corpus** — 369 comparable programs, total ×0.997, median 95 ms
  either way; NO program runs long enough (none over 250 ms) for compute to show over process
  start. A benchmark set is needed before integer inference can be judged (below).
- **What the 51 are** (the compiler's f64 path is far less exercised than its i32 path):
  - **27 INVALID MODULES reported as a successful compile** (i32 / f64 mismatches in `call`,
    `local.set`, `i32.eq`, `if`, `f64.convert_i32_s`…; found only when the runtime compiles the
    module). A finding for TODAY too: wasic never validates its output.
  - **4 silent-wrong**: an array of plain numbers in a struct read at the wrong element width
    (`[95, 88, 72]` → `1.86e-312, 3.56e-322, 0`; a struct field typed `number` is i32,
    wasic.ts:~4979, while an array of `number` is f64), a value read wrong through a class
    (`42` → `2.08e-322`), a 2-D alias, the object writer's column layout.
  - **30 refused or failed compiles**: the D3 / float-string-index rules firing on values that are
    now f64 (~10; these rules retire with the hints), 6 IR errors on the f64 path ("local … cannot
    be resolved"), ND-array printing, and the corpus's deliberate refusals (fail in both modes).
- **Round 3's repros, typed vs plain numbers:** plain numbers alone fix sw160 (f235, f236, f245),
  sw162 (k02), sw163 (k03), the `% 0` trap (c93), and four loud invalid-module rows (k20, k23, c61,
  c62); nothing gets worse.
- **sw146 (item 7 of the 2026-10-26 open list) needs no ruling:** as plain numbers `k08` / `c94`
  still print `0` for `-0` — because wasic's FLOAT `%` (`x - trunc(x/y)*y`) loses it, which is
  sw145. Make float `%` exact (fmod: the dividend's sign, `-0` kept, `x % ±Infinity` = x) and both
  close.

## Scope of the behaviour change (owner, 2026-11-20: "scope the number model behavior change")

**Re-measured 2026-11-20** (binaryang 4.1.1, after review round 7; `corpus_matrix.ts`, both modes):
typed 464 measured, 453 compile, 441 match Deno · plain numbers 447 measured (the 18 wasMath
callers skipped), 417 compile, **375 match** · module identical on Deno / Bun / Node 417 / 417 ·
size +16.3 % · run time not comparable (no compute-bound program). Right only as plain numbers: 2
(the rule-4 overflow programs). **Right only typed: 51 = 27 invalid modules reported as success ·
19 refused or failed compiles (the hint-only rules: float index, float-to-int; 3 IR "undefined
local" errors; 2-D array printing) · 3 silent-wrong (`12_InterfaceTypes`, `6d_Array2DAliases`,
`7j_ConsoleObjectWriter`) · 2 runtime failures (`13_SecureMatrixManagerIntegration`;
`28_TemplateHoles`: a signature mismatch).** The same picture as 2026-10-26: the work list below
stands; nothing found since has made it larger.

**What a user sees change** (all of it at once, in one major release, 4.0.0):

1. **The program:** `number`, `bigint`, `string` (and the rest of TypeScript) only. `type i32 =
   number` and the other aliases stay legal TypeScript, so wasmtk reads them as what they are,
   `number` — existing programs still compile (proposed, decision N5).
2. **The result is JavaScript's, always:** no RangeError when `+ - * **` leave the i32 range
   (sw119 retires), `/` gives a fraction (the integer-division refusal retires), `>>>` is unsigned
   everywhere, float `%` exact (sw145 / sw146). The 2 rule-4 corpus programs flip to JavaScript's
   output. The question "`const u: i32 = x >>> 0` stores -1" is gone with it.
3. **Refusals that retire:** float string index, float-to-int (D3), integer `/`, the i32 range
   checks on literals. Anything still refused is refused because wasm cannot do it, not because of
   a declared type.
4. **A library's interface changes (the ABI):** today `a: i32` exports `s32` in the `.wit` and the
   core signature; under the model every exported `number` is `f64` (a caller's argument cannot be
   proven integral), `bigint` stays `s64`. Every `modc` library built with hints changes its
   signature; `bindgen` output, the WIT files, the merge / bundle pipelines and the loaders'
   fixtures (built by wasmtk) move with it. The loaders need a letter and a fixtures re-stamp.
5. **Size and speed:** +16 % module size until integer inference recovers it; speed unknown until a
   benchmark set exists (work item 8, BEFORE inference is judged).
6. **`./wasMath` (a published export):** marked `@deprecated` in 4.0.0, when the conversion is
   complete, removed in a later major (decision N4); 18 corpus programs call it and are rewritten.
7. **`undefined` in a number** (optional parameters, destructuring defaults): today a 0 sentinel;
   the model must say (decision N3).

**What does NOT change:** strings, arrays, classes, closures, async, exceptions, the CLI commands,
the WASI host, the Go / Zig / Rust producers, `bigint` as i64, compiled `Math` (correctly rounded,
wasmtk's mathlib).

**Order, with the measured size of each step:**

- **A. wasic validates its output** (item 2): independent, worth it today — 27 of the 51 are
  invalid modules a validator turns into named compile errors; review round 7's B3 / RB2 were the
  same class. Ships in 3.x.
- **Before B resumes (owner, 2026-12-10):** a fresh baseline (`corpus_matrix.ts`, `pncheck.ts`) and
  item 8's benchmark set, measured on the typed layout (moved up from D; design-decisions-9.md).
  **Measured 2026-12-10 on `bc1e0c9e`** (a clean worktree; Deno 2.9.9, Bun 1.4.5; results in
  `cmem/local/baseline-2026-12-10/`, gitignored): typed 514 programs, 465 measured, **454 compile,
  442 match Deno** · plain numbers 448 measured, **410 compile, 397 match** · `pncheck` **404 / 448**
  · module identical on Deno / Bun / Node 454 / 454 and 410 / 410 · size number / typed **1.167**.
  Right only as plain numbers: 2 (the rule-4 overflow programs). Right only typed: **30** (was 51 on
  2026-11-20): 4 hint-only refusals of float string index, 5 float-to-int, 2 2-D printing,
  1 struct-literal layout, 5 IR "undefined local", 10 invalid modules, 3 output differs
  (`28_TemplateHoles`, `6d_Array2DAliases`, `7j_ConsoleObjectWriter`). Step B's work list = these.
  **Benchmarks, 2026-12-11 on `bc1e0c9e`** (`bun scripts/migr/bench.ts`, median of 5, alone after a
  reboot; `bench.json` / `bench-summary.txt` there; start-up floor Deno 86 ms, Bun 44 ms). Every
  compiled module prints Deno's checksum. ms on Deno (Bun), TS / typed wasm / plain-number wasm;
  bytes typed / number:
  - b1 int loop: 828 (807) / 2409 (1896) / 3526 (3483); 966 / 2683
  - b2 recursion: 265 (183) / 514 (426) / 255 (186); 1115 / 2557
  - b3 float kernel: 274 (259) / 469 (276) / 480 (271); 1308 / 2785
  - b4 array sieve: 408 (352) / 2386 (1512) / refused; 1455 / —
  - b5 matrix: 163 (129) / 939 (706) / refused; 3320 / —
  - b6 string build: 75 (71) / 2047 (1244) / 4658 (4752); 2939 / 2793
  - b7 bigint: 282 (1273) / 241 (222) / 241 (228); 584 / 584
  Readings: wasm is SLOWER than the TS on every program but the bigint one (JS JITs the loops;
  wasic's checked i32 arithmetic and the string builder cost most: b1 ×2.9, b6 ×27); typed
  recursion is 2× plain (b2; not profiled, likely the checked i32 add per step); the plain modules are 2–2.8× larger.
  b4 / b5 plain are the hint-only `float-to-int` refusal of a typed-array length (`new
  Uint8Array(n + 1)`, `n: number`), retired by step C. The targets for step D's inference: b1, b2,
  b4, b6.
- **B. `number` is f64 on every path** (item 1): the 27 invalid modules, the 3 IR errors, the 3
  silent-wrong, the 2 runtime failures — 35 programs, each a corpus test already.
  **DONE 2026-12-11** (merged to `main`, `ac03c832`).
- **C. Retire the hint-only rules** (item 3) and read the aliases as `number` (N5): the 19 refusals
  minus the 2-D printing gap (a feature, kept).
  **Staging decided 2026-12-11 (owner, asked: "Internal switch"):** N5 and D3's retirement are built
  behind an INTERNAL compiler switch, off by default (no CLI flag, no user hint), so the gate stays
  green; `pncheck` and step D's benchmarks run with it on; step F flips the default and moves the
  corpus and the harnesses at once, as planned. (Not chosen: N5 on now, which pulls F's harness
  move into C with the gate red until then; inference before N5.)
  **DONE 2026-12-11** (`0b85ed27`, on `feat/number-model-c-2026-12-11`): part 1 on by default,
  N5 behind the switch; pncheck plain 438 / 454, `--n5` 454 / 471; sw222 refused (owner's option
  (c)), which lets 9b's f64 inline fields stay on by default. Details: next-work.md § "Step C".
- **D. Benchmarks** (item 8), then **integer inference** (item 4), each rule with an out-of-range
  test; size and time measured against C.
  **Step D's inference design (2026-12-11, before code):** per function (and `_start`), under the
  number model: a `number` local is held as an i32 only where an interval analysis PROVES every
  value it can hold is an integer in [-2^31, 2^31 - 1] and never -0 (JavaScript's `0 * -5` and
  `-5 % 5` are -0, and console.log prints `-0`); otherwise f64, exactly as today.
  - Intervals over a small integer expression grammar: integer literals, proven locals, parens,
    unary `-`, `+ - *` (interval arithmetic; a `*` or unary `-` that can give 0 from a
    negative operand may be -0: not proven), `%` by a positive integer constant (dividend
    proven ≥ 0: result in [0, c - 1]; otherwise may be -0), `x | 0` / `x & m` (i32 by
    definition), `.length`, a typed-array element of an integer type. Anything else (`/`,
    `Math.*`, a call, a field) is NOT integer: the local stays f64.
  - Assignments iterate to a fixpoint with widening (a bound that keeps growing goes to ±∞, then
    a `%` clamp narrows it); a local is proven when its interval is finite and inside i32.
  - A counting loop `for (let i = a; i < n; i++)` (also `<=`, `+= k`, and `i` written
    nowhere else) bounds `i` by `n`'s interval. `n` a parameter: the join of the arguments
    at every call site of a function that is not exported and not used as a value (b1's
    `run(5000000)`); else not proven (loop versioning, a guarded i32 copy, is a later rule).
  - Emission: a proven local is an i32 local; its assignments emit pure i32 ops (proof means no
    overflow, so no `$__i32_fit` check); every other use reads it as an integer `number`
    (converted where an f64 is wanted; printed by the integer printer; an index as is).
  - Tests: each rule with a program that drives the value OUT of range (or to -0, or to a
    fraction) and must print Deno's output, so a wrong proof is a failing test, never a silent
    one. Measured on b1, b4, b6 with `bench.ts --n5`.
- **E. `undefined` (item 5), exact float `%` (item 6), and a checked `bigint`** (BG1, owner
  2026-12-10: a RangeError on i64 overflow, never a silent wrap; next-work.md).
- **F. The corpus and the harnesses move once** (item 9, with the Bun transition's P6); README,
  the WIT / bindgen docs, the loaders' letter; 4.0.0.

**Decided 2026-11-20:** N1 (build), N4, N5, N6 — see § "Decisions for the owner". **Open:** N3, by
research and tests first (step E needs it; A–D do not).

## N3: `undefined` in a number (research and tests, 2026-11-20; owner: "research and test then suggest")

**Tested** (hand-written modules, no optimizer; V8 via Deno, JavaScriptCore via Bun, wasmtime,
wasmer; tag = `-nan:0x800000000dead`, sign bit set):
- **Arithmetic keeps a NaN's bits on all three engines tested:** `tag + 1`, `1 + tag`, `* 2`, `/ 3`,
  `sqrt`, `floor`, `trunc` return the tag unchanged (wasmtime also through `min`; V8 and wasmer
  give the canonical NaN there: engines differ). So a reserved NaN ALONE is wrong: `undefined + 1`
  would still test as `undefined` (JavaScript: `NaN`). `neg` / `abs` flip the sign bit, so a tag
  with the sign set never survives them; `promote(demote(tag))` and `canonical NaN + tag` drop it.
- **TypeScript strict refuses arithmetic on `number | undefined`** (`x?: number; x + 1` → TS18048);
  narrowed code and `x ?? 0` are accepted. Well-typed programs therefore never do arithmetic on
  the tag; `x!` and loose code can.
- **Inside a module the tag survives every copy:** locals, globals, `f64.store` / `f64.load`.
- **Across the host boundary it does NOT:** into JavaScript and back, Bun (JavaScriptCore) always
  canonicalizes it; V8 keeps it through a call, an array and a `Float64Array` but not an object
  field. A host cannot be trusted to carry it.

**Options:** (a) a reserved NaN with a READ BARRIER; (b) a side flag (an i32 beside every
optional local, parameter and field; today's nullable fields work this way); (c) refuse `undefined`
for numbers (breaks optional parameters, common TypeScript).

**Suggested application: (a) inside the module, an explicit option at the boundary.**
- A slot whose declared type includes `undefined` (`x?: number`, `number | undefined`, an optional
  field, a defaulted destructuring target, an array element that can be a hole) holds `undefined`
  as the tag. Still 8 bytes, no extra local, parameter or flag word.
- `=== undefined`, `== null`, `??`, `?.`, `typeof`, printing and `String()` test the bits (one
  `i64.eq` on `i64.reinterpret_f64`).
- **The read barrier:** wherever such a variable is READ INTO ARITHMETIC (or a comparison other
  than the tests above), the read is `select(canonicalNaN, x, isTag(x))` — one compare and select,
  only on optional-typed reads, never on plain `number`s. So `undefined + 1` is `NaN`, as in
  JavaScript, whatever the engine does with payloads, and no narrowing analysis is needed.
- **The boundary:** an exported `number | undefined` (parameter or result) is WIT `option<f64>`
  (the component model's canonical ABI: a discriminant plus the f64, i.e. a flag at the boundary
  only); bindgen and the loaders translate `undefined` ↔ the option. The tag never crosses raw.
- Why not (b): equally correct, but every optional slot carries a second value through locals,
  calls, fields and arrays (more code in every path the review rounds keep finding bugs in);
  (a) keeps one value and confines the extra work to one barrier and one boundary rule.
- **Tests to ship with it** (each against Deno): `undefined + 1` prints `NaN`; `x ?? 0`; an omitted
  optional parameter; an optional field read and written; `[1, undefined]` and `new Array(3)`;
  `NaN === undefined` false, `undefined == null` true, `typeof`; a value through `x!`; an export
  taking and returning `number | undefined` from Deno, Bun and Node; the engine cross-check.

## What the build needs (a work list, not yet ordered)

1. **`number` is f64 on every path** — the 27 invalid modules and 6 IR errors above are the list;
   the struct field `number` → i32 inconsistency goes (a field is f64 like everything else).
2. **wasic validates its output** before reporting success (binaryang's `wasmValidate` under the
   module's features): an invalid module becomes a compile error naming the function, never a
   "✅" and a crash at load. Worth doing FIRST, on today's compiler.
3. **Retire, with the hints:** D3 (float stored into an integer), the float-string-index rule,
   integer `/` refused, rule 4 / sw119's `$__i32_fit_*` (an f64 `+ - *` IS JavaScript's), the
   `i32`/`f32`/`u32` aliases in programs. **`./wasMath` is PUBLISHED**: a release that marks it
   `@deprecated` first (Rule 4), removal in the major after.
4. **Integer inference** (the size / speed recovery): a counting-`for` counter, an index, a
   `.length`, a `| 0` / `>>> 0` / `& m` result, `Math.floor` / `trunc` into an index — i32 where
   PROVEN (integral and in range), f64 otherwise. Never visible in a program's output: a wrong
   proof is a silent-wrong bug, so each rule needs a test that drives the value out of range.
   **No hints of any kind (N2, decided 2026-10-26):** comment types (JSDoc, read by TypeScript's
   `checkJs`) are TypeScript's types, which have no integer — so inference is the only route.
5. **`undefined` for numbers** (sw144: optional parameters and fields; the corpus's two
   `@allow-output-diff` destructuring files): the new model must say how an f64 slot holds
   `undefined` (decision N3) — today a 0 sentinel.
6. **Exact float `%`** (sw145, absorbs sw146).
7. **`Math` stays correctly rounded in wasm** ("CR, in both" — compiled `Math` uses wasmtk's
   mathlib); without wasMath, the TypeScript side of a comparison is the ENGINE's `Math`, which
   JavaScriptCore (Bun) and V8 round differently by 1 ulp on some inputs (measured 2026-10-13: 2
   programs). That is decision M2/M4 reopened (below).
8. **A benchmark set**: a handful of compute-bound programs (numeric loops, array kernels, string
   building, recursion) run long enough to time, typed vs plain, before and after integer
   inference.
9. **The corpus migrates once**: `type i32 = number` and the wasMath type imports go
   (`corpus_matrix.ts`'s rewrite is the start of the migration script), the 18 wasMath-calling
   programs are rewritten or retired, together with P6's harness port.

## The Bun transition, refreshed (deno-exit-plan.md is the full plan; what changed)

- **P0: DONE 2026-10-26** (the harness above; the baseline above).
- **The precondition is met:** universal-wasm-loader-js is at 1.1.1 on JSR and npm with
  provenance, runs on Bun / Node / Deno, bundles for the browser, no `@std` (its
  `cmem/open-work.md`, read 2026-10-26; a real headless-browser RUN is still unmeasured there, as
  in binaryang). P2 / P6 no longer wait on it; whether bindgen's per-runtime loader code (the
  `--runtime` switch) delegates to it is a P2 design question.
- **Linting is Biome** (owner, 2026-10-13, recorded in the loader's `open-work.md`: "We are making
  the same switch for those projects also"); the loader's `linting.md` holds the verified rule map
  and the `"preset": "none"` trap. P4 = dprint matched to `deno fmt` + Biome.
- **The web (M1, M6, decided 2026-10-13) is IN scope, for the library**: wasic's core and
  binaryang are pure TypeScript (the seam gate proves the core has no host access), so compiling
  in a page through bytes-in / bytes-out APIs is realistic; the CLI, file reading / writing and the
  Go / Zig / Rust producers are not web features. Proof needed: one real headless-browser run.
- **REOPENED by the number direction: M2 and M4 — DECIDED the same day** (§ "Parity on the wasm
  side": Bun stays the reference; transcendental `Math` is judged by a correctly rounded oracle).
  What was open: M4 said corpus lines that compare a
  transcendental `Math` value move to wasMath; with wasMath gone that answer is gone. M2 (Bun is
  the TypeScript reference) leaned on M4. Options: (a) the reference runs on V8 (Node 24), Bun
  and Deno legs compare too; (b) Bun stays the reference and `Math` lines compare within 1 ulp;
  (c) those lines leave the corpus (the `Math` exactness stays tested by `wasmath`-style batteries
  against a correctly rounded oracle, not against an engine).
- **SUPERSEDED 2026-12-10 (owner): the number model B–F comes FIRST, then P1–P4, then P6 on its own**
  (deno-exit-plan-2.md § "Ordering"). Was: **Order (proposed):** P0 ✅ → the owner's decisions below → **wasic validates its output** (work
  item 2; independent, valuable today) → **P1** (the manifest to `jsr.json`; small, independent)
  → **the number build** (items 1, 3–7, with item 8's benchmarks first) **together with P6** (the
  corpus and the harnesses move once) → P2 (product on `node:` builtins, the web) → P3, P4, P7, P8.
  P5 (scripts) is done. Deno's runtime support ends ~2027-10; no date pressure inside that.

## Decisions for the owner

**Owner, 2026-11-20:** "I agree with the major version numbering. N1: yes, build. N3: research and
test then suggest application. N4: the wasMath is deprecated when the number conversion is
completed. N5: yes. N6: yes."

- ~~**N1.**~~ **DECIDED 2026-11-20: build it**, in the order A–F above; it ships as 4.0.0.
- ~~**N2.**~~ **DECIDED 2026-10-26 (owner): integers by INFERENCE ONLY.** Owner: "the only legal
  comment hint for javascript is the same for typescript 'number', so integer hints won't be
  legal" — TypeScript's type system (which JSDoc types use) has no integer type, so no legal hint
  can say "integer". (A custom JSDoc tag would be ignored by TypeScript rather than refused, but it
  is not a type, not standard, and brings the hints back.) So integer inference (work item 4) is
  the whole of the size / speed recovery: the benchmark set (item 8) comes first, and every
  inference rule ships with a test that drives the value out of range.
- **N3.** `undefined` in a number slot: how it is represented (a NaN payload, a side flag as the
  nullable fields have today, or refused for parameters). **Owner, 2026-11-20: research and test,
  then suggest** — the research is § "N3: `undefined` in a number" below.
- ~~**N4.**~~ **DECIDED 2026-11-20: wasMath is marked deprecated when the number conversion is
  completed** (in 4.0.0, the release that ships the model; not before). Its removal is a later
  major. So item 3's "a release that marks it `@deprecated` first" is 4.0.0 itself.
- ~~**N5.**~~ **DECIDED 2026-11-20: the aliases (`type i32 = number`, …) are read as `number`**:
  programs keep compiling, with JavaScript's results.
- ~~**N6.**~~ **DECIDED 2026-11-20: a library's exported `number` is always `f64`** (`bigint`
  stays `s64`); the loaders get a letter with the 4.0.0 fixtures.
- **AssemblyScript compatibility: DROPPED (owner, 2026-12-11: "Drop the idea. Sounds like it would
  be counter productive.").** Asked: keep the hints and wasMath so valid AssemblyScript compiles.
  It would need a second dialect with AssemblyScript's results (i32 wraps, integer `/` truncates,
  bare `i32` / `u8` without an alias, `load<T>` / `unchecked` / `changetype`, its own std lib), not
  the hints kept; wasMath is wasmtk's own. N2, N4, N5 stand.
- ~~**M2 / M4 (reopened)**~~ **DECIDED 2026-10-26 (owner: "i agree")** — option (c), with Bun
  KEPT as the reference: see § "Parity on the wasm side" below.

## Parity on the wasm side (owner, 2026-10-26: decided)

Asked: "so bun has the most correct math?" — no: on the 2 programs measured 2026-10-13 V8 was the
correctly rounded one and JavaScriptCore was 1 ulp off; NEITHER engine promises correct rounding
(ECMAScript lets `Math.sin` / `tan` / `exp` / `log` / `pow` … be implementation-approximated);
wasmtk's compiled `Math` (its mathlib, "CR, in both") is the correctly rounded one. Then: "how do we
make sure we have parity on the wasm side?" — the rule, agreed:

- **The wasm side is deterministic by construction:** wasm `f64` arithmetic, `sqrt`, `floor`,
  conversions are IEEE 754 (bit-identical on every engine but a NaN's payload), and compiled `Math`
  runs wasmtk's mathlib INSIDE the module, never the engine's. Gated by the harness (the same
  module identical on Deno / Bun / Node: 449 / 449, 2026-10-26) and the engine cross-check
  (wasmtime, wasmer, wazero).
- **The reference per kind of value:**
  - arithmetic, comparisons, `%`, conversions, number printing and parsing (`String(x)`,
    `toFixed`, `parseFloat`: the spec defines them EXACTLY) — any engine running the TypeScript;
  - transcendental `Math` — a CORRECTLY ROUNDED ORACLE (the wasMath-style batteries, 199 / 199
    exact, kept as a test of compiled `Math` when the library itself retires), never an engine;
  - console layout of objects / arrays — Deno / Node's (M3, unchanged).
- **The corpus compares against an engine only where the spec is exact.** A line printing a
  transcendental result is checked against the oracle, or written so the value is exactly
  representable (a test of behaviour, not rounding).
- **An engine disagreeing on a `Math` line is judged by the oracle:** wasm = oracle → an engine
  ulp, recorded, not a wasmtk bug.
- **So M2 stands: Bun is the TypeScript reference** (it runs wasic's input as written and is the
  main runtime), with Node LTS and Deno legs in CI comparing the same outputs. **M4 is replaced by
  the oracle rule** (its "move the lines to wasMath" needed the library that goes away).
