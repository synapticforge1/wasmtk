# Compiler bug log

> **Split by size on 2026-11-20 (letter H38): this file is part 1 of 7.** The sections continue in:

- [compiler-bugs-2.md](compiler-bugs-2.md): from "Classification tally (H12)"
- [compiler-bugs-2b.md](compiler-bugs-2b.md): continued
- [compiler-bugs-3.md](compiler-bugs-3.md): from "Classification tally (H12) (continued)"
- [compiler-bugs-4.md](compiler-bugs-4.md): from "H12 Phase 0b, audit round 1 (2026-09-28): 28 silent-wrong + 8 loud, CONFIRMED BY"
- [compiler-bugs-4b.md](compiler-bugs-4b.md): continued
- [compiler-bugs-4c.md](compiler-bugs-4c.md): continued
- [compiler-bugs-5.md](compiler-bugs-5.md): from "H12 Phase 0b, audit round 1 (2026-09-28): 28 silent-wrong + 8 loud, CONFIRMED BY"
- [compiler-bugs-6.md](compiler-bugs-6.md): from "H12 Phase 0b, audit round 2 (2026-10-15): 33 silent-wrong compiler + 10 silent t"
- [compiler-bugs-6b.md](compiler-bugs-6b.md): continued
- [compiler-bugs-7.md](compiler-bugs-7.md): from "H12 Phase 0b, audit round 2 (2026-10-15): 33 silent-wrong compiler + 10 silent t"

> Closed sections (68) moved verbatim to [archive/compiler-bugs-to-2026-11-20.md](archive/compiler-bugs-to-2026-11-20.md) on 2026-11-20 (H38).

## OPEN sw238-sw242 (found 2026-12-15, fixing sw219/sw221/sw226/sw231)

- sw238 (silent): `console.log(ys, ys.pop(), ys)` prints `ys` before the pop; Deno evaluates
  every argument first (`[0n, 1n, 2n] 3n [0n, 1n, 2n]`, we print the first with `3n` in it).
- sw239 (silent, or a trap): a one-line `for` body with a block-local array literal,
  `for (…) { const d: number[] = [i, 9]; console.log(d); }`, traps "memory access out of
  bounds" (with `.map` on `d` it printed `[]`). The same body over several lines is right.
- sw240 (silent): a second statement on a line that goes on past it is lost:
  `const zs: number[] = [6, 7]; zs.forEach((n: number): void => {` … prints nothing.
- sw241 (loud, invalid module): `f(s) + "!"` where `f` is a string function value (`f: Fmt`).
- sw242 (loud): a callback that captures a top-level loop variable, `[10, 20].map((n) => n + i)`
  in a top-level `for`, "Unsupported expression: i" (through a variable too).
- Loud gaps seen (not numbered): a method on a call's result (`mk().map(f)`, `pick(true)(3, 4)`);
  `for…of` over a method's result or a literal; `const p: Op = pick(true)`; `for (const g of fs)
  g(a, b)` over a function array; a multi-line `console.log(` argument list.

## FIXED sw234-sw237 (found and fixed 2026-12-15, fixing sw219)

- sw234 (loud, invalid module): a `bigint[]` the program pushes to: the dynamic-array helpers
  took the element as `param $val i32` and stepped 4 bytes. Now i64 elements are 8 bytes and
  `i64` values in every helper (push, unshift, grow, concat, flat). Case:
  `4v_BigIntArrayHelpersConcat.ts`.
- sw235 (loud or silent): `console.log(a.pop())` (or `shift()`) of a number, boolean or bigint
  array: an invalid module, or 0 / 1 for a boolean. The console types it by the array
  (`consolePopType`). Case: `4v_ConsoleArrayValues.ts`.
- sw236 (silent): printing an array a method returns, `ns.map(f)`, `ns.slice(1)`, printed
  pointers for every element type; now `__arr_inspect` (console_log.ts). Case:
  `4v_ConsoleArrayValues.ts`.
- sw237 (silent): `concat` with a literal argument, `ns.concat([9, 0.5])`, read an f64 literal as
  integers (4.4e-323), and a `string[]` concat read raw memory. A literal argument is built in the
  array's element type (`concatArgWat`); a literal onto a `string[]` is refused (write
  `[...a, "z"]`). Cases: `4v_BigIntArrayHelpersConcat.ts`; typed_decl "concat of a literal onto a
  string[]".

## FIXED sw232 (found and fixed 2026-12-15, step F): `rows[v % 3].push(v)` with a `number` index

`buckets[v % 3].push(v)` on a `number[][]` was an INVALID MODULE: the row-push statement emitted
the index as f64 and used it as an address. Loud, pre-existing (any `number` index; the typed
dialect's `i32` hid it). Now both index operands go through `emitArrayIndex`. Case:
`63_ModuleGlobals2DAndBoolean.ts` under N5.

## FIXED sw233 (found and fixed 2026-12-15, step F): N5 diagnostics quoted the rewritten source

With the aliases read as `number` (a line-preserving pre-pass), a diagnostic quoted `number`
where the program says `i32`, and its search for the quote failed, so it lost the `-->` location.
Now the report searches the rewritten text (`SourceFile.searchText`) and maps line, column,
length and the quote back to the line as written (`alignCol`, `located`). Case: typed_decl's
"arrow without return type" (`--> …:4:1`, the original line).

Also found under N5, before it was the default (never released): wasMath `f32` calls built an
invalid module (an f32 call in an f64 slot): `wasmathF32` demotes the argument and promotes the
result; and `number[][]` could not print (a 2-D printer for i32 only): `$__print_2d_f64_arr`.

## FIXED sw231 (found 2026-12-14, fixed 2026-12-15): `.map(cb)` on an array LITERAL ignores the callback

`const sq: number[] = [1, 2].map((n: number): number => n * n);` printed `[ 1, 2 ]` (Deno
`[ 1, 4 ]`): the declaration paths read `= [1, 2]` as the whole initializer (an unanchored
regex) and dropped the call. `map`, `filter`, `sort` silent; `reduce`, `some`, `indexOf`,
`join`, `.length` refused. Fixed by a pre-pass, `hoistArrayLiteralReceivers` (wasic.ts): a
literal whose elements are all literals of one kind (number, string, boolean, bigint), followed
by an array method or `.length`, on a line that begins a statement, is bound to a temporary
declared on its OWN line just before it (on the statement's line it was lost when the statement
went on past the line: sw240). A literal that begins a declaration's initializer and cannot be
bound (an element that is a name, or a one-line block) is refused with the way round. A spread
literal keeps its own refusal. Cases: `4v_ArrayLiteralReceivers.ts`; typed_decl "a method on an
array literal of names".

## FIXED sw229 (found and fixed 2026-12-14, N3 arrays): `a[i] as number` of an f64 array

`const v: number = a[i] as number;` with `a: number[]` was an INVALID MODULE: the `as` path typed
every compound operand i32 and wrapped the f64 load in `f64.convert_i32_s`. Loud, pre-existing.
Now an element read takes its array's element type. Case in `4u_UndefinedArrays.ts`.

## FIXED sw230 (found and fixed 2026-12-14, N3 arrays): `q[0]! - 2` refused

TypeScript's postfix non-null `!` was dropped only at the END of an operand, so the binary
split read `! - 2` as a unary minus: "Unsupported expression" (`+` and `*` worked). Loud,
pre-existing. Now the source pre-pass drops a `!` right after a name, `]` or `)` that is not
`!=` / `!==` (outside strings and comments). Case in `4u_UndefinedArrays.ts`.

## FIXED sw227 (found and fixed 2026-12-14, N3): a method call omitting a defaulted parameter

`c.scale(3)` for `scale(v: number, by?: number)` (or `by: number = 2`) was an INVALID MODULE
("type mismatch in call"): every method call path emitted only the arguments written. The same
for a static method, a namespace function, `this.m()`, a chained receiver, a tag-dispatched
override, `new C(…)` (both the fresh and the static instance) and a string-returning function
or method. Loud, pre-existing (on `main` `e20db2b5`). Fixed: one `methodArgs` (wasic.ts) for all
of them: the explicit arguments (a string as its pair, N3's tag), then each omitted default.
Cases in `4t_UndefinedNumber.ts`.

## FIXED sw228 (found and fixed 2026-12-14, N3): an unwritten nullable field read as present

A class field `n: number | undefined` (or `| null`) that no constructor wrote had flag 0: `c.n
=== undefined` was false, `c.n ?? 7` gave 0. Silent. And an omitted field's flag said 1 (null),
so it printed `null` where JavaScript prints `undefined`. Now `$__new_<C>` and the static
instance set every flag to 2 before the constructor, an omitted literal field is 2, and a
field's flag is a KIND (`nullTestIsKind`): `=== null` and `=== undefined` tell them apart and
the text is `undefined`. Cases in `4t_UndefinedNumber.ts`.

## FIXED sw226 (found 2026-12-14, BG1; fixed 2026-12-15): a callback that captures a start-function local traps

FIXED with sw221 (its convention half, below). The by-value half: a top-level `let` OR `const`
declared `number` / `bigint` / `boolean` (or an alias of one; `SCALAR_TS_TYPE`, so never a class
pointer), with a computed initialiser, that a function uses (a lifted arrow is one by then; not a
member `.x`, not a function's own parameter `x`) is a module global (`parseModuleGlobals`): it
starts at zero, and `_start` declares `const __g_x: T = init;` (the declaration path, which a
method call or a bigint widening needs) then `x = __g_x;`. The arrow lifter's capture scan skips
it, as it skipped a literal one (ld96). Also fixed by it: a computed top-level `const` used in a
function was refused, "Unsupported expression: k" (on `570199f8` too). First tries promoted class
instances and made the initialiser a bare assignment: 8 corpus tests failed (`29_*`, `42_*`,
`4s_*`, `5h_*`, `18q`), each fixed before the gate. Cases: `4v_FunctionValueConventions.ts`
(number, bigint, boolean, `const`). The report as found:

```ts
const m: number = 5;
function tryIt(name: string, f: () => number): void { console.log(name, f()); }
tryIt("b", () => 1 + 1);
let x: number = m;               // initialised from another global: x is a local of the start
tryIt("x", () => { x += 1; return x; });
```
Compiles; runs `b = 2`, then TRAPS "table index is out of bounds" (Deno: `x = 6`). The same on
`768c1b23` (before BG1) and with `bigint`. With `let x: number = 5` (a literal) `x` is a module
global and the program is right. The start-function `x` is captured into a heap closure
(`$__anon_N__factory`, a pointer), and `tryIt` calls every `f` as a table index
(`call_indirect (local.get $f)`), right for the capture-free `() => 1 + 1` only. Two faults: the
mixed calling convention (sw221's family: capture-free arrows are lifted as plain functions), and a
top-level `let` captured BY VALUE (its `x += 1` would not reach the module's `x`). Loud (a trap),
not silent. Fix with sw221: a top-level `let` stays a module global whatever its initialiser, and a
function-typed parameter takes one convention. Test: the program above, number and bigint.


## FIXED 2026-12-11 (step B, full gate GREEN): sw217, a one-line top-level block is dropped

`{ const e: i32 = a + 2; console.log("one-line " + e); }` at module level compiles (exit 0) to
nothing: Deno prints `one-line 5`, the module prints only the statements around it. The same block
written over several lines is refused (`Unsupported statement: {`), as it should be. A fall-through
(the worst class). **Cause:** `emitStatement`'s terminal fallback skips `/^\{.*\}[,;]?$/` as an
object-literal fragment, so the block became a WAT comment, at module level and in a function.
**Fixed:** a line whose `{` is followed by a statement (a declaration keyword, a control keyword,
`console.`, a call, an assignment or `++` / `--`) is a statement block and is refused like the
multi-line form. Bare blocks stay unsupported (block scoping is a feature). Test:
`5e_OneLineBlockRefused.ts` (`@expect-fail: compile`).

## FIXED 2026-12-11 (step C, uncommitted): sw223, "the output is the input file" for another file

`wasic 1_signals.ts -o 1_signals.wasm` in a scratch folder refused: "the output '1_signals.wasm'
is the input file". `host.samePath` compares the files' `ino` / `dev` (sw113, to catch a hard
link); on Windows the 64-bit file ID arrives through Deno's `node:fs` ROUNDED past 2^53 (even with
`bigint: true`), and `1_signals.ts` and `1_signals.wat` (the WAT beside the output, also checked)
shared the rounded 9570149209104140. Loud, but it refuses a good compile, at random, by file IDs
(found by `pncheck --n5`). **Fixed:** an exact (safe-integer) ID decides as before; a rounded one
says "the same file" only with what a hard link shares too: both linked more than once, the same
size, mtime and birth time. outpath's hard-link case still refused (23 / 23). No corpus test: the
IDs a folder gets cannot be arranged.

## FIXED sw225 (found 2026-12-11, step E): a literal-led comparison side was computed in i32

`if (2 / n > 0)` with `n = 7` (a `number`) printed the false branch, `1 / w > 3` and `10 / w > 33`
too, and `1 / zero > 0` trapped ("float unrepresentable in integer range"). The binary-op
emitter typed a comparison side that STARTS with a literal by the context (i32 in a condition),
so the quotient was truncated (`i32.trunc_f64_s`). The same for a compound right side
(`0 < 2 / n`). Silent wrong, with and without the switch, so on 3.0.0 too. Found writing step
E's `%` tests. Fix (wasic.ts): `compoundNumType(s, locals)` types such a side: f64 for a float
literal or an f64 / f32 name inside, i64 for a bigint literal or an i64 name, f64 for a
top-level `/`, else none (an i32 `2 * k < 7` stays i32); the `_lhsParenType` block now runs for
a literal-led left side too, and `rhsKnownFloat` asks it for a compound right side. Test:
`4r_LiteralLedFloatCompare.ts` (conditions, `1 / 0`, `0 / 0`, a declaration, a `while`, a
ternary, an `&&` chain, i32 sides), against Deno with the switch on and off.

## FIXED sw224 (found 2026-12-11, step D): a float `%` evaluated its dividend twice

The f64 `%` is emitted as `a - trunc(a / b) * b` with `a` written out twice, so a dividend with a
side effect runs twice: `f() % 2` calls `f` twice (`k` = 2, Deno 1); `j++ % 2` with `j = 5.5`
gives `-0.5` and leaves `j = 7.5` (Deno `1.5`, `6.5`). Silent wrong, with and without the number
model's switch (the same code path), so on 3.0.0 too. Also a cost: b1's `(acc + …) % 1000003`
computes the whole sum twice. Fix: evaluate the dividend (and the divisor) once into a local; it
belongs with step E's exact float `%` (sw145), but is a bug now.
Fixed 2026-12-11: `floatRemF64` (console_log.ts), used by wasic and the printer: inline, each side
through `local.tee $__clt_f64_rem<d>a` / `<d>b`, declared by the `$__clt_*` body scan; `<d>` is
the nesting depth (later the same day the result takes the dividend's sign with `f64.copysign`,
sw145's -0 part, and that read of `a`'s temporary comes after `b` runs, so a `%` inside `b` must not
share it). Also fixed on the way: `const r: f32 =
a % g()` (an f32 slot, a `number` call) was an invalid module. Test: `4q_FloatRemainderOnce.ts`
(declaration, print, template, loop condition, f32, `%=`, nesting, a method, a closure, async).

## FIXED sw222 (found 2026-12-11, step C; fixed by refusal, owner's option (c)): an imported `.wasm` module's own heap met wasic's

`18_Multi-ScopeScaleAndMemoryLongevityTest` imports `18_symbol_table.wasm`, whose `insert_symbol`
bump-allocates 12-byte entries from its own global (131072 = 128 KiB) upward in the ONE shared
memory; wasic's heap starts after the data and grows upward too. Nothing kept them apart: past
131072 wasic's heap overwrote the table and `lookup_symbol` returned -1 (silent corruption).
Latent before step C; exposed when 9b made the test's inline record `{ namePtr: number; … }` f64
fields. Options were (a) reserve a stated region and seat `$__heap_ptr` above it, (b) a loud trap
in `$__malloc` at 131072, (c) refuse the merge. The owner chose (c) (2026-12-11).
Fix: `mergeWasmWat` (wasmmerge.ts, the no-unification mutable-global branch) refuses a module
whose global BOTH bump-allocates upward (`global.set N (i32.add …)`, folded or flat) AND is read
into a local used as a store address: "wasmmerge: '<prefix>' keeps its OWN heap … (sw222)", with
the fix (allocate through the importer, or keep the module standalone and call it as an instance
via WIT / bindgen). A counter global and a down-growing stack pointer still merge. Both wasic merge
sites now fail the compile on a `wasmmerge:` error, with its message (it was downgraded to a
"skipping" warning). Golden: `18` records the refusal.
9b's fix (inline-type `number` → f64) is on by default again. Tests:
`tests/wasmmerge_guard_tests.ts` (the bump module refused; a counter and a stack pointer merge),
`18_Multi-Scope…` marked `@expect-fail: compile` (the refusal, with its message).

## FIXED sw221 (found 2026-12-11, step C; fixed 2026-12-15): an arrow declared with a function-type alias

FIXED. The root was two calling conventions for a function value: a plain function's table index
(a named function, a capture-free arrow) and a closure pointer (a heap block, word 0 its
trampoline's table index). A parameter typed by an alias was called as a closure, one typed
inline as an index; the caller passed whichever its arrow was. Now every call through a function
value (`fnValueCallWat`, wasic.ts) tells them apart at run time: `$__fn_split` is the heap start,
which is at least the table's size, so below it is an index (`call_indirect` of the plain type),
at or above it a closure (the trampoline, with the pointer first). A string argument is its pair
in both. The console fallback types the typed `if` as it typed the `call_indirect`. A MODULE-level
`const half: Scaler = (v: number): number => …` (all parameters typed, no top-level variable
used: a capturing one, `() => describe(co)`, stays the closure) drops the annotation, so it is
lifted as the function `half`. Every call through a function value pays a compare and a branch,
and its argument WAT is written twice (one branch runs). And `closureTypedVars` is keyed by
name across functions: a call prefers the current function's own parameters
(`currentParamFnSigs`), and a local function-typed declaration drops a stale entry of its name.
Golden: 30 entries re-recorded, every change the dual call (`$__fn_split`, the `if`, its
function types). Cases:
`4v_FunctionValueConventions.ts`. The report as found:

`type Scaler = (v: number) => number; const half: Scaler = (v: number): number => v / 2;` — the
annotation names the alias, and the variable is typed by `mapType("Scaler")`, a number. Three
faces, the same on 3.0.0 and typed (`f64`), so not the number model's:
- at module level, called: `half(5)` → "undefined func `$half`" (loud);
- at module level, passed to a function taking a `Scaler`: an INVALID module (`local.set` of the
  f64 local `$half` gets the closure's i32);
- inside a function, passed on: compiles, and TRAPS at run time, "indirect call type mismatch"
  (Deno prints 5) — the worst of the three.
- a module-level arrow WITHOUT the annotation, passed to a closure factory, `doubler(half)(5)`
  (`doubler(f: Scaler): Scaler { return (v) => f(v) * 2; }`): compiles, and TRAPS, typed "call
  stack exhausted" (3.0.0 too), plain "out of bounds table access".
- the root, it seems: an arrow that CAPTURES NOTHING, passed as a value to a function taking a
  closure, inside a function too: `const half = (v: f64): f64 => v / 2; doubler(half)` traps
  ("indirect call type mismatch", 3.0.0 and typed); `const k: f64 = 2; … => v / k` (a capture,
  so a heap closure) works. The capture-free arrow is lifted as a plain function, not a closure.
A capturing arrow inside a function works, and so does a
`const g: Scaler = makeScaler()` call result inside a function (`5e_ClosureToClosure`). The fix:
a declaration whose annotation is a `namedFuncTypeAliases` entry (or an inline `(…) => T`) is a
closure pointer, i32, with the alias's signature for `call_indirect`, at both pre-scans. Test: the
three faces, typed and plain.

## FIXED sw219 (found 2026-12-11, step B; fixed 2026-12-15): a class instance's array FIELD prints its pointer

FIXED: the struct-field lookup the console uses (`withFieldArrays`, wasic.ts) gives an array
field's element kind (`arrayElem`), so `b.items`, `r.xs`, `this.ns` print through
`__arr_inspect`, every element kind; a 2-D or struct-array field is refused ("printing a whole
2D array is not supported yet; print its elements"). Cases: `4v_ConsoleArrayValues.ts`. The
report as found:

`console.log(b.items)` (`items: number[]` or `i32[]`, a field of a class instance `b`) prints the
heap address (`268`), alone or among other arguments; `console.log(b)` prints the array correctly.
Silent wrong; the same on 3.0.0, so not the number model's. The console printer types `b.items`
as an i32 field, not as an array; it needs the field's array element type (and the
`__arr_inspect` route `console.log(b)` already takes). Test: a field array of each element type,
alone and with other arguments.

## FIXED 2026-12-11 (step B, full gate GREEN): sw220, an f64 array literal laid out as i32 words

An inline array literal stored where the element type is f64 / i64 was built with 4-byte i32
slots: a class field `items: number[] = []` (or `f64[]`, typed) got a 40-byte block whose
capacity `push_f64` read as 8 doubles, so pushes overran the next allocation (garbage elements,
silent); `this.f = [...]`, `obj.f = [...]`, `v = [2.5]` (a local or module array) were refused as
float-to-int; a `T[][]` literal ARGUMENT always built i32 rows (`t([[1, 2], [3]])` read garbage).
Fixed: `fieldLitType` / `arrLitAssignType` pass the element type to the literal builder at the
three field stores and the two simple assignments, `literalArgType` covers `T[][]`, and the 2-D
builder lays rows out as f64 / i64 when asked. Tests: `4o_NumberModelStepB.ts`.

## FIXED 2026-12-10 (full gate GREEN): sw218, a variable shared with a local closure is two copies

Two causes, both in the capture analysis: the Phase 5h / ld96 box analysis skipped every
`const f = (…) => …` line, so (a) an expression-body closure VALUE (`__anon_N__factory(b)`) took a
copy at creation, and (b) a block-body arrow lifted to a named function (`$inc`) got each capture
as a by-value PARAMETER. Fix (`src/wasic.ts`, parseFunctions' box analysis and
injectClosureCaptures): a declared i32 / boolean / f64 local or parameter that a local arrow
captures and that is assigned anywhere after its declaration joins `sharedMutableCaptures` (the
function keeps it in a heap cell, sw48 / sw53); a lifted arrow takes such a capture as its CELL
(`boxedCaptures`, as `__anon` closures do), and its direct callers pass `__boxref` (new helper
`captureArg`, both call sites). A capture of a type a cell cannot hold (f32, string, pointers)
written at or after the closure's declaration is REFUSED (named diagnostic, sw218) instead of
copied; written only before it, it still compiles (the copy is right). Tests:
`5h_LocalClosureSharesVariable` (both directions, i32 / f64 / bool / a parameter, multi-line body,
a loop, three closures on one variable; `bc1e0c9e` prints `10 10`, `4`, `5 false 10 0`, now = Deno)
and `5h_LocalClosureUnsharableRefused` (f32, `@expect-fail: compile`). Golden: only the 2 new
entries. Still open, loud: a local closure capturing a STRING builds an invalid module
(`undefined local $s_ptr`) → next-work.

### The bug as found

A closure held in a LOCAL (`const read = (): f64 => b;`, `const inc = (): void => { m += 1; };`) and
called in the same function that also reads or writes the variable: (a) the outer function's
`b += 1` after the capture is not seen by `read()` (10, Deno 11); (b) `inc()`'s `m += 1` is not
seen by the outer `return m` (10, Deno 11). i32 and f64 alike; v3.0.0 gives the same (not a
regression). The 5h corpus passes because its closures are returned in an object (a factory),
where only the closure touches the cell. Silent: exit 0. In one file with other closures the same
`m += 1` was instead refused (`Unsupported statement`), so the capture analysis differs by
context. Fix: the outer function must read and write the same heap cell once a local closure
captures a variable it mutates (or that the closure mutates); a corpus program with both shapes,
both types. Before step B (it is the capture code step B touched).

## CLOSED 2026-11-27: RH2 (review round 7), fixed in binaryang 4.2.0 (letter C48)

A chain of dependent statements in one function (`x = x * 3 + a - 2;` ×N) is sunk by binaryang's
simplify-locals into one tree N deep: N ≥ 1000 → binaryang's named "nests deeper" refusal; N = 20000
(420 KB, under the 1 MiB source cap) → V8 out-of-memory abort, no named error. 20000 independent
statements compile. Not catchable in wasmtk (the optimizer is synchronous; V8 aborts the process).
Verified on 4.2.0: N = 1000 / 8000 / 20000 compile in 1 / 5 / 14 s with Deno's output; full gate green.
