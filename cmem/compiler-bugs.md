# Compiler bug log

> **Split by size on 2026-11-20 (letter H38): this file is part 1 of 7.** The sections continue in:

- [compiler-bugs-1b.md](compiler-bugs-1b.md): the FIXED sections sw218-sw237 (split 2026-12-15)
- [compiler-bugs-1c.md](compiler-bugs-1c.md): the FIXED sections sw251-sw276 (split 2026-12-23)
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

## OPEN in binaryang: its size levels lose a value left on the stack (sw276, found 2026-12-23)

wasmtk works around it (compiler-bugs-1c.md); the fix belongs in binaryang: letter C74 (2026-12-23).
Owner, 2026-12-23: binaryang is working on it and on others; the fix comes in its next release (not yet out, not
tested here). When it is: move to that release, run the letter's reproduction, then remove `pairIntoLocals`.
`readBinary` + `optimize()` is right at shrink level 0 and wrong at 1 and 2, and so is ANY single
`runPasses` at shrink level 2: so the binary writer's local-to-stack step, not a pass. Reproduction
(prints `third`; after `-Os` or `-Oz` the pair comes back swapped, pointer 6 and length 105):
```wat
(module
  (import "wasi_snapshot_preview1" "fd_write" (func $w (param i32 i32 i32 i32) (result i32)))
  (memory (export "memory") 1)
  (global $rp (mut i32) (i32.const 0)) (global $rl (mut i32) (i32.const 0))
  (data (i32.const 100) "first") (data (i32.const 105) "third\n")
  (func $pick (param $p i32) (param $k i32) (local $a i32) (local $b i32)
    (if (i32.gt_s (local.get $k) (i32.const 0))
      (then
        (i32.load offset=16 (local.get $p)) (i32.load offset=20 (local.get $p))
        (local.set $b) (local.set $a)
        (global.set $rp (local.get $a)) (global.set $rl (local.get $b))
        (return)))
    (i32.load offset=0 (local.get $p)) (i32.load offset=4 (local.get $p))
    (local.set $b) (local.set $a)
    (global.set $rp (local.get $a)) (global.set $rl (local.get $b)))
  (func (export "_start")
    (i32.store (i32.const 200) (i32.const 100)) (i32.store (i32.const 204) (i32.const 5))
    (i32.store (i32.const 216) (i32.const 105)) (i32.store (i32.const 220) (i32.const 6))
    (call $pick (i32.const 200) (i32.load (i32.const 300)))
    (call $pick (i32.const 200) (i32.add (i32.load (i32.const 300)) (i32.const 1)))
    (i32.store (i32.const 0) (global.get $rp)) (i32.store (i32.const 4) (global.get $rl))
    (drop (call $w (i32.const 1) (i32.const 0) (i32.const 1) (i32.const 8)))))
```
wasic still leaves pairs on the stack elsewhere (constants, locals, call results): none found
wrong, none proven right.

## Holes in a number array: what still differs from JavaScript (2026-12-23, after sw277 / sw278)

Fixed: compiler-bugs-1c.md, first section. Known differences left, none of them new:
- A whole holey array prints its holes as `undefined` (Deno: `<2 empty items>`); `forEach`, `map`,
  `indexOf` see a hole as an element (JavaScript skips holes). As `new Array(n)` since N3.
- A hole copied into a PLAIN `number` variable is a number: `const x: number = o[2]` prints `NaN` and
  `x === undefined` is false (number-model-n3.md: the declared type decides). Declare it
  `number | undefined`.
- A gap store on any other array (string, boolean, bigint, object) and a negative index TRAP with a
  message: there is no `undefined` for those elements.
- NOT CHECKED: a computed value into `unshift`, `fill`, `splice` or an array literal (`[o[1] + 1]`)
  is not guarded as a store and a push are; a `number | undefined` local stored into an element;
  typed arrays.

Loud, found with these three (2026-12-23), open: `u[0] = u[2] + "!"` and `u[1] = !u[1]` on a tuple;
`const [s, ok]: [string, boolean] = b` (an invalid module: `$s_ptr`); a tuple or a string field in an
object literal laid out at compile time (`{ pair: ["k", true] }`); a class field holding a tuple with
a string; `rows.push(["a", 1, "x"])` of a tuple array; `t[0] = 9` on a module-level tuple and
`q.tag = "s"` on a module-level object, both inside a function; printing a whole tuple;
`ps[i] = { x: i }`; `xs.reverse()[0]` and `m.pop().length` in console.log; `q.items[9]` in
console.log. Not checked: a typed array's store past its end.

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
