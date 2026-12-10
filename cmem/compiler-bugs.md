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


## OPEN sw217 (found 2026-12-10, measuring for letter H48): a one-line top-level block is dropped

`{ const e: i32 = a + 2; console.log("one-line " + e); }` at module level compiles (exit 0) to
nothing: Deno prints `one-line 5`, the module prints only the statements around it. The same block
written over several lines is refused (`Unsupported statement: {`), as it should be. A fall-through
(the worst class). Not yet located; fix with the number model's step-B batch, with a corpus test
of both forms (and the same block inside a function).

## OPEN sw218 (found 2026-12-10 by re-review 6, an aside): a variable shared with a local closure is two copies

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
