# Compiler bug log, part 1c

> Continues [compiler-bugs.md](compiler-bugs.md) (split by size on 2026-12-23): the FIXED sections
> sw251-sw276; the open ones are there. Newest first; last verified 2026-12-23.

## FIXED: holes are `undefined` (sw275's gap, sw277, sw278; 2026-12-23, same branch)

Owner: "A", then "Full A" (a gap store fills with `undefined`, as JavaScript reads a hole). Full gate
GREEN (2026-12-23, counts: testing-2.md).
- **Every number array can hold `undefined`** (the N3 tag), not only one whose NAME was declared so:
  `arrOobTestWat`, `isUndefElemRead` and `forOfUndefItem` no longer ask `undefElemArrays`. So
  `a[i] === undefined`, `??`, `typeof`, a print, a template and a `for…of` item are right through
  an alias, a parameter and a row (`m[r][c]`, new in `arrOobTestWat`). This is sw277.
- **The gap:** `$__dynarr_set_f64` pushes the tag until the length reaches the index, then the
  value. A negative index, and a gap in any other array, still trap (`GAP_MSG`, reworded).
- **sw278:** an arrow's `v: number | undefined` parameter was a plain f64, so `v !== undefined`
  compared two NaNs (always true): it is an `undefTag` parameter now, as a function's is.
  `join` writes nothing for the tag (`$__dynarr_join_to_scratch_f64`; it wrote `NaN`).
- **A computed number stays a number:** arithmetic on a hole is NaN, but the NaN keeps the tag's
  payload (number-model-n3.md), so stored it would read `undefined`. An element store
  (`elemSetStmt`, inline) and a push / unshift (`storedNumber`, `$__f64_untag`) clear it, except
  for a constant, a copied element (a load) and an integer converted
  (`NEVER_A_COMPUTED_TAG`). `untagArgs` is on whenever the source has an element store.
- Tried and dropped: testing a plain `number` NAME's bits against `undefined`. It made
  `const y: number = o[3] + 1; y === undefined` true (the payload again).
- Speed: an array-heavy loop (stores, reads, `for…of`, 40 million elements) 690 ms against 670 ms.
- Found by the golden review, not by the probes: `m.push([5, 6])` as a VALUE on a 2D array became
  an invalid module (`rowValueType` says f64 for a row literal whose helper is the i32 one).
- Found by the first gate run: a `for…of` item over a number array is a flagged local now, and
  `console.log(x)` of one printed `-0` as `0` (`4q_NumberToStringIntegers`). That printer was
  already wrong for any `number | undefined` name: both the single-argument path (`console: true`
  on its segment) and `nullPrintRewrite` keep the sign now.
- A corpus program with `new Array(n)` loses wazero (its length check throws): none in the new one.
- Tests: `9_ArrayHolesAreUndefined` (new), three cases added to `9_ElementStoreAppends`.
  Mutants: 11 of 11 killed. What still differs from JavaScript: compiler-bugs.md.

## FIXED sw275, sw270, sw273, sw276 (2026-12-23, same branch; gate green)

Owner: "commit then fix sw275, sw270 and sw273". All silent, all on main.
- **sw275:** `a[i] = v` goes through `elemSetStmt` / `rowElemSetStmt` (wasic.ts): in range it is the
  inline store it was; `i == length` appends (`$__dynarr_set_<T>` calls the push helper); a gap
  (`i > length`, or negative) writes a message to stderr and traps (design-decisions-3.md). An
  element-assigned array can move (`planSharedArrays`). The grow helper zeroes the old block's
  length when forwarding is on, so a store through a stale pointer takes the helper.
- sw275's speed: the first version (a helper call for every store, forwarding on every read) ran
  an array benchmark 3.3 times slower. With the inline in-range store, and no forwarding wrapper in
  a body that calls nothing that can move an array (`followMovedReads`), it is level with the old
  compiler (about 430 ms each).
- **sw270:** `makeTupleStructDef` sized a string element 4 bytes; it is an 8-byte (ptr, len) pair. So
  `[number, string]` was 12 bytes with its length word outside the block, and `[string, boolean]`
  put the boolean on the length. With it: a boolean element printed `1`, `v[0] + v[1]` of two
  string elements added the pointers (console_log.ts), `t[1].length` in a function read 0.
- **sw273 was wider than noted:** an object, a class instance, a 2D array and a string-enum array all
  printed as they were BEFORE a later argument ran (`console.log(p, bump(p))`). `hoistCallingArgs`
  ran the call that builds the TEXT in argument order. Now, when a later argument calls, only the
  object's pointer is taken then (`mapInspectTargets`) and the text is built in the line.
- **sw276 (found with sw270):** `if (k > 0) return this.b; return this.a;` returned a pointer of 5
  and a length of 265, and `s = p.b; return s.length;` the pointer. wasic's text was right: the
  fault is binaryang's size levels (compiler-bugs.md has the reproduction). Worked around in
  `pairIntoLocals`: a (ptr, len) pair read from memory is stored one value at a time.
- Tests: `9_ElementStoreAppends`, `9_TupleStringLayout`, `9_PrintAfterArguments`,
  `9_StringReturnInBranch`; all four fail on the old compiler. Mutants: 10 of 13 killed. The 3
  survivors change nothing a test sees: the two "an element-assigned array is dynamic" additions
  (`findDynamicArrays`, `detectModuleArrayGlobals`; sw269's detection already covers every case
  found) and `needsArrFwd` for an unfollowed store. Remove them or find their case.

## FIXED sw269, sw274 (2026-12-23, branch `fix/compiler-bugs-sw251-2026-12-23`)

- **sw269 (owner: "commit then fix sw269"):** a constant array, object or tuple literal was ONE static
  block, so a function called twice, a loop, a recursion or two pushes shared it. Now the block is a
  TEMPLATE: `freshLiteralWat(ptr)` calls `$__lit_<ptr>`, which copies it and, through
  `literalBlocks`, the blocks it points to (a nested object, an array field). Texts are shared.
- A declared variable is copied only when needed: `literalsToCopy` keeps the one block for a
  variable whose every use READS a scalar (`k[i]`, `k.length`, `p.x`, `for…of`, `console.log(k)`). A use
  it does not know means a copy, so a gap there costs memory, not a wrong answer. At the top level's
  depth 0 a declaration runs once and keeps its block.
- Arrays take the existing dynamic layout, objects the copy (`literalTemplates`), tuples the
  run-time stores. An array of objects not all constant, `[{ x: n }, q]`, is built each time: read
  only or not, a recursion overwrote it.
- Cost: such a literal takes heap memory each time it runs, as `new` and `{ x: n }` already did.
- **sw274:** an omitted array parameter's default, `a: number[] = [1, 2]`, had 4-byte slots
  (`emitDefaultArg`, and console_log's twin): `a[0]` read garbage; a `bigint[]` one was an invalid module.
  An object default was refused and a tuple default was built as an array: both work.
- Tests: `9_LiteralsAreNewEachTime`, `9_DefaultLiteralArguments`. Mutants: 25, all killed. Reading the
  golden diffs found what the probes had not: `4k_LastSilentRows` was refused (a read-only array
  holding a copied object).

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
