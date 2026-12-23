# N3 — `undefined` in a number (the number model)

Last verified: 2026-12-14. Moved out of [number-model-and-runtime-plan.md](number-model-and-runtime-plan.md)
on 2026-12-14 (the file passed 25 KB; split by subject). The research, the tests and the
suggestion below.

**DECIDED 2026-12-14 (owner: "I agree with option (a)"):** option (a) as suggested — the reserved
NaN inside the module, the read barrier on optional-typed reads into arithmetic, WIT
`option<f64>` at the boundary, and the tests listed at the end. BUILT 2026-12-14 (below): the
parameters, the arrays and the option result. N3 is complete.

## Built 2026-12-14 (branch `feat/number-model-n3-2026-12-14`; owner: "commit, then merge to main then proceed")

Where wasic already had a flag word, it stays: nullable locals and globals (`$x__null`),
flagged fields (sw51) and nullable results were option (b) before N3, and they work. The tag
was needed only where `undefined` had NO flag: an optional `number` parameter, whose omitted
value was a ZERO sentinel (`f(1, 0)` saw `b === undefined` true; `undefined + 1` was 1).
- **Parameters (the tag):** `x?: number` / `x: number | undefined` (f64, not a pointer) is
  `FuncParam.undefTag`; its default text is `undefined`. A caller passes `UNDEF_TAG_WAT`
  (`-nan:0x800000000dead`) for an omitted argument, `undefined`, or a nullable local whose flag
  is set (`undefTagArg`; both console call paths through `setUndefTagArg`). The callee's
  prologue is the READ BARRIER: tag → `$x__null = 2` and `$x = nan`; the body then sees an
  ordinary nullable local, so every existing test, `??`, print path works on it.
- **Exports:** such a parameter crosses as WIT `option<f64>`, core `(i32 discriminant, f64)`:
  the function is exported through a `$f__cabi` shim (the one string results use), which passes
  the tag for none. bindgen: `WitType` `option-f64`, a trailing run is `x?: number`, the call
  passes `(x === undefined ? 0 : 1, x ?? 0)`. Tested from Deno, Bun and Node 24 (`optnum_50`;
  Node runs from PATH or fnm, `runNode`). A RESULT: § "Option result" below.
- **Fields:** `z?: number` is flagged like `z: number | undefined`; an omitted or unwritten
  field's flag is 2, so a field flag is a kind (sw228). `typeof` of a value with a kind is
  decided at run time (`typeofNullable`; console via `setTypeofResolver`); a template,
  concatenation and `String()` give `undefined` for kind 2 (`nullTextPair`).
- **Destructuring defaults** apply to undefined only (`emitFlatFieldBind`): a flagged field's
  kind 2, an optional unflagged field's 0, never for a field always present. `48_ObjectDestruct…`
  and `48_Phase48Combined` match Deno now (their `@allow-output-diff` removed).
- Found on the way: sw227 (method calls dropped defaults, an invalid module), sw228.
- Test `4t_UndefinedNumber.ts` (vs Deno, switch on and off).

## Arrays built 2026-12-14 (`de6fd931`, merged `6cdcb895`; owner: "proceed")

Here the tag lives in MEMORY: an array has no flag word per element.
- **Which arrays:** a source pre-pass (before `parseExternalDeclarations`) rewrites
  `name: (number | undefined)[]` / `Array<number | undefined>` to `number[]` and puts the name in
  `undefElemArrays` (name-based: a FIELD of that type is not covered). `name: number[] = new
  Array(n)` becomes `__arr_undef__(n)` (n tags; the name joins the set), `new Array(n).fill(v)`
  `__arr_fill__(n, v)`; both are appended TS helpers with JavaScript's RangeError length check.
  Only where the declaration says `number[]` (`string[]` stays refused).
- **Writes:** `undefined` stored as an f64 is the tag (`arrayElemWat`, the emitExpr literal).
- **Tests and reads:** "is undefined" of `a[i]` is out of range OR the element is the tag
  (`arrOobTestWat`, so `===`, `==`, `??`, templates, `String()`, `nullPrintTest`); `typeof a[i]`
  at run time (`typeofNullable`, console via the resolver); `$__arr_elem_str` prints the tag
  `undefined` (console_log.ts). A for-of item over such an array is a nullable local whose flag
  is set from the tag (`forOfUndefItem`, both pre-scans).
- **The barrier, at the sink:** a tag means `undefined` only in a callee's prologue, so
  `undefTagArg` passes the tag for an element read that is undefined, and wraps every other
  computed argument in `$__f64_untag` (tag → plain NaN): `isUndef(a[i]! * 2)` is false. Only
  when the source writes `undefined` / `void 0` or has such an array (`untagArgs`).
- **Differences, documented, not built:** `new Array(n)` holes are explicit `undefined` (Deno
  prints `<n empty items>`; `forEach` / `in` see them as elements); a value asserted `x as number`
  or stored in a plain `number` is a number (`NaN`, Deno: `undefined`).
- Found on the way: `a[i] as number` of an f64 array was converted as an i32 (invalid module);
  `q[0]! - 2` was refused (postfix `!` now stripped in the pre-pass); `[1, 2].map(cb)` on a
  LITERAL ignores the callback (prints `[ 1, 2 ]`), NOT fixed (pre-existing, sw231); sw229, sw230 fixed.
- Test `4u_UndefinedArrays.ts` (vs Deno, switch on and off); 6/6 mutants killed.
- **Still open:** an uninitialised `let x: number | undefined;` is refused.

## Every number array, 2026-12-23 (owner: "Full A")

The arrays above were NAME-based: an alias or a parameter declared `number[]` read the tag as NaN
(sw277). Now every f64 array's element tests honour the tag, and a store past the end fills the
gap with it (sw275). The barrier moved with it: a computed number stored or pushed into a number
array is untagged. Record: compiler-bugs-1c.md, first section; left different: compiler-bugs.md.

## Option result built 2026-12-14 (`08938ef0`, merged `9b14f67e`; owner: "proceed")

- An EXPORTED function whose result is a nullable `number` (`number | undefined`, or `| null`:
  WIT has one option) is WIT `-> option<f64>` (`optF64Result`). Two flat values are past the
  canonical ABI's one result, so the `$f__cabi` shim returns a pointer to a 16-byte area from
  `cabi_realloc(0, 0, 8, 16)`: the discriminant BYTE at 0 (`$__nullable_ret_flag != 0`), the f64
  at 8; plus a no-op `cabi_post_<f>`, as a string result has. Internal calls are unchanged.
- bindgen: `WitType` `option-f64` as a result reads the area (`undefined` for 0) and calls
  `cabi_post_`. Its WIT parser took only `-> word`: a generic result silently DROPPED the
  function from the bindings; it now reaches `parseWitType` (an unsupported one is refused).
- `optnum_50` gains `half` / `pick` (undefined, NaN, 0, a negative from Deno, Bun and Node);
  2/2 mutants killed (the shim's discriminant, bindgen's). `wasmtk mod` reads no WIT: it shows
  such a result as the area's address, as it does a string result's (not changed).
- BREAKING for a host calling the raw export: it returned the f64 (an empty result was 0 or
  NaN, indistinguishable); README's Breaking Changes row says so.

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
