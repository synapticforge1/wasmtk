# Compiler bug log

> **Split by size on 2026-11-20 (letter H38): this file is part 1 of 7.** The sections continue in:

- [compiler-bugs-1b.md](compiler-bugs-1b.md): the FIXED sections sw218-sw237 (split 2026-12-15)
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

## FIXED sw238-sw247 and the gaps listed with them (2026-12-15, branch `fix/compiler-bugs-sw238-2026-12-15`)

Owner: "fix the item 4 and 5 compiler bugs". Every case below matches Deno; every one failed on
main (checked with main's compiler from a worktree).
- sw238 (silent): `console.log(ys, ys.pop(), ys)` printed `ys` before the pop. sw68's hoisting
  (every argument into a temporary first) now also fires for a helper that changes an array
  (`$__dynarr_pop|shift|push|unshift|splice|sort|reverse|fill|copywithin`, `$__ta_fill|set`;
  console_log `USER_CALL`). Case: `4v_ConsoleArgValues.ts`.
- sw239 / sw240 (silent, a trap, or a refusal): many statement paths read one line as one
  statement. A pre-pass, `splitStatementLines` (wasic.ts, before sw231's), puts a statement after
  a `;` on its own line (outside every bracket and every brace opened on the line; never on a `do`
  line), and opens a one-line CONTROL block (`if` / `for` / `while` / `else` / `do` / `try` /
  `catch` / `finally`) over several lines when it declares something or holds more than one
  statement (a one-statement block stays, and what follows its `}` goes on its own line; a
  function's or arrow's body stays). A block whose `{` has a statement after it and closes on a
  later line is opened too. Found by the mutants and fixed with it (PRE-EXISTING): a one-line
  `if (c) a; else b;` and `case 0: a; b; break;` were refused (the `else` / `case` exclusions
  went); `if (c) { n++; } const z = …` lost the declaration (an invalid module). Golden: ONE
  entry moved, `63_GapSingleLineLoopArray` (two local declarations swapped order). Case:
  `4v_StatementLines.ts`.
- sw241 (loud, invalid module): `f(s) + "!"` of a string function value: `fnValueStrCallWat` in
  isStringExpr, the concatenation operand and emitStringPtrLen, and inferExprType types the call
  `string` (a declared template's hole, `` `<${f("x")}>` ``, was built as a number, an invalid
  module; a ternary branch was refused); a console comparison of one, `f("a") < f("b")`, goes to
  wasic's emitter (it was refused). The sw221 declaration path now checks the call closes at the
  end (`f(s) + "?" + f("y")` was read as one call). Case: `4v_FunctionValueCalls.ts`.
- sw242 (loud): an arrow capturing a loop counter or a `for…of` binding (in any function, not only
  top level): the arrow lifter's outer scope now holds loop-header bindings (a counter is i32
  unless annotated; a `for…of` binding takes a known scalar array's element type).
- sw243 (silent, PRE-EXISTING): `console.log(ss.shift())` of a `string[]` printed `260`.
- sw244 (loud): `ss.push("c")` of a `string[]` as a VALUE: an invalid module or refused.
- sw245 (loud): `const r: string = ss.pop()` / `ss.shift()` refused.
- sw246 (silent, PRE-EXISTING): a discarded `ss.shift()` on a `string[]` moved 4-byte halves of the
  (ptr, len) pairs and scrambled the array (the generic helpers stepped 4 bytes). sw243-sw246:
  `$__dynarr_pop_string` / `$__dynarr_shift_string` move 8-byte pairs, return 1 when they removed
  one (an empty array is left alone) and leave the element in `$__str_ret_*`; a value use traps on
  an empty array, as a number array's does. `ss.pop() + "?"` as a concatenation operand was an
  invalid module (the call split as a (ptr, len) pair): its own operand branch. Case:
  `4v_ConsoleArgValues.ts`.
- sw247 (silent or invalid module, PRE-EXISTING): an array LITERAL as a console argument,
  `console.log("b", [1.5, 2])`, printed a pointer: sw231's pass binds it to a temporary too.
- Gaps fixed: `const p: Op = pick(false)` (`returnsFnValueCall`); `pick(true)(3, 4)`
  (`fnResultCallWat`, a `$__clt_i32_fv<depth>` temporary; inferExprType and the binary
  operator's left type read the returned function's result); `for (const g of fs) g(a, b)` over a
  function array and a function-array PARAMETER `fs: Op[]` (`funcArrSig`); a multi-line
  `console.log(` (`joinMultiLineConsoleCalls`, line count kept); `for…of` over a method's result,
  a call or a literal, and a member of a call's result, `mk().map(f)` / `mk().length`
  (`hoistArrayExpressions`: a temporary on its own line, typed from the source's declarations,
  only where it keeps the evaluation order: never after `&&` / `||` / `??` / `?` or another call).
  Cases: `4v_FunctionValueCalls.ts`, `4v_ArrayExpressionBindings.ts`.
- sw248 (silent, and an invalid module; PRE-EXISTING, found writing the mutants' cases): block
  scoping (`renameShadowingDecls`) renamed only a NESTED redeclaration. (a) A block's name declared
  again LATER at the body's own level, `if (a) { const t: string = "two"; … }` then
  `let t: number = 2.5;`, was one local: the block printed `2.5`. Body-level names are collected
  first; a block's same name is renamed. (b) Two loop counters of one name and two types,
  `for (let k = 0 …)` then `for (let k: number = 0.5 …)`, shared the first's local: an invalid
  module. A sibling declared with another type, inside a block, is renamed; a loop without braces
  (`for (let k …) s += k;`) has its line as its scope. Case: `4v_StatementLines.ts` (the end).
- sw249 (silent, PRE-EXISTING): `console.log(isBig(2)(5))`, a call of what a CLOSURE FACTORY
  returns, of a boolean, printed `1`: inferExprType types it by the returned arrow's result
  (`returnsFnValueCall(…, factories)`: an inline-typed factory keeps no type name), and console
  takes a call of a call's boolean from wasic. Case: `4v_FunctionValueCalls.ts`.
- Mutants: 57 run over the branch's changes (scratchpad lists); every survivor was either caught
  by a new case or its code removed (5 pieces), except ONE kept on purpose: `.map` without an
  annotated callback result is not bound by `hoistArrayExpressions` (with the guard gone, the
  unannotated `for (const b of vs.map((v) => v > 1))` traps "function signature mismatch"; with it,
  a refusal).

## FIXED audit round 3 (item 5): sw143-sw193, ld115-ld117 (2026-12-15, same branch)

Rows in [compiler-bugs-5.md](compiler-bugs-5.md). Round-3 repros (`scripts/phase0/round3/`
codegen, console, fallthrough): 80 MATCH / 18 DIFFER before; 117 MATCH, 0 DIFFER after (the 73
left are refusals of unsupported forms, ld116 / ld117's gap lists). Cases: the `4w_*.ts` files
(nine) in `tests/wasi/wasm_wasi/`.
- Compiler, silent: sw143 (accessors dispatch by tag: `accessorCallWat`, `getterLookup`; an
  inherited setter through `resolveMethodFunc`), sw147 (`$__str_repl_expand`, replaceAll grows),
  sw148 (trim `\v\f`), sw153 (`indexOf` / `includes` / `startsWith` / `endsWith` from a position;
  array `indexoffrom_T` / `samevalfrom_T`), sw154 (an escaped `${` in a template), sw155 / sw156
  (`normalizeTypeForms`: `readonly T[]`, `Array<T>`, an alias of a primitive, of a primitive
  array (`type Vec = f64[]`, f172), a union of string literals is a string (f170)), sw157 (an
  object in a string context is its `toString()` or `[object Object]`; a function name is
  refused, its source text is not kept), sw158 (enum concat), sw159 (`$__cbuf_join_bool` / `_i64`
  / `_rows`), sw161, sw164 (`arithIsFloat`), sw165, sw166 (`L || R` of strings), sw168 (console
  `%s %d %i %f %c %%`; `%o %O %j` refused), sw169, sw193 (a `Uint32Array` element reads unsigned,
  a number: `f64.convert_i32_u`, console `$__u32_load`).
- Compiler, loud: ld115 (`Boolean(x)`, `Number(x)` typing, string `.length` widening), ld116
  (optional string params: the "undefined" text; `needsUndefStr`), ld117 (rest params packed;
  reduce's index argument `_ix`/`_ixf`; f121, f134 `this.m(a) + this.m(b)` read as one call),
  sw191 (a function returning a value with no return type is REFUSED: it was void, an invalid
  module / `undefined`; a closure factory, which returns an arrow or an object of arrows and is
  inferred, is not refused: a first cut did, and the gate's wasi run failed 14, e.g. 5e_, 5h_). PRE-EXISTING, found on the way: a float index expression in console,
  `xs[k - 2]` (an invalid module).
- Tools: sw170 (WIT keywords `%`-escaped: witgen, wasic's `generateWit`, bindgen reads them),
  sw171 (`run lib.wasm addd` names the missing export; a bare `run lib.wasm` of a library stays
  silent, at parity with wasmtime: the engine baseline's `18_symbol_table` matches it), sw175
  (unknown flags, a bad `--lang`, a switch of another command refused; not for Rust verbs),
  sw176 (u32 / u64 lift unsigned), sw177 (a string import parameter decoded; an import's
  string / option / `any` result refused), sw178 / sw180 for the wasic merge (a start function runs
  from `$_start` or as the library's `(start)`; a mutable global moves only when it is a stack
  pointer: starts ≥ 1024 and is decremented), sw182 / sw183 (zig: imported files' `export fn`s;
  a relative `-o` from the working directory), sw184 / sw185 (wast: `nan:arithmetic` bit-exact;
  the known-unbuilt ceilings apply to the vendored corpus only), sw186 / sw187 (tsbundle: a key or
  field named like an import is kept, a shorthand `{ add }` keeps its key; `./x.js` is x.ts),
  sw188-sw190 (jstyper: comments, `x => …` / `function (…) {…}`, a declared function with no JS
  body named, JS defaults kept), sw191 / sw192 (hybrid: no return annotation stays in the host;
  a routed function's defaults are supplied by the runner). sw172 / sw173 were already fixed (H10).
- Guards kept on purpose (their mutants survive): M63 (replaceAll grow: memory safety, not
  observable with the bump allocator), M80 (join scanner: guards a newline-in-template change),
  M123 (a message label), M164 (the function-in-string-context refusal).
- A tool slip, recorded so it is not repeated: the scratchpad `fmthunks.ts --apply` used
  `String.replace` with a string, which turns `$$` into `$`; it dropped `$` from applied hunks and
  two imports. Caught by `deno check` and repaired before any gate (each file rebuilt from its
  formatted copy with main's own regions put back; `fmt(result) === fmt(original)` checked).

## FIXED sw250 (2026-12-22, branch `fix/compat-gate-shadow-2026-12-22`): a function's name is its own

Owner: "fix the compatibility self-test and the silent string bug". A local or parameter with the
name of a module-level variable (a string above all) was looked up by NAME in the module's maps at
some 60 places, several before `locals`: it wrote the module's global and read its own never-set
local (a length of 0, NaN, an invalid module). Of the first 30 probe cases main got 18 silently wrong.
- **Fix, at one place:** `emitFunction` hides from the five module maps every name the function
  declares (`ownNames`) while it is emitted, and restores them after. sw70's
  `fnShadowedGlobals` (arrays only) is gone. A BLOCK's declaration of a module name is renamed
  (`renameShadowingDecls`, `moduleNames`), so the rest of the function still reads the module's.
- **Pitfall:** the first cut made a callback that captures a shadowing string read the MODULE's
  variable, silently. A lifted arrow now carries `enclosingNames`; such a capture is refused, as
  the same capture without shadowing is.
- Tests: `5e_ShadowedModuleNames`, `5e_ShadowedCaptureRefused`. Mutants 3 / 3 killed (the hiding, the
  block rename, `enclosingNames`).

## FIXED sw251-sw256 (2026-12-23, branch `fix/compiler-bugs-sw251-2026-12-23`)

Owner: "I agree" (to fixing sw251 and sw252 before the 4.0.0 review). All silent, all on main; of
32 harder probe programs main got 5 right.
- **sw251, wider than first noted:** an array changed through a PARAMETER, or by a callback that
  captures it. `push` wrote 4-byte slots into an f64 array; the caller's length and address were
  fixed at compile time; a full array MOVES, and only the callee's variable followed.
  `planSharedArrays` groups the variables that can hold one array (argument and parameter, capture,
  `b = a`, a returned array) and marks the groups whose length changes: they use the heap layout,
  and where the array can move, its old block forwards to the new one (capacity word: sign bit and
  address) and each read goes through `$__arr_fwd` (`followMoved`). Other programs are unchanged
  (golden: 2 of 606 moved). An argument the callee only reads is NOT shared, nor is a local array handed
  over by `return`: a first cut marked those too and changed 14 programs.
- **Pitfall:** a new block must not be followed while its header is written (its capacity word is
  whatever was in that memory).
- An array FIELD or element passed to a function that adds to it is REFUSED (it has no variable to
  follow the array with). The way round: a variable, then assign it back.
- sw252: a module-level `T | null` set in a function stored the value and not the flag; a
  `string | null` one was an invalid module (now a (ptr, len) pair, (0, 0) when null).
- sw253: `console.log(a.length)` of a numeric array parameter printed 0.
- sw254: `m.push([5, 6])` on a 2D array of numbers built the row with 4-byte slots.
- sw255: `console.log(y.join(" "), f(y))` joined after `f` had changed `y` (now `$__arr_copy`).
- sw256: a statement calling a function whose name starts with `return` (`returned();`) compiled as
  `return`; `elsewhere();` after an `if` block in a one-line body was dropped. Found because a
  test function was called `returnedOnly`.
- Tests: `9_SharedArrays`, `9_ReturnedSharedArray`, `9_SharedArrayFieldRefused`, `24_ModuleNullables`,
  `5e_KeywordLikeNames`. Mutants: 22, all killed.

## FIXED sw257-sw261 (2026-12-23, same branch)

Owner: "fix sw257". All silent, all on main.
- **sw257, wider than first noted:** an array held by a SLOT (a field, a tuple's element, a row of a
  2D array) and by a variable or another slot: once it outgrew its block, the other holder kept the old
  one. `planSharedArrays` now has slot nodes: one per field NAME (whatever the object), one for all
  rows. A load from a slot whose array can move goes through `$__arr_at` (`fieldLoadOp`;
  `followRows` for rows). `nodesOf` reads an expression's holders (names, fields, rows, calls,
  `c ? a : b`), which also fixed plain variables sw251 missed: `c ? x : y`, `return c ? a : b`,
  `if (c) { y = x; }`, a parameter the callee returns.
- Not shared: a local put in a slot as its last use (`const row = []; …; m.push(row)`, `lastUse`),
  so building rows stays as fast as before.
- **Pitfall:** the grouping is by name, the FOLLOWING must be by type: a number's local or field of the
  same name must never go through `$__arr_fwd` (it reads memory at that number). `defOf` finds it.
- An array field passed to a function that adds to it now works; sw251 refused it. A class's STATIC
  array still is refused (`9_SharedArrayFieldRefused`).
- sw258: `const m: i32[][] = [x, y]` had no rows, and `m[1] = x` was not stored as a row.
- sw259: `t[0].length` of a tuple's array printed 132; a number[] taken out by `const [xs, n] = t` or
  `const { v } = o`, or built by `return { v: [1, 2] }`, had 4-byte slots; a `string[]` element read
  through a struct built at run time read address -3.
- sw260: a tuple literal as an argument, `pr([4, 6])`, was built as an array.
- sw261: a literal inside a literal's element, `sum([sum([1, 2]), 5])`, lost the outer pointer
  (`keepArrTmps`).
- Tests: `9_SharedArrayFields`, `9_SharedArrayRows`, `9_SharedArrayPaths` (one field name per way of
  sharing: with one name for all, a missed link is hidden by another), `9_TupleArraysAndLiteralArgs`.
  Mutants: 30, 29 killed; the last is the null check in `$__arr_fwd`, kept as a guard.

## FIXED sw262-sw264 (2026-12-23, same branch)

Owner: "fix sw262". All silent, all on main.
- **sw262, wider than first noted:** a whole 2D array printed one line, whatever its size. It now goes
  through the object writer (`inspWriterFor` of a `T[][]`; `$__print_2d_*` are gone), so columns, wide
  arrays and the 100-row limit are Deno's. The same way: boolean, bigint and string rows and a 2D
  array beside other arguments (were refused); `m[0]`, `m as T`, `[a, [3]]`, `c ? m : k`, a
  function's or method's result, `o.rows` and `o.rows[0]` (`nestedArrayTarget`; most printed an address).
- Refused, with the reason: the rows a 2D array's own method gives (`m.slice(1)`; prints since sw266), a 2D array
  of a string enum, a CLASS's 2D field (it has no `arrayElemType`, so a moved array is not followed).
- sw263: an array literal RETURNED takes the declared element type. `return [[1, 2], [3]]` had 4-byte
  rows; so had an arrow's or a method's `return [1, 2]`, `return c ? [1, 2] : [3]` and a class's
  `this.rows = [[1, 2]]`. Found because printing a call's rows, refused before, showed them.
- sw264: a module-level 2D array that functions read had an empty LOCAL of its name in `_start`, which
  `f(g)`, `g = k`, `g.push(…)` and `g.splice(…)` used; and `for (const v of xs)` in a function ran no
  times over a module-level array.
- Tests: `9_Print2DArrays`, `9_Print2DResultRefused`, `9_ReturnedRowsAndModuleArrays`. Mutants: 18, all killed.

## FIXED sw265-sw268, sw271, sw272 (2026-12-23, same branch)

Owner: "commit then fix sw265 to sw268". All silent, all on main; each reached further than first noted.
- **sw265:** sibling blocks' arrays, objects and tuples of one name shared the last literal.
  `renameShadowingDecls` now renames a later sibling whose literal differs.
- **sw266:** the methods of a 2D array treat a row as a 4-byte address (`methodArrayInfo`,
  `methodRecvWat`; `$__arr_rows_now` refreshes the slots when rows can move). With it: a lifted arrow's
  array / struct parameter keeps its type (`r[0]` read 0), `map` / `reduce` to another type
  (`mapR_T`, `reduceA_T`: a trap on main), `r === m[0]`. Refused: `sort()` with no compare function,
  `flatMap` on rows, printing `m.at(0)` (may be undefined)
- **sw267:** a string array literal's elements may be any string expression (`strElemStores`), in a
  declaration, an argument, a return, a struct field, a 2D row. The literal ends at its own bracket.
  The literal splitters skip strings (a comma or brace in a text cut the element or the field)
- **sw268:** `stringEnumVars` holds a name's enum type, `E` / `E[]` / `E[][]`, scoped per function;
  `stringEnumTextWat` gives the text of an element, a field, a call or a `join`. An enum mixing
  strings and numbers prints by element; a whole array of one is refused, and so is `es.sort()`
- **sw271:** `xs = [5, 6]` on an array declared from a literal changed nothing (reads used the
  literal's address).
- **sw272:** an empty literal reserved 4-byte slots: two `string[]` fields set to `[]` overwrote each
  other (a trap after 5 pushes or so).

## OPEN, SILENT: sw269, sw270, sw273 (found 2026-12-23 fixing the above, on main too)

- **sw269, the widest:** an array, object or tuple literal of constants is ONE static block, not a new
  one each time it runs. In a loop or a function called twice, `const k: number[] = [7, 8]; k[0] = 9;`
  reads 9 the second time; `return k` gives every caller the same array; `all.push(k)` pushes one.
  Only arrays with a growing or listed method, and literals with a run-time element, are new each time
- **sw270:** `const t: [number, string] = [1, "a"]; console.log(t[0], t[1])` prints memory after `a`.
- **sw273:** `console.log(es, es.pop())` of a string-enum array prints `es` as it was before the pop:
  its text is built when its turn comes, Deno's after every argument has run

Loud, found with these: in a function, printing a number that an arrow changed
(`xs.forEach((v) => { t += v; }); console.log(t)`) builds an invalid module; a `console.log(` over
several lines with arrow arguments is refused; so are arrows declared `: number[]` as arguments.

## OPEN, loud (found 2026-12-22 / 23, on main too)

- `s.length` and `s += "!"` on a module-level string inside a function; a callback capturing a
  string ("undefined local variable", a poor message); a `forEach` callback changing a captured
  local, and a returned arrow over a captured string (both "invalid module"); a factory's `n += 1`
  on a captured parameter.
- `a.sort(…)` on an array parameter ("Unknown function 'a.sort'"); a NAMED arrow capturing an array
  (`const add = (v) => { out.push(v); }`); `} else f();` after a block; `[...x].length` and
  `f(f(x)).length` in console.log.
- `m.forEach((row: i32[]) => …)` on a 2D array traps ("function signature mismatch"); `m.pop()!` into
  a row is an invalid module; `const [r0, r1] = m`; `bs[1].items.push(v)`; `o.items[0] = v`;
  `o.items.length` in a function when `o` is a top-level object; `for (const v of o.items)`;
  an arrow declared `: number[]` as an argument, or as a one-line body inside a function.

## OPEN (found 2026-12-15, with audit round 3)

- Loud, PRE-EXISTING: `ss[1][0] + 1` in console; a `switch` on a string field; `ws.join(sep)` on a
  string rest parameter; `ys[ix[0]]` (a nested bracket in an expression; as a store target it
  works); a `string[]` literal with a variable element (`["up", dv]`, refused with the way round).

## OPEN (found 2026-12-15, with sw238-sw249)

- Loud, PRE-EXISTING: a block inside a `case`, `case 2: { n += 1000; break; }` (in any layout),
  "Unsupported statement: {".
- Loud, PRE-EXISTING: `do i++; while (i < 3);` on one line.
- Loud, PRE-EXISTING: a module-level `let s: string` updated by `s += "!"` is refused when an
  earlier function has a PARAMETER named `s` ("Unsupported statement: s += …").
- Loud: `for (const b of vs.map((v) => v > 1))`, a `.map` whose callback result is not annotated,
  "Unsupported statement" (see the kept mutant above).

- Loud, PRE-EXISTING: `function names(): string[] { return ["a", "bb"]; }`, "Unsupported
  expression: "a"" (a string-array literal returned directly; through a local it works).
- Loud, by design of the binding pass: a call's member after `&&` / `||` / `??` / `?` or after
  another call on the line (`console.log(names().join("-"), mk().indexOf(2))`).
- A diagnostic for text that occurs twice is located at its FIRST occurrence (the locator
  searches the source text): the `mk().length` refused on line 11 was reported at line 8.

## CLOSED 2026-11-27: RH2 (review round 7), fixed in binaryang 4.2.0 (letter C48)

A chain of dependent statements in one function (`x = x * 3 + a - 2;` ×N) is sunk by binaryang's
simplify-locals into one tree N deep: N ≥ 1000 → binaryang's named "nests deeper" refusal; N = 20000
(420 KB, under the 1 MiB source cap) → V8 out-of-memory abort, no named error. 20000 independent
statements compile. Not catchable in wasmtk (the optimizer is synchronous; V8 aborts the process).
Verified on 4.2.0: N = 1000 / 8000 / 20000 compile in 1 / 5 / 14 s with Deno's output; full gate green.
