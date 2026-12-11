# memory-model-design.md — where wasic's values live and when they are freed (letter H48)

Last verified: 2026-12-10. A DESIGN for the owner (H48 asks for "a design answer, no code"); nothing
here is built. Owner, 2026-12-02 (workspace session): option A, "Goose's ideas where TypeScript's
rules allow, a heap for the rest". The runtimes will not collect for us (H47 step 3), so WebAssembly
GC types (`struct.new`, `array.new`) are not a heap for wasic. Facts are from `architecture-2.md`
§ "Bump allocator", `dynrt-design-3.md` § #14, and the measurements below.

## Today (measured 2026-12-10, Deno 2.9.8, wasic at `a9578a4a` + RB4)

- **Typed code** (`wasic`): `$__malloc` bumps `$__heap_ptr`; NO free. An executable's malloc grows
  memory by pages when it runs out (dync P1, 2026-06-22); a library's stays a plain bump (the merge
  unifies one `$__malloc` / `$__heap_ptr`).
- **The dynamic runtime** (`wasmtk:dynrt`, for `any`, `eval`, `dync`): its own mark-sweep collector,
  complete since 2026-06-23: a cell registry, a shadow stack of roots, a recycling free list
  (`dynAlloc` / `dynFreeBlock`, first-fit, splitting), auto-collect at statement boundaries. It
  does NOT see `any` handles held in compiled wasic locals (not enumerable).

Per kind of value, today:

- constants, string literals — data segment, never allocated — never freed (nothing to free)
- numbers, booleans, loop counters — wasm locals / globals — no heap
- a string built at run time (`"item-" + i`) — bump heap — never (41 B an iteration, measured)
- an object (`new P(i, i + 1)`, two f64) — bump heap — never (16 B an iteration)
- an array literal (`[i, i + 1, i + 2]`) — bump heap — never (72 B an iteration)
- values that escape (returned, stored, captured) — bump heap — never
- dynamic values (`any`) — dynrt's cells — collected by dynrt's mark-sweep

**What never freeing costs:** every loop that builds a string, object or array grows the heap for
the life of the instance; a scalar loop costs nothing (1 KB for 10,000 iterations: the print). The
ceiling is wasm32's 4 GiB of linear memory (65,536 pages), or the engine's limit if lower; the
measured ceiling run is below (§ "Ceiling").

## Proposed (option A)

1. **Constants and literals:** unchanged (data segment).
2. **Scalars:** unchanged (locals).
3. **Values that never leave their scope — a scope arena (Goose's idea):** at a function's entry
   save `$__heap_ptr`, at every exit restore it, when the compiler PROVES no allocation made in the
   call escapes. Escapes: returned; stored into a global, a field, an array element or a closure
   that outlives the call; passed to a callee not proven non-escaping; awaited across. A loop body
   gets the same treatment per iteration. Cost: one `global.get` and one `global.set`. Measured
   gain (to confirm with a build): the three loops above keep 0 bytes instead of 41 / 16 / 72 an
   iteration. An exception that unwinds past a restore skips it: the bytes leak to the caller's
   arena (safe; never a use-after-free).
4. **Values that escape — a heap with a collector, in linear memory:** one allocator for typed
   code and dynrt (dynrt's free list generalised: `dynAlloc` / `dynFreeBlock`), and a precise
   mark-sweep. Roots are EASIER for typed code than for dynrt: wasic knows every local's type, so
   it can push exactly the pointer-typed locals on a shadow stack at each call and allocation site.
   Collection runs at an allocation that crosses a threshold (dynrt's grow-to-2× policy).
5. **Dynamic values:** unchanged until (4) exists, then they share its heap.

**The dynrt collector question:** recommended — it BECOMES the heap for typed code (one free list,
one registry, one collector), not a second one; two collectors in one linear memory would each have
to treat the other's blocks as roots. The obstacle is the merge: `wasmmerge` unifies `$__malloc`
and `$__heap_ptr` only, which is why dynrt keeps its free list inside the library (dynrt-design-3
§ Part 5a); a shared heap needs the merge to unify the free-list head too, or the heap to live in
one library every module imports.

**Measured, not assumed (zailc DD-42's rule):** each step lands with a benchmark beside its tests
(the number model's item 8 set): bytes kept and time, before and after.

## I17 (one definition of TypeScript-syntax semantics, or two)

View, for the owner: ONE definition of what a program means — a memory model is not observable in
TypeScript's semantics (no program can tell an arena from a collector, only run out of memory) — and
TWO implementations, wasic's and zail's, sharing the escape rules (zailc's DD-44 answer is the
proof wasic's arena needs).

## Ceiling

Pending: the run that allocates until the module traps (see next-work.md).
