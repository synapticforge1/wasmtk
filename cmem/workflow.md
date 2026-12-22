# Working process (the loop we actually run)

> **Split by size on 2026-11-20 (letter H38): this file is part 1 of 2.** The sections continue in:

- [workflow-2.md](workflow-2.md): from "The release flow"

The end-to-end loop for a stress-test batch, from a fresh context to a published release. Written
down 2026-07-30 so it survives a context boundary — it produced 17 compiler-bug fixes and four
releases (v1.11.8 → v1.11.11) across Phases 19–31 and is worth keeping intact.

The *testing* half (where tests go, phase filter then full suite, verifying pre-existing failures)
lives in [testing.md](testing.md) § "Stress-test batches" and § "Which suites to run for a given
change". This file covers the git/release half and the traps.

## Co-developing with the binaryang backend (`upstream/`, added 2026-08-31)

The backend is a first-party sibling project and the two repos trade bug reports constantly, so a
local checkout lives at **`upstream/binaryang`** — **gitignored, not vendored, not a submodule**.

```bash
git clone https://github.com/synapticforge1/binaryang.git upstream/binaryang   # once
deno task upstream:link        # regenerate deno.upstream.json from deno.json
deno run -A --config deno.upstream.json <script>     # run anything against the checkout
deno task upstream:install     # installs as `wasmtk-upstream`, NOT `wasmtk`
```

### The split that makes this safe

| | role |
| --- | --- |
| `deno.json` | **the gate of record.** Always a published, EXACT-pinned version. Never edited to point at a checkout. |
| `deno.upstream.json` | **exploration only.** Generated, gitignored, disposable. |

🔒 **Two structural guards, both deliberate:**

1. **`upstream:install` installs `wasmtk-upstream`, never `wasmtk`.** The suites invoke `wasmtk` by
   name, so an exploratory build **cannot** be picked up by a gate run even by accident. This repo's
   recorded failure mode is precisely "the suite silently ran the wrong binary" — the name collision
   is the only thing between an unpublished build and a green gate that means nothing.
2. **NOT a submodule.** A submodule would commit a second pin into this repo that can disagree with
   the JSR pin in `deno.json`, and the JSR pin is the single source of truth for what we ship. The
   checkout is a working convenience, not a dependency declaration.
3. **`deno.upstream.json` uses no lockfile** (`"lock": false`, 2026-11-05). Both configs sit beside
   the same `deno.lock`, and one run through the upstream config PRUNED the pinned binaryang entry
   and its integrity hash from it (measured). If `deno.lock` shows a diff after exploring, it is
   that hazard: copy it aside and restore it, never commit it.

**How `upstream:link` finds the paths** (2026-11-05): every `deno.json` import of the form
`jsr:@jrmarcum/binaryang@<v>/<subpath>` is resolved through the checkout's own `jsr.json`
`exports["./<subpath>"]`, so all four binaryang specifiers map to the checkout and a layout move
upstream cannot strand it. It refuses (exit 1) when the checkout or an export is missing. Before
this it hard-coded two pre-Bun-migration paths and refused on every clone from 2026-10-13 (binaryang
B7) to 2026-11-05. **Check that a run really used the checkout:** `legacy/try_delegate.wast` gives
`validatorAcceptedInvalid` 1 on the 2.2.0 pin and 0 on any binaryang carrying `12e6c042d`.

⚠️ **A result from `wasmtk-upstream` or `deno.upstream.json` is NEVER evidence for a decision** — it
tells you where to look. Upstream asked for exactly this discipline in their own words: *"point at a
local checkout for your gate … and hold until you've seen those green against a version you can
pin."* The premature `-Oz` skip removal on 2026-08-25 is what that sentence is protecting against.

**Environment note:** this drive does not record file ownership, so git once refused the nested repo
with *"dubious ownership"* until you ran
`git config --global --add safe.directory <abs-path-to>/upstream/binaryang`. The symptom is a silent
`unknown` where `upstream:link` should print the checkout revision. Not seen 2026-11-05 (the fresh
clone printed its revision; ledger C9 closed the workspace-wide `safe.directory` issue) — if
`unknown` comes back, this is the cause.

## Bumping the binaryang backend (the checklist, as run for 1.6.0 → 1.8.1, 1.8.1 → 1.12.0, 1.12.0 → 1.12.1, 1.12.1 → 1.13.0, 1.13.0 →

(heading continued) 1.15.0, 1.15.0 → 1.16.1, 1.16.1 → 2.2.0 — a MAJOR, whose one breaking change, a
flag spelling, wasmtk never used; nothing moved, 2026-10-24 — and 2.2.0 → 4.0.0, two MAJORs at once,
2026-11-18: only the predicted `try_delegate` pin moved, 1 → 0; 4.0.0 → 4.1.1, 2026-11-20: nothing
moved; 4.1.1 → 4.2.0, 2026-11-27: one merged library function moved, RH2 closed)

(1.13.0, 2026-10-20, and 1.15.0, 2026-10-23: an optimizer release moves PIPELINE goldens that merge
a `-Oz` library, 43 of them both times, only in the merged library's functions; check that no
other function moved, and that the wasi suite, which runs those pipelines, stays green. The check:
copy `tests/.golden` aside, `--record`, then split both snapshots into `(func $name …)` blocks and
list the changed names — every one must carry a library's `_modc` prefix, and the text outside the
functions must be identical.)

Collected 2026-09-30 from the bumps recorded in next-work.md's history (its full text before the
2026-09-30 rewrite: `git show 56f96070efb:cmem/next-work.md`). Each step has cost time when skipped.

1. **Read the changelog FIRST and write predictions down** (binaryang's `CHANGELOG.md` on GitHub;
   JSR does not serve it): which of our numbers each change should move, and by how much. Nothing
   in the list reaching us means "no number moves": a moved number is then a finding.
2. **Confirm the version is served:** `curl -s https://jsr.io/@jrmarcum/binaryang/meta.json`. JSR
   has served a release minutes after its tag, and a cached read has reported a published version
   missing: reload before concluding it is absent (best-practices).
3. **Anything we PARSE that the release changed: measure it before pinning, at token level**, e.g.
   compat `readWasm(…).toText()`, which our merge regexes read (1.7.2 re-laid it out; tokens were
   identical). A probe that imports `jsr:@jrmarcum/binaryang@<new>` with `--config deno.json` writes
   the new version into `deno.lock`: restore it (`git checkout -- deno.lock`) afterwards.
4. **Pin all FOUR specifiers together** (`compat/binaryen`, `wasm-validate`, `compat/wabt`, and
   since 2026-10-26 `tools/wasm-bundle` as `binaryang-bundle`, which `wasmbundle` runs on; exact)
   plus the `src/binaryen.ts` comment; `deno cache --reload=jsr:@jrmarcum/binaryang main.ts
   src/wast.ts`; the lock must then hold only the new version. `deno task install`.
5. **`deno run -A scripts/check_try_table_oz.ts`** (the `-Oz` guard: 42 / 42; still RUN with Deno:
   it imports binaryang through deno.json's import map, which Bun does not read).
6. **At-risk suites first** (what the changelog touches; for a printer change, the merge paths:
   merge, bundle, mod, go_merge, wasmmerge_guard), then **the full gate in order** (§ The full gate).
   Golden-WAT changes must be checked token by token against a snapshot of the old goldens before
   re-recording. **`tests/.golden` is gitignored: COPY it aside before `--record`, or the old state
   is gone.** A golden entry records a FAILED compile as readily as a good one (`"success": false`
   with the error): after recording, grep for it; the count must be 0, as before. (1.12.0, 2026-10-13:
   35 dynrt bundles recorded as failures; the optimizer had changed shapes the merge reads — block
   types by index, `$__malloc` inlined. An OPTIMIZER change reaches the merge too.)
7. **wast: re-record only drift that is explained**, file by file, and the validator-oracle guard
   (binaryang rejects no valid module) must read 0.
8. **If a report went to binaryang, verify every item it claims fixed against OUR numbers**, and
   answer with them.

**DONE 2026-11-18 as 2.2.0 → 4.0.0** (testing.md has the counts). 4.0.0 (CHANGELOG: one nesting
limit of 256 levels, malformed UTF-8 in WAT refused, bounded locals, atomic CLI writes, an optional
`readBinary(bytes, { validate })`; "no calling code needs to change") moved nothing of ours. The
3.0.x list below, kept as the record of what was checked:

**For the 2.2.0 → 3.0.x bump (a MAJOR; binaryang's ledger C43, read into our tree by them
2026-11-09 — a claim until re-measured here). Target 3.0.4** (JSR `latest`, read 2026-11-12):
3.0.3 and 3.0.4 are the SAME package as 3.0.2 (binaryang CHANGELOG: release-order and CI changes
only), so the list below is unchanged: predicted unaffected — the binaryen facade's type
ids, `Features` bits, a new module's default features and shrink level now follow binaryen.js 132,
but we compare types by name (`witgen.ts`), set features from `Features.All` and set the shrink
level ourselves; `i64.const` now throws on a second argument (we pass one); `wasm-objdump -d` is
refused (we run none). **Check at the bump:** the wabt facade's `parseWat` feature bag now GATES
(a partial bag = upstream defaults PLUS its keys; `wasmbundle.ts` passes `{ exceptions: true }`);
`wasm2wat` validates by default; `wasm-validate` prints nothing on success; unknown options are
errors in `wasm-strip` / `wasm2wat` / `wasm-objdump`; two optimizer fixes (tail-call inlining,
SimplifyLocals inside a `try`) may move `-O2` / `-Oz` goldens, correctly — step 6's per-function
check. Since 2.2.2 the legacy `delegate` depth is checked: `KNOWN_ACCEPTED_INVALID`'s
`legacy/try_delegate.wast` pin goes to 0 (invert it), and the `kind === "definition"` follow-up in
next-work.md unblocks.

## Context boundaries

**One context per batch.** Cut at the natural boundary: after the memory update and commit. That
boundary is safe precisely because the durable knowledge is already written to `cmem/` — a fresh
session picks the invariants back up from `design-decisions.md` and the history from
`compiler-bugs.md`.

**Never split mid-batch.** Compaction during a bisection discards exactly the transient state that
matters (which probes ran, what each printed), and it gets re-derived at real cost. If an
investigation is in flight, push through to the commit.

Opening a batch needs only:

> Read `cmem/INDEX.md`. Add the following stress tests to the test suite and label them
> appropriately: `<paste>`

Session bootstrap is ~9.5 KB (`CLAUDE.md` + `INDEX.md`), so starting fresh is cheap by design —
keep it that way (see the note at the top of INDEX.md).

## Branch only when there is a FIX to isolate (owner directive 2026-07-30)

**A branch is for bug-fix work, not for adding tests.** Start the batch on `main`, add the tests,
run the phase filter — and only cut a branch once a test actually FAILS and a `src/` fix is needed.
If every test passes as written, **commit the new tests straight to `main`**: there is no `src/`
change to isolate, nothing for review to gate, and no risk to quarantine.

This is the same principle as the regression gate: **the CHANGE is what triggers the ceremony, not
the batch.** A clean batch that gets its own branch just leaves an extra ref to merge and then
delete — which is exactly what happened to `test/phase31-typedarray-stress-2026-07-30` (3 passing
TypedArray tests, no `src/` edit, branched for nothing and deleted 2026-07-30).

Corollary: **do not branch off another unmerged batch branch.** If a fix branch is warranted, cut it
from `main`. The Phase 19 branch was cut from the still-unmerged Phase 31 tip to keep the
fast-forward path linear — only necessary because Phase 31 should never have had a branch.

## The batch loop

1. **Start on `main`.** Cut a `<type>/<short-desc>-<date>` branch off `main` **at step 4**, the
   moment a failure turns into a `src/` fix — see the directive above. Naming used so far:
   `test/phase29-stress-2026-07-29`, `fix/stress-test-batch-2026-07-28`,
   `chore/trim-session-bootstrap`.
2. **Add the tests verbatim** as the owner supplied them, named `NN_DescriptiveLabel.ts` for the
   phase owning the core mechanic. Don't "improve" the owner's code — it is the specimen.
3. **Run the phase filter first** (`"^29_"`). **All green and no `src/` edit → commit to `main` and
   stop here** (steps 4–7 and 9 are bug-fix machinery). Otherwise branch now, and while fixing stay
   in the **debug phase** — the phase filter plus the tests that exercise the construct being
   changed (see "Debug phase" below). Save the full suite for the regression phase, once the
   targeted set is green.
4. **Bisect any failure to its minimal shape** with scratch probes before touching `src/`. Most
   failures this session were NOT about the feature under test — a getter/setter test exposed
   right-associative `*`/`/`, a namespace test exposed string members. Report what it *actually* is.
5. **Fix at the root, not the symptom.** Prefer deleting a special case over adding one (the
   `Ns.member` → `Ns_member` rewrite replaced two ad-hoc resolution branches and fixed a whole
   class of string bugs for free).

   **Ask why the offending construct EXISTS before you work around it (lesson 2026-07-30).** The
   JSR doc-coverage gap was first "fixed" by adding pass-through wrappers in `src/utils.ts` — a
   second declaration to satisfy the metric, carrying a permanent signature-drift hazard. The
   owner's question, *"why are there two separate modules exporting the same thing?"*, took ten
   minutes of `git log` to answer and dissolved the problem: `./utils` was an internal CLI barrel
   that was never public API, the duplicate had exactly ONE consumer (`main.ts`), and deleting the
   re-export was a smaller diff than the workaround it replaced. **A workaround that is easy to
   build is not evidence the underlying arrangement is correct.** When something needs working
   around, spend one `git log -S` / consumer-grep on *why it is there* first — the answer is often
   "by accident", and then the fix is removal.
6. **Add a regression test** that pins the fix AND its guards — the shapes that were already
   correct, so a future "simplification" can't silently reintroduce the bug.
7. **Regression phase — run the full gate** (see below), once the targeted set is green — **but only
   if a `src/` file changed.** A batch whose tests all passed as written stops at step 3; there is
   nothing for a full run to regress (owner directive 2026-07-30).
8. **Update memory** — `compiler-bugs.md` (root cause + fix + why it went untested),
   `design-decisions.md` (any new must-not-revert invariant), `testing.md` (counts),
   `roadmap.md` (working-tree entry), INDEX pointers; then README rows if user-relevant.
9. **Commit and push** the branch (a clean batch has already committed to `main` at step 3).

## Debug phase: run the AFFECTED tests, not the full suite

The full wasi suite takes **>10 minutes**, so iterating on it while fixing is wasteful. Two phases
(owner directive 2026-07-30):

1. **Debug phase** — run the failing stress tests plus the tests that exercise the construct being
   changed. Iterate here until they all pass.
2. **Regression phase** — only then run the whole suite set (below) to catch what the fix disturbed.

**Never `deno fmt` `src/wasic.ts` or `src/console_log.ts` whole** (2026-12-15): they are not
fmt-clean at HEAD, so it reformats hundreds of lines that are not yours. Format only your hunks:
fmt a copy of HEAD and a copy of yours, `diff -u` the two, `patch` that onto HEAD's text, and
check that fmt of the result equals fmt of yours.

### Deriving the affected set

The runner's filter is a regex tested against the **full filename including `.ts`**
(`wasi_tests.ts:241` → `fileFilter.test(entry.name)`), so anchor with `\.ts$`, not `$`.

Grep the corpus for the SYNTAX the change affects, then turn that into a filter:

```bash
# every test that uses .join( → a runner filter
FILTER=$(grep -l '\.join(' tests/wasi/wasm_wasi/*.ts \
         | xargs -n1 basename | sed 's/\.ts$//' | paste -sd'|' -)
deno run --allow-read --allow-write --allow-run --allow-env \
  tests/wasi_tests.ts tests/wasi/wasm_wasi "^($FILTER)\.ts\$"
```

Measured on the 400-test corpus (2026-07-30):

| Change touches | Grep | Affected | Debug-phase cost |
| --- | --- | --- | --- |
| `join` handling | `\.join(` | 3 tests | **7.4 s** (vs >10 min) |
| namespaces | `namespace` | 7 tests | seconds |
| enum handling | `enum ` | 11 tests | seconds |
| string methods | `\.repeat(\|\.trim(\|\.charAt(` | 5 tests | seconds |
| `for…of` | `for (const .* of ` | 7 tests | seconds |

**Filter aggressively — excluding the majority is the whole win.** The saving is proportional to
what you cut, so a filter that drops 400 → 200 still halves a 10-minute run and is worth building.
Only skip filtering when the match is essentially the whole corpus and the saving is marginal:
`console\.log` matches 351/400 (87%), so there the targeted run costs nearly as much as the full
one — go straight to the full suite. Everything short of that, filter.

**Start narrow, then widen.** In practice the fastest loop is: the failing stress tests alone while
bisecting (seconds), then the construct filter once a fix exists, then the full gate. Don't jump
straight to the broadest set — each widening is a checkpoint that tells you whether the fix held.

Always include the batch's own phase filter alongside the construct filter — the failing stress
tests are the primary signal, and a fix must not regress its own phase.

## The full gate

Per the regression-gate trigger in [INDEX.md](INDEX.md): when a bug is found/fixed, run
**everything**, including `wast_tests`.

**Entry condition: a `src/` file changed.** No bug found and no source edit → skip this section
entirely (owner directive 2026-07-30). New test files alone cannot regress the corpus, and the wasi
suite alone costs >10 minutes.

**Run it with `bun scripts/gate.ts`** (2026-12-15): the order below, timed against
`tests/run_times.json`, warning when a run is past its usual time (run-times.md). The list stays
as the record of what each step checks.

Order that works:

```bash
# 1. full wasi suite — backgrounded, it exceeds 10 minutes
deno run --allow-read --allow-write --allow-run --allow-env tests/wasi_tests.ts tests/wasi/wasm_wasi

# 2. every non-Go suite — `deno run`, each prints its own summary
#    bindgen bundle merge mod varscope jstyper dync_conformance dync_cross_runtime
#    outpath (2026-10-19, sw113: no command writes over its input; runs the INSTALLED wasmtk)
#    merge_layout (2026-10-19, sw109 / sw110 / sw112 / ld86: merged and bundled data layout)
#    tool_rows (2026-10-19, sw111 / sw115–sw118: dual exports, run argv, numeric args, Go -o, WIT names; 16)
#    wast_cli (2026-10-19, ld88: `wasmtk wast` exits 1 on an unlisted unbuilt module / 0 files; 4)

# 2b. hybrid + wasmmerge_guard are Deno.test-based — `deno run` runs NOTHING and exits 0
deno test --no-check --allow-read --allow-write --allow-run --allow-env \
  tests/hybrid_tests.ts tests/wasmmerge_guard_tests.ts     # expect 17 passed (13 + 4; 2026-10-13)
#     A hand-rolled gate script must switch to `deno test` for any file containing `Deno.test(`.

# 2c. typed_decl_tests + engine_tests + wast_runner_tests + golden_wat_tests (`deno run`); golden expects 559 / 0 diverged (2026-10-23, +`29_StringArgumentsAndFieldMethods`, +`28_TemplateHoles`, +`29_FieldArraysAndCallResults`, +`29_FieldInitializersAndImplicitConstructors`, +`28_ArrayNamedMethodsAndStringUnshift`; 2026-10-22, +`29_GenericAndStringClasses`, +`5h_CapturingCallbacks`, +`9_ArrayLiteralArguments`, +`63_StringMatrix`, +`44_FunctionArrayLiterals`, +`24_NullVersusUndefined`, +`7i_ConsoleWholeStructRefused`, +`29_ClassDispatchAndChaining`, +`5h_CallbacksChainsAndLoops`, +`63_ModuleGlobals2DAndBoolean`, +`28_StringsTuplesAndObjects`, +`5f_IncrementsAndCompoundForms`, +`5f_CompoundIndexSideEffectRefused` (fails on purpose: 10), +`4m_ExpressionGaps`; 2026-10-21, +`53_NumberParseRounding`; 2026-10-20, +`4l_MixedOperandTypes`, +`28_ArrayCallbackEdges`), 9 entries that fail on purpose (2026-10-19, +`28_SpliceItemReadsArrayRefused`, +`28_SpreadOfExpressionRefused`, +`15_FinallyStringReturnRefused`; `7i_NullishStringFieldRefused` removed with sw120 — `--record` does NOT delete a removed test's golden, delete it by hand); typed_decl 45

# 2d. the host gate (H39, 2026-11-20): every system call in src/host.ts → "every system call is in
#     src/host.ts"; its self-test (26 cases + 4 mutants of the real tree); and, AFTER
#     `deno task install`, the installed CLI's self-check (the installed permissions, not `-A`)
deno task check-host && bun scripts/check-host.ts --self-test && wasmtk --self-check

# 2e. the headers (H49, 2026-12-22), AFTER bindgen_tests, which rewrites 21 committed fixtures
bun scripts/check-headers.ts && bun scripts/check-headers.ts --self-test

# 3. the Go suites — ONE AT A TIME (see traps)
#    go_bindgen go_merge go_asyncify

# 4. wast_tests   → expect 288 files / 64506 assertions / 0 failures / 16 skipped / 0 unrunnable, "of which 33 passed on 23 module(s) lowered"
#    (as of 2026-09-30, binaryang 1.8.1; unchanged on 1.12.0, 2026-10-13, and 1.12.1, 2026-10-15) → "✅ ALL CLEAN". Should a known failure ever be pinned
#    again, "✅ ON BASELINE — N known failure(s) still standing" is the pass condition.
#    The known failures print in red every run by design; the gate fails only if a count MOVES.

# 5. engine_cross_check → expect 1359 pairs on baseline (2026-10-23, later), 0 regressed, 0 improved,
#    0 not in the baseline (re-recorded 2026-10-23: +189 pairs, the `36_*` modules and every test
#    added since 2026-09-30). A new corpus test adds unpinned pairs: re-record them deliberately.
deno run --allow-read --allow-run --allow-env --allow-write tests/engine_cross_check_tests.ts
#    Multi-engine (V8 vs wasmtime/wasmer/wazero). Absent engines skip, never fail.
#    An IMPROVEMENT fails too, until the baseline is re-recorded deliberately.
```

Always `deno task install` first, or the suites silently test the previous binary.

