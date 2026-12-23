# testing — part 2 of 5

Continues [testing.md](testing.md) (split by size on 2026-11-20, letter H38). Sections:

- Current pass counts (2026-11-20, binaryang **4.1.1**; latest release v

## Current pass counts (2026-11-20, binaryang **4.1.1**; latest release v3.0.0)

> **2026-12-23, latest: sw251-sw256 (arrays shared through parameters and callbacks; module-level
> nullables), on `fix/compiler-bugs-sw251-2026-12-23`: every run passed, in lanes.** wasi **552/552**
> (+5) · golden **611** / 0 (2 re-recorded, read whole; the harness now strips its temp folder, which
> an assembly error names) · cross-check **502** modules, 1497 (+12) · 22 / 22 mutants killed. Once,
> unexplained: golden `main_gchybrid` differed in one run under load, never in 6 repeats.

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

> **2026-12-15: the stale capability bytes re-embedded, the typed runtime traps (owner,
> "Trap, no throw"), on `fix/caps-bytes-2026-12-15`, full gate (g10), then wasi and golden again
> (g11): every run passed.** New suite `caps_bytes_tests.ts` **19** (3 / 3 mutants killed) · wasi
> **545/545** (g10 failed 1: `18zz_LibraryRangeErrorCaught` was `@typed-runtime`, so it trapped;
> rewritten as a user's N5 library with a bigint check, BG1's same throw path, data-less) · golden
> **604** / 0 (51 pipe entries re-recorded, every line read: throw → `unreachable` in the typed
> runtime; the sw119 checks in the 3 programs on the embedded bytes; 18zz) · dync_cross_runtime 3/3
> (wazero runs dync again; 0/3 with the throwing bytes) · every other suite at its count.

> **2026-12-15: items 4 and 5 (sw238-sw249; H12 round 3's silent rows sw143-sw193 and
> ld115-ld117), on `fix/compiler-bugs-sw238-2026-12-15`, `bun scripts/gate.ts` (g8), then the
> failing and affected suites again (g9).** wasi **545/545** (+13: 4 `4v_`, 9 `4w_`, each = Deno;
> g8 failed 14, sw191's first cut refused closure factories: narrowed, then green) · golden **604**
> / 0 (re-recorded: each diff read, this session's fixes only) · wast 64,506 ALL CLEAN · cross-check
> **1482** (+27 entered by hand; wazero `reject` for 4w_TypeFormsAndJoins: `new Array(n)` brings
> the exception tag) · typed_decl **52** · tool_rows **67** · bindgen **160** · witgen **29** ·
> jstyper **78** · hybrid **15** · wast_cli **6** · zig **24** · merge_layout **20** · every other
> suite at its count · round-3 repros 117 MATCH / 73 COMPILE-FAIL / 0 DIFFER · mutants (scratch
> `mut.ts`) M150-M183 killed or their code removed.

> **2026-12-15: the compiler bugs sw219, sw221, sw226, sw231 (and sw234-sw237 found with
> them), full gate GREEN on `fix/compiler-bugs-2026-12-15`, `bun scripts/gate.ts`,
> every run passed.** wasi **532/532** (+4: `4v_ArrayLiteralReceivers`, `4v_FunctionValueConventions`,
> `4v_ConsoleArrayValues`, `4v_BigIntArrayHelpersConcat`, each = Deno) · golden **591** / 0 (30
> re-recorded, each read: only the dual call through a function value; 4 new) · wast ALL CLEAN ·
> cross-check **1443** (+12, the new tests) · typed_decl **50** (+2 refusals) · every other suite
> at its count · mutants (scratch `mut.ts`): 24 run, 21 killed; 2 survivors' code removed (the
> console twin's typed-`if` reader, a top-level-arrow scan), the third (a parameter of the name is
> no use) kept: golden kills it (`main_env`'s `env`). A first wasi run
> failed 8 (the sw226 promotion took class instances and a bare assignment): fixed, then green.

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

> **2026-12-14: N3's option result (an exported `number | undefined` result is WIT
> `option<f64>`), full gate GREEN on `feat/number-model-n3c-2026-12-14` (`08938ef0`, merged `9b14f67e`).** wasi
> 528/528 · golden 587 / 0 diverged (no corpus program exports such a result) · wast ALL CLEAN ·
> cross-check 1425 on baseline · bindgen **151** (+1: optnum_50's `.wit` result; `half` / `pick`
> from Deno, Bun, Node) · pncheck plain 448 / 462, `--n5` 464 / 479 (unchanged) · every other
> suite at its count · 2 / 2 mutants killed (the shim's discriminant, bindgen's).

> **2026-12-14: N3's arrays (`(number | undefined)[]`, `new Array(n)`), full gate GREEN
> on `feat/number-model-n3b-2026-12-14` (`de6fd931`, merged `6cdcb895`), Deno 2.9.9.** wasi **528/528** (+1:
> `4u_UndefinedArrays`) · golden **587** / 0 diverged (13 re-recorded, each read: 11 only the
> array printer's `undefined` branch (one identical 6-line insertion), `4t` the `$__f64_untag`
> helper and its 3 calls, `4u` new) · wast 64,506 / 0 / 22 ALL CLEAN · cross-check **1425** (+3:
> 4u, wasmtime and wasmer `match`, wazero `reject`: `new Array(n)`'s RangeError is an exception
> tag) · bindgen 150 · pncheck plain **448 / 462**, `--n5` **464 / 479** (+1 each, the same
> misses) · every other suite at its count · 6 / 6 mutants killed (untag, for-of flag, element
> tag test, `typeof a[i]`, element argument, printer). The untag mutant needs a NON-constant
> index (`let j` reassigned): with a constant one the optimizer's form kept `false` anyway.

> **2026-12-14: N3 (`undefined` in a number), full gate GREEN on
> `feat/number-model-n3-2026-12-14` (`fc3c0411`, merged `fbb185cf`), Deno 2.9.9.** wasi **527/527** (+1:
> `4t_UndefinedNumber`) · golden **586** / 0 diverged (10 re-recorded, each read: `5c`'s tag
> arguments and entry barrier; `48_` ×2 the default only for undefined; `24_NullableFields` the
> flag kinds, sw228; five `String()` paths picking `undefined` / `null` by kind; `4t` new) · wast
> 64,506 / 0 / 22 ALL CLEAN · cross-check **1422** (+3: 4t, wasmtime / wasmer / wazero all
> `match`: the tag never reaches a host) · bindgen **150** (+ optnum_50: Deno, Bun, Node) · pncheck
> plain **447 / 461**, `--n5` **463 / 478** (the two N3 misses, `48_`, now match) · every other
> suite at its count · 4 / 4 mutants killed (barrier, omitted argument, unwritten flag, typeof).
> A gate runner must close the child's stdin and must not leave a stopped `dync` run's
> `demo3.__dync.ts` behind: the conformance driver then runs it as a fixture and hangs.

> **2026-12-14: BG1 (checked bigint), full gate GREEN on `feat/number-model-c-2026-12-11`
> (`bb168237`), Deno 2.9.9.** wasi **526/526** (+1: `4s_BigIntChecked`) · golden **585** / 0
> diverged (8 re-recorded: the checked `$__big_*` calls and helpers, the old `$__i64_pow` /
> shift helpers gone, string addresses moved) · wast 64,506 / 0 / 22 ALL CLEAN · cross-check
> **1419** (+3: 4s on wasmtime and wasmer `match`, wazero `reject`, the exception tag) · pncheck
> plain 444 / 460, `--n5` 460 / 477 · every other suite at its count. Steps B–E's counts between
> 2026-12-10 and now: next-work-number-model.md.

> **2026-12-10: review round 7 done, full gate GREEN on `review/2026-12-10`, Deno 2.9.9
> (V8 15.8).** wasi **514/514** (+1: `4n_F32RemainderExact`) · golden **573** / 0 diverged · wast
> 64,506 / 0 / **22** ALL CLEAN (+6 skips: V8 15.8 refuses 6 assembled custom-descriptors modules
> of a newer proposal revision; 4 entries re-baselined) · cross-check **1389** (+3, 4n × 3, all
> `match`) · engine **15** (+4: both V8 flag wordings, the `need` wording, a flag-like export name
> not explained) · typed_decl 50 · tool_rows 61 · outpath 23 · host 15 · every other suite at its
> count. The wast gate's V8 flags are now `--wasm-<name>` (V8 15.8 refuses the old spelling).

> **2026-12-10: RB4 (re-review 3), targeted run on `review/2026-12-10`.** wasi **513/513** (45 gained
> 3 lines, no new file) · golden **572**, 1 diverged = 45 only (its new lines), re-recorded, then 0
> diverged. The full gate is not yet re-run (it runs once after the empty re-review).

> **2026-11-27: binaryang 4.1.1 → 4.2.0 pinned, full gate GREEN, as predicted.** Predicted: RH2's
> chains compile (they do: N = 1000 / 8000 / 20000 in 1 / 5 / 14 s, = Deno's), only merged `-Oz`
> library functions move in the golden. Measured: golden **572**, 35 entries moved, ONE function
> (`dynrt_lib_modc__fn142`: its locals allocated differently), nothing outside functions, failed
> compiles 11 before and after · wasi **513/513** · wast 64,506 / 0 / 16 ALL CLEAN · cross-check
> **1386** on baseline · `-Oz` guard 42 / 42 · tool_rows 61 · host 15 · go 7 / 7 / 12 · every other
> suite at its count. check-licences: the new version's licence read at tag v4.2.0 (unchanged).

> **2026-11-20, latest: review round 7's fixes, full gate GREEN on `review/2026-11-20`.** wasi
> **513/513** (+4: `4n_ModuleFloatUnaryOperators`, `22_PowerIntoI32Slot`,
> `45_UnsignedShiftIsUnsigned`, `4n_RadixLiteralsInConsole`) · golden **572**, re-recorded: 85
> entries moved, every changed line explained (the H11 `repeat` helper's negative-count trap and
> `len * n` check: 45 WAT + 35 optimized; B5's unsigned `>>>` print: 2; the 4 new tests) ·
> cross-check **1386** (+12, the new tests × 3 engines, all `match`, pinned) · wast 64,506 / 0 /
> 16 ALL CLEAN · host **15** (new) · tool_rows **59** · outpath **23** · check_release 31 ·
> check-licences self-test 6 · check-privacy clean (1993 files) · every other suite at its count.

> **2026-11-20, later: H39 — `src/host.ts` (every system call), atomic writes, `--self-check`;
> full gate GREEN on branch `refactor/host-ts-2026-11-20`.** wasi **509/509** · golden 568
> byte-identical · wast 64,506 / 0 / 16 ALL CLEAN · cross-check 1374 · outpath **17** (+3: `-o NUL`
> / `/dev/null` writes nothing beside it, no temporary file left, an existing output replaced) ·
> wasic_seam **11** (+1: `host.*` is host I/O — the pattern was `rt.` only) · check-host: 30 files,
> 0 findings; self-test 26 cases + 4 mutants · `wasmtk --self-check` every step ok (installed
> CLI, win-x64) · every other suite at its count. Mutant: the device mapping off → outpath's NUL
> case and the self-check FAIL (os error 87). Run order: workflow.md § The full gate, step 2d.

> **2026-11-20: binaryang 4.0.0 → 4.1.1 pinned, full gate GREEN, NOTHING moved, as predicted**
> (4.1.0: CLI device writes, `--self-check`; 4.1.1: an `-O2`+ RemoveUnusedBrs fix that only changes
> modules it used to refuse, and the validator refusing more than one supertype). Counts identical
> to 2026-11-18 below: wasi 509/509 · golden 568 byte-identical · wast 64,506 / 0 / 16 ALL CLEAN ·
> cross-check 1374 · `-Oz` guard 42 / 42 · go 7 / 7 / 12 · every other suite at its count.

> **2026-11-18: binaryang 2.2.0 → 4.0.0 pinned, full gate GREEN, ONE number moved, as predicted**
> (2.2.2's `delegate` depth check): wast `legacy/try_delegate.wast` accepted-invalid 1 → 0, so
> `KNOWN_ACCEPTED_INVALID` is now empty; wast 64,506 / 0 / 16 ALL CLEAN. Everything else
> unchanged: wasi **509/509** · golden-WAT **568** byte-identical (also run on 2.2.0 just before the
> pin: 568, 0 diverged) · `-Oz` guard 42 / 42 · cross-check **1374** on baseline · go 7 / 7 / 12 ·
> merge_layout 17 · tool_rows 37 · outpath 14 · witgen 24 · typed_decl 50 · bindgen 142 · mod 55 ·
> hybrid + wasmmerge_guard 17 · wasMath L1 151 / L2 199 exact · zig 20 · rust 10 · every other
> suite green. 3.0.x's optimizer fixes (tail-call inlining, SimplifyLocals in a `try`) moved no
> golden; 4.0.0's 256-level nesting limit and refusals met nothing in the corpus.

> ### EVERY suite in the repo is green (2026-07-30, re-measured on the v2.0.0 tree) — full roster
>
> | Suite | Result |
> | --- | --- |
> | `tests/wasi/wasm_wasi` (`wasi_tests.ts`) | **433 / 433** (2026-09-30: +
> `7b_ConsoleExprFallback`; 2026-09-29: + `7b_ConsoleTernaryBeforeOperators` (sw03),
> `15_ConsoleInstanceofCondition` (sw34), `15_ThrowNonError`, `15_ThrowTypeErrorUncaught`,
> `15_ThrowObjectRefused` (sw01), `7b_ConsoleStringTernary` (sw02); 2026-09-28 426 with the five
> `36_*`. Earlier, 421 (2026-09-28: + `11_StringConcatScalars`, `27_EscapedQuoteLiterals`,
> `22_UndeclaredReceiverDiagnostic`, all full-gated; before them 418 with + `18_DenoExitNonZero`,
> the `proc_exit(N)` regression, `@expect-exit: 3`; phase-filter verified, inversion-checked against
> the old exit handling) — before that 417: 412 + the Phase 34 type-predicate batch (3 owner stress
> tests; 2 passed as written, 1 exposed the inline-target bug) + 2 regressions, 2026-07-30. Full
> suite RE-RUN: the fix changed `src/wasic.ts`, so the gate applied |
> | `wast_tests.ts` | **288 files, 64506 passing, 0 failures, 16 skipped — ALL CLEAN** (2026-09-30:
> + custom-page-sizes lowering, 33 passes on 23 lowered modules, reported apart; before it
> 2026-09-29, binaryang 1.7.1 + the validator oracle; before it 64434 / 105 2026-09-28 after v2.0.3:
> 24 passes that rested on V8's own limitations became skips, see compiler-bugs.md; before it 64458
> / 81 on binaryang 1.7.0 + custom-descriptors flag scoped to its proposal directory; before it
> 63800 / 804. Earlier 2026-09-28: a false-pass audit demoted 186 passes to skips, see
> compiler-bugs.md; before it 63986 / 618: `exnref` via the trampoline and the gate's
> `--experimental-wasm-wide-arithmetic`, 726 → 618; the runner-owned skip groups before that, 886 →
> 726; before that the SIMD/NaN trampoline took 37674 / 26944 skipped to 63732 / 886. Before that,
> three runner fixes took 37370 / 100 failures to 37674 / 0; see compiler-bugs.md. The bump itself,
> on binaryang 1.6.0: +1 `memory_max_i64`, +1 `try_catch`, +2 `try_delegate`, +1 `tag`, all skip →
> pass. Before that, 37365, re-recorded 2026-09-19; `ref.null` took it to 37,370, the vendored
> `threads` patch gave back 3, and the `assert_malformed` stage split gave back 2 more that were
> passing for the wrong reason), with **15 files pinned WITH failures** and **0 unrunnable**. On
> **binaryang 1.6.0** (was wabt-ts 1.4.1 before the 2026-08-27 merge; unchanged across 1.5.1 → 1.5.2
> → 1.5.3). The +9264 passes are the 1.4.0/1.4.1 bump landing after the three malformations it
> exposed were fixed: an earlier 1.4.0 attempt was reverted when it took wasi to 378/417 and both
> dync suites to 0. **The gain is mostly recovered COVERAGE, not new correctness** — 14 of the 15
> newly-pinned files went `unbuilt → 0`, so modules that could not previously be assembled now run
> and expose real conformance gaps (`ref_cast`, `ref_test`, `br_on_cast`, `table_grow`, … —
> GC/ref-types). Those failures were always there; they were invisible. See compiler-bugs.md |
> | `bindgen_tests.ts` | 142, 0 failed (2026-09-30: every fixture rebuilt from scratch; the 142 of earlier dates rested partly on two stale fixtures, see compiler-bugs.md) |
> | `engine_cross_check_tests.ts` | **1152 pairs on baseline, 0 regressed (2026-09-30); the five
> `36_*` modules (15 pairs, all `match`) are not in the baseline yet** — earlier **376 modules × 3
> engines = 1128 pairs, ALL ON BASELINE** — the multi-engine gate (2026-08-24). V8 vs
> wasmtime/wasmer/wazero, byte-identical stdout. Baseline `tests/engine_baseline.json`.
> **Re-recorded 2026-09-28 with EXIT-CODE-aware comparison** (`match` = same stdout AND same exit
> code; a program that dies on an uncaught exception is in scope; an engine that fails having
> printed nothing is a `reject`; a baselined module that is no longer compared fails the gate as
> VANISHED, which was inversion-tested with a planted module): **wasmtime 367 match / 9 reject**
> (was 364/12: the three crashing programs now match, at exit-code parity), wasmer 363/13, wazero
> 346/30. **Re-recorded 2026-08-25 after the `try_table` migration: wasmtime 364 match / 12 reject /
> 0 differ** (was 354/22 — 10 modules flipped `reject → match` once EH stopped being legacy). The 37
> `differ` on the very first run were the `fd_write` short-write bug, fixed the same day.
> **Re-recorded AGAIN 2026-08-27 when the `-Oz` skip was lifted: wasmer 363 match / 13 reject** (was
> 353/23 — 10 modules that wasmer REJECTED as raw wabt output load once binaryen has optimised
> them). wazero unchanged at 346/30. Verified ALL ON BASELINE again on binaryang 1.5.3 with `0
> regressed, 0 improved`, and again on 1.6.0 (2026-09-28) |
> | `go_merge_tests.ts` · `go_bindgen_tests.ts` · `go_asyncify_tests.ts` | **7 / 7 · 7 / 7 · 12 /
> 12** — green on **Go 1.26.7 + TinyGo 0.41.1**. TinyGo 0.41.1 caps at Go 1.26; a Go 1.27 install
> breaks all three (`requires go version 1.19 through 1.26`). Keep the pair in step — Go 1.27 is
> safe only once TinyGo **0.42.0** ships (support is on `dev`). See [next-work.md](next-work.md) |
> | `zig_tests.ts` · `rust_tests.ts` | **18 / 18 · 10 / 10** (added 2026-09-28; zig includes 3
> checks of the `binaryenOptimize` failure CONTRACT, which runs even without zig) — green on **zig
> 0.16.0** and **rsxtk 0.4.4** (rustup with `wasm32-wasip1`). Both skip cleanly when their tool is
> absent. Neither is Deno.test-based: `deno run`, not `deno test` |
> | `bundle_tests.ts` | **4 / 4** — `StructImport` fixed, no longer a standing failure |
> | `mod_tests.ts` · `merge_tests.ts` · `varscope_tests.ts` · `wasmmerge_guard_tests.ts` | 0 failed |
> | `hybrid_tests.ts` · `jstyper_tests.ts` | 0 failed |
> | `go_bindgen_tests.ts` · `go_merge_tests.ts` · `go_asyncify_tests.ts` | 0 failed — TinyGo IS installed, so these genuinely ran; they did NOT self-skip |
> | `dync_conformance_tests.ts` · `dync_cross_runtime_tests.ts` | 0 failed |
>
> **How 375 → 400:** +8 stress tests in the 22/24/25/26 batch
> (`22_ConstEnumFoldingAndExponentCast`, `24_NullableTupleReturnAndFlags`,
> `25_NullishOnlyNullFallback`, `25_LogicalAssignmentOperators`,
> `25_NullishShortCircuitSideEffects`, `26_ForOfBreakContinue`, `26_ArrayDestructuringDefaults`,
> `26_NestedForOfMatrix`) — 5 of which surfaced real compiler bugs; +1
> `12_LowercaseStructTypeName` (the `bundle_tests` StructImport fix); +3 Phase 27 string tests
> (`27_StringSplitAndForOf`, `27_StringTrimPadReplace`, `27_CharCodeAndSubstringQuery`) which
> surfaced the `emitStringPtrLen` parity gap; +3 Phase 28 array-method tests
> (`28_ArrayPredicatesAndAt`, `28_ArrayMutationsAndSort`, `28_ArrayJoin`) which surfaced
> `join`-has-no-string-value; +1 `27_ConsoleLogBracketConcat` (the `]`/`)`-in-literal concat bug
> that `28_ArrayJoin` exposed as a side-discovery); **+3 Phase 29 class tests
> (`29_StaticFieldsAndGlobals`, `29_GettersAndSetters`, `29_StringEnumDispatch`) +1
> `22_MultiplicativeAssociativity`** — the getter/setter test exposed that `*`/`/`/`%` were parsed
> RIGHT-associatively (`180 * 5 / 9` gave 0), the single most consequential bug of the series;
> **+3 Phase 30 tests (`30_NamespaceConstAndFunction`, `30_InterfaceInheritanceExtends`,
> `30_ShorthandPropertyReturn`) +1 `30_NamespaceInternalRefs`** — the namespace test exposed that
> unqualified references to a namespace's own members were never rewritten, and probing that
> surfaced (and fixed) string-typed namespace members: **+1 `30_NamespaceStringMembers`**.
> All post-mortems in compiler-bugs.md.
>
> **412 → 417 (2026-07-30):** +3 Phase 34 type-predicate stress tests
> (`34_TypePredicateBasicNarrowing`, `34_TypePredicateElseIfChains`,
> `34_DiscUnionPredicateInlineTarget`) +2 regressions (`34_InlinePredicateTargetNarrowing`,
> `34_InlinePredicateUnresolvable` — `@expect-fail: compile`). Tests 1–2 passed as written; test 3
> writes the predicate target as an INLINE object type (`g is { type: "sphere"; r: f64 }`), which
> the function-header regex did not admit — so the predicate function was never parsed and the call
> died with a misleading "Unknown function". Fixing that exposed a second bug underneath: an inline
> target resolves to no registered type, so narrowing was skipped and a hierarchy field read printed
> `0` instead of `5`. See compiler-bugs.md § "Phase 34 inline predicate target".
>
> **410 → 412 (2026-07-30):** +2 Phase 33 regressions for the base-prefix guard —
> `33_IntersectionBasePrefixGuard` (`@expect-fail: compile`; the reversed-order shape that used to
> print `1.6` instead of `6`) and `33_IntersectionPrefixOk` (the four prefix-compatible shapes the
> guard must NOT reject). `src/wasic.ts` + `src/console_log.ts` changed, so the full gate applied.
>
> **407 → 410 (2026-07-30):** +3 Phase 33 intersection-type stress tests
> (`33_IntersectionMixedTypeMerge`, `33_ChainedIntersectionIntDivide`,
> `33_IntersectionBasePointerParam`). All three passed as written, every printed value matching the
> owner's inline `// Expected:` annotations, so the `"^33_"` filter (7/7) was the whole gate. **A
> follow-up probe on test 3's mechanic did surface a bug** — base-pointer passing is only sound when
> the base interface is the FIRST constituent of the intersection; see compiler-bugs.md § "Phase 33
> intersection base-prefix".
>
> **403 → 407 (2026-07-30):** +3 Phase 19 discriminated-union stress tests
> (`19_DiscUnionSuperStructLayout`, `19_SwitchCaseVariantDispatch`, `19_ElseIfNarrowingFieldCast`)
> +1 regression `19_UnionSharedFieldWidening`. Test 3 exposed that a field name shared by two
> variants took the FIRST variant's type — `val: i32 | f64` laid out as 4-byte i32, truncating
> `25.5` to `25` on store and emitting `i32.load` into an `(result f64)` function (invalid WASM).
> Fixed by resolving/widening shared fields instead of skipping them. See compiler-bugs.md.
>
> **400 → 403 (2026-07-30):** +3 Phase 31 TypedArray stress tests
> (`31_TypedArraySubWordAccess`, `31_TypedArrayLiteralInitializer`, `31_TypedArrayFillAndSet`).
> **The first batch of the series to surface NO bug** — all three passed as written, every printed
> value matching the owner's inline expectations. See compiler-bugs.md § "Phase 31 TypedArray
> stress batch" for what they cover and why the phase was already solid.
>
> ⚠️ **Do NOT run the Go suites concurrently with other suites on Windows.** Running
> `go_asyncify_tests` alongside the full wasi suite produced 4 spurious failures — all `os error 32`
> ("file is being used by another process") on `tests/go_fixtures/**/main.wasm`, i.e. the TinyGo
> build / asyncify write racing the OS file lock, NOT assertion failures.
>
> 🔁 **CORRECTION 2026-08-31 — "run alone it is 12/12" is NOT reliable.** Measured back-to-back with
> nothing else running: run 1 **11/1** (`nested (re-entrant suspend)`, `os error 32` on
> `writefile … nested/main.wasm`), run 2 **12/12**, same inputs. Concurrency with *other suites* is
> not the only trigger — a **preceding run of this same suite** is enough, because handles from the
> prior run's spawned processes are still closing. Practical rule: **let the machine settle between
> Go-suite runs, and re-run once before believing an `os error 32` failure.** It is an OS race, never
> an assertion failure — the tell is `os error 32` in the message and a passing assertion count
> everywhere else.
>
> ⚠️ **This can fail a release gate.** If a publish run trips it, re-run rather than investigating
> the Go producer. A retry-with-backoff around the asyncify write in `src/gowasic.ts` would remove it
> for good; deliberately NOT done inside a release batch — see [next-work.md](next-work.md) (before 2026-09-30: `git show 56f96070efb:cmem/next-work.md`).
>
> **Runner note:** a full `tests/wasi/wasm_wasi` pass now exceeds 10 minutes on this machine; run it
> backgrounded or with a raised timeout. Beware the shell idiom `… ; grep -c "FAILED"` as the last
> command — `grep -c` exits **1** when the count is 0, so a perfectly green run reports a non-zero
> script exit. Check the runner's own `EXIT=` / summary block, not the trailing pipeline status.

