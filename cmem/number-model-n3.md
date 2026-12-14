# N3 — `undefined` in a number (the number model)

Last verified: 2026-12-14. Moved out of [number-model-and-runtime-plan.md](number-model-and-runtime-plan.md)
on 2026-12-14 (the file passed 25 KB; split by subject). The research, the tests and the
suggestion below.

**DECIDED 2026-12-14 (owner: "I agree with option (a)"):** option (a) as suggested — the reserved
NaN inside the module, the read barrier on optional-typed reads into arithmetic, WIT
`option<f64>` at the boundary, and the tests listed at the end. Not yet built (step E's last item).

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
