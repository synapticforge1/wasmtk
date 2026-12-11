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

## OPEN sw219 (found 2026-12-11, step B): a class instance's array FIELD prints its pointer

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
