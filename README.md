# wasmtk

<p align="center">
  <img src="wasmtk_logo.png" alt="wasmtk logo" width="300">
</p>

A polyglot WebAssembly toolkit for Deno. Compile TypeScript directly to optimized WASM via the
`wasic` compiler, run and inspect modules from any source language, and compose multi-language
projects into a single artifact.

## ⚖️ The same values in TypeScript and in WebAssembly: use `wasMath`

TypeScript has one number type, `number` (a 64-bit float), plus `bigint`. WebAssembly has four:
`i32`, `i64`, `f32` and `f64`. A declaration like `type i32 = number` disappears when TypeScript
runs, so **Deno computes a float while `wasmtk wasic` / `wasmtk modc` compile the type you
declared**, and the two can print different values:

| your code (`a`, `b` declared `i32`) | `deno run` | compiled wasm |
| --- | --- | --- |
| `console.log(2147483647 + 1)` | `2147483648` | `2147483648` (the same: `+ - *` give JavaScript's result) |
| `const s: i32 = 2147483647 + 1` | `2147483648` | **stops with a `RangeError`**: the result does not fit an `i32`; wrap with `i32.add` |
| `9223372036854775807n + 1n` (a `bigint`) | `9223372036854775808n` | **stops with a `RangeError`**: a `bigint` is 64 bits in wasm; wrap with `BigInt.asIntN(64, …)` |
| `7 / 2` | `3.5` | **compile error**: say `i32.div(7, 2)` (3) or `f64.div(7, 2)` (3.5) |
| `const q: i32 = Math.floor(3.7)` | `3` (a float) | **compile error**: say `f64.toI32(Math.floor(3.7))` |
| `const f: f32 = 0.1` | `0.1` | `0.10000000149011612` |

Two things can never mean the same in both, so `wasmtk wasic` and `wasmtk modc` **refuse them
and ask you to choose with `wasMath`** (`deno run` is unaffected):

- **A plain `/` between integers**, `(a / b) | 0` included: TypeScript divides as floats, wasm's
  `i32.div_s` truncates. Floats (`f64`, `f32`) and `bigint` divide as before: they agree.
- **A float stored into an integer**: a declaration, an assignment, an argument to an `i32`
  parameter, a `return` from an `i32` function, or a field; and `x as i32` on a float. TypeScript
  keeps the float; wasm needs an integer, and which one is your choice: `f64.toI32(x)`
  (truncate; stops on NaN or out of range), `f64.toI32Sat(x)` (clamp) or `f64.toI32Wrap(x)` (wrap,
  the same as `x | 0`). A float used as an array index or a string position (`arr[i]`,
  `s.indexOf(c, i)` with `i: number`) is not refused: JavaScript converts those itself.

**If you want the same values from TypeScript and from WebAssembly, write your numbers with
`wasMath`.** It gives you WebAssembly's number types and every WebAssembly number operation as
TypeScript functions. Each function's TypeScript body computes exactly what the WebAssembly
instruction computes, so `deno run` and the compiled program agree, and where WebAssembly would stop
with a trap, the TypeScript throws a `RangeError`, so both stop at the same point:

```ts
import { f32, f64, i32, i64 } from "jsr:@jrmarcum/wasmtk/wasMath";

const sum: i32 = i32.add(2147483647, 1); // -2147483648 in Deno AND in wasm
const q: i32 = i32.div(7, 2);            // 3 in both; i32.div(1, 0) stops both
const h: f32 = f32.add(0.1, 0.2);        // 0.30000001192092896 in both (single precision)
const big: i64 = i64.mul(4611686018427387904n, 4n); // 0n in both (2⁶² · 4 wraps; a bigint would not)
const s: f64 = f64.sqrt(2);
const a: f64 = f64.acosh(2);             // 1.3169578969248168 in both (correctly rounded)
```

- **Namespaces:** `i32`, `i64`, `f32`, `f64`, and the unsigned views `u32`, `u64`. Each also
  names its type (`const x: i32 = i32.add(a, b)`), so one import gives you both.
- **What is in them:** arithmetic, division and remainder (signed and unsigned), bit operations
  (`and`, `or`, `xor`, shifts, `rotl` / `rotr`, `clz`, `ctz`, `popcnt`), `abs` / `min` / `max` /
  `sign` / `pow`, rounding (`ceil`, `floor`, `trunc`, `nearest`), `copysign`, every conversion
  between the types (trapping, saturating and wrapping), and bit reinterpretation.
- **How it compiles:** `wasmtk wasic` and `wasmtk modc` recognise the import and turn each call into
  its WebAssembly instruction. They never download the module; only `deno run` does.
- **`sin`, `log`, `pow` and the other `Math`-style functions** (in `f64` and `f32`) are
  **correctly rounded**: the exact result, rounded once. Compiled programs run wasmtk's math
  library, and so does `deno run`, so the value is the same to the last bit in both. Plain
  `Math.sin` & co. in `deno run` are V8's own, which can be one unit in the last place away from
  the compiled value (`Math.acosh(2)` is `1.3169578969248166` in Deno and `1.3169578969248168`
  compiled). Use `f64.sin` when the two must agree.
- **Checked:** every function with a WebAssembly instruction (151) matches that instruction,
  bit for bit, on 69,318 test calls; and every function (199), called from real programs compiled
  by `wasmtk wasic` (34,846 calls), prints the same as Deno. `sin` / `cos` / `tan` are correctly
  rounded across the whole double range, huge arguments included.
- **`u64`** values print unsigned in wasm as in Deno (`18446744073709551615n`), for variables,
  parameters and results declared `u64`. **Not yet:** a `u64` struct field or array element
  still prints as signed.

Plain operators on declared types keep working as before (`a + b` on two `i32`s is an `i32.add`);
`wasMath` is how you make Deno agree with that.

### When `wasic` or `modc` refuses a program

Every error says what it is, where it is in your own file, and how to fix it, and nothing is
written:

```
error[int-division]: integer division 'total / count'
  --> app.ts:4:11
   |
4  |   return (total / count) | 0;
   |           ^^^^^^^^^^^^^
   = TypeScript: divides as floats (7 / 2 is 3.5)
   = wasm: i32.div_s truncates (7 / 2 is 3)
   = help: say which with wasMath: i32.div(total, count) for the truncated quotient, f64.div(total, count) for the fraction

❌ wasic: 1 error in app.ts; no .wasm was written.
```

| code | meaning |
| --- | --- |
| `int-division` | a plain `/` between integers |
| `float-to-int` | a float stored into an integer, or `x as i32` on a float |
| `untyped-declaration` | a `let` / `const` / `var` without a type |
| `loop-counter` | a `for` counter that could become a fraction |
| `bigint-in-math` | a `bigint` passed to `Math.*` (a `TypeError` in JavaScript) |
| `bigint-unsigned-shift` | `>>>` on a `bigint` (a `TypeError` in JavaScript) |
| `undefined-name` | a call to something never declared |
| `console-argument` | a `console.log` argument wasic cannot print yet |
| `unsupported` | a TypeScript feature outside wasic's static subset (the report then suggests `wasmtk dync`) |

## 🌟 Why wasmtk?

`wasmtk` is the home of **`wasic`** — a direct TypeScript-to-WASM compiler that emits optimized WAT
with no embedded JavaScript runtime. It also provides a complete toolkit for running, inspecting,
and composing WASM modules from any source language.

- **`wasic` compiler**: Compile a TypeScript subset directly to optimized `.wasm` via WAT, assembled
  by [`@jrmarcum/binaryang`](https://jsr.io/@jrmarcum/binaryang) (JSR-native TypeScript ports of
  wabt AND Binaryen in one package)
  and optimized via Binaryen `-Oz`. Supports 50 language phases including closures, generics,
  classes, inheritance, discriminated unions, TypedArrays, and more — all without an embedded JS
  runtime.
- **WIT interface generation**: Every compiled module automatically produces a `.wit` file
  describing its exports and imports — the foundation for cross-language interop and the WASM
  Component Model.
- **Host binding generation (`bindgen`)**: Generate a self-contained TypeScript binding file from
  any `.wit` interface. Load and call WASM exports from a TypeScript host with full type safety and
  automatic ABI translation for numbers, booleans, and strings.
- **Universal running**: Execute `.ts`, `.js`, `.wasm`, and `.wat` with a single command across
  Deno, Bun, and Node. Expanded WASI syscall shims ensure compatibility with modules compiled from
  Zig, Rust, and Go.
- **Go producer (`--lang=go`)**: A Go command set via TinyGo (or the standard `go` toolchain with
  `--go-runtime=std`) — `init`/`initmod` (scaffold a WASI program / wasm library), `build`/`run`
  (build a WASI module, optionally run it), and `modc` (→ a callable WASI library via
  `//go:wasmexport`). Output is always a WASI module — consume it in the browser with the universal
  wasm loader. When `wasm-opt` (binaryen) isn't installed, wasmtk optimizes TinyGo's output with the
  in-house Binaryen Asyncify + `-Oz` pipeline instead — no external binaryen required, **including
  for goroutines**.
- **Zig producer (`--lang=zig`)**: `init`/`modc`/`run` via the `zig` toolchain — a wasm library
  (freestanding, `export fn`) or a `wasm32-wasi` program. Same shape as Go.
- **Rust producer (`--lang=rust`)**: delegates to [`rsxtk`](https://crates.io/crates/rsxtk) —
  `init`/`initmod`/`modc`/`build`/`run` plus dependency management (`add`/`remove`/`list`) and
  `fmt`/`clean`. (Polyglot producers: TypeScript, Go, Zig, Rust.)
- **Library mode (`modc`)**: Compile TypeScript to a WASM library with no `_start` entry point —
  callable from any host environment.
- **WASM bundling**: Merge multiple `.wasm` files into a single artifact; import pre-compiled
  `.wasm` modules directly from TypeScript source via `tsbundler`.
- **jstyper**: Convert `.js` + `.d.ts` pairs to typed TypeScript that `wasic` can compile — bridges
  existing JS libraries into the WASM pipeline.

## 🚀 Quick Start

### Installation

#### As a project dependency

Add wasmtk as a dependency in your current project:

Deno:

```bash
deno add jsr:@jrmarcum/wasmtk
```

Bun:

```bash
bunx jsr add @jrmarcum/wasmtk
```

#### As a global CLI tool

Install wasmtk as a globally available `wasmtk` command on your system:

Deno:

```bash
deno install -g -n wasmtk --allow-run --allow-read --allow-write --allow-env --allow-ffi --allow-net jsr:@jrmarcum/wasmtk
```

Bun:

```bash
bun install -g @jsr/jrmarcum__wasmtk
```

Bun installs global binaries to `~/.bun/bin`. Ensure this directory is on your `PATH` so the
`wasmtk` command is available system-wide:

macOS / Linux — add to `~/.bashrc`, `~/.zshrc`, or your shell's profile:

```bash
export PATH="$HOME/.bun/bin:$PATH"
```

Windows — use PowerShell to set the environment variable permanently without risking truncation of
your existing `PATH`. If you have local user privileges only, set it at the user level (no admin
required):

```powershell
[System.Environment]::SetEnvironmentVariable("PATH", "$env:USERPROFILE\.bun\bin;" + [System.Environment]::GetEnvironmentVariable("PATH", "User"), "User")
```

If you have administrator privileges and want it available system-wide for all users:

```powershell
[System.Environment]::SetEnvironmentVariable("PATH", "$env:USERPROFILE\.bun\bin;" + [System.Environment]::GetEnvironmentVariable("PATH", "Machine"), "Machine")
```

In either case, restart your terminal after running the command for the change to take effect.

#### Run on demand without installing

Execute wasmtk directly without any permanent installation:

Deno:

```bash
deno run -A jsr:@jrmarcum/wasmtk
```

Bun requires a one-time registry configuration so it can resolve JSR packages. The `.npmrc` file
must be placed in `~/.bun/bin` — the same directory where Bun installs global binaries. Create or
edit it with the following command for your platform:

macOS / Linux:

```bash
echo '@jsr:registry=https://npm.jsr.io' >> ~/.bun/bin/.npmrc
```

Windows (PowerShell):

```powershell
Add-Content "$env:USERPROFILE\.bun\bin\.npmrc" '@jsr:registry=https://npm.jsr.io'
```

Once configured, run on demand with:

```bash
bunx @jrmarcum/wasmtk
```

---

## 🔨 Compiler Options

wasmtk provides three distinct compilation paths. Choosing the right one depends on what your
program needs at runtime.

---

### `wasmtk wasic` — Direct TypeScript-to-WASM (WASI Standalone)

Compiles a TypeScript or WAT source file to a **standalone WASI module** with no embedded JavaScript
runtime. Two input paths are supported:

- **`.ts`** — runs through the tsbundler import pre-pass, WasicTranspiler, `@jrmarcum/binaryang` (WAT
  → binary), and Binaryen `-Oz`
- **`.wat`** — assembled directly by `@jrmarcum/binaryang` and optimized by Binaryen `-Oz` (no
  transpiler step)

```bash
wasmtk wasic myprogram.ts       # TypeScript → WAT → optimized .wasm
wasmtk wasic myprogram.wat      # WAT → optimized .wasm (direct, no transpiler)
wasmtk run myprogram.wasm
```

**What it produces:** A self-contained WASI executable. Exports a `_start` function that WASI hosts
invoke as the program entry point.

**Best suited for:**

- Numeric computation (i32, i64, f32, f64)
- Performance-critical, zero-overhead code
- Data structures with known, fixed layouts (arrays, structs)
- Multi-file programs composed from local `.ts` modules
- Programs that only need WASI I/O (`console.log`, file I/O)
- Self-contained `async`/`await` + Promise workflows (intra-module — see the Async row in Completed
  Phases)
- Situations where binary size and startup time matter

---

#### Supported TypeScript Features

##### Functions & Variables

| Feature                        | Syntax                                                                                                                                                                                                                                                                                                                                    |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Typed function declarations    | `function add(a: i32, b: i32): i32 { ... }`                                                                                                                                                                                                                                                                                               |
| Default parameters             | `function f(x: i32 = 0)`                                                                                                                                                                                                                                                                                                                  |
| Optional parameters            | `function f(x?: i32)`                                                                                                                                                                                                                                                                                                                     |
| Arrow functions                | `const fn = (x: i32): i32 => x * 2`                                                                                                                                                                                                                                                                                                       |
| Void arrows                    | `const noOp = (): void => { }` — no return value                                                                                                                                                                                                                                                                                          |
| First-class function variables | `const op: (a: i32, b: i32) => i32 = add`                                                                                                                                                                                                                                                                                                 |
| Higher-order / callbacks       | `function apply(f: (x: i32) => i32, v: i32): i32`                                                                                                                                                                                                                                                                                         |
| Closure capture                | Outer-scope variables injected as hidden parameters                                                                                                                                                                                                                                                                                       |
| Nested closures                | Multi-level capture: inner arrow captures from outer arrow's scope                                                                                                                                                                                                                                                                        |
| Heap-allocated closures        | Factory functions `function f(x) { return (y) => x*y; }` — inner arrow lifted to `f__inner`; factory mallocs `{table_idx, captures}` struct; `$f__trampoline` dispatches via `call_indirect`                                                                                                                                              |
| Named function type aliases    | `type Scaler = (val: i32) => i32` — inline capturing arrows heap-allocated as `__anon_N__factory`; closure pointers dispatchable via named-type trampolines                                                                                                                                                                               |
| Shared mutable captures        | `function createCounter() { let count = 0; return { inc: () => { count++; return count; }, dec: () => ... } }` — captured variables shared across multiple closures AND mutated are heap-boxed: a 4-byte cell is allocated per shared variable; each closure receives the cell pointer; reads emit `i32.load`, mutations emit `i32.store` |
| Variable declarations          | `let`, `const`, `var` with optional type annotations                                                                                                                                                                                                                                                                                      |

##### Control Flow

| Feature                | Syntax                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| Conditionals           | `if / else if / else`                                                                                        |
| While loop             | `while (cond) { }`                                                                                           |
| Do-while loop          | `do { } while (cond)`                                                                                        |
| For loop               | `for (let i = 0; i < n; i++)`                                                                                |
| For-of loop            | `for (const x of arr)` — iterates `i32[]` / `f64[]` static and dynamic arrays; supports `break` / `continue` |
| Switch                 | `switch (x) { case 1: ... break; default: ... }`                                                             |
| Labeled break/continue | `outer: for(...) { inner: for(...) { break outer; } }`                                                       |
| Ternary                | `cond ? a : b`                                                                                               |

##### Operators

| Category            | Operators                                                              |
| ------------------- | ---------------------------------------------------------------------- |
| Arithmetic          | `+ - * / %`                                                            |
| Comparison          | `=== !== == != < > <= >=`                                              |
| Logical             | `&& \|\| !`                                                            |
| Bitwise             | `& \| ^ ~ << >> >>>`                                                   |
| Compound assignment | `+= -= *= /= %= &= \|= ^= <<= >>= >>>= **=`                            |
| Logical assignment  | `??= \|\|= &&=` — assign only when null/falsy/truthy (Phase 25)        |
| Nullish coalescing  | `??` — returns rhs when lhs is `null`/`undefined`, else lhs (Phase 25) |

##### Numeric Types

| Feature                        | Notes                                                                                                                                                                                                                             |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Integer types                  | `i32`, `i64`, `number` (→ f64), `boolean` (→ i32)                                                                                                                                                                                 |
| Float types                    | `f32`, `f64`                                                                                                                                                                                                                      |
| BigInt literals                | `42n` → i64                                                                                                                                                                                                                       |
| Numeric enums                  | `enum Dir { Up = 0, Down = 1 }` — members fold to i32 constants                                                                                                                                                                   |
| String enums                   | `enum Dir { Up = "up", Down = "down" }` — members resolve to static string data; usable in `console.log` and `const x: string = Dir.Up` assignments                                                                               |
| `never` return type            | Marks a function that never returns — no WAT result clause; `(unreachable)` appended to body                                                                                                                                      |
| `void` return type             | Explicit zero-return annotation — no WAT result clause (fully supported)                                                                                                                                                          |
| `const enum`                   | Identical to numeric enum — members inlined as `i32` constants at every use site                                                                                                                                                  |
| `**` operator                  | Exponentiation — right-associative; `a ** b ** c` → `pow(a, pow(b, c))`                                                                                                                                                           |
| `as` type assertion            | Numeric type cast → WASM conversion instruction (trunc, convert, promote, demote, wrap, extend)                                                                                                                                   |
| Postfix `!`                    | Non-null assertion stripped at compile time (no WAT equivalent needed)                                                                                                                                                            |
| `satisfies`                    | Compile-time type hint stripped at compile time (no WAT equivalent needed)                                                                                                                                                        |
| `T \| null` / `T \| undefined` | Nullable value types — two WAT locals per variable (`$x` value + `$x__null` i32 flag); nullable function returns use a module-level `$__nullable_ret_flag` side-channel global; `console.log(x)` prints `"null"` when flag is set |
| `x === null` / `x !== null`    | Null checks compile to `(local.get $x__null)` / `(i32.eqz (local.get $x__null))` — zero overhead                                                                                                                                  |
| `x ?? fallback`                | Nullish coalescing — WAT `(if (result T) nullFlag (then fallback) (else x))`                                                                                                                                                      |
| `??=` `\|\|=` `&&=`            | Logical assignment — conditional store; supported for both locals and module globals                                                                                                                                              |

##### Strings

| Feature                                              | Notes                                                                                                                                                                                                                                       |
| ---------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| String literals                                      | Stored in linear memory as ptr+len                                                                                                                                                                                                          |
| Escape sequences                                     | `\n` `\r` `\t` `\b` `\f` `\v` `\0` `\\` `\"` `\'` — correctly decoded to the single intended byte; `\xHH` hex escapes; `\uHHHH` and `\u{H…}` Unicode code points (UTF-8 encoded); works in both double-quoted strings and template literals |
| `.length`                                            | Returns character count as i32                                                                                                                                                                                                              |
| Comparisons                                          | `===`, `!==`, `<`, `>`, `<=`, `>=` — lexicographic                                                                                                                                                                                          |
| Template literals                                    | `` `x=${x} y=${y}` `` — numeric and string interpolation; escape sequences processed in all static text segments                                                                                                                            |
| `console.log`                                        | Mixed-type argument lists (numbers, strings, booleans, BigInt, template literals, arrays)                                                                                                                                                   |
| `console.error` / `console.warn`                     | Same as `console.log` but writes to stderr (fd=2)                                                                                                                                                                                           |
| `str + str`                                          | Concatenation — heap-allocates a new string; chains left-to-right (e.g. `a + b + c`)                                                                                                                                                        |
| `str.slice(start, end)`                              | Returns a sub-range pointer with clamped bounds (no allocation)                                                                                                                                                                             |
| `str.indexOf(sub)`                                   | Returns i32 offset of first occurrence, or -1 if not found                                                                                                                                                                                  |
| `str.includes(sub)`                                  | Returns bool — `true` if substring is present                                                                                                                                                                                               |
| `String(n)`                                          | Converts numeric value to a heap-allocated string                                                                                                                                                                                           |
| `n.toString()`                                       | Same as `String(n)` — works on `i32`, `f64`, `i64` variables                                                                                                                                                                                |
| `str.trim()` / `str.trimStart()` / `str.trimEnd()`   | Remove whitespace from both ends, start, or end                                                                                                                                                                                             |
| `str.charCodeAt(n)`                                  | Returns the UTF-8 byte value at index n as i32                                                                                                                                                                                              |
| `str.charAt(n)`                                      | Returns a single-character string at index n                                                                                                                                                                                                |
| `str.at(n)`                                          | Returns a single-character string; negative indices count from the end                                                                                                                                                                      |
| `str.startsWith(prefix)` / `str.endsWith(suffix)`    | Returns bool — prefix or suffix match                                                                                                                                                                                                       |
| `str.toUpperCase()` / `str.toLowerCase()`            | Returns a new string with ASCII case conversion                                                                                                                                                                                             |
| `str.replace(old, new)` / `str.replaceAll(old, new)` | Returns a new string with first/all occurrences replaced                                                                                                                                                                                    |
| `str.padStart(n, fill)` / `str.padEnd(n, fill)`      | Returns a new string padded to length n                                                                                                                                                                                                     |
| `str.repeat(n)`                                      | Returns the string repeated n times                                                                                                                                                                                                         |
| `str.split(sep)`                                     | Returns a `string[]` dynamic array of substrings split at the separator                                                                                                                                                                     |
| `str.indexOf(sub, pos?)`                             | Optional second argument: start search from position; returns -1 if not found                                                                                                                                                               |

##### Arrays

| Feature                                | Notes                                                                                                                                                                                                                                                              |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Static numeric arrays                  | `i32[]`, `f64[]` — literal initializer, elements baked into the data section                                                                                                                                                                                       |
| Dynamic numeric arrays                 | `i32[]`, `f64[]` — heap-allocated when any mutating method, query method, or spread usage (`...arr`) is detected by the pre-scan                                                                                                                                   |
| Element access                         | `arr[i]`, `arr[i] = v` — works on both static and dynamic arrays                                                                                                                                                                                                   |
| Length                                 | `arr.length` — compile-time constant for static; runtime load from 8-byte header for dynamic                                                                                                                                                                       |
| `push(val)`                            | Appends a value; grows array automatically if at capacity (cap × 2 realloc)                                                                                                                                                                                        |
| `pop()`                                | Removes and returns the last element; decrements length                                                                                                                                                                                                            |
| `shift()`                              | Removes and returns the first element; shifts remaining elements left                                                                                                                                                                                              |
| `unshift(val)`                         | Inserts a value at the front; shifts elements right; grows array automatically if at capacity                                                                                                                                                                      |
| `indexOf(val)`                         | Returns i32 index of the first matching element, or -1 if not found                                                                                                                                                                                                |
| `includes(val)`                        | Returns bool — `true` if the element is present in the array                                                                                                                                                                                                       |
| `slice(start, end)`                    | Returns a new heap-allocated array containing elements from `[start, end)`; bounds clamped                                                                                                                                                                         |
| `forEach(fn)`                          | Calls `fn(element)` for each element via `call_indirect` through the funcref table                                                                                                                                                                                 |
| `map(fn)`                              | Returns a new array of the same length where each element is `fn(element)`                                                                                                                                                                                         |
| `filter(fn)`                           | Returns a new array containing only elements for which `fn(element)` is truthy                                                                                                                                                                                     |
| `find(fn)`                             | Returns the first element for which `fn(element)` is truthy; when not found, returns `-1` (i32) / `NaN` (f64) as a sentinel — `console.log` of the result prints `undefined` to match TypeScript semantics                                                         |
| `reduce(fn, init)`                     | Folds the array to a single value: `acc = fn(acc, element)` starting from `init`                                                                                                                                                                                   |
| Array parameters                       | Passed as i32 pointer to the array's memory region                                                                                                                                                                                                                 |
| Rest parameters                        | `function f(...args: i32[])` — receives an i32 pointer to a dynamic array; caller builds temp heap array from literal args                                                                                                                                         |
| Spread call                            | `f(...arr)` — passes an existing dynamic array pointer directly to a rest-param function                                                                                                                                                                           |
| Spread array literal                   | `const merged = [...a, ...b]` — heap-allocates a new array via `$__dynarr_concat_T`; source arrays are automatically promoted to dynamic layout                                                                                                                    |
| Multi-dimensional arrays               | `i32[][]` — nested dynamic array; `const m: i32[][] = [[1,2],[3,4]]` allocates outer + row arrays; `m[i].push(val)` updates the outer slot after possible row growth; `console.log(m)` prints `[ [ 1, 2 ], ... ]` (Deno format)                                    |
| `console.log` of arrays                | `console.log("scores:", scores)` or `console.log(getScores())` prints `[ 95, 88, 72 ]` exactly as Deno and Node do: one line within 80 columns, aligned columns for long arrays, `... N more items` past 100; typed arrays as `Int8Array(4) [ -5, 100, -128, 7 ]`. Numeric elements only for now: a whole `string[]` / `boolean[]` / `bigint[]` is a compile error (print its elements) |
| Array destructuring with defaults      | `const [a = 10, b = 20] = arr` — each binding gets the array element if in-bounds, or the default value; runtime length check for dynamic arrays; static arrays resolved at compile time                                                                           |
| `every(fn)`                            | Returns bool — `true` if `fn(element)` is truthy for every element                                                                                                                                                                                                 |
| `some(fn)`                             | Returns bool — `true` if `fn(element)` is truthy for at least one element                                                                                                                                                                                          |
| `findIndex(fn)`                        | Returns the index of the first element for which `fn(element)` is truthy, or -1                                                                                                                                                                                    |
| `at(i)`                                | Returns the element at index i; negative indices count from the end                                                                                                                                                                                                |
| `reverse()`                            | In-place two-pointer swap; mutates the array and returns the pointer                                                                                                                                                                                               |
| `fill(val, start?, end?)`              | Fills elements from start to end with val; bounds clamped to [0, length]                                                                                                                                                                                           |
| `join(sep?)`                           | Joins all elements into a string with the given separator (default `","`)                                                                                                                                                                                          |
| `sort()` / `sort(cmpFn)`               | In-place insertion sort — ascending by default; custom comparator via `call_indirect`                                                                                                                                                                              |
| `flat()`                               | Flatten a `T[][]` one level deep — two-pass WAT helper sums all inner lengths, allocates result, copies                                                                                                                                                            |
| `flatMap(fn)`                          | Map each element through `fn` (returning `T[]`) then flatten one level                                                                                                                                                                                             |
| `concat(other)`                        | Returns a new array with all elements of this array followed by all elements of other                                                                                                                                                                              |
| Chained calls                          | `arr.filter(f).map(g)` — intermediate result inlined as WAT expression; no temp variable needed                                                                                                                                                                    |
| String array params                    | `function f(arr: string[], pred: (s: string) => boolean)` — string arrays passed as i32 pointer; each element is 8 bytes (ptr i32 + len i32); shift=3                                                                                                              |
| Function pointer arrays                | `const fns: Array<() => void> = []` — stores closure struct pointers; `fns[i]()` dispatches via `call_indirect` trampoline                                                                                                                                         |

##### Structs & Objects

| Feature                   | Notes                                                                                                                                                                      |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Struct definitions        | `interface Vec2 { x: f64; y: f64; }` or `type` alias                                                                                                                       |
| Struct literals           | `const v: Vec2 = { x: 1.0, y: 2.0 }` — static allocation                                                                                                                   |
| Field access              | `v.x`, `v.y = 3.0`                                                                                                                                                         |
| Readonly fields           | `readonly x: f64` — compile-time write guard; writes outside a class constructor emit a diagnostic                                                                         |
| Struct parameters         | Passed as i32 pointer                                                                                                                                                      |
| Object destructuring      | `const { x, y } = vec` → i32.load / f64.load at field offsets                                                                                                              |
| Renamed destructuring     | `const { x: vx, y: vy } = vec`                                                                                                                                             |
| Interface return types    | `function createManager(): Manager` returns an i32 pointer to a heap-allocated struct of closure ptrs                                                                      |
| Interface method dispatch | `manager.addRow([6])` dispatches via `call_indirect` using the trampoline closure pattern — uniform dispatch whether or not the method captures outer variables            |
| `return { key: fn }`      | Object-literal return emits interface struct; capturing arrows use a factory; non-capturing arrows are wrapped in a 4-byte `{table_idx}` mini-closure for uniform dispatch |
| Tuple types               | `const t: [i32, f64] = [3, 4.5]` — anonymous fixed-layout struct; positional fields `_0`, `_1`, …                                                                          |
| Named tuple aliases       | `type Pair = [i32, i32]` — registers as a named struct; usable as parameter and return types                                                                               |
| Tuple element access      | `t[0]`, `t[1]` — compiles to `i32.load`/`f64.load` at field offset                                                                                                         |
| Tuple element write       | `t[0] = 99` — compiles to `i32.store`/`f64.store` at field offset                                                                                                          |
| Tuple destructuring       | `const [a, b] = t` — each binding compiles to a field load                                                                                                                 |
| Tuple return              | `function minMax(a: i32, b: i32): [i32, i32] { return [a, b]; }` — heap-allocates struct via `$__malloc`, stores fields, returns pointer                                   |
| Tuple parameters          | `function sumPair(p: Pair): i32 { return p[0] + p[1]; }` — received as i32 pointer; fields loaded at offsets                                                               |

##### External Interface Bindings

| Feature                    | Notes                                                                                                                                                                              |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Inline external binding    | `declare const host: { log(ptr: i32): void; getTime(): i32 }` — each method compiles to `(import "env" "host_log" ...)` and `(import "env" "host_getTime" ...)` in the WASM binary |
| Named external interface   | `declare interface Logger { log(ptr: i32): void }` then `declare const logger: Logger` — two-declaration form; interface can be reused across multiple bindings                    |
| Multiple external bindings | Any number of `declare const` / `declare interface` bindings in one file; each gets its own set of `(import "env" ...)` declarations                                               |
| Supported method types     | Parameters and return types: `i32`, `i64`, `f32`, `f64`, `bool`, `void` — same type set as the wasic function ABI                                                                  |
| Call-site verification     | Methods called on the binding are type-checked at compile time against the declared signature                                                                                      |
| Host stub proxy            | The test runner provides a no-op Proxy for `env` imports — any undeclared method returns `0`; real host implementations replace these stubs                                        |

##### WIT File Generation

After every successful `wasmtk wasic` or `wasmtk modc` compilation a `.wit` file is written
alongside the `.wasm` output.

| Feature              | Notes                                                                                                                                  |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Automatic generation | `.wit` written at the same path as the output `.wasm` (e.g. `mylib.wasm` → `mylib.wit`) with no extra flags required                   |
| Export section       | Each `export function` becomes a WIT `export name: func(...)` declaration; internal runtime helpers and closure factories are excluded |
| Import section       | Phase 40 external bindings that are actually called in the source become WIT `import name: func(...)` declarations                     |
| WIT types            | `number→f64` (also `i32`/`u32`/`f32` since 4.0.0), `bigint→s64`, `boolean→bool`, `number \| undefined→option<f64>`; `void` → no `->` |
| Kebab-case names     | Function names are automatically converted to WIT-compliant kebab-case (e.g. `logMessage` → `log-message`)                             |
| Package format       | `package local:module-name; world module-name { ... }`                                                                                 |

##### Generics

`wasic` monomorphizes generic functions and structs at compile time — zero runtime overhead, no
boxing, no type-erasure penalty.

| Feature                         | Syntax / Notes                                                                     |
| ------------------------------- | ---------------------------------------------------------------------------------- |
| Generic functions               | `function identity<T>(x: T): T` — one concrete copy per distinct type used         |
| Multi-param generics            | `function minVal<T>(a: T, b: T): T` — all params bound to the same type            |
| Explicit type arguments         | `identity<i32>(42)` → emits `identity_i32`; `identity<f64>(3.14)` → `identity_f64` |
| Literal type inference          | `identity(42)` → infers `i32`; `identity(3.14)` → `f64`; `identity(true)` → `bool` |
| Generic structs                 | `interface Box<T> { value: T; count: i32; }`                                       |
| Generic struct usage            | `const b: Box<i32> = { value: 99, count: 3 }` → concrete struct `Box_i32`          |
| Generic function + struct param | `function getBoxValue<T>(b: Box<T>): T` — struct ref in signature is rewritten     |
| Naming convention               | Concrete names are `name_T1_T2` (e.g., `identity_i32`, `Box_f64`, `minVal_i32`)    |
| `type` alias generics           | `type Pair<A, B> = { first: A; second: B; }` — same as `interface`                 |

##### Exception Handling

| Feature                                      | Notes                                                                                                                                                                                                                                                                              |
| -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `throw new Error("msg")`                     | Emits `(throw $__exn_tag ptr len)` — message stored in linear memory; catchable by any enclosing `try/catch`; uncaught exceptions print `error: Uncaught (in Wasm) Error: <msg>` to stderr and exit `wasmtk run` cleanly (mirrors TypeScript behavior)                             |
| `throw "literal"`                            | Same `(throw $__exn_tag ptr len)` path — string literal stored in data segment                                                                                                                                                                                                     |
| `throw someStringVar`                        | `(throw $__exn_tag (local.get $v_ptr) (local.get $v_len))` — passes the string variable's ptr/len pair as the exception payload                                                                                                                                                    |
| `throw new TypeError("msg")` (and the other built-in Error types) | Same path as `new Error("msg")`: `TypeError`, `RangeError`, `SyntaxError`, `EvalError`, `ReferenceError`, `URIError`. `AggregateError` is not supported |
| `throw 42` / `throw n` / `throw flag`          | A number, numeric variable or boolean is thrown as its string form (`"42"`, `"true"`), which is what `e` holds in the catch. Throwing any other value (an object, a class instance) is a compile error: wasic's exception payload is a string |
| `try { } catch (e) { }`                      | WAT `(try (do ...) (catch $__exn_tag ...))` — catches all `$__exn_tag` exceptions                                                                                                                                                                                                  |
| `try { } finally { }`                        | `finally` body inlined in the `do` block (success path) and in a `catch_all` + `rethrow` (exception path)                                                                                                                                                                          |
| `try { } catch (e) { } finally { }`          | Combined form — `finally` runs on success, catch success, and unhandled exception paths                                                                                                                                                                                            |
| `e` in catch                                 | Bound as a string variable (`$e_ptr` + `$e_len` i32 locals) — the throw message                                                                                                                                                                                                    |
| `e.message`                                  | Alias for `e` — resolves to the same string ptr/len pair                                                                                                                                                                                                                           |
| `String(e)` in catch                         | Produces `"Error: <message>"` — matches JavaScript's `Error.prototype.toString()` (e.g. `String(e)` → `"Error: Structural Error Message"`). Only applies when `e` is a catch exception binding; `String()` on non-catch strings behaves normally                                   |
| `e instanceof Error ? e.message : String(e)` | Idiomatic TypeScript catch pattern — simplified at compile time to a direct copy of the exception string (`e.message`), producing just the message text (without `"Error: "` prefix); `String(e)` in the else-branch is unreachable in wasic since all exceptions are string-typed |
| `catch (e)` shadowing outer `e: string`      | The outer string variable is preserved — the catch block uses alias locals `$__catch_e_ptr`/`$__catch_e_len` so `$e_ptr`/`$e_len` are never overwritten; the outer `e` is readable again after the catch scope exits                                                               |

##### Math

| Function                                                                                                | Notes                                                                                                                                                                                                                         |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Math.sqrt`                                                                                             | Native WASM `f64.sqrt`                                                                                                                                                                                                        |
| `Math.abs`                                                                                              | `f64.abs` in f64 context; `$__i32_abs` WAT helper when argument is an i32 variable                                                                                                                                            |
| `Math.floor`, `Math.ceil`, `Math.trunc`                                                                 | Native WASM float ops (`f64.floor`, `f64.ceil`, `f64.trunc`)                                                                                                                                                                  |
| `Math.round`                                                                                            | `(f64.floor (f64.add x 0.5))` — round half away from zero, matching JavaScript semantics; note: WASM's native `f64.nearest` uses IEEE 754 round-to-nearest-even (banker's rounding) which diverges from JS at `.5` boundaries |
| `Math.min`, `Math.max`                                                                                  | `f64.min` / `f64.max` in f64 context; `$__i32_min` / `$__i32_max` WAT helpers when both arguments are i32                                                                                                                     |
| `Math.pow`                                                                                              | WAT `$__math_pow` helper (Binaryen converts to native `f64.pow`)                                                                                                                                                              |
| `Math.sign`                                                                                             | Implemented as WAT comparison + `f64.copysign` sequence                                                                                                                                                                       |
| `Math.hypot(a, b)`                                                                                      | `f64.sqrt(a² + b²)` — two-argument form                                                                                                                                                                                       |
| `Math.clz32(n)`                                                                                         | Native WASM `i32.clz` — counts leading zeros of a 32-bit integer                                                                                                                                                              |
| `Math.imul(a, b)`                                                                                       | Native WASM `i32.mul` — C-style 32-bit integer multiplication                                                                                                                                                                 |
| `Math.PI`, `Math.E`, `Math.SQRT2`, `Math.LN2`, `Math.LN10`, `Math.LOG2E`, `Math.LOG10E`, `Math.SQRT1_2` | `f64.const` — compile-time constants                                                                                                                                                                                          |

##### Multi-file Programs

The bundler pre-pass (`tsbundler.ts`) runs before compilation and merges all imported modules into a
single flat source. Compiled output is always a single `.wasm` file regardless of how many source
files are involved.

| Feature             | Notes                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------- |
| Named imports       | `import { foo, bar } from "./lib.ts"`                                                 |
| Import aliases      | `import { foo as f } from "./lib.ts"` — alias is a compile-time rewrite               |
| Default imports     | `import foo from "./lib.ts"` — `foo` rewrites to the module's default export          |
| Namespace imports   | `import * as ns from "./lib.ts"` — `ns.foo` rewrites to `lib_foo`                     |
| Type-only imports   | `import type { Foo } from "./lib.ts"` — stripped                                      |
| Side-effect imports | `import "./lib.ts"`                                                                   |
| Named re-exports    | `export { foo } from "./lib.ts"` — bubbles `lib_foo` into this module's export map    |
| Wildcard re-exports | `export * from "./lib.ts"` — all of lib's exports become this module's exports        |
| Default exports     | `export default function foo()` — exposed as `"default"` in the export map            |
| Chained imports     | lib A imports lib B imports lib C — resolved recursively                              |
| Name mangling       | Same-named symbols across modules are prefixed: `lib_foo`, `other_foo` — no collision |
| Deduplication       | Circular / duplicate imports are silently resolved (first occurrence wins)            |

---

#### Memory

| Feature                 | Notes                                                                                                                          |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Bump allocator          | `$__malloc(size: i32): i32` — advances `$__heap_ptr` and returns the old value                                                 |
| Heap start              | Initialized immediately after the static data section; at least 1 extra 64 KB page reserved                                    |
| Dynamic array layout    | `[length: i32][capacity: i32][elem0][elem1]...` — 8-byte header precedes element data                                          |
| Initial capacity        | `max(initialLength × 2, 8)` elements pre-allocated; grows automatically on overflow (`cap × 2` realloc via `$__dynarr_grow_T`) |
| Unused-code elimination | Binaryen `-Oz` strips `$__malloc` and unused array helpers from the binary automatically                                       |

#### Classes

| Feature                    | Notes                                                                                                                                                                                                   |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Class declarations         | `class Foo { field: i32; ... }` — fields desugared to fixed struct layout                                                                                                                               |
| Constructor                | `constructor(params) { }` → `Foo_constructor(__self: i32, params)`                                                                                                                                      |
| Instance methods           | `method(): retType { }` → `Foo_method(__self: i32)` — `this` maps to `local.get $__self`                                                                                                                |
| Static methods             | `static method(params): retType { }` → `Foo_method(params)` — no hidden param                                                                                                                           |
| Static fields              | `static count: i32 = 0` → named WASM global `$Foo_count`; read as `Foo.count`, written as `Foo.count = val` from any context including constructors and static methods                                  |
| Getters                    | `get prop(): T { }` → `Foo_get_prop(__self: i32): T`; `instance.prop` (no parens) dispatches to getter in expression, statement, and `console.log` contexts                                             |
| Setters                    | `set prop(val: T) { }` → `Foo_set_prop(__self: i32, val: T)`; `instance.prop = val` dispatches to setter                                                                                                |
| `this.field` read/write    | Load/store at field offset from `__self` pointer; getter/setter dispatch checked first                                                                                                                  |
| `new Foo(args)`            | Allocates struct in linear memory (static); calls constructor                                                                                                                                           |
| `instance.method(args)`    | Dispatches to `Foo_method(instancePtr, args...)`                                                                                                                                                        |
| `Foo.staticMethod(args)`   | Dispatches to `Foo_staticMethod(args...)`                                                                                                                                                               |
| `instance.field`           | Field read/write via instance pointer in classVars; getter/setter checked before raw load/store                                                                                                         |
| Class instance params      | Functions accepting `obj: Foo` receive an `i32` struct pointer                                                                                                                                          |
| `class Dog extends Animal` | Field layout inheritance — parent fields prepended at their original offsets; derived fields start at parent's `totalSize`; multi-level chains supported                                                |
| `super(args)`              | In the derived constructor body, calls the parent constructor: `(call $Animal_constructor (local.get $__self) args...)`                                                                                 |
| Method overriding          | `speak()` in Dog overrides Animal's `speak()`; concrete-type variables dispatch statically; `arr[i].method()` on base-typed arrays dispatches at runtime via class tag read (4-byte header at offset 0) |
| Class type tags            | When any `extends` is present, every class in the file gets a 4-byte integer tag header at offset 0 of each instance                                                                                    |

#### TypedArrays

All eight typed array types from the JavaScript standard library are supported. Each uses an 8-byte
header `[length i32, 0 i32]` followed by typed element data.

| Feature                    | Notes                                                                                                                                                                 |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Construction               | `new Int32Array(n)` — literal length; `new Int32Array(runtimeVar)` — runtime length; `new Int32Array([1, 2, 3])` — literal initializer (data segment + `memory.copy`) |
| Supported types            | `Int8Array`, `Uint8Array`, `Int16Array`, `Uint16Array`, `Int32Array`, `Uint32Array`, `Float32Array`, `Float64Array`                                                   |
| Element access             | Typed read/write (`i32.load8_u`, `i32.load`, `f64.load`, etc.) at `ptr+8+idx*bytesPerElem`                                                                            |
| `.length`                  | `i32.load ptr` — count of elements                                                                                                                                    |
| `.byteLength`              | `length × bytesPerElem`                                                                                                                                               |
| `.fill(val, start?, end?)` | Range fill via WAT helper `$__ta_fill_T`; bounds clamped                                                                                                              |
| `.set(src, offset?)`       | Element copy via WAT helper `$__ta_set_T`                                                                                                                             |
| TypedArray parameters      | `function f(arr: Int32Array)` — registered as i32 pointer with correct load/store ops                                                                                 |
| `console.log`              | `Int32Array(4) [ 1, 2, 3, 4 ]`-style output                                                                                                                           |

#### Advanced Type System Features

| Feature                   | Syntax / Notes                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Discriminated union types | `type Shape = { kind: "circle"; r: f64 } \| { kind: "rect"; w: f64; h: f64 }` — flat super-struct layout; `switch (s.kind)` and `if (s.kind === "circle")` compile to integer tag comparisons                                                                                                                                                                                                                                       |
| Intersection types        | `type Widget = Nameable & Sizeable` — all fields merged into a flat struct; chained intersections (`A & B & C`) resolved in source order                                                                                                                                                                                                                                                                                            |
| Type predicates           | `function isCircle(s: Shape): s is Circle { ... }` — return type annotation; compile-time narrowing of `structVars` in if-branch scopes                                                                                                                                                                                                                                                                                             |
| `instanceof`              | `x instanceof Dog` — runtime class-tag check across an inheritance hierarchy (true for the class and any subclass); folds to a compile-time constant when the module has no inheritance. `if (x instanceof Dog)` narrows `x` to `Dog` in the then-branch (subclass fields/methods resolve); also works in `console.log`. Works at module scope and over arrays built with either `[new Sub(), …]` literals or `arr.push(new Sub())` |
| `typeof x`                | Compile-time evaluation: `typeof x === "number"` → `(i32.const 1/0)`; `const t: string = typeof x` → static string in data section; `console.log(typeof x)` → zero-overhead literal                                                                                                                                                                                                                                                 |
| `keyof T`                 | Source pre-pass rewrites `: keyof T` → `: string`; works in function params and variable declarations                                                                                                                                                                                                                                                                                                                               |
| Conditional types         | `type Toggle<T> = T extends i32 ? f64 : i32` (generic) and `type AlwaysI32 = f64 extends number ? i32 : string` (non-generic) — resolved entirely at compile time by `expandConditionalTypes()`                                                                                                                                                                                                                                     |
| `?.` optional chaining    | Stripped to `.` at compile time (safe for non-nullable types; nullable types use explicit `!== null` ternary)                                                                                                                                                                                                                                                                                                                       |
| `Number` constants        | `Number.NaN`, `Number.POSITIVE_INFINITY`, `Number.NEGATIVE_INFINITY`, `Number.EPSILON`, `Number.MAX_SAFE_INTEGER`, `Number.MIN_SAFE_INTEGER`, `Number.MAX_VALUE`, `Number.MIN_VALUE`                                                                                                                                                                                                                                                |
| `Number` predicates       | `Number.isNaN(x)`, `Number.isFinite(x)`, `Number.isInteger(x)` — compile-time expressions                                                                                                                                                                                                                                                                                                                                           |

#### Entry Point Patterns

Any of the following produces a WASI `_start` export in the compiled `.wasm`:

```typescript
// 1. Named main() + call
function main() { ... }
main();

// 2. Explicit _start export
export function _start() { ... }

// 3. IIFE (any function name)
(function run() { ... })();

// 4. Deno entry guard
if (import.meta.main) {
  // statements here become the _start body
}

// 5. Bare top-level statements
console.log("hello");   // any statement at module scope, not inside a function
```

Patterns 1–3 route through a named function that `_start` calls. Patterns 4–5 collect the statements
directly into the `_start` body. All five are recognized automatically — no annotation needed.

---

#### Current Limitations

`wasic` compiles a statically-typed TypeScript subset directly to WAT with no runtime. What it can't
express isn't a dead end — reach for the matching tool instead of a workaround:

| Not supported by `wasic`                                                        | What to use instead                                                                                                                                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 3-D (and deeper) nested arrays `i32[][][]`                                       | `i32[][]` / `f64[][]` / `number[][]` **are** fully supported (incl. `Array.from({ length: N }, () => [])` init + type-coerced element reads); only 3-D+ nesting is unimplemented |
| `any` / `unknown` / `symbol` / generic `object`                                 | **`wasmtk dync`** (whole file), or `: any` / `eval(...)` inside a `wasic` program — both auto-merge the `wasmtk:dynrt` runtime                                            |
| Mapped types · template-literal types · complex recursive conditional types     | **`wasmtk dync`** — these need a full type checker, not a code generator                                                                                                 |
| Prototype / dynamic `this` · dynamic property bags · `eval` / `Function()`      | **`wasmtk dync`** — the whole-file dynamic runtime                                                                                                                       |
| A mostly-typed program with a few dynamic / `async` / `any` functions           | **`wasmtk hybrid`** — `// @wasm`-annotated (or, with `--auto`, every fully-typed) function compiles to a WASM core; the dynamic / `async` / `any` parts stay as host TS  |

> **Which tool?** `wasic` = the typed subset (smallest, fastest) · `wasmtk dync` = a fully-dynamic
> file (runs anything, interpreter-sized) · `wasmtk hybrid` = auto-split a mixed file. See
> [Choosing the Right Compiler](#choosing-the-right-compiler); the `⏳` rows in the
> [roadmap table](#wasmtk-toolkit-roadmap) list the specific types that require `dync`.

---

### `wasmtk dync` — Fully-dynamic TS/JS via the own runtime (the `javyc` replacement)

Compiles an **entire** dynamic TypeScript/JavaScript file to a **self-contained WASI module** by
running its whole source through wasmtk's own embedded dynamic runtime (the `wasmtk:dynrt`
interpreter). **No external Javy/QuickJS binary and no ~500 KB embedded engine** — the interpreter
is authored in the wasic subset and merged on demand, so only the dynamic-runtime capability is
bundled.

```bash
wasmtk dync myprogram.ts
wasmtk run myprogram.wasm      # or any WASI runtime — e.g. `wasmtime run myprogram.wasm`
```

**What it produces:** A self-contained, **pure-WASI** executable that interprets your whole program at
module start; `console.log`/`error`/`warn` print to stdout via WASI `fd_write`. It imports **only**
`wasi_snapshot_preview1`, so it runs unchanged on any standard WASI runtime — wasmtk's own `run`, and
also `wasmtime`, `wasmer`, `wazero`, WAMR, etc.

**Best suited for:**

- Fully-dynamic programs that `wasic` cannot compile statically (`any`, dynamic objects, `eval`,
  prototype-shaped code) — the interpreter covers the dynrt language subset
  (functions/closures/classes, the Array/String/Object/Math/JSON/Map/Set/RegExp stdlib, generators,
  async/await, and `console.log`).
- Prototyping dynamic code that should ship as one portable `.wasm` with no runtime dependency.

**How it differs from `wasic`:** `wasic` validates and lowers statically-typed TypeScript to
hand-tuned WAT (smallest, fastest). `dync` embeds the source and interprets it (larger,
interpreter-speed) but accepts fully-dynamic code. When a program is statically typeable, prefer
`wasic`; reach for `dync` when it isn't. If you run `wasmtk wasic` on a dynamic program it aborts and
points you here (`wasmtk dync <file>`); if the failure is a genuine error such as an undefined name,
it tells you to fix that first (the dynamic runtime would fail on it too). Both compilers are kept —
there is no silent fallback.

**Limitations:**

| Not handled by `dync`                      | Notes / what to do                                                                                                                                                             |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ESM `import` / `export` of _other_ modules | `dync` compiles a **single self-contained file** — inline your imports first with `wasmtk tsbundle`                                                                          |
| Interactive `prompt` / stdin               | the interpreter has no host stdin                                                                                                                                            |
| Size & speed                               | the whole program runs **interpreted** (larger, interpreter-speed) — if it's statically typeable prefer `wasic`, or **`wasmtk hybrid`** for a mix of typed + dynamic code    |

Everything else dynamic **is** supported — `any`, dynamic objects, closures, classes, `eval`,
generators, `async`/`await`, and the Array/String/Object/Math/JSON/Map/Set/RegExp stdlib. Output
parity with a real JS engine is enforced by `tests/dync_conformance_tests.ts` (byte-diff vs
`deno run`).

---

### `wasmtk modc` — WASM Library Module

Compiles a TypeScript file to a **WASM library module** — not a runnable WASI program. The output
contains only your exported functions, callable from any WASM host environment. Implemented in
`modc.ts` as a standalone module, parallel to `wasic.ts` and `dync.ts`.

```bash
wasmtk modc mylib.ts   # → mylib.wasm (call its exports with `wasmtk mod` — see Utility Options)
```

**What it produces:** A `.wasm` library (no `_start`, no WASI imports, no embedded runtime). Exports
are pure functions callable from any WASM host (browser, Node.js, Deno, another WASM module).

**Compilation pipeline:**

```text
.ts source
  → tsbundler   (import resolution, module-prefix name mangling)
  → WasicTranspiler in library mode   (TypeScript → WAT, no _start, no proc_exit)
  → @jrmarcum/binaryang wat2wasm (WAT → raw WASM binary)
  → Binaryen -Oz   (dead-code elimination, size optimisation)
  → .wasm library
```

**Input requirements:**

The source file must contain at least one `export function` declaration. Top-level runner code
(main(), IIFE, console.log, top-level statements) is parsed but silently dropped — only exported
functions are callable from the host. Non-exported internal functions are included in the WAT but
eliminated by Binaryen -Oz if unreachable.

```typescript
// ✅ Valid modc source — supports the full wasic TypeScript subset
export function add(a: f64, b: f64): f64 {
  return a + b;
}

export function multiply(a: f64, b: f64): f64 {
  return a * b;
}
```

**Supported types:** The full wasic subset — `i32`, `i64`, `f32`, `f64`, `number` (→ `f64`),
`boolean`, `string`, arrays, structs, generics, classes, exceptions, and all completed phases. No
AssemblyScript toolchain required.

**Best suited for:**

- Reusable numeric or computational libraries consumed by a JS/TS host
- Browser-side WASM where you call specific functions from JavaScript
- Interop scenarios where WASM functions are invoked by name from outside
- Replacing performance-critical JS functions with fast WASM equivalents

**Key distinction from `wasic` and `dync`:**

- `modc` output is **not a standalone program** — it has no entry point and cannot be run as a WASI
  process
- The module is **imported and called** by a host environment rather than executed independently
- It compiles the **same TypeScript subset as `wasic`** — in fact it *is* the wasic transpiler in
  library mode — so the same [Current Limitations](#current-limitations) apply verbatim.

**What to reach for when `modc` can't compile something** (the fallback differs from `wasic`):

- **`dync` is _not_ a `modc` alternative** — a `dync` module is a runnable WASI command with **no
  exports**, not a callable library. Compiling a fully-dynamic file with `dync` gives you a program
  to _run_, not a library to _import_.
- For a **library that mixes typed and dynamic code**, use **`wasmtk hybrid`**: it builds the typed
  core with `modc` (this exact path) and keeps the dynamic / `async` / `any` parts in a generated
  TypeScript host — so the callable, typed surface stays real WASM.

---

### `wasmtk hybrid` — TypeScript/WASM Split Compiler

Splits a mixed TypeScript file into a wasic-compiled WASM core and a TypeScript runner. Functions
annotated with `// @wasm` are compiled to a `.wasm` library; the rest stays as TypeScript with call
sites automatically rewritten to use the WASM binding.

```bash
wasmtk hybrid myapp.ts          # generates myapp_core.wasm, myapp_core.wit,
                                 # myapp_core.bindings.ts, myapp_runner.ts
wasmtk hybrid myapp.ts -o dist/ # write generated files to dist/
wasmtk hybrid myapp.ts --auto   # route by TYPE — no // @wasm annotations needed
```

**`--auto` (type-driven routing):** with `--auto`, every module-level named function whose
parameters and return type are all wasic-compatible (`i32`/`i64`/`f32`/`f64`/`bool`/`string`/
`number`/typed arrays) is routed to the WASM core automatically — no `// @wasm` needed. `async`
functions are routed too when they return `Promise<T>` with a wasic-compatible `T` (the core wraps
them in a synchronous unwrapping wrapper). `any`-typed, otherwise non-statically-typed, or
async-without-a-`Promise<T>`-annotation functions stay in the TypeScript host. `// @wasm` still
force-includes a function; `// @js` (or `// @host`) force-excludes one. Without `--auto`, the legacy
annotation mode is used (only `// @wasm` functions are extracted).

**Annotation syntax:**

```typescript
// @wasm
export function heavyCompute(n: i32): i32 {
  // This function is compiled to WASM (so every declaration states its type)
  let sum: i32 = 0;
  for (let i = 0; i < n; i++) sum += i;
  return sum;
}

// This stays as TypeScript
console.log(heavyCompute(1000)); // call site rewritten to lib.heavyCompute(1000)
```

**Five-step pipeline:**

1. Parse source → extract `// @wasm`-annotated functions
2. Write `_core.ts` with extracted functions (all `export`)
3. `modc` compiles `_core.ts` → `_core.wasm` + `_core.wit`
4. `bindgen` reads `_core.wit` → `_core.bindings.ts`
5. Write `_runner.ts`: remaining TypeScript + `import { loadModule }` +
   `const lib = await loadModule(...)` + rewritten call sites

**Async:** `async` functions returning `Promise<T>` are routed into the WASM core (the core wraps
each in a synchronous unwrapping wrapper so the host gets a real value). The awaited graph must be
self-contained / intra-module — an async function that awaits a host call still belongs in the
TypeScript runner.

**Limitations:**

| Constraint                                                       | Notes                                                                                                                          |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Only named `function` declarations route to WASM                | arrow functions and class methods stay in the TypeScript host (they aren't extracted)                                        |
| `async` functions need a `Promise<T>` return annotation         | without it the inner type can't be inferred, so the function stays in the host                                               |
| Routed functions must fit the `wasic` subset                    | a `// @wasm` function using unsupported types errors at compile time — see wasic's [Current Limitations](#current-limitations) |
| Module-level shared mutable state doesn't cross the boundary    | state read/written by **both** WASM and host code is duplicated — expose it via exported getter/setter functions             |
| A `@wasm` function that calls a non-`@wasm` TS function          | needs a manual `declare const` import stub (external interface mapping) added to the core module                             |
| Call-site rewriting is scanner-based (not a full AST parse)     | robust in practice — skips strings/comments/regex/member-access/method-shorthand and rewrites inside `${…}` interpolations   |

---

## Choosing the Right Compiler

| Need                                                      | Use               |
| --------------------------------------------------------- | ----------------- |
| Run a standalone program with WASI I/O                    | `wasic` or `dync` |
| Maximum performance, minimal binary size                  | `wasic`           |
| Multi-file TypeScript project with local imports          | `wasic`           |
| Fully-dynamic code (`any`, dynamic objects, `eval`)       | `dync`            |
| Export functions for use from JavaScript/browser          | `modc`            |
| Numeric/systems code, tight loops, DSP, crypto            | `wasic`           |
| Existing dynamic JS/TS that `wasic` can't type statically | `dync`            |
| WASM library for Deno/Node/browser consumption            | `modc`            |
| Combine multiple `.wasm` files into one library           | `wasmbundle`      |
| Distribute a set of compiled modules as a single artifact | `wasmbundle`      |
| Generate TypeScript bindings from a WIT interface         | `bindgen`         |
| Convert JS library to typed wasic-compatible TypeScript   | `jstyper`         |
| Speed up a TS program — move hot typed functions to a WASM core | `hybrid`     |
| A mostly-typed program with a few dynamic / `async` / `any` functions | `hybrid` |
| A callable **library** that mixes typed + dynamic code (not `dync` — it makes a program, not a library) | `hybrid` |

---

## 🧰 Utility Options

Supporting commands that round out the toolkit — combine compiled modules, turn JavaScript into
typed TypeScript, generate typed host bindings, run WebAssembly spec-conformance scripts, and
execute compiled modules in any supported format.

---

### `wasmtk wasmbundle` — Multi-WASM Bundler

Merges multiple pre-compiled `.wasm` files into a **single combined `.wasm` library** — no
TypeScript source required. Useful for packaging independently compiled modules for distribution as
one artifact.

```bash
wasmtk wasmbundle math.wasm utils.wasm --name combined.wasm
wasmtk wasmbundle math1.wasm math2.wasm --on-conflict=prefix
wasmtk wasmbundle math1.wasm math2.wasm --alias math1.wasm=m1,math2.wasm=m2 --on-conflict=alias
```

**What it produces:** A `.wasm` library with every export of every input module (functions,
globals, tags), ONE memory, and each module's start function still running. Exported names are the
original clean names (`"add"`) unless two modules clash, so consumers see a predictable public API.

**How (since the next release):** bundling runs on binaryang's `wasm-bundle`: each module's memory
image is laid out at its own base and its addresses moved — exactly when the producer marked them
(`wasm-ld --emit-relocs`), otherwise by its data's address range, with a printed warning (every
`wasic` / `modc` module today). Modules built by `wasic` / `modc` share one heap and one exception
type, so an object made in one library can be used by another and a library's `throw` reaches a
program's `catch`. `-o` naming one of the inputs is refused.

**Best suited for:**

- Distributing multiple WASM modules as a single file
- Combining `modc`-compiled libraries for a consumer who only wants one import
- Packaging platform-specific WASM alongside shared utilities
- Reducing load overhead when a host needs functions from several modules

See [Phase 19 — `wasmbundle` CLI](#phase-19--wasmbundle-cli) and
[Phase 20 — Export Name Transparency](#phase-20--export-name-transparency) for full pipeline and
conflict resolution details.

---

### `wasmtk mod` — Call a Function in a WASM Library

Invokes an exported function of a compiled `.wasm` library straight from the command line — no host
code needed. Pass a function name and arguments to call that export and print the result; pass no
function name to list the module's callable exports. Works on any library built by `modc` — the ABI
is the same across producers (TypeScript, Go, Zig, Rust).

```bash
wasmtk mod mylib.wasm                   # list the module's exported functions
wasmtk mod mylib.wasm myFunction 42     # call an export directly (TypeScript library via modc)
wasmtk mod mylib/mylib.wasm add 2 3     # → prints 5   (Go library via modc --lang=go)
wasmtk mod myzig/myzig.wasm add 2 3     # → prints 5   (Zig library via modc --lang=zig)
```

---

### `wasmtk info` — Inspect a Module's Exports

Prints the callable functions of a `.wasm` or `.wat` library/module (names + signatures) without
running anything — handy to discover what a module exposes before calling it with `mod` or binding
it with `bindgen`.

```bash
wasmtk info mylib.wasm
wasmtk info mylib.wat
```

---

### `wasmtk wasm2js` — WASM → JavaScript

Converts a `.wasm` module into a `.js`-based script (via Binaryen's `wasm2js`), for environments
that can't instantiate WebAssembly directly. Defaults the output to the input name with a `.js`
extension; override with `-o`.

```bash
wasmtk wasm2js mymodule.wasm            # → mymodule.js
wasmtk wasm2js mymodule.wasm -o out.js  # custom output path
```

---

### `wasmtk convert` — WASM ↔ WAT

Round-trips between the binary and text WebAssembly formats, choosing the direction from the input
extension: `.wasm` → `.wat` (disassemble) and `.wat` → `.wasm` (assemble). Override the output path
with `-o`.

```bash
wasmtk convert mymodule.wasm            # → mymodule.wat  (disassemble)
wasmtk convert mymodule.wat             # → mymodule.wasm (assemble)
```

---

### `wasmtk jstyper` — JS + .d.ts to Typed TypeScript

Converts an existing JavaScript file and its `.d.ts` type declaration into a typed TypeScript file
that `wasic` can compile. Bridges existing JS libraries into the WASM pipeline without requiring a
TypeScript rewrite.

```bash
wasmtk jstyper mylib.js                    # reads mylib.js + mylib.d.ts → mylib.ts
wasmtk jstyper mylib.js --dts-only         # generate skeleton mylib.d.ts for hand-editing
wasmtk jstyper mylib.js --dry-run          # preview output without writing files
wasmtk jstyper mylib.js --any-policy=skip  # exclude functions with 'any' typed params
```

**What it produces:** A `.ts` file with every JS function body combined with the matching typed
declaration from `.d.ts`. The output is a valid wasic input file.

**`--any-policy` modes:**

| Mode             | Behavior                                                               |
| ---------------- | ---------------------------------------------------------------------- |
| `warn` (default) | `any` mapped to `i32`; warning with corrected declaration suggestion   |
| `skip`           | Functions with `any`-typed params or returns excluded; warning emitted |
| `default`        | `any` mapped to `i32` silently, no warnings                            |

---

### `wasmtk bindgen` — TypeScript Host Binding Generator

Reads a `.wit` interface file (generated automatically by `wasic`/`modc` alongside every compiled
module) and generates a self-contained TypeScript binding file with full ABI translation. No manual
`WebAssembly` API usage required in the host.

```bash
wasmtk bindgen mylib.wit                         # generates mylib.bindings.ts (Deno)
wasmtk bindgen mylib.wit --runtime node          # Node.js host loader
wasmtk bindgen mylib.wit --runtime bun           # Bun host loader
wasmtk bindgen mylib.wit -o path/to/binding.ts   # custom output path
```

**What it produces:** A `mylib.bindings.ts` file with:

- `ModuleExports` interface — typed exports for every WIT export
- `ModuleImports` interface — host callbacks for every WIT import (when present)
- `loadModule(source, imports?)` async function — loads the `.wasm` and returns a typed proxy

**Example usage of the generated binding:**

```typescript
import { loadModule } from "./mylib.bindings.ts";
const lib = await loadModule("./mylib.wasm");
console.log(lib.add(2, 3)); // number
console.log(lib.greet("world")); // string
console.log(lib.isEven(4)); // boolean
```

**ABI translation (Canonical ABI):**

| WIT type                      | Host JS type | Encoding                                                                                                         |
| ----------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------------- |
| `s32` / `s64` / `f32` / `f64` | `number`     | Direct passthrough                                                                                               |
| `bool`                        | `boolean`    | params: `v ? 1 : 0`; returns: `result !== 0`                                                                     |
| `string` (param)              | `string`     | `TextEncoder` → `cabi_realloc` → ptr+len WASM args                                                               |
| `string` (return)             | `string`     | export returns an i32 ptr to a callee-allocated `[ptr,len]` pair; `TextDecoder` from it, then `cabi_post_<name>` |

---

### `wasmtk wast` — WebAssembly `.wast` spec-script conformance runner

Run the WebAssembly `.wast` _script_ format (a superset of `.wat` that interleaves `(module …)`
definitions with assertions — the format the official spec conformance testsuite is written in):

```bash
wasmtk wast path/to/file.wast                 # run one .wast file's assertions
wasmtk wast tests/module/wasm_wast/testsuite-main   # run a whole directory tree
wasmtk wast file.wast --verbose               # show skip/toolchain-gap detail
```

> **Resolved (2026-08-25) — a full-corpus directory run now completes in one process.** This
> previously died with `Fatal JavaScript out of memory`, and `proposals/custom-descriptors/exact.wast`
> exhausted the heap on its own. Both causes are fixed: an infinite loop in the runner's own S-expr
> reader on a lone `;`, and a wabt-ts `parseWat` blow-up on `(ref (exact any))` (fixed upstream in
> wabt-ts 1.4.1 — `exact.wast` now reports `pass=20 fail=0`). Measured on the full 288-file corpus in
> a single process: **63,693 passed, 0 failed, 913 skipped** (2026-09-28), no OOM. (The repo's own
> test gate enables V8's experimental wide-arithmetic for every file, and custom-descriptors for
> that proposal's own files only, and reads 64,506 / 16 on binaryang 1.13.0 (as on 1.8.1 and 1.12.1): binaryang's validator
> also decides the `assert_invalid` modules V8 cannot judge, and modules V8 refuses only for custom
> page sizes are run after binaryang's `LowerCustomPageSizes` rewrite, with those passes reported
> separately. The CLI uses the stable engine and V8's verdicts only.) An `assert_trap` passes only when the trap is the kind the script
> names: a module that traps for another reason (say `unreachable` where the script expects an
> out-of-bounds access) is reported as a failure that names both. When V8 itself is the reason a module is refused — a proposal it does not implement,
> such as custom page sizes, or a size above its own cap — `wasmtk wast` and `wasmtk run` say so
> in plain words, naming the V8 version, and `wast` never counts such a refusal as a pass.

It splits the script into commands, assembles each module with the WABT backend, instantiates it on
the host engine with the standard `spectest` imports + a `register` link registry, and executes the
`assert_return` / `assert_trap` / `assert_invalid` / `assert_malformed` / `assert_unlinkable` /
`invoke` / `get` directives — comparing results bit-exactly (i32 as uint32, i64 as BigInt, f32/f64
by bits incl. `nan:canonical`/`nan:arithmetic` and hex-float literals). Reference values
(`ref.null`, `ref.extern N`, `ref.host N`, non-null `ref.func`/`ref.extern`) cross the JS boundary
directly. Values JS cannot carry, **`v128` and NaNs with an explicit payload**, run through a
generated wasm trampoline that calls the export from inside wasm and hands back raw bits, so SIMD
assertions are checked lane by lane, and relaxed-SIMD `(either …)` results pass on any listed
alternative. GC results (`ref.struct`, `ref.array`, `ref.eq`, `ref.i31`, `ref.any`) are classified in
wasm with `ref.test`. `assert_exception`, the custom-annotation assertions, `(module definition …)` /
`(module instance …)` and inline-module scripts are supported. `assert_trap` on a module
instantiates it, so the partial table/memory writes that precede the trap are visible to later
assertions. Exit code is non-zero if any **execution** assertion fails. Assertions the runner cannot yet carry, modules for proposals the
backend or host V8 do not support, and validation assertions the toolchain doesn't reject are
reported as **skipped**. Each skip has a reason (`WastResult.skipReasons`).

### `wasmtk run` — Multi-Format Executor

Runs a file directly. Accepts four input formats:

| Input   | Behavior                                                                                  |
| ------- | ----------------------------------------------------------------------------------------- |
| `.wasm` | Instantiates and executes the WASM module via the built-in WASI runtime                   |
| `.wat`  | Assembled by `@jrmarcum/binaryang`, then executed as above                                  |
| `.ts`   | Passed through to the Deno/Bun runtime (`deno run -A` / `bun run`) — not compiled to WASM |
| `.js`   | Same passthrough to the Deno/Bun runtime                                                  |

```bash
wasmtk run myprogram.wasm
wasmtk run myprogram.wat
wasmtk run myprogram.ts
wasmtk run myprogram.js
```

The `.ts` and `.js` paths are native runtime passthrough — they do not go through wasic or any WASM
compilation step. Use them to run a TypeScript file as-is for comparison against its compiled WASM
output.

### `wasmtk --self-check` — Check This Machine

```bash
wasmtk --self-check
```

Tries every file, folder, path, environment and process operation wasmtk uses, on the machine it
runs on, in a temporary folder that it removes afterwards, and prints `ok` or `FAIL` for each step
(exit 1 if one fails). It runs only when asked, and takes no other arguments. Use it on an OS
wasmtk has not been tested on yet, or when a command fails with a file-system error.

Every output wasmtk writes is written atomically (a temporary file beside it, then a rename), so a
failed or interrupted write leaves the previous file as it was. `-o NUL` (Windows) and
`-o /dev/null` discard the output.

**Tested on:** Windows 11 (`win-x64`), Deno 2.9.8 (2026-11-20). Other platforms: not yet tested.

---

## Programmatic API

Each compiler is a standalone importable module. You can use them directly in Deno without going
through the CLI:

```typescript
import { compileLibTs, compileWasi, compileWasiTs } from "@jrmarcum/wasmtk/wasic";
import { compileModule } from "@jrmarcum/wasmtk/modc";
import { compileDyn } from "@jrmarcum/wasmtk/dync";
import { bundleImports } from "@jrmarcum/wasmtk/tsbundler";
import { runWasmBundle } from "@jrmarcum/wasmtk/wasmbundle";
import { extractExportNames, mergeWasmWat } from "@jrmarcum/wasmtk/wasmmerge";
import {
  generateTypedTs,
  parseDtsFunctions,
  parseJsFunctions,
  runJstyper,
} from "@jrmarcum/wasmtk/jstyper";
import { generateBindings, parseWit, runBindgen } from "@jrmarcum/wasmtk/bindgen";
import { runHybrid } from "@jrmarcum/wasmtk/hybrid";
```

| Export                                              | Module         | Description                                                                                      |
| --------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------ |
| `compileWasi(path, outPath?)`                       | `./wasic`      | Compile `.ts` or `.wat` to a WASI standalone `.wasm`                                             |
| `compileWasiTs(path, outPath?)`                     | `./wasic`      | TypeScript-only path — runs bundler + transpiler + optimizer                                     |
| `compileLibTs(path, outPath?)`                      | `./wasic`      | TypeScript → WASM library (no `_start`, no WASI scaffolding)                                     |
| `compileWat(path, outPath?)`                        | `./wasic`      | WAT-only path — `@jrmarcum/binaryang` parse + Binaryen `-Oz`                                       |
| `compileModule(path, outPath?)`                     | `./modc`       | Compile `.ts` to a WASM library via wasic transpiler                                             |
| `compileDyn(path, outPath?)`                        | `./dync`       | Compile a fully-dynamic `.ts`/`.js` file to a self-contained WASI module via the own runtime     |
| `bundleImports(entryPath)`                          | `./tsbundler`  | Resolve and merge relative imports into a single source string                                   |
| `runWasmBundle(inputs, out, onConflict?, aliases?)` | `./wasmbundle` | Bundle multiple `.wasm` files into a single `.wasm` library                                      |
| `mergeWasmWat(wat, prefix, dataReloc, overrides?)`  | `./wasmmerge`  | Merge one WAT module into a parent with prefix mangling and data relocation; returns `exportMap` |
| `extractExportNames(wat)`                           | `./wasmmerge`  | Return bare export names from a WAT module (for conflict detection)                              |
| `runJstyper(path, opts)`                            | `./jstyper`    | CLI entry point — convert `.js` + `.d.ts` to typed `.ts`                                         |
| `parseJsFunctions(src)`                             | `./jstyper`    | Extract function definitions from JS source; returns `JsFuncDef[]`                               |
| `parseDtsFunctions(dts)`                            | `./jstyper`    | Extract typed signatures from `.d.ts` source; returns `DtsFuncDef[]`                             |
| `generateTypedTs(jsFns, dtsFns, anyPolicy)`         | `./jstyper`    | Merge bodies + types into a wasic-compilable `.ts` string                                        |
| `runBindgen(witPath, opts)`                         | `./bindgen`    | CLI entry point — generate TypeScript bindings from a `.wit` file                                |
| `parseWit(src)`                                     | `./bindgen`    | Parse a WIT file into `ParsedWit` (exports, imports, types)                                      |
| `generateBindings(witSrc, opts)`                    | `./bindgen`    | Generate the full TypeScript binding file as a string                                            |
| `runHybrid(path, opts)`                             | `./hybrid`     | CLI entry point — split a `.ts` file into WASM core + TS runner                                  |

---

## 🌐 Producers & Backends

wasmtk isn't limited to its built-in TypeScript compiler — it drives **other source languages**
through the same downstream pipeline (WABT assemble → Binaryen `-Oz` → run / merge). Every producer
shares the **same verbs**, so muscle memory carries across languages:

| Verb | Scaffolds / builds | `--lang` |
| --- | --- | --- |
| `init` | a WASI **program** project (an entry point you can run/build) | **required** |
| `initmod` | a wasm **library** project (exported functions, no entry point) | **required** |
| `build` | the WASI program → a standalone `.wasm` (no run) | optional¹ |
| `modc` | the wasm library → a `.wasm` (callable via `wasmtk mod`) | optional¹ |
| `run` | build + run the WASI program | optional¹ |

¹ **`run` / `build` / `modc` auto-detect the language from the target** — a `.go` / `.zig` / `.rs`
file, or a directory containing `go.mod` / `Cargo.toml` — so `--lang` is optional for them (only
needed to force a bare current directory). `init` / `initmod` scaffold from nothing, so they always
take `--lang`.

The Go producer additionally exposes a `--go-runtime` **backend** switch (TinyGo vs. the standard Go
toolchain), and Rust adds a few dependency/cache verbs (`add`/`remove`/`list`/`fmt`/`clean`) via
`rsxtk`. Reach for a producer when your source is Go, Zig, or Rust rather than TypeScript.

---

### `--lang=go` — Go Producer (TinyGo)

Compiles **Go** to wasm and runs it through the same downstream as every other producer. It uses the
**same verbs as every producer** (`init`/`initmod`/`build`/`modc`/`run`; the path argument defaults
to the current directory): `init` scaffolds a WASI **program**, `initmod` a wasm **library**. The
scaffolded `main.go` includes a commented `//go:wasmexport` example (library) or a `func main`
(program), so the right shape is shown from the start:

```bash
wasmtk init    --lang=go myapp     # scaffold a WASI PROGRAM project (func main); then cd myapp
wasmtk initmod --lang=go mylib     # scaffold a wasm LIBRARY project (//go:wasmexport funcs)
wasmtk run   hello.go              # build a single .go file → WASI module and run it (lang auto-detected)
wasmtk run   ./mypkg               # a directory containing a go.mod is auto-detected too
wasmtk run   hello.go --go-runtime=std           # standard Go toolchain instead of TinyGo
wasmtk build hello.go              # build the WASI program → standalone .wasm (no run; auto-detected)
wasmtk modc  mylib.go              # build the wasm LIBRARY (auto-detected; call exports via wasmtk mod)
wasmtk modc  mylib.go --go-target=wasm-unknown   # build an alloc-free MERGEABLE leaf library
```

**Backends (`--go-runtime`):**

- **`tinygo`** (default) — small output. TinyGo runs binaryen's `wasm-opt` internally. If a real
  `wasm-opt` is on your `PATH` (or `$WASMOPT`), wasmtk lets TinyGo use it. If it's **not**
  installed, wasmtk transparently substitutes a passthrough and runs the **in-house Binaryen
  Asyncify + `-Oz`** pipeline instead, so **no external binaryen is required — including for
  goroutines** (Binaryen's asyncify pass resolves TinyGo's in-wasm `asyncify.*` control API). Set
  `WASMTK_GO_BINARYEN_ASYNCIFY=1` to force the in-house path even when a real `wasm-opt` is present.
- **`std`** — uses the standard Go toolchain (`GOOS=wasip1 GOARCH=wasm go build`). No `wasm-opt`
  needed, but pulls in the full Go runtime/GC (large, multi-MB binaries).

**Prerequisites:** [TinyGo](https://tinygo.org/getting-started/install/) (for the default backend)
and the [Go toolchain](https://go.dev/dl/) (for `--go-runtime=std`).

**Scope (v1):** command-mode Go (`func main()`) plus the library/reactor build (`modc --lang=go`,
`//go:wasmexport`) with numeric exports. Go string/slice/aggregate **host bindings** (`bindgen`) are
planned — see the roadmap.

### `--lang=zig` — Zig Producer

Compiles **Zig** through the same downstream as the other producers (shells to `zig`; no extra deps
— `zig` self-optimizes, with a Binaryen `-Oz` pass on libraries). Same shape as Go:

```bash
wasmtk init    --lang=zig myzig    # scaffold a WASI PROGRAM main.zig (pub fn main)
wasmtk initmod --lang=zig myzig    # scaffold a wasm-LIBRARY main.zig (export fn + a test main)
wasmtk run   main.zig              # build a wasm32-wasi program and run it (lang auto-detected)
wasmtk build main.zig              # build the WASI program → standalone .wasm (no run; auto-detected)
wasmtk modc  main.zig              # build a wasm library (freestanding; exports your 'export fn's)
```

`init` scaffolds a WASI **program** (`pub fn main`); `initmod` scaffolds a wasm **library** — your
`export fn`s plus a `pub fn main` test harness (the `main` is comptime-guarded to the WASI target, so
it's excluded from the freestanding `modc` library build). `run`/`build`/`modc` auto-detect from a
`.zig` file, so `--lang=zig` is only needed for a project directory or bare cwd. Mark library
functions with Zig's `export fn` keyword. **Prerequisite:** [Zig](https://ziglang.org/download/).

### `--lang=rust` — Rust Producer (via rsxtk)

The Rust producer **delegates to [`rsxtk`](https://crates.io/crates/rsxtk)** — the Rust WASM toolkit
(install with `cargo install rsxtk`). Rust is the model the shared producer verbs follow —
`init` = WASI program, `initmod` = wasm library, `build` = program → `.wasm`, `modc` = library →
`.wasm` — with a few Rust-only extras (dependency + cache management):

```bash
wasmtk init    --lang=rust myprog   # scaffold a Rust wasi script (with main)
wasmtk initmod --lang=rust mylib    # scaffold a Rust library module (#[no_mangle] exports)
wasmtk run   myprog.rs              # build + run a wasi program (lang auto-detected)
wasmtk build myprog.rs              # build a wasi program → .wasm (auto-detected)
wasmtk modc  mylib.rs               # build a wasm library → .wasm (auto-detected)
wasmtk add serde                    # manage dependencies (also: remove, list) — Rust-only
wasmtk fmt                          # inject a manifest where missing
wasmtk clean                        # wipe the .tk build cache
```

**Prerequisites:** [`rsxtk`](https://crates.io/crates/rsxtk) on PATH, plus
`rustup target add wasm32-wasip1`. `run`/`build`/`modc` auto-detect from a `.rs` file or a
`Cargo.toml` directory (so `--lang` is optional there); the Rust-only extras
(`add`/`remove`/`list`/`fmt`/`clean`) are implicitly Rust — no `--lang` needed either, since no other
producer uses them. (WIT/bindgen for Rust output remains wasmtk's job and is planned.)

---

## wasmtk Toolkit Roadmap

The toolkit is developed incrementally. Core phases build out the `wasic` TypeScript compiler; later
phases extend the toolchain with bundling and distribution capabilities.

### ⚠️ Breaking Changes

Changes that can require a source edit when upgrading. **Everything in the Feature Status table
below is additive** — only entries listed here can break existing code. Each row states the exact
replacement.

> **wasmtk follows [Semantic Versioning 2.0.0](https://semver.org/)** (from the release after
> `2.0.3`). A **major** version change (`2.x` → `3.0.0`) means something below broke, and this table
> says what and how to migrate. A **minor** change (`2.0.x` → `2.1.0`) adds capability without
> breaking anything, and a **patch** (`2.0.3` → `2.0.4`) only fixes bugs. So a `^2.0.3` dependency
> keeps receiving compatible releases and stops at the first breaking one. Versions up to `2.0.3`
> were numbered by an older scheme (a counter whose digits rolled over), and for those this table,
> not the number, is the record of what broke.

| Version | What changed | How to migrate |
| --- | --- | --- |
| _next release_ | **An exported function returning `number \| undefined` (or `number \| null`) returns WIT `option<f64>`** (2026-12-14): in the core module, the address of a 16-byte return area, the discriminant byte at 0 (0 for `undefined`) and the `f64` at 8, as the component model returns an option; a `cabi_post_<name>` export goes with it. It returned the `f64`, and an empty result could not be told from a number. | Regenerate the bindings with `wasmtk bindgen`. A host that calls the export itself reads the byte at the returned address, then the `f64` at address + 8, and calls `cabi_post_<name>` with the address. |
| _next release_ | **An exported function taking `x?: number` or `number \| undefined` takes that parameter as WIT `option<f64>`** (2026-12-14): in the core module, an `i32` discriminant (0 for `undefined`) and then the `f64`, through a `<name>__cabi` shim, as the component model lays out an option. It took one `f64`, and an omitted argument was 0. Bindings from `wasmtk bindgen` do this for you. And **a destructuring default applies only when the field is `undefined`**, as in JavaScript: `const { h = 5 } = { h: 0 }` gives `0`, not `5`. | Regenerate the bindings with `wasmtk bindgen`. A host that calls the export itself passes `(1, x)` for a number and `(0, 0)` for `undefined`. A program that relied on a default replacing `0` writes `h \|\| 5`. |
| _next release_ | **A `bigint` result outside the 64-bit range throws a `RangeError`** (2026-12-14). A `bigint` is an `i64` in wasm. `+ - *`, unary `-`, `**`, `<<` (and `>>` by a negative count), `/`, the compound forms (`+=` …) and `++` / `--` used to wrap silently (`9223372036854775807n + 1n` gave `-9223372036854775808n`). `min / -1n`, `x / 0n` and `x % 0n` stopped the program with a raw trap. Now each throws a `RangeError`, as JavaScript's `/ 0n` and `** -1n` do. | Code that relied on the wrap, such as a 64-bit hash or an LCG's state, says so with `BigInt.asIntN(64, …)` around the expression (`BigInt.asUintN(n, …)` for `n` below 64). The result is then the same in TypeScript and in wasm. |
| _next release_ (4.0.0) | **`i32`, `u32`, `f32` and `f64` are read as `number`** (the number model, step F, 2026-12-15). A program declaring `type i32 = number` (or importing the types from wasMath) gets JavaScript's results, the same as Deno prints: `7 / 2` between `i32`s is `3.5`; `2147483647 + 1` is `2147483648` (3.0.0 threw a `RangeError` on the store); `const x: i32 = 3.7` keeps `3.7`; `2 ** -1` is `0.5`. The typed dialect's refusals are gone with it: a plain `/` between integers, a float stored into an integer (D3) and `as i32` on a float, and an integer literal that does not fit `i32` all compile. **A library's exported `number` is always `f64`** in the core signature and the `.wit` (`a: i32` exported `s32`); `bigint` stays `s64`. wasMath's functions still compile to their wasm instruction (`i32.add` wraps, `i32.div` truncates). | A program that meant the wasm result says so with wasMath (`i32.div(a, b)`, `i32.add(a, b)`, `f64.toI32(x)`) or with `x \| 0`. Regenerate a library's bindings with `wasmtk bindgen`: an `s32` parameter or result is now `f64`. A host that calls a core export itself passes and reads `f64`. |
| _next release_ | **`wasmbundle` runs on binaryang's bundler** (2026-10-26): each module keeps its own memory region in the one memory, so addresses and the memory size of a bundle differ from before; `-o` naming an input is refused; non-function exports and start functions are kept. Not affected: export names and conflict options. | Nothing to change for callers of the exports. A tool that read fixed addresses inside a bundle must read them from the module's exports instead. |
| 3.0.0 | **`+ - *` of `i32` values give JavaScript's result, and storing one that does not fit an `i32` throws a `RangeError`** (2026-10-24). Printed, compared or kept in a `number`, `65536 * 65536` is `4294967296` (it wrapped to 0); `x \| 0` and `x >>> 0` still wrap as in JavaScript; a store into an `i32` variable, field, parameter or return, `x += …`, and `++` / `--` past the limit fail with "RangeError: the result of '*' does not fit an i32": a catchable `RangeError` in a program that has a `try` / `throw` of its own (and in a library), else the message on stderr and a stop (no exception handling needed). The `--i32-check` switch that tried this is gone: it is always on. | Code that relies on i32 wrapping (a hash, a random-number generator) says so: `i32.add`, `i32.sub`, `i32.mul` from wasMath, or `(… ) \| 0` around the expression. |
| 3.0.0 | **Result types gained required fields**: `./wast`'s `WastResult` has `engineLimits`, `lowered`, `validatorAcceptedInvalid` and `validatorRejectedValid`; `./wasmmerge`'s `WatMergeResult` has `usesExnTag` (2026-09-30 – 2026-10-24). Code that READS these results is unaffected. | Only code that BUILDS a `WastResult` or `WatMergeResult` itself (a test double, a wrapper) must add the new fields. |
| 3.0.0 | **A plain `/` between two integers is a compile error** (2026-10-09). TypeScript divides as floats; wasm truncates; the program must say which. Applies to every integer `/`, `/=` and `(a / b) \| 0`. | Use wasMath: `i32.div(a, b)` for the truncated quotient, `f64.div(a, b)` for the fraction (`import { f64, i32 } from "…/wasmath.ts"`). The error names the expression and its line. |
| 3.0.0 | **A float stored into an integer is a compile error, and so is `x as i32` on a float** (D3, 2026-10-13): a declaration, assignment, return, argument or field store of an f64 into an `i32` / `i64` slot, and a float literal there (`const n: i32 = 1.5`). Array indices and positions (`arr[i]`, `s.indexOf(x, pos)`) still convert; a string index does not (the row below). | Say the conversion with wasMath: `f64.toI32(x)` truncates and stops on NaN or out of range, `f64.toI32Sat(x)` clamps, `f64.toI32Wrap(x)` (or `x \| 0`) wraps. |
| 3.0.0 | **A float index into a string is a compile error** (2026-10-15): `s[pos]` with `pos: number` / `f64`, including a `for (let i: number = 0; …)` counter, is refused (`error[float-index]`). In TypeScript `s[1.5]` is `undefined`; compiled, the index was truncated (`s[1]`). An index out of range now gives `undefined`, as in TypeScript (it gave `""`). Array indices, `charAt` and `indexOf` positions are not affected. | Index with an integer: declare the index `i32` (`for (let i: i32 = 0; …)`), or convert it with wasMath, `s[f64.toI32(pos)]`. |
| 3.0.0 | **`./console_log`'s `LogSegment` type changed** (2026-10-13): the `arrptr` member gained an optional `nameLen`, and arrays are printed by one `$__arr_inspect` helper (the `$__write_*arr_to_scratch` helpers are gone). Only code that builds console segments by hand is affected. | Build `arrptr` segments with an element type `arrInspectKind` accepts (`i32`, `f64`, `number`, `u32`, or a typed array's name); pass `nameLen` for a typed array's `Name(n) ` prefix. |
| **2.0.3** | **`wasic` requires a type on every variable declaration.** The first definition of a `let` / `const` / `var` must state its type (`let n: i32 = 0`, `const s: string = "hi"`, `const box: Box = new Box(1)`); an untyped one is a compile error naming the line: `Declaration needs a type (line 7): 'let n = 5;'`. A destructuring pattern is typed on the pattern (`const [a, b]: [i32, i32] = t`, `const { x, y }: Vec2 = v`). A counting-`for` counter may stay untyped (`for (let i = 0; …)`): it is an **integer**, and a fractional start, `/=`, `**=` or a fractional assignment to it is now an error. Before, wasic guessed: `let a = 100000` became an i32, so `a * a` silently wrapped. | Add the type to each first declaration the compiler names. Use `i32` / `i64` for integers and `number` (f64) for anything that may hold a fraction; the old guess was `i32` for integer literals, so `: i32` reproduces the old behaviour exactly. **Not affected:** later assignments (no type needed), `for…of` / `for…in` / `catch` bindings, and function values whose parameters and return type are all annotated (`const add = (a: i32, b: i32): i32 => a + b`). A counter meant to hold fractions takes an explicit type: `for (let x: number = 0; x < 1; x += 0.25)`. |
| **2.0.3** | **`wasmtk run` now reports failure in its exit status, at parity with wasmtime.** A program that dies on an **uncaught exception** exits **1** (it exited 0, printing the error). A program that calls **`proc_exit(N)`** exits **N**, silently (a non-zero N exited 1 with a spurious "❌ Run error"). **`wasmtk run file.ts` / `.js`** now propagates the program's exit code (it was always 0). | Only scripts that ran a crashing program and relied on `wasmtk run` returning 0 are affected. Check the exit status as you would for wasmtime, or append `\|\| true` where a crash is acceptable. **Not affected:** programs that complete normally (still 0), traps (still 1), the error text printed for an uncaught exception, and every compiler command. Reason: a crashed program must not read as success to scripts and CI. |
| **2.0.0** | **`./utils` no longer re-exports `compileWasi` and `compileModule`.** Both functions are otherwise **unchanged** — same names, same `(path, outPath?)` signatures, same behaviour — and are still exported from their documented homes, `./wasic` and `./modc`. No other `./utils` export is affected: `VERSION`, `runWasi`, `callExport`, `showInfo`, `wasm2js`, `convertFile` and `bundleTs` all remain. | Change the import path only: `import { compileWasi } from "@jrmarcum/wasmtk/wasic";` and `import { compileModule } from "@jrmarcum/wasmtk/modc";` — these are the paths the [Programmatic API](#programmatic-api) table has always documented for them. **Why:** `./utils` is the CLI's internal helper barrel; it re-exported these two only so `main.ts` could use a single import site, and the export map published it as a public entrypoint anyway. Publishing one declaration from two entrypoints meant `deno doc` could document it only once, so the duplicate rendered undocumented on jsr.io. |

### Feature Status

> **Legend:** ✅ shipped · ⏳ planned, or blocked on an upstream WASM proposal. **Incomplete items
> (⏳ — to-do / planned / blocked) are always listed at the end of the table**, after every ✅ row.
> Worked examples for each feature live in its command section above; deep implementation notes live
> in [`cmem/`](cmem/). Test-count taglines in the table are historical snapshots — the current suite
> is green (`tests/wasi/wasm_wasi` 421/421) on `jsr:@jrmarcum/binaryang`,
> with all 50 wasic phases, Stage 0/0.6/0.7, and the five Tier-1 stdlib capabilities
> (Set/Map/Date/JSON/RegExp) shipped.

| Complete | Phase | Feature | Highlights |
| :---: | --- | --- | --- |
| ✅ | Core | Functions, variables, control flow | `function`, `let`/`const`/`var`, `if`/`else`, `while`, `do-while`, `for` |
| ✅ | Core | Operators | Arithmetic, comparison, logical, bitwise, ternary, compound assignment |
| ✅ | Core bug fix (2026-10-06) | Operators group and type as in JavaScript | Several expressions computed a different value than TypeScript, with no error: `-x + 5` was `-(x + 5)`; `!a && b` was `!(a && b)`; `c1 ? A : c2 ? B : C` grouped from the wrong end; `2 ** 3 + 1` was `2 ** 4`; `a >> 2 << 1` and other same-precedence chains grouped from the right; `"h=" + (n >> 1)` printed `h=true`; `i + f` with `f` a decimal dropped the fraction; and `if (0.5)` was false. All now match TypeScript, both in ordinary code and inside `console.log`. Stress test `4_OperatorSemantics` |
| ✅ | Core bug fix (2026-10-09) | `&&` and `\|\|` give one of their operands | In TypeScript `x \|\| 7` is `7` when `x` is `0`, and `!a && b` is `b`'s value when `!a` is true. They gave `true`/`false` instead (and with a decimal operand the program would not build). Two numbers now give the number; a boolean mixed with a number prints exactly as TypeScript does when it is its own `console.log` argument, and is a compile error inside a larger expression or a string (where it used to print `true`). Conditions (`if (a \|\| b)`, `while (i < n && …)`) compile exactly as before. Stress test `4_LogicalOperands` |
| ✅ | Core bug fix (2026-12-10) | A `>>>` value is unsigned everywhere it is used | In JavaScript `x >>> 0` is an unsigned 32-bit value. It was the signed `i32`, so it printed negative, `(n >>> 0) > 5` was false for `n = -1`, `(x >>> 0) % 10` was `-1` and `7 % (-1 >>> 0)` (and its `%=` form) gave `0`. Comparisons with a `>>>` side now compare the unsigned value, `%` takes the unsigned remainder (an integer literal beside it kept exact, even above 2³¹), the printer prints it unsigned, and stored into an `f32` or `f64` it converts unsigned (into an `f32` it gave `-7` for `-7 >>> 0`; an `f32` keeps single precision, as always). Deliberately unchanged: storing `x >>> 0` into a declared `i32` keeps the 32 bits (`-1`), as the hash idiom relies on. Test: `tests/wasi/wasm_wasi/45_UnsignedShiftIsUnsigned.ts`. |
| ✅ | Core bug fix (2026-12-10) | `%` and `%=` of `f32` values computed in double precision | An `f32` remainder was computed in single precision as `a - trunc(a / b) * b`, and the quotient lost its low bits: `const f: f32 = 8589934080; f % 1000` (and `f %= 1000`) gave `0`, JavaScript's is `80`. Both are now computed in double precision and rounded to `f32` once. This fixed the lost bits only; since 2026-12-11 every float `%` is exact (the row "A decimal `%` is exact"). Test: `tests/wasi/wasm_wasi/4n_F32RemainderExact.ts`. |
| ✅ | Core bug fix (2026-12-10) | A closure held in a local shares its variables with the function around it | A closure stored in a local (`const read = (): f64 => b;`, `const inc = (): void => { m += 1; };`) took a copy of each variable it captured, so `b += 1; read()` returned the old `b` and `inc(); return m` the old `m`, with no error. An `i32`, `boolean` or `f64` variable shared this way now lives in one heap cell that both sides read and write. A variable of another type (an `f32`, a `string`, an array) cannot be shared yet: written at or after the closure's declaration, it is now a compile error instead of a stale copy (written only before it, it compiles as before). Tests: `tests/wasi/wasm_wasi/5h_LocalClosureSharesVariable.ts`, `5h_LocalClosureUnsharableRefused.ts`. |
| ✅ | Core bug fix (2026-12-11) | An `f64[]` array literal in a field, an assignment or a 2-D argument holds doubles | An array literal stored into an `f64[]` (or `number[]`) field, assigned to an array variable, or passed as a `f64[][]` argument was laid out as 4-byte integers. A class field `items: f64[] = []` then overran the next allocation once `push` filled it, and printed garbage elements with no error. `this.f = [2.5]`, `v = [2.5]` and `obj.f = [2.5]` were refused, and `t([[1, 2], [3]])` read garbage. Each literal now takes the element type of where it is stored. Test: `tests/wasi/wasm_wasi/4o_NumberModelStepB.ts`. |
| ✅ | Core bug fix (2026-12-11) | A bare block on one line is a compile error, not dropped | `{ const e: i32 = a + 2; console.log(e); }` written on one line compiled to nothing (exit 0), at module level or in a function. Bare blocks are not supported: the one-line form is now refused like the multi-line one. Test: `tests/wasi/wasm_wasi/5e_OneLineBlockRefused.ts`. |
| ✅ | Number model, step C (2026-12-11) | A `number` string index, typed-array value and typed-array length convert as JavaScript does | `s[pos]` with `pos: number` was a compile error (`error[float-index]`); now an integral index reads the character and `s[1.5]`, `s[NaN]` give `undefined`, as in TypeScript. A `number` stored into an integer typed array (`ia[i] = x`, `ia.fill(x)`) is ToInt32'd and wrapped to the element's width (it was refused as float-to-int, and an i32 `*` past the range threw); `new Int32Array(n)` takes the integer part of `n` and throws a RangeError when it is negative. An unannotated arrow returned from a function declared `: Scaler` returns what `Scaler` says. An argument to an imported `.wasm` function's i32 parameter is ToInt32'd, as a JavaScript caller's is. A tuple's `number` elements in arithmetic (`p[0] + p[1]` of a `[number, number]`) are doubles; it built an invalid module. Tests: `tests/wasi/wasm_wasi/4p_NumberModelStepC.ts`, `4p_TypedArrayLengthRangeError.ts`. |
| ✅ | Host bug fix (2026-12-11) | "The output is the input file" no longer refuses a different file | On Windows a file ID past 2^53 arrives rounded through the runtime, so `wasic x.ts` could take its own `x.wat` for the input and refuse the compile, depending on the IDs a folder happened to get. A rounded ID now counts as "the same file" only when the two also share what a hard link shares (link count, size, times); a hard link to the input is still refused. |
| ✅ | Merge bug fix (2026-12-11) | An imported `.wasm` that keeps its own heap is refused, not merged | A hand-written module that bump-allocates from its own global (`$free_ptr`) was merged into the program's one memory with its region set at 128 KiB, and nothing kept the program's heap below it: once the heap passed 128 KiB it overwrote the module's data with no error (`lookup_symbol` returned -1). Merging such a module is now a compile error that says why and what to do: allocate through the importer, or keep the module standalone and call it as an instance through WIT / bindgen. A module whose globals are counters or a stack pointer still merges. A record type written inline, `{ b: number }`, now holds `number` fields as doubles (they were 4-byte integers, so a fraction such as `2.5` was lost). Tests: `tests/wasmmerge_guard_tests.ts`; `18_Multi-ScopeScaleAndMemoryLongevityTest` now expects the refusal. |
| ✅ | Core bug fix (2026-12-11) | A decimal `%` evaluates each side once | A `%` of decimal numbers computed its left side twice (and its right side twice), so a side effect there happened twice with no error: `f() % 2` called `f` twice, and `j++ % 2` added 2 to `j` and gave the wrong remainder. Both sides are now evaluated once, in `console.log` too. `const r: f32 = a % g()`, with `g` returning a `number`, no longer builds an invalid module. Test: `tests/wasi/wasm_wasi/4q_FloatRemainderOnce.ts`. |
| ✅ | Core bug fix (2026-12-11) | A decimal `%` is exact | A `%` of decimal numbers (and `%=`) was computed as `a - trunc(a / b) * b`, where the division and the multiplication each round: the last digits could differ from JavaScript's (`248.143 % 5.38` gave `0.6630000000000109`, JavaScript's is `0.6630000000000056`), a large quotient gave a wrong result with no error (`1e17 % 7` gave `0`, JavaScript's is `5`), `5 % Infinity` gave `NaN` (JavaScript: `5`), and `-4 % 4` gave `0` (JavaScript: `-0`). The result is now exact, as in JavaScript, for every pair of values, including `-0`, `Infinity`, `NaN` and subnormals. An integer left side below 2^53 with a finite integer right side keeps the fast form, which is exact for them. Test: `tests/wasi/wasm_wasi/4r_FloatRemainderExact.ts`. |
| ✅ | Core bug fix (2026-12-11) | A comparison whose side starts with a number literal keeps its fraction | A comparison side that began with a literal and divided (`2 / n > 0`, `1 / w > 3`, `10 / w > 33`) was computed in integers: the quotient lost its fraction and the comparison gave the wrong answer with no error (`2 / n > 0` with `n = 7` was `false`), and `1 / zero > 0` with `zero = 0` stopped the program with a trap. Such a side is now computed in decimals, as JavaScript does. Test: `tests/wasi/wasm_wasi/4r_LiteralLedFloatCompare.ts`. |
| ✅ | Bug fix (2026-12-10) | `wasmtk run` and `wasmtk wast` explain a proposal V8 keeps behind a flag, on Deno 2.9.9 too | When V8 refuses a module because it uses a proposal V8 implements only behind a flag, wasmtk says so and names the flag, and `wasmtk wast` counts the module as an engine skip. Deno 2.9.9 (V8 15.8) renamed those flags from `--experimental-wasm-<name>` to `--wasm-<name>` and words the refusal `enable with --wasm-<name>`, so the explanation was missing and the refusal read as the module's fault. Both wordings are now recognised. The conformance gate passes the new flags. Test: `tests/engine_tests.ts`. |
| ✅ | Core | Switch / labeled break / continue | `switch/case`, `outer: for(...) { break outer; }` |
| ✅ | Core bug fix (2026-10-26) | `switch` behaves as written | Found by audit round 3; each gave a wrong result while reporting success. A `default` that was not the last case was moved last, so cases fell through into the wrong code; a `switch` inside a `case` had its cases merged into the outer switch; `case RED:` with `RED` a string constant compared the text `"RED"`; and a switch on a decimal expression (`switch (x * 2)`) dropped the fraction, so `1.2` matched `case 1`. Stress test `48_SwitchOrderNestingAndCaseValues` |
| ✅ | Core bug fix (2026-10-26) | An integer literal too big for `i32` is an error | `const a: i32 = 3000000000` printed `-1294967296`. A literal that does not fit an `i32` where an `i32` is stored is now a compile error that names it; in a bitwise expression (`x & 0xFFFFFFFF`) and an integer typed-array store it still wraps, as in JavaScript. See Breaking Changes. Tests in `tests/typed_decl_tests.ts` |
| ✅ | Core | Numeric types | `i32`, `i64`, `f32`, `f64`, `boolean`, BigInt literals (`42n`), numeric enums |
| ✅ | Core bug fix (2026-12-14) | A `bigint` never wraps silently; `BigInt.asIntN` / `asUintN` wrap on request | A `bigint` is an `i64` in wasm, and an operation whose result left the 64-bit range wrapped with no error: `9223372036854775807n + 1n` printed `-9223372036854775808n`, and an LCG `x * 6364136223846793005n` printed a wrong value. `min / -1n` and division by `0n` stopped with a raw trap. Now `+ - * / % **`, unary `-`, `<<` / `>>`, the compound forms and `++` / `--` throw a `RangeError` (catchable) when the result does not fit, and on division by zero or a negative exponent, as JavaScript does. A literal operand needs no division to check (`x * 1103515245n`, `x % 2147483648n`), so a bigint loop runs at its old speed. `BigInt.asIntN(bits, e)` and `BigInt.asUintN(bits, e)` (bits a literal; `asUintN` below 64) give JavaScript's wrapped value. Inside them `+ - *`, unary `-`, `**` and `<<` wrap; a divisor, a shift count, an exponent or a call's argument must still fit. A comparison with a bigint `-x` or `BigInt.asIntN(…)` side compiles (`-a < 0n` stopped the compile with "wasic built an invalid module"). Test: `4s_BigIntChecked.ts`. |
| ✅ | Core bug fix (2026-12-14) | `undefined` in a `number` is `undefined`, not 0 | An optional `number` parameter took 0 when it was left out, so `f(1, 0)` and `f(1)` looked the same (`b === undefined` was true for both) and `undefined + 1` gave 1. The caller now passes a reserved NaN and the function sees `undefined`: `x ?? 9`, `typeof x`, `String(x)` and a template give what JavaScript gives, and arithmetic on it is `NaN`. A field declared `z?: number`, or one no constructor wrote, reads `undefined` (it read 0 or `null`). A method, static method or `new C(…)` call that leaves out a parameter with a default no longer builds an invalid module. Test: `tests/wasi/wasm_wasi/4t_UndefinedNumber.ts`. |
| ✅ | Core feature (2026-12-14) | Arrays that hold `undefined` | `(number \| undefined)[]`, `Array<number \| undefined>`, `new Array(n)` and `new Array(n).fill(v)` compile (they were refused). An element that is `undefined` compares, prints, `typeof`s and passes as `undefined`; arithmetic on it is `NaN`; `for (const x of a)` sees it. One difference: a hole of `new Array(n)` prints `undefined`, where Deno prints `<1 empty item>`. Fixed on the way: `a[i] as number` of a `number[]` built an invalid module, and `q[0]! - 2` was refused. Test: `tests/wasi/wasm_wasi/4u_UndefinedArrays.ts`. |
| ✅ | Core | Strings | Literals, `.length`, lexicographic comparisons, template literals |
| ✅ | Core | Console output | `console.log/error/warn` — mixed-type args, numbers, strings, BigInt, templates |
| ✅ | Core bug fix (2026-08-24) | `console.log` output was silently TRUNCATED on Wasmtime | **Problem:** WASI permits `fd_write` to write fewer bytes than requested and report the true count in `*nwritten`; Wasmtime does exactly that (measured: it writes `iov[0]` only and reports `nwritten = 2` of 3, which is conforming). Every emitted call was `(drop (call $fd_write …))` — the result and `nwritten` discarded, no retry — so any output split across more than one iovec was silently lost. The visible symptom was `console.log(<bool expr>)` losing its trailing newline: `1_values` printed `falsetruefalse`, exactly 3 bytes short. **37 corpus modules were affected**, and every one of them was green on V8, which accepts the same bytes. **Fix:** a `$__fd_write_all` helper that loops until every iovec is drained, advancing `ptr` and shrinking `len` in place on a partial write, bailing on a non-zero errno and on zero progress (a runtime reporting success while writing nothing would otherwise spin forever). Both emission sites rerouted, including the gather path, which showed no symptom but carried the identical latent defect — one iovec makes a short write less likely, never impossible. The `dync` `__host_print` path got its own inline loop, since it is spliced into an already-merged module that need not carry the shared helper. Found by the new multi-engine gate on its first run; covered by `tests/engine_cross_check_tests.ts` |
| ✅ | Core bug fix (2026-08-24) | `console.log(a == b)` produced an INVALID module and reported success | **Problem:** the boolean-argument detector tested `/===\|!==/` but never loose `==` / `!=`, so `console.log(a == b)` was not recognised as a boolean, fell through to the numeric path, and emitted an i32 comparison where an f64 was expected — `CompileError: expected type f64, found f64.eq of type i32`. wasic printed `✅ WASI … (3136 bytes)` first, so the failure landed at the user's runtime rather than at compile time. `wasic.ts` handles `==` correctly everywhere else (`if (a == b)`, `const c: boolean = a != b`) — this was purely the `console_log.ts` half of the parallel-operator pair. **Fix:** added `==` / `!=` to the top-level operator scan. Verified across V8, Wasmtime, Wasmer and wazero |
| ✅ | Core bug fix (2026-08-24) | `console.log(<bool expr>)` evaluated its argument TWICE | **Problem:** a boolean segment emitted two value-form `(if (result i32) <EXPR> …)` stores — one for the pointer, one for the length — interpolating the operand into both. For a variable that is harmless; for a **call** returning `boolean` it ran the call twice, so `console.log(isPositive(5))` invoked `isPositive` twice and any side effect happened twice. That is a semantic change, not a formatting one. The gather path was worse still, at three evaluations. **Fix:** a single statement-form `if` with both stores inside each arm, so the operand is evaluated exactly once. No temp local was needed. That also removed the reason `boolexpr` was excluded from gather mode, so `console.log(x > 0)` now absorbs its trailing newline into one iovec instead of two — the exclusion and the bug were one knot, not two |
| ✅ | Core bug fix (2026-07-29) | `console.log` arithmetic starting with a number or `(` failed to compile | `console.log("x:", 1 + n)` and `console.log("x:", (n + 0) * 5)` failed to instantiate for integer variables, while the equivalent `n + 1` worked — a leading literal or parenthesis left the expression mis-typed as floating-point. Both now compile; `1.5 + n` still means floating-point |
| ✅ | 5b | Default parameters | `function f(x: i32 = 0)` |
| ✅ | 5c | Optional parameters | `function f(x?: i32)` |
| ✅ | 5e | First-class functions | funcref table, `call_indirect`, named arrow variables, callbacks, closure capture, IIFE entry pattern, nested closures, void arrows, mixed-signature branches; bug fix: type annotation declarations (`let f: (a) => b`) correctly skipped by arrow-substitution pass |
| ✅ | 5e bug fix (2026-10-06) | Top-level code beside a `main` function runs | Defining any function named `main`, async or not, made the program run **only** `main`: `console.log("before"); main(); console.log("after")` printed nothing but main's output, arrays declared at the top level were never created, and `main` ran even if the program never called it. The top level now runs exactly as written. Also fixed: inside a function, `console.log` of a top-level array printed `0` (`total[1]`, `total.length`). Stress test `56_TopLevelBesideMain` |
| ✅ | 5e bug fix (2026-10-15) | Function-typed variables at top level and from a choice | `const op: (x: i32) => i32 = useTri ? tri : dbl;` failed to compile (`undefined func $op`), and a top-level `const a: (x: i32) => i32 = dbl` was an `f64` local. Both are now table indices called through `call_indirect`, in declarations and inside `console.log`. Stress test `5h_ClosureFieldsAndReturns` |
| ✅ | 5e bug fix (2026-10-19) | `let` / `const` are scoped to their block | Found by audit round 2; each one gave a wrong result while reporting success. At the top level, a `let` or `const` inside a loop or `if` body became a single module variable, so it was not reset on each pass (`let acc = 0` inside a loop kept accumulating). In any body, a block's `const x` overwrote an outer `x` of the same name (`1 50` printed `50 50`). Declarations in a block now belong to that block, and one that shadows an outer name gets its own variable. Stress test `5e_BlockScopedDeclarations` |
| ✅ | 5f | Heap-allocated closures | Closure factories — functions that `return (params) => expr` produce a heap struct `{table_idx, captures...}`; `factoryFn(a)(b)` dispatches via a generated trampoline (`$fn__trampoline`); supported in `console.log` args and all expression/statement contexts |
| ✅ | 5f bug fix (2026-10-15) | A function can return a block-bodied arrow | `function counter(): () => i32 { let c: i32 = 0; return () => { c++; return c; }; }` failed with `Unsupported statement`, on one line or several. The returned arrow's body is now kept whole, and an arrow with no return annotation returns what its `return` returns. Stress test `5h_ClosureFieldsAndReturns` |
| ✅ | 5g | Closures as first-class values | Named function-type aliases; inline capturing arrows heap-allocated as `__anon_N__factory`; closure pointer dispatch via `closureTypedVars` + trampoline; bug fix: outer-scope regex extended to match array types (`i32[][]`) so 2D-array captures are detected correctly |
| ✅ | 5h | Shared mutable captures (heap-boxing) | `return { inc: () => { count++; ... }, dec: () => { count--; ... } }` — variables captured by 2+ closures in a `return { ... }` object literal AND mutated by any of them are heap-boxed: factory allocates a 4-byte cell, stores the initial value, passes the pointer to every closure factory; reads emit `(i32.load (local.get $ptr))`; mutations (`count++`, `count--`, `count += x`, `count = x`) emit load-modify-store through the cell pointer |
| ✅ | 5h bug fix (2026-10-06) | A single closure that changes its captured counter keeps the change | Only a variable shared by two or more closures was boxed, so `return { inc: () => { n++; return n; } }` returned `1` on every call: each call changed a copy. A captured `i32` or `boolean` local that any closure changes is now boxed, and `++n` is recognised as a change. A captured **parameter** or `f64` local changed by one closure still loses the change (open). Stress test `7b_ConsoleOperatorsAndClosures` |
| ✅ | 5h bug fix (2026-10-09) | A closure that changes a captured parameter keeps the change | `function adder(base: i32) { return { add: (x: i32) => { base += x; return base; } }; }` gave `101 102` for `.add(1), .add(2)` where TypeScript gives `101 103`. A captured `i32` or `boolean` parameter that a closure changes is now boxed like a local. An `f64` capture and the closure result type are fixed in the two rows below. Stress test `5h_CapturedParamMutation` |
| ✅ | 5h bug fix (2026-10-09) | Closures in a returned object return their real type | A closure written without a return type, such as `flip: () => { on = !on; return on; }`, was treated as returning an integer: it printed `1 0` instead of `true false`, and a decimal result lost its fraction. Its return type is now worked out from what it returns. Also fixed: an object whose last value is a one-expression closure (`{ up: …, get: () => v }`) failed to compile. Still open: a closure that changes a captured `f64` changes a copy (fixed in the row below). Stress test `5h_ClosureResultTypes` |
| ✅ | 5h bug fix (2026-10-09) | A closure that changes a captured `f64` keeps the change | `let s: f64 = 0.5; return { add: (x: f64) => { s += x; return s; } };` gave `1.75 1.75` for two `add(1.25)` calls where TypeScript gives `1.75 3`: each call changed a copy. The same held for an `f64` parameter, and two closures sharing one `f64` failed to compile. All three now behave as in TypeScript. Stress test `5h_CapturedFloatMutation` |
| ✅ | 5h bug fix (2026-10-15) | Closures stored in a returned object, by name | `const g: () => i32 = () => r * 2; return { g: g };` and then `rd.g()` was refused, and a capture-free arrow in a returned object (`{ h: (): f64 => 1.5 }`) trapped with `function signature mismatch`. A local declared with its function type inside a function is now lifted (its declaration used to emit nothing, so a call through it reached the wrong function); a field naming such a local is a closure field; a capture-free arrow there is a closure too. Stress test `5h_ClosureFieldsAndReturns` |
| ✅ | 6a | Numeric arrays | `i32[]`, `f64[]` — static allocation, element read/write, `.length`, array params |
| ✅ | 6b | Structs / objects | `interface` and `type` as fixed-layout structs, field read/write, struct params |
| ✅ | 6c | Object destructuring | `const { x, y } = vec` → `i32.load` / `f64.load` at field offsets; renamed destructuring |
| ✅ | 6d | Multi-dimensional arrays | `i32[][]` — nested dynamic arrays; `const m: i32[][] = [[1,2],[3,4]]` allocates outer + inner row arrays; `m[i].push(val)` updates slot after possible row growth; `console.log(m)` prints Deno-format `[ [ 1, 2 ], ... ]` |
| ✅ | 6d bug fix (2026-10-15) | 2D arrays from a name, a call or a parameter | `const d: i32[][] = m`, `= mk()` and a `rows: i32[][]` parameter were refused or read zeros; each is now the same array, read as `d[i][j]`. A function's own local 2D array named like a top-level one no longer turns the top-level one into zeros, and `d[1][0] + rows[0][1]` is a sum, not one access. Stress test `6d_Array2DAliases` |
| ✅ | 8 bug fix (2026-07-28) | Multi-file struct imports (`import { Vec2 } from "./vec.ts"`) | Importing an `interface`/`type` from another file failed to compile — every field access on it reported *unsupported expression*. Struct types were recognized by a PascalCase spelling rule, but the bundler prefixes imported names with the module's lower-case filename (`Vec2` in `vec.ts` → `vec_Vec2`), so bundled types were never registered. Struct types are now recognized by the type registry, so any valid type name works — including hand-written lower-case ones like `interface point`. Regression `12_LowercaseStructTypeName`; fixes the `StructImport` bundle test |
| ✅ | 12b | Interface dispatch | `interface` types used as return values + method call sites: `createManager()` returns a struct of closure ptrs; `manager.addRow([6])` dispatches via `call_indirect` trampoline pattern; `stats.length` on i32 dynamic-array locals in `console.log`; `return { key: fn }` object literal emits interface struct with factory closure ptrs; trivial closures (no captures) auto-wrapped in a 4-byte `{table_idx}` mini-closure so dispatch is uniform |
| ✅ | 7a | Math intrinsics | `Math.sqrt/abs/pow/floor/ceil/round/min/max/sign/trunc` → native WASM ops |
| ✅ | 7b | Stderr output | `console.error` / `console.warn` → WASI fd=2 |
| ✅ | 7b bug fix (2026-09-29) | String ternaries inside `console.log` | A conditional that picks between strings printed the wrong thing with no error. `` flag ? "none" : `n=${n}` `` printed `n=`, and a concatenation branch (`"big:" + n`) likewise lost its number. A branch that was a string method (`s.toUpperCase()`) printed `0`, and one that called a string-returning function could build an invalid module. Nested conditionals (`a ? x : b ? y : z`) grouped wrongly, and both branches were evaluated, so a function call in the branch not taken still ran. Now only the chosen branch runs, and each form prints what TypeScript prints. A branch the compiler cannot build is now a compile error instead of an empty string. Stress test `7b_ConsoleStringTernary` |
| ✅ | 7b bug fix (2026-09-30) | `console.log` arguments no longer print a silent `0` | An expression inside `console.log` that the console emitter had no rule for was replaced by `0`, with no error: `Math.abs(s.charCodeAt(0) - 100)` printed `100`, and `"v=" + (x ?? 5)` printed `v=0`. Such an expression is now compiled by the main expression compiler, so both print what TypeScript prints; one that neither can compile is now a **compile error** naming the expression, never a wrong number. Stress test `7b_ConsoleExprFallback` |
| ✅ | 7b bug fix (2026-09-30) | Function calls inside `console.log` | Three cases printed a wrong value with no error. A string argument that was not a plain variable or literal was passed as an empty string: `console.log(count(names[1]))` printed `0`. Two calls joined by an operator were read as one call: `count(a) + count(b)` printed `0`. And `(a+1)*(a+2)` lost its outer parentheses and printed `5` instead of `20`. All three now print what TypeScript prints. A string argument the compiler cannot build is now a **compile error** instead of an empty string. Stress test `7b_ConsoleStringCallArg` |
| ✅ | 7b bug fix (2026-09-30) | Shift, power and negative operands inside `console.log` | `console.log(n << 2)`, `console.log(a ** 2)` and `console.log(n * -2)` failed to compile: the operator was split at the wrong character. `-n + m` negated the whole sum, and an integer result printed where a decimal was expected, such as `1 << n` or `"x" + (n << 1)`, built a module that would not load. All of these now print what TypeScript prints. Stress test `7b_ConsoleOperatorSplit` |
| ✅ | 7b bug fix (2026-10-06) | Number printing in `console.log` | `console.log(-0)` printed `0`; it now prints `-0`, as Deno does, while `` `${-0}` `` and `String(-0)` still give `0`, as in JavaScript. `String(x)` inside `console.log` failed to build. `String(s)` of a string printed a memory address, in a declaration too. Printing an `f32` value built a module that would not load. Stress test `7b_ConsoleNumberFormatting` |
| ✅ | 7b bug fix (2026-10-06) | `%`, escapes and boolean ternaries in `console.log` | `console.log(-7 % 4)` printed `1` (JavaScript: `-3`); `%` of a decimal number built a module that would not load; `console.log("C:\\tmp")` printed a tab instead of `\t`; `console.log(n > 0 ? true : false)` printed `1`. All now print what TypeScript prints. Stress test `7b_ConsoleOperatorsAndClosures` |
| ✅ | 7b bug fix (2026-09-29) | A ternary is split before `+` inside `console.log` | `console.log(ok ? "pass" : "fail: " + msg)` printed `passboom`: the `+` inside the else branch was treated as joining the whole ternary to `msg`. The conditional operator binds looser than `+`, `===` and `&&`, so a top-level ternary is now recognised before any of them. Stress test `7b_ConsoleTernaryBeforeOperators` |
| ✅ | 7i bug fix (2026-10-19) | `!`, `~`, comparisons, bigint fields and string fields print correctly in `console.log` | Found by audit round 2; each one gave a wrong result while reporting success. `!ok && x < 0` was read as `!(ok && x < 0)` and `~n + 1` as `~(n + 1)`. A comparison that began with a method call (`s.toUpperCase() !== "ABD"`, `s.charAt(i) === ""`) or mixed a struct-array boolean printed `0` / `1`. `-h.big` of a bigint field lost its `n`. A ternary over string fields (`p.n > 1 ? p.s : p.t`) printed a memory address, in templates too, and was refused in a declaration. All now behave as in TypeScript; `s.toLowerCase() < "b"` also compares the strings now. (`??` on a `string \| null` field was a compile error here until null string fields were supported, the same day: see `24_NullableStringFields`.) Stress test `7i_ConsoleUnaryBoolStringFields` |
| ✅ | 7b bug fix (2026-10-15) | More argument shapes inside `console.log` | Refused or built an invalid module before, each now prints as in TypeScript: a string indexed by any number (`s[i]`, `s[pos]`); a parenthesised string ternary or comparison in a concat (`"x" + (a < b ? "lo" : "hi")`, `"ok: " + (a > b)`); a string-returning call in a concat (`tag() + 7`); `<` `<=` `>` `>=` between strings; a comparison of booleans (`2 < 3 === true`, in declarations too); a sum of struct-array fields (`qs[0].x + qs[1].x`); an array literal argument (`total([1, 2, 3])`). Stress tests `7f_ConsoleStringIndex`, `7g_ConsoleConcatAndCompare`, `9_ArrayLiteralArgsAndTuples` |
| ✅ | 8 | Import bundler (`tsbundler.ts`) | Relative import resolution, module-prefix name mangling, alias (`as`) rewriting, chained imports, deduplication |
| ✅ | 9 | Classes | `class` declarations desugared to struct layout + `ClassName_method` prefixed functions; `this` → hidden `__self: i32` param; `new ClassName()` → a fresh heap instance + constructor call (a static block until 2026-10-26); instance/static method dispatch; dot-call expressions in `console.log` args |
| ✅ | 9 bug fix (2026-10-26) | Every `new` makes a new object | Found by audit round 3. Each `new C(…)` in the source was ONE object for the whole program, so objects made in a loop, returned from a factory, or returned by a method were all the same object: three pushed `new P(i * 10)` printed `20,20,20` instead of `0,10,20`. Also fixed: after `a = b`, `a.v` still read the first object. Every `new` now allocates on the heap. Stress test `9_NewMakesAFreshObject` |
| ✅ | 10a | Bump allocator | `$__heap_ptr` mutable global initialized to end of static data; `$__malloc(size)` advances and returns old ptr; 1 extra memory page reserved; Binaryen -Oz strips it when unused |
| ✅ | 10b | Dynamic arrays | `push` / `pop` / `shift` / `unshift` on `i32[]` and `f64[]`; heap layout `[length i32][capacity i32][elem...]`; auto-detected by pre-scan; per-type WAT helpers emitted on demand; capacity = `max(n × 2, 8)` |
| ✅ | 10b bug fix (2026-10-06) | `f32` in arrays and structs; `for…of` over array parameters | An `f32[]` literal overwrote the constant stored after it in memory, and its elements read back as raw bit patterns (`1072955392` for `2.5`); an `f32` struct field was read as an integer; and an `f32` value used where an `f64` was expected (`const a: f64 = z + 1`) built a module that would not load. `f32` arrays (literal, index, `push`, `indexOf`, `for…of`) and struct fields now work. Found with them: `for (const e of v)` over **any** array parameter read the array's 8-byte header as elements, so a sum of `[1, 2, 3]` gave `7`; fixed. Stress test `9_F32Containers` |
| ✅ | 10c | Dynamic array growth | `push` / `unshift` grow on overflow: `$__dynarr_grow_T` mallocates new block (`cap × 2`), copies elements, returns new ptr; helpers return new array ptr so callers `local.set` their pointer; old block becomes dead memory (bump allocator has no free) |
| ✅ | 11 | String operations | `str + str` concat (chained, heap-allocated); `str.slice(start, end)` (sub-range, no alloc); `str.indexOf(sub)` → i32; `str.includes(sub)` → bool; `String(n)` / `n.toString()` (number-to-string via heap); gather-buffer mode in `console.log` extended to handle string and bool variables |
| ✅ | 11 bug fix (2026-09-28) | A number or boolean in a string built with `+` was silently dropped | `"code " + 7` built `"code "`, and likewise `n + " items"`, `"sum=" + (n + 1)` and `"flag=" + b`, whenever the result was a string VALUE (a variable, a return value, a top-level const); `console.log("code " + 7)` was never affected. A boolean inside a template literal also printed `1`/`0` instead of `true`/`false`. Numbers and booleans now render as in JavaScript, and an operand that cannot be rendered is a compile error instead of disappearing. Stress test `11_StringConcatScalars` |
| ✅ | 11 bug fix (2026-10-09) | Values converted to strings, `Math.min`/`max`, `??` on numbers | An array in a template literal, a `+` concat or `String(...)` printed a memory address (`v=260`); it now prints its elements joined (`v=1,2,3`), as TypeScript does. A `bigint` there kept its `n` (`b=12n`); `` `len=${s.length}` + "!" `` dropped the length; `s.includes("b")` printed `1`; `s.indexOf(String(n))` always gave `0`; `Math.max(a, b, c)` and `Math.min` ignored every argument after the second; and `x ?? 5` gave `5` for a plain number `0`. All now match TypeScript. Also: a top-level array used by name inside a function, and `` `${arr.join("-")}` `` in a string declaration, now compile. Stress test `11_StringConversions` |
| ✅ | 11 bug fix (2026-10-15) | Longer string chains, `toString()`, string-array aliases | `const r: string = s + n + 1` (a string variable first) was refused; `big.toString()` of a `bigint` built an invalid module, and `n.toString()` was refused inside `console.log`; a top-level `const b: string[] = a` was refused. All work now; `flag.toString()` gives `true` / `false`. Stress test `11c_StringBuildingChains` |
| ✅ | 12 | Array methods | `arr.indexOf(val)` → i32; `arr.includes(val)` → bool; `arr.slice(start, end)` → new array; `arr.forEach(fn)`; `arr.map(fn)` → new array; `arr.filter(fn)` → new array; `arr.find(fn)` → element or sentinel (-1/NaN); `arr.reduce(fn, init)` → value; dynamic arrays only; `const r: T[] = arr.map(fn)` pattern supported; `findDynamicArrays` extended to auto-detect arrays used with Phase 12 methods; `findResultVars` tracks variables assigned from `.find()` — `console.log` of those variables emits a sentinel check and prints `undefined` when not found, matching TypeScript semantics |
| ✅ | 13 | Rest parameters / spread | `function f(...args: i32[])` — rest param receives heap array pointer; literal call sites build temp array via `$__malloc`; `f(...arr)` passes existing dynamic array pointer directly; `[...a, ...b]` concat via `$__dynarr_concat_T`; spread-source arrays auto-promoted to dynamic layout by `findDynamicArrays` |
| ✅ | 13b | `console.log` of struct-returning calls | `console.log(tryDivide(10, 2))` where `tryDivide` returns an interface type prints `{ value: 5, hasError: 0 }` — struct pointer stored to `$__struct_tmp`, fields loaded by offset and formatted as `{ fieldName: value, ... }`; `$__struct_tmp` local injected by pre-scan of `_start` and `emitFunction` body lines; `LogSegment` array built directly in `emitStatement` and passed to `emitConsoleLog` |
| ✅ | bug fix | `console.log` of array-returning calls | `console.log("scores:", getScores())` where `getScores(): i32[]` was printing the raw heap pointer; fix: `FuncLookup` now exposes `resultTsName`; `parseSingleArg` checks for `[]` suffix → new `arrptr` LogSegment; gather mode calls `$__write_i32arr_to_scratch` which loops the dynamic-array header and writes `[ a, b, c ]`; `getArrPrintHelperWat()` emits the WAT helper; `wasic.ts` tracks `needsArrPrintHelper` flag |
| ✅ | bug fix (2026-10-13) | `console.log` of arrays as Deno prints them | An array VARIABLE printed its memory address (`260`); a long array printed on one line where Deno breaks it into aligned rows; a typed array smaller than 4 bytes per element (`Int8Array`, `Uint16Array`) printed the wrong numbers, and `Uint32Array` / `Float32Array` printed their raw bits. All now print as Deno does (the `util.inspect` layout, checked on 444 arrays). A whole string, boolean or bigint array is now refused with a message instead of printing numbers. Stress test `7d_ConsoleArrays` |
| ✅ | bug fix (2026-10-15) | `console.log` of string, boolean and bigint arrays | A whole `string[]`, `boolean[]` or `bigint[]` (a variable or a function's result) was refused; it now prints as Deno prints it: strings quoted (`"`, or `'` / `` ` `` when the text holds a `"`) with `\n` / `\t` / `\\` escapes, booleans `true` / `false`, bigints with their `n`, and booleans and strings left-aligned when grouped into columns. A whole struct array, which printed its element addresses (`[ 260, 264 ]`), is now refused until objects can be printed. Stress test `7h_ConsoleWholeArrays` |
| ✅ | feature (2026-10-24) | `console.log` of whole objects | A whole struct, class instance or struct array, `console.log(p)`, `console.log(ps)`, a function's struct result, or `[a, b]`, was refused (an array declared from a call printed its element addresses); it now prints as Deno prints it: `{ x: 1, y: 2.5 }`, `Circle { kind: "circle", r: 2 }` (the instance's own class), nested objects and arrays, one entry per line past 80 columns, number arrays in aligned columns, `[Object]` past depth 4. A struct the bytes cannot show exactly (a nullable or function field, a string enum, a class field never assigned, an object literal that writes its keys in another order) is refused with the reason. A top-level object literal written over several lines no longer loses its fields. Stress test `7j_ConsoleObjectWriter` |
| ✅ | bug fix (2026-10-15) | Top-level arrays with an inline element type | `const recs: Array<{ a: i32; b: f64 }> = []` at top level was taken for an array of functions, so `recs.push({ a: 1, b: 2.5 })` was refused, and `const t = recs[i]` was not the struct. Both work, also when a function reads the array; two such arrays of different shapes no longer share one layout. Stress test `9b_InlineStructArrays` |
| ✅ | bug fix (2026-10-13) | Literal values, shadowed arrays, nested `console.log` | Array and struct literals kept only plain decimal numbers: `[k, Math.PI, NaN, 0x10]` held zeros, `true` in a `boolean[]` was `false`, a string array that is pushed to held empty strings, and a module-level `{ x: k }` held 0; all now hold their values. A function's array with the same name as a module array replaced the module's. A `console.log` whose argument calls a function that prints lost what it had written (`inner 40.25 end`); arguments are now evaluated before the line is built, as in TypeScript. A float literal in an integer slot (`const z: i32 = 1.5`) is now the located float-to-integer error. Stress tests `9_LiteralElementValues`, `9_LocalArrayShadowsModule`, `7e_ConsoleNestedLog` |
| ✅ | 14 | Generics (monomorphization) | `function f<T>(x: T): T` — one concrete copy per distinct type; `interface Box<T> { value: T; }` → `Box_i32`, `Box_f64`, etc.; explicit type args (`f<i32>(x)`) and single-T literal inference (`f(42)` → `f_i32`); generic struct refs in function signatures rewritten automatically; source-level `expandGenerics()` pre-pass runs before all other parsing |
| ✅ | 15 | Exception handling | `throw new Error("msg")` / `throw "lit"` / `throw strVar` → `(throw $__exn_tag ptr len)` — WASM exception tag carries a `(ptr i32, len i32)` string payload; catchable by any enclosing `try/catch`; `try/catch(e)/finally` via WAT exceptions proposal; `(tag $__exn_tag (param i32 i32))` declared once per module when any throw is emitted; `e` / `e.message` in catch bound as string locals; the WAT-to-binary assembler (`@jrmarcum/wabt-ts`) accepts the exception proposal opcodes by default — no per-call feature flag needed; `binMod.setFeatures(Features.All)` before Binaryen `-Oz` to preserve exception sections |
| ✅ | 15 bug fix (2026-09-28) | `wasmtk run` exit status at parity with wasmtime | An uncaught exception printed `error: Uncaught (in Wasm) Error: …` and then exited **0**, so a crashed program read as success to scripts and CI; an exception thrown with a foreign tag printed nothing at all. `proc_exit(N)` with N ≠ 0 exited 1 with a spurious "❌ Run error", and `wasmtk run file.ts` discarded the program's exit code entirely. Now: uncaught exception → exit 1 with the message (a generic one for foreign tags), `proc_exit(N)` → exit N silently, and `.ts`/`.js` runs propagate their code. This also closes the long-planned "`os.Exit` non-zero status propagation" item: a Go `os.Exit(3)` now exits 3 under `wasmtk run`, as under wasmtime (verified 2026-09-28). The test harness gained `// @expect-exit: N`, so programs that die on purpose are still output-compared, and the multi-engine gate now compares exit codes too: wasmtime matches on all three crashing programs. See ⚠️ Breaking Changes. Stress tests `15_panic`, `15_Trap-On-Error`, `13_SecureMatrixManagerIntegration` |
| ✅ | 15 bug fix (2026-09-29) | `throw new TypeError(…)` and `throw 42` are catchable | Only `new Error(…)`, a string, or a string variable could be thrown. `throw new TypeError("x")`, `throw new RangeError(…)`, `throw 42` or `throw someNumber` compiled to a clean **exit 0**: no enclosing `catch` ran and nothing was printed. Now every built-in Error constructor (`TypeError`, `RangeError`, `SyntaxError`, `EvalError`, `ReferenceError`, `URIError`) throws like `Error`, a number or boolean is thrown as its string form, and an uncaught one exits 1. Throwing anything else, such as an object, is now a **compile error** (`Unsupported throw`) instead of a silent exit. Also fixed: `String(<boolean>)` gave `"1"` / `"0"` instead of `"true"` / `"false"`. Stress tests `15_ThrowNonError`, `15_ThrowTypeErrorUncaught`, `15_ThrowObjectRefused` |
| ✅ | 15 bug fix (2026-09-29) | `e instanceof Error ? … : …` inside `console.log` | In a `catch`, `console.log(e instanceof Error ? "is error" : "not error")` always printed `not error`: inside a `console.log` expression the `instanceof` test was replaced by `false`. It now gives the same answer as everywhere else, for the built-in Error types and for your own classes. Stress test `15_ConsoleInstanceofCondition` |
| ✅ | 15 bug fix (2026-10-19) | `finally` runs on every way out of `try` / `catch` | Found by audit round 2. `finally` ran only when the block finished normally or the `try` body threw; a `return`, `break` or `continue` (labeled too) skipped it, and so did an exception thrown inside `catch`. It now runs on every exit, as in JavaScript: a return value is computed before `finally` runs, nested `finally` blocks run innermost first, and a loop inside the `try` breaks without triggering it. An exception thrown by `finally` itself leaves the whole statement (the same `try`'s `catch` no longer catches it, and `finally` does not run twice). One case is a compile error instead: returning a string through a `finally` that itself calls a string-returning function. Stress tests `15_FinallyOnEveryExit`, `15_FinallyStringReturnRefused` |
| ✅ | 15 change (2026-10-06) | A caught value knows what was thrown | wasic kept only an exception's message, so it guessed. `String(e)` always added `Error: ` in a declaration (wrong for `throw "text"`) and never inside `console.log` (wrong for `throw new TypeError(…)`), and `e instanceof Error` was always `true`. Now `String(e)`, `` `${e}` `` and `"x" + e` give exactly what JavaScript gives: `TypeError: bad type`, `RangeError` for an empty message, the string itself for a thrown string. `e instanceof Error` / `TypeError` / … are checked at run time, so **`e instanceof Error` is now `false` for a thrown string or number**, as in JavaScript. Re-throws and awaited `Promise.reject(…)` keep the kind. Stress tests `15_ThrownKind`, `15_ThrownKindAsync` |
| ✅ | 15 enhancement (2026-08-25) | Standard exception proposal — `try_table` replaces legacy EH | Every `try`/`catch`/`finally` now compiles to the **standardised** exception proposal (`try_table` / `catch_all_ref` / `throw_ref`) instead of the legacy `try`/`do`/`catch`/`rethrow` opcodes, which **Wasmtime and Wasmer both refuse to load** — modules that throw were previously V8-only. Three emitted shapes: `catch $__exn_tag` for `try/catch`; `catch_all_ref` + `throw_ref` for `try/finally` (this is what replaces legacy `rethrow 0`); and a combined form for `try/catch/finally` where the tag handler runs catch-then-finally and rejoins while `catch_all_ref` runs finally and re-throws the original. Each uses uniquely-numbered handler labels (`$__eh_done{N}` / `$__eh_tag{N}` / `$__eh_all{N}`) because a `try_table` catch clause is a **branch target**, not an inline handler — without unique labels an inner handler shadows an outer one. `$__exn_tag` keeps its `(param i32 i32)` string payload so an uncaught throw still reports `Uncaught (in Wasm) Error: <msg>` rather than an opaque trap. Requires wabt-ts `1.4.1` (1.3.5 cannot encode `try_table` at all) and binaryen-ts `1.5.0` (1.4.3's binary reader rejected the multi-value handler block outright). Modules that throw briefly skipped Binaryen `-Oz` (2026-08-25 → 08-27) because `-Oz` dropped a local's initialisation when that local was reassigned inside the `try_table` body — the pre-try store is only dead if the try completes. **Fixed in binaryang 1.5.2 and the skip is gone**, so throwing modules are optimised again: `15_Exceptions` is 4534 → 1345 bytes, and 10 modules that Wasmer rejected as raw assembler output now load once optimised. `scripts/check_try_table_oz.ts` reproduces the original defect in 161 bytes and remains the deciding test if the skip ever needs reinstating. Those modules are therefore somewhat larger; correctness is not traded for size. Verified byte-identical stdout on V8 and Wasmtime — engine gate `0 regressed, 8 improved`. Acceptance `scripts/eh_try_table_fixture.wat` (exit 34); stress tests `15_Exceptions`, `15_IdiomaticCatch_Stress`, `15_LexicalShadowing_Stress`, `15_TestCase1-NestedEscalation`, `15_recover`, `60_AsyncAll`, `64_ReportModuleTryCatch`, `64_ReportThrowTemplate` |
| ✅ | stress tests (2026-05-22) | Phase 15 exception handling stress tests | Three edge-case stress tests added: `15_TestCase1-NestedEscalation` — three-level nested try/catch escalation with accumulating trace score; `15_LexicalShadowing_Stress` — `catch (e)` shadowing an outer string variable `e`, inner catch re-throws, outer catch verifies the shadow did not pollute the outer scope; `15_IdiomaticCatch_Stress` — `throw new Error("msg")` caught and converted via `instanceof Error ? e.message : String(e)` ternary and bare `String(e)`, verifying both conversion idioms |
| ✅ | bug fix (2026-05-24) | `expandGenerics` regex — array return types in generic functions | `restMatch` regex in `expandGenerics()` (`src/wasic.ts` line 2153) changed from `[\w<>, ]+?` to `[\w\[\]<>, ]+?` — adds `[` and `]` to the character class so generic functions with array return types (e.g. `mapArray<T, U>(arr: T[], fn: (x: T) => U): U[]`) are correctly recognized during template extraction. Without the fix, any generic with an array return type was silently skipped — the call site was left as raw TypeScript which emitted comparison operators instead of the intended WAT function call |
| ✅ | stress tests (2026-05-24) | Phase 16 generic monomorphization stress tests | Three edge-case stress tests added: `16_NestedMonomorphization` — concrete monomorphized classes `BoxI32`/`BoxF64` with local temporaries to prevent greedy `dotCallExprMatch` from consuming method arguments; `16_GenericInterfaceMappingsAndClosures` — non-capturing named function passed as bare function reference via `funcTypeVars` call_indirect path (capturing closures incompatible with this path); `16_DeepGenericConstraintResolution` — Phase 47 class inheritance (`Item` → `HeavyItem`) with `super()` + `override getWeight()` replacing unsupported `class Scale<T extends Measurable>` |
| ✅ | enhancement (2026-05-24) | Test file naming convention: `NN_Label.ext` | All 1,012 test files in `tests/wasi/wasm_wasi/` renamed from `Label_NN.ext` to `NN_Label.ext` so directory listings sort by phase number; 22 orphan files assigned phase numbers; 250 duplicate unversioned build artifacts deleted. Test runner scans by glob — no hardcoded paths. |
| ✅ | 16 | Module system extras | Default imports (`import foo from "./lib.ts"`); namespace imports (`import * as ns from "./lib.ts"`) with `ns.name` → `lib_name` rewriting; named re-exports (`export { foo } from "./lib.ts"`); wildcard re-exports (`export * from "./lib.ts"`); `export default function`; `exportRenamesCache` to resolve re-export chains across already-visited files; `applyRenames` updated to escape regex metacharacters (enabling dotted-key `ns.foo` rewrites) |
| ✅ | 17 | wasic library mode | `WasicTranspiler` gains `mode: "wasi" \| "library"` constructor param; library mode skips `_start`, `proc_exit` import, and top-level statement processing; `compileLibTs()` public function mirrors `compileWasiTs()`; `modc.ts` backend replaced — AssemblyScript toolchain (`asc`), temp-file creation, and binary post-processor (`removeEnvAbortImport`) all removed; `compileModule` calls `compileLibTs` directly; supports full wasic TypeScript subset (no type restrictions) |
| ✅ | 18 | WASM import bundling | `tsbundler.ts` detects `.wasm` specifiers in ESM imports and `wasm_import()` loader calls; new `wasmmerge.ts` module performs WAT-level merge with module-prefix name mangling; `_start`, `proc_exit`, `args_get/sizes_get`, `environ_get/sizes_get` stripped with notice; WASI imports deduplicated; data segments relocated by `mainModule.dataOffset`; static-data pointer `i32.const` values conservatively relocated; `WasicTranspiler` gains `externalFuncs` constructor param so call sites type-check before WAT merge; `iovBase`/`scratchBase` promoted to instance variables for collision-free merge of `fd_write` scratch areas; `bundleImportsEx()` returns `{ source, wasmImports }` alongside backward-compat `bundleImports()` |
| ✅ | 18 bug fix (2026-09-30) | `wasmtk modc` of libraries using `any` builds again, and failed commands exit non-zero | A library that uses `any` or `Function(…)` merges wasmtk's dynamic runtime, and its imports kept the runtime's own type numbers, which point at other signatures once merged; the build failed to assemble. `wasmtk modc` then **exited 0** anyway, so scripts took the failure for a success. Both are fixed, and a sweep of every command found two more that exited 0 on failure (`wasmtk info` and `wasmtk mod <file>` on an unreadable module, `wasmtk wasic` on a non-`.ts` input): all now exit 1. For library users, `compileModule` (`./modc`) now returns `true` / `false`. Covered by `bindgen_tests`, which now rebuilds its fixtures instead of reusing old ones |
| ✅ | 18 bug fix (2026-10-19) | Merged and bundled modules keep their own data and every export name | Found by audit round 2; each one gave a wrong result while reporting success. `wasmtk wasmbundle` put every module's data at the same address, so a second library read the first one's bytes. A `wasic` program importing a `.wasm` library put its heap inside the library's data, so the program's arrays overwrote it. A data string holding `(` or `)` broke the merge. A function exported under two names kept only the last one. Two files of one program declaring the same top-level name (`function`, `const`, `let`, `var`, `class`, `enum`) silently became one variable; that is now a compile error naming both files. Covered by `merge_layout_tests` and `tool_rows_tests` |
| ✅ | 18 bug fix (2026-10-19) | The CLI never writes over its input, and passes what it is given | Found by audit round 2. A default output path could be the INPUT file (`convert lib.bin`, `wasm2js`, `tsbundle entry.mts`, `bindgen H2.WIT`, and `jstyper calc.mjs`, which emptied the source); any write that resolves to the input, including an explicit `-o`, is now refused. `wasmtk wasic broken.wat` exits 1. `wasmtk run x.wasm one two` now passes the arguments to the program (WASI `args_get`), and `run lib.wasm fn 1` calls a library function. A non-numeric argument to `mod` / `run` is refused instead of becoming 0. A Go build with a relative `-o` writes where it was told, and fails if no output appeared. A generated `.wit` lists each WIT name once, and its package name is a valid identifier. Covered by `outpath_tests` and `tool_rows_tests` |
| ✅ | 18 bug fix (2026-08-25) | Merged-module data relocation silently disabled by a WAT printer change | wabt-ts `1.4.1` prints constant expressions **unfolded** — `(global $g (mut i32) i32.const 0)` — where earlier versions printed them folded, `(global $g (mut i32) (i32.const 0))`. Both are valid WAT. Six regexes across `wasmmerge.ts`, `wasmbundle.ts` and `wasic.ts` required the folded bracketing and therefore matched **nothing** rather than failing: `getDataMaxEnd` returned `0` so `dataOffset` never advanced and every merged module's data stacked at the same base; the data-extent scan left `dataHi === 0`, whose guard disables static-pointer relocation wholesale; and `wasic` fell through to its `260` data-base fallback. The merged module's `$__heap_ptr` was consequently seated **inside static data**, so the shared bump allocator handed out addresses over live constants — surfacing not as a crash but as an **infinite loop** in bundled dynrt modules. All six sites now read constant expressions through `constExprValue` / `replaceConstExpr`, which accept either bracketing and preserve the one wabt used; verified by rebuilding the same module against both backend versions and diffing, with **zero numeric differences**. Covered by `wasi_tests` (`dynrt_eval_bundle/main_func`, `main_funcs`), `bundle_tests`, `merge_tests`, `wasmmerge_guard_tests` |
| ✅ | 18 bug fix (2026-09-28) | Merging a `.wasm` that carries a name section broke on binaryang 1.6.0 | The merge path disassembled imported modules with `readDebugNames: true` but parses only the index form `(func (;N;) …)`. binaryang 1.5.3 ignored the flag; 1.6.0 honours it, so a TinyGo leaf disassembled to `(func $main.addi#wasmexport …)` and the merge failed with `undefined func`. All four merge-path sites now ask for the index form; `wasmtk convert` keeps real names. `go_merge_tests` |
| ✅ | spec runner bug fix (2026-09-28) | `wasmtk wast` — 186 false passes removed | Several assertion handlers passed on ANY failure. `assert_invalid` counted a module the backend could not even parse as "correctly rejected" (147, all newer custom-descriptors syntax), and an encoder error too (10). `assert_unlinkable` counted non-link errors (3). `assert_trap` counted V8 refusing the call at the JS boundary before any wasm ran (50, now retried through the trampoline, where they genuinely trap). V8 "requires --experimental-wasm-…" rejections counted as verdicts (11), and text-malformed modules counted as passes when the backend rejects well-formed modules in the same file identically (15). Each assertion now requires its own kind of failure; the rest are labelled skips. `tests/wast_tests.ts` |
| ✅ | spec runner bug fix (2026-10-19) | `wasmtk wast` fails when modules do not build or nothing ran | It exited 0 and printed ✅ when modules could not be built, and when the path held no `.wast` file at all, so a broken toolchain or a mistyped path read as a pass. It now exits 1 in both cases. The vendored spec corpus has 21 files whose modules V8 or the toolchain cannot build yet (proposals V8 keeps behind a flag, memories and tables above V8's limits); they are listed with their counts in `src/wast_known_unbuilt.ts`, and only MORE unbuilt modules than listed fail. `tests/wast_cli_tests.ts` |
| ✅ | spec runner enhancement (2026-09-28) | `wasmtk wast` checks `exnref` results | V8 refuses to hand `exnref`/`nullexnref` values to JS, so `ref_null.wast`'s 7 assertions on them were skipped. A `(ref.null …)` expectation needs only null-ness, so these now run through the wasm trampoline, which returns `ref.is_null`. The repo's own test gate additionally enables V8's experimental wide-arithmetic (test-only; the CLI stays on the stable engine), which runs all 107 `wide-arithmetic.wast` assertions. `tests/wast_tests.ts` |
| ✅ | spec runner enhancement (2026-09-28) | `wasmtk wast` — every remaining runner-side skip closed | With each skip labelled by reason, the 886 left were traced to root causes and every one the runner owned was fixed: `(module definition/instance …)` and inline-module scripts, annotations before a command keyword, relaxed-SIMD `(either …)` results, `assert_exception`, GC results (`ref.struct`/`ref.array`/`ref.eq`/`ref.i31`, classified in wasm with `ref.test`), `assert_trap` with arguments JS cannot carry, and the custom-annotation assertions. Two runner bugs were fixed along the way. The script reader ran a module on into the next command when a string touched another token or a quoted id held a space (`id.wast` silently lost five assertions). And `spectest.table64` was built as a 32-bit table (JS API field `address`, not `index`). Skips 886 → 726, still 0 failures; the rest belong to the backend, a V8 flag, or engine/spec limits. `tests/wast_tests.ts` |
| ✅ | spec runner enhancement (2026-09-28) | `wasmtk wast` runs SIMD and NaN-payload assertions | V8 refuses `v128` at the JS boundary and a JS number cannot carry a NaN payload, so 26,058 assertions (every `simd_*`, `relaxed_*`, `f32*`, `f64*` file) were skipped. They now run through a generated wasm trampoline that imports the export with its true signature and returns raw bits; comparison is bit-exact, per lane for `v128`. Skips 26,944 → 886, still 0 failures. It also fixed subnormal hex-float literals (such as `0x0.0000000000002p-1023`), which were read as 0. Every skip now carries a reason (`WastResult.skipReasons`). `tests/wast_tests.ts` |
| ✅ | spec runner bug fix (2026-09-28) | `wasmtk wast` — all 100 known spec failures were the runner | Three runner defects, none in the compiler or backend. `(ref.extern N)` / `(ref.host N)` arguments were refused, so setup calls never ran and every GC-cast assertion read an empty table (88 failures). A default `TextDecoder` dropped a leading U+FEFF from export names (`names.wast`). `assert_trap` on a module was never instantiated, hiding the partial writes `linking*` depends on (11). The gate went from 37,370 / 100 failed to 37,674 / 0. `tests/wast_tests.ts` |
| ✅ | spec runner bug fix (2026-09-19) | `wasmtk wast` — `assert_malformed` now means a DECODE failure, not any failure | The `.wast` runner treated every assembly failure as satisfying `assert_malformed`, so an **encoder** error — or a module the host rejected as *invalid* — counted as "this text cannot be decoded". Assembly stages are now distinguished: only a genuine parse failure passes; a module that parses and then fails to encode, or that the host rejects as invalid, is reported as a SKIP naming which stage it reached. `(module binary …)` forms are unaffected, since there a decoder rejection IS the asserted failure. Two assertions across the 288-file corpus were passing for the wrong reason and are now honestly reported, and both turned out to be real toolchain divergences worth reporting upstream. Covered by `wast_tests` |
| ✅ | spec runner enhancement (2026-08-27) | `wasmtk wast` marshals `ref.null` across the JS boundary | The `.wast` runner could not pass or compare a **null reference**, so every assertion using `ref.null` was skipped regardless of what the assembler could do — `ref_null.wast` sat at 0 passed / 32 skipped. `ref.null <heaptype>` is now marshalled as JS `null` for both arguments and expected results. **+123 assertions across 16 files with zero regressions**, and two files shed failures: `ref_null` 0 → 25, `table_fill64` 9 → 41, `table_fill` 9 → 25, `table_set` 11 → 21, `table_set64` 4 → 14, plus `elem`, `global`, `select`, `table`, `extern`, `return_call`, `ref_is_null`, `table_get*`. Corpus total **37,247 → 37,370 passing assertions**. `ref.func` / `ref.extern N` remain unsupported — those denote host references with identity, not a literal conversion — and heap types V8 cannot marshal (`exnref`, `anyref`, user-defined) are reported as SKIPS rather than failures, because that is a limit of the JS harness and not a toolchain defect. Covered by `wast_tests` |
| ✅ | bug fix (2026-08-27) | Windows file-write race on `.wasm` output | A just-exited child process, an indexer or a virus scanner can still hold a handle to a file wasmtk has finished with, so a write could fail with `os error 32` ("being used by another process") — intermittently, and never as a real error. `rt.writeFile` now retries a Windows sharing violation five times over ~1.2s; **every other failure still propagates on the first attempt**, so this is a race fix and not error-swallowing. Affects every producer, not just Go. Covered by `go_asyncify_tests` |
| ✅ | 19 | `wasmbundle` CLI | New `wasmbundle.ts` + `wasmtk wasmbundle` command bundles multiple `.wasm` files into a single combined `.wasm` library; cross-module export conflict detection; interactive per-conflict prompt or `--on-conflict=prefix\|exclude` flag; non-conflicting exports keep bare names; conflicting exports prefixed or excluded; sequential `mergeWasmWat` with tracked `dataOffset`; master WAT assembled with WASI imports (14 common signatures), auto-sized `(memory N)`, and explicit `(export ...)` declarations; `extractExportNames()` added to `wasmmerge.ts`; `exportOverrides` parameter added to `mergeWasmWat` for export name control |
| ✅ | 19 enhancement (2026-10-26) | `wasmbundle` runs on binaryang's bundler | The text-rewriting bundler is replaced by binaryang's `wasm-bundle`, working on the module itself: one memory with each module's image at its own place, every import shared once, and every export kind kept. Four silent losses of the old bundler are gone: a module's start function was dropped, a global export was dropped, a counter global was moved to `131072`, and `-o` could overwrite an input. `wasic` / `modc` libraries still share one heap and one exception type. Also fixed first (2026-10-26): two `modc` libraries that each keep an array shared the array's storage. Tests `tests/merge_layout_tests.ts` |
| ✅ | 20 | Export name transparency + `tsbundle` rename | `wasmmerge.ts`: `mergeWasmWat` emits `(export "add" (func $mathlib_add))` — original export name preserved, internal mangling unchanged; `WatMergeResult` gains `exportMap: Map<string, string>` (`originalName → $mangledName`); `wasmbundle.ts`: conflict resolution upgraded to 4-option interactive prompt (prefix / alias / exclude / stop) + `--alias file=name` and `--on-conflict=alias` non-interactive flags; `bundle` CLI command renamed to `tsbundle` |
| ✅ | bug fixes + test (2026-05-24) | Phase 18/19/20 wasmbundle pipeline bug fixes + `@test-pipeline` annotation system | **Four wasmbundle bug fixes** enabling `modc → wasic → wasmbundle → run` end-to-end: (1) **`getDataMaxEnd()` regex** (`wasmbundle.ts`) — updated to `\(data\s+(?:\(;[^;]*;\)\s+)?\(i32\.const\s+(\d+)\)` to match wabt's indexed `(data (;N;) ...)` format; without this, all data sizes returned 0 → no relocation → overlapping segments at offset 260; (2) **ENTRY_ONLY strip guard** (`wasmmerge.ts`) — `mergeWasmWat()` now checks `skipEntryStrip = exportOverrides !== undefined`; in wasmbundle mode `_start` and `proc_exit` are preserved (stripping `proc_exit` left `funcName.get(0) = undefined` → `call 0` stayed as a raw numeric index → `parseWat failed`); (3) **`_start` in export overrides** (`wasmbundle.ts`) — `extractExportNames` excluded ENTRY_ONLY names, so `_start` was never added to the `overrides` map and never emitted as an export; fix: post-processing detects `_start` via regex on raw WAT and pushes it into `exports`; (4) **Import/memory ordering + memory export** (`wasmbundle.ts`) — master WAT now emits WASI `(import ...)` declarations before `(memory N)` (WAT spec: all imports precede definitions) and adds `(export "memory" (memory 0))` (runner accesses `exports.memory` for all WASI I/O). **`@test-pipeline` / `@step` annotation system** (`wasi_tests.ts`) — new comment-based descriptor format: a file with `// @test-pipeline` triggers custom command execution; each `// @step subCmd arg1 arg2 ...` line runs one wasmtk sub-command with paths resolved relative to the test file's directory; replaces the standard compile/run-ts/run-wasm flow for multi-step pipeline tests. **`tsbundle` correction** — `bundleTs` in `utils.ts` now calls `bundleImports()` directly (TypeScript-to-TypeScript import inliner) instead of the deprecated `deno bundle` (which transpiled to `.js`); default output extension changed from `.js` to `.bundled.ts`. **New pipeline test** `18_WasmImportMerge.ts` — four-step `@test-pipeline` test: `modc 18_MathLibrary_Modc.ts` → `wasic 18_MainApplication_Wasic.ts` → `wasmbundle ... --on-conflict=exclude` → `run 18_WasmBundle.wasm`; expected output: `--- Test 1: Static Function Linkage ---\nScaled Area Result: 60\n--- Test 2: Shifted Data Segment Pointers ---\nLibrary Version: v1.8.0-core`. **257/257 wasic suite, 360/360 total.** |
| ✅ | 21 | `never` type, `void` (complete), `readonly` | `"never"` added to `WatType`; `mapType("never")` returns `"never"`; `never`-return functions emit no WAT `(result ...)` and get `(unreachable)` appended to the body; all call-statement `drop` sites guarded against never/string results; `StructField.readonly?` flag; interface and class field parsing captures `readonly` modifier; `this.field = val` writes blocked outside the constructor; `obj.field = val` writes blocked for readonly struct/class fields; `currentMethodName` instance variable added |
| ✅ | 22 | Compile-time convenience additions | `const enum` — identical to numeric enum (already parsed); Math constants (`Math.PI`, `Math.E`, `Math.LN2`, `Math.LOG2E`, `Math.LOG10E`, `Math.SQRT2`, `Math.SQRT1_2`, `Math.LN10`) → `f64.const` (already done); `**` exponentiation operator → `Math.pow` via right-associative LTR scan + `*` guard in `findBinaryOp`; `as` type assertion → `emitTypeCast` (trunc/convert/promote/demote/wrap/extend); postfix `!` non-null assertion stripped; `satisfies` operator stripped; `findDepth0LTR` + `findDepth0Keyword` + `emitTypeCast` helpers added; **bug fix**: `findDepth0Keyword` now scans from `expr.length - 1` so trailing `)` chars are correctly counted in depth before any `as` match is attempted; paren-group check now verifies the outer `(` is balanced with the final `)` before stripping — `as` now compiles correctly inside mixed-type compound expressions such as `(b * b) + (a as f64) + (c as f64)` |
| ✅ | 22 bug fix (2026-07-28) | `as` casts of `**` and `Math.*` expressions | `expr as T` assumed an `i32` source for any compound expression, but `**` and most `Math.*` functions always produce `f64`. `(base ** 3) as f64` emitted an invalid `f64.convert_i32_s` over an f64 value, and the common `Math.floor(x) as i32` idiom failed the same way. Both now compile correctly. Stress test `22_ConstEnumFoldingAndExponentCast` |
| ✅ | 22 bug fix (2026-07-29) | `a * b / c` and `a * b % c` computed the wrong value | `*`, `/` and `%` are equal-precedence and group left-to-right, but were parsed right-to-left — so `a * b / c` was computed as `a * (b / c)`. With integer division that silently gave a wrong answer: `180 * 5 / 9` produced `0` instead of `100`, and `180 * 5 % 9` produced `900` instead of `0`. Affected any expression with `*` to the left of `/` or `%`, in both ordinary code and `console.log` arguments (`a / b * c` and `a / b / c` were always correct). Regression test `22_MultiplicativeAssociativity` |
| ✅ | 22 bug fix (2026-08-24) | An enum initializer that could not be evaluated silently became `0` | **Problem:** `evalEnumExpr` caught any evaluation error and returned `0`, so `enum E { A = SomethingUndefined }` compiled with `A = 0` — **silently colliding** with any other member at 0, with nothing in the output saying so. Comparisons against the enum then went wrong at runtime. A non-finite result (`NaN`) also fell through `\| 0` to the same 0. **Fix:** both cases now record a `diagnostics` entry, which aborts the compile with the supported grammar named (prior members, integer literals, parens, and `\| & ^ << >> >>> + - * / %`). Converting silent-wrong into a hard abort, per the project's standing preference |
| ✅ | 23 | Tuple types `[A, B, C]` | Anonymous fixed-layout struct in linear memory; positional fields `_0`, `_1`, …; `type Pair = [i32, i32]` alias parsed in `parseStructs()`; inline `[T1, T2]` annotations; `getOrCreateTupleDef()` / `makeTupleStructDef()` create synthetic `__Tuple_T1_T2` StructDef; `mapType` extended for `[` prefix and `__Tuple_` prefix → i32; tuple params register in structVars via `structType`; `emitStatement` handles tuple literal init, named alias init, destructuring, element write, `return [e0, e1]`; strict `tupleFieldMatch` regex in `emitExpr` avoids greedy-match confusion with arithmetic; dynamic-array fallback guarded by `!structVars.has(var)`; `console_log.ts` handles `t[N]` via `structLookup` for correct type inference |
| ✅ | 23 bug fix (2026-10-15) | A tuple returned from a conditional | `return a < b ? [a, b] : [b, a];` from a function returning `[i32, i32]` failed to compile; each branch is now returned as a tuple. Stress test `9_ArrayLiteralArgsAndTuples` |
| ✅ | bug fix | `Math.*` inside `console.log` with float-literal args | `console.log(Math.abs(-4.5))`, `Math.min(3.0, 5.0)`, `Math.max(3.0, 5.0)` produced invalid WAT (`i32.const -4.5`, `i32.const 3.0`, etc.) — root cause: `parseSingleArg` in `console_log.ts` routed these tokens through `dotCallLookup` (which called `emitExpr(..., "i32")`) before the dedicated `Math.*` handler ran; fix: added `!token.startsWith("Math.")` guard on the `dotCallLookup` check; all `Math.*` tokens now reach the correct handler which emits `f64.abs`, `f64.min`, `f64.max`; `MathIntrinsics_7a.ts` compiles and passes — 84/84 suite |
| ✅ | bug fix | wasic compile-time rejection of undefined external dot-call receivers | `receiver.method(args)` where `receiver` is not a declared class instance, class, or interface variable was silently dropped — producing WASM that compiled successfully but omitted the call entirely. Fix: `emitStatement`'s `dotCallStmt` block now checks `classVars`/`classDefs`/`interfaceVars`; if the receiver is unknown it exits with `❌ wasic: 'receiver' is not defined — 'receiver.method(...)' cannot be compiled` and a hint to import the function directly. `ExternalMapping_11b.ts` — 86/86 suite |
| ✅ | enhancement | Test runner `// @expect-fail` marker for negative tests | `wasi_tests.ts` reads `// @expect-fail: compile, run-ts, run-wasm` from the first 10 lines of any test file. `runStep` accepts an `expectedFail` flag and prints `✓ compile failed as expected` for expected failures. A step that fails-as-expected counts as OK in the verdict; run-wasm is treated as N/A when compile fails as expected. Overall result prints `✅ PASSED (expected failures: compile)`. `ExternalMapping_11b.ts` uses `// @expect-fail: compile` — 86/86 suite |
| ✅ | bug fix | `tsbundler` `applyRenames` mangled `console.log` in imported modules | When a non-entry module exported a function whose name matched a built-in method (e.g. `export function log(...)`), `applyRenames` renamed every occurrence including `console.log(...)` — turning the function body into an empty stub (no WASI output). Root cause: lookbehind `(?<!\w)` allows a match after `.` because `.` is not a word character. Fix: changed to `(?<![\w.])` so a dot before the identifier prevents the match; `console.log` and all other method-call forms are left untouched while standalone call sites are correctly renamed. `ExternalMapping_11c.ts` — 85/85 suite |
| ✅ | bug fix | `arr.find()` printed raw sentinel instead of `undefined` | `console.log(notFound)` where `notFound = arr.find(isNeg)` and no element matched printed `-1` (i32 sentinel) or `NaN` (f64 sentinel) instead of `undefined`, diverging from TypeScript semantics. Fix: `emitStatement` now tracks variables declared from `.find()` calls in `findResultVars`; when a `findResultVar` is the sole argument to `console.log`, the emitter wraps the print in a sentinel check — `(if (i32.eq val (i32.const -1)) (then print "undefined\n") (else print val))` — so not-found results display `undefined` exactly as TypeScript does. `ArrayMethods_12.ts` — 85/85 suite |
| ✅ | bug fix (2026-08-24) | `wasmtk convert` / `wasmtk wasm2js` printed an error but EXITED 0 | **Problem:** both were `Promise<void>` — the catch logged `❌ Conversion failed: …` and returned, and the CLI fell straight through to `break`, so the process exited **0**. Any script or CI checking `$?` read a failed conversion as success. **Fix:** both now return `Promise<boolean>` and the CLI exits 1 on failure. Isolated rather than CLI-wide — `wasmtk wasic` on bad input already exited 1 correctly, which is what identified this as a local hole. Verified in both directions: broken input exits 1, good input exits 0 |
| ✅ | perf fix (2026-04-17) | `runWasi` library-detection no longer double-compiles | `checkIsLibrary(path)` called a redundant `WebAssembly.compile()` after `WebAssembly.instantiate()` had already succeeded. Fix: inline check `!wasiInstance.exports._start` on the live instance — eliminates one disk read and one compile round-trip for library-call paths |
| ✅ | cleanup (2026-04-15) | Removed `asc` (AssemblyScript) dependency | `compiler.ts` deleted — `runAssemblyScriptCompiler` and `runJavyCompiler` were exported but never imported by any other module in the project; `asc` (`npm:assemblyscript`) removed from `deno.json` imports; `./compiler` removed from `deno.json` exports; `modc` exclusively uses `compileLibTs` from `wasic.ts` — no AssemblyScript toolchain required at any point in the compilation pipeline |
| ✅ | bug fix (2026-04-15) | `Math.round` semantics corrected to round half away from zero | `Math.round` was compiled to `f64.nearest` (IEEE 754 round-to-nearest-even / banker's rounding), causing `Math.round(2.5)` → `2` instead of the JavaScript-correct `3`. Fix: both `wasic.ts` (F64_UNARY table) and `console_log.ts` (exprToWat Math handler) now emit `(f64.floor (f64.add x (f64.const 0.5)))`, which matches JavaScript's "round half away from zero" rule for all normal values |
| ✅ | bug fix (2026-04-15) | `$__f64_to_str` upgraded to ×1e15 / i64 — 15-digit precision | `$__f64_to_str` in `console_log.ts` upgraded from ×1e6 (6 decimal digits, i32 arithmetic) to ×1e15 (15 decimal digits, i64 arithmetic): `$fdigits` promoted from `i32` to `i64`; divisor and modulus changed to `i64.const 10`; digit extracted via `i32.wrap_i64`; loop count raised from 6 to 15; `f64.nearest` wrapping added before `i64.trunc_f64_s` to correct truncation error from f64 values that sit slightly below their true decimal (e.g. `3.14159` stored as `3.14158999…` → frac×1e6 was `141589.999…` → truncated to `141589` → printed `3.141589`; now rounds to `141590` → prints `3.14159`). Output now matches JavaScript for all but a small number of values requiring 17 significant digits (e.g. `Math.SQRT2` → JS `1.4142135623730951`, WASM `1.414213562373095`), a known JavaScript quirk where the f64 bit pattern requires 17 digits to guarantee round-trip uniqueness |
| ✅ | 24 (2026-04-17) | `null` / `undefined` as values; `T \| null` returns | Nullable variable declarations (`const x: i32 \| null`) emit two WAT locals — `$x` (value) and `$x__null` (i32 flag, 1=null); nullable function returns (`function f(): i32 \| null`) use a module-level `$__nullable_ret_flag` global as a side-channel (callee sets to 1=has-value or 0=null, caller reads immediately after call); `parseNullableAnnotation()` helper strips `\| null \| undefined` and returns the inner `WatType`; null comparisons (`x === null`, `x !== null`) compile to `(local.get $x__null)` / `(i32.eqz (...))`; `console.log(x)` of a nullable var prints `"null"` when flag is set and the normal value otherwise; `null` / `undefined` literals added to `console_log.ts` `parseSingleArg`; pre-scans in both `emitFunction` and `startBodyLines` detect `T \| null` type annotations and register both locals; `nullableVarInnerType` map reset at start of each `emitFunction` call; `needsNullableResultFlag` flag gates `$__nullable_ret_flag` global emission — 87/87 suite |
| ✅ | 24 bug fix (2026-07-28) | `T \| null` functions returning a tuple or struct literal | `return [100, 3.14159]` from a `(): Pair \| null` function was emitted as a homogeneous array, producing invalid output for mixed-type tuples. Non-nullable tuple returns were always fine; only the `\| null` form was affected. Also fixes an *undefined global* error when a nullable return was consumed via type inference (`const n = maybeGet()`) rather than an explicit annotation. Stress test `24_NullableTupleReturnAndFlags` |
| ✅ | 24 bug fix (2026-10-09) | `number \| null` fields and tuple elements keep `0` and `null` apart | A `number \| null` (or `boolean \| null`) tuple element or interface / class field stored `null` as `0`, so a real `0` read as null and a null read as `0`: `[0, 2.5]` destructured gave `-1` for `v ?? -1`, and `r.a ?? -1` ignored the `-1` entirely. Such a field now carries a null flag beside it, as a nullable variable always has (each such field adds 4 bytes to its record). Also fixed: a null variable printed `0` (not `null`) unless it was `console.log`'s only argument, and in templates and string concatenation; `console.log(v === null)` was `true` for a variable holding `0`; `f() ?? d` on a function returning `T \| null` never used `d`; and a struct literal containing `null` pushed into an array would not compile. Stress test `24_NullableFields` |
| ✅ | 24 bug fix (2026-10-19) | `string \| null` fields hold `null`, and string fields can be assigned | A `string \| null` field set to `null` held the text `"null"`, so `r.s === null` was `false`. It now holds a real null: `=== null`, `?? "default"` and printing (`null`) behave as in JavaScript. Found with it: assigning any string field (`p.s = "x"`) and building a string field at run time (`{ s: c ? null : "lo" }`) were refused; both now work, concatenations included. Stress test `24_NullableStringFields` |
| ✅ | 25 (2026-04-17) | Nullish coalescing `??`, logical assignment `??=` `\|\|=` `&&=` | `??` handled before binary ops table in `emitExpr` — emits WAT `(if (result T) nullFlag (then rhs) (else lhs))` for nullable locals; pointer/string fallback uses `(i32.eqz ptr)`; `findBinaryOp` guards prevent `??` / `\|\|` / `&&` from matching `??=` / `\|\|=` / `&&=` (`after === "="` early-continue); `logicalAssignMatch` regex handles all three operators in `emitStatement` supporting both WAT locals (`local.get`/`local.set`) and module globals (`global.get`/`global.set`); `??=` for nullable locals clears the `__null` flag on assignment — 87/87 suite |
| ✅ | 25 enhancement (2026-07-28) | Module-level nullable globals | `let g: T \| null = null` at module scope now compiles to a WASM global plus a companion null-flag global, so `g ??= 77` works from inside any function. Previously this aborted with *unsupported statement* — only function-local nullables were supported. A module-level nullable used purely at top level is unaffected (it stays a `_start` local, as before). Stress test `25_LogicalAssignmentOperators` |
| ✅ | 25 bug fix (2026-07-28) | `??` inside `console.log` arguments | `console.log("x:", val ?? -1)` silently printed the fallback instead of the value. Nullish coalescing now resolves correctly in `console.log` / `console.error` arguments, including the null-vs-zero distinction (`0 ?? 999` is `0`, not `999`). Stress tests `25_NullishOnlyNullFallback`, `25_NullishShortCircuitSideEffects` |
| ✅ | 26 (2026-04-17) | `for...of` loops; array destructuring with default values | `for...of` over static `i32[]`, dynamic `i32[]`, `f64[]` arrays; `break` / `continue` inside loops; `for...of` over function-local dynamic arrays; array destructuring with defaults `const [a = 10, b = 20] = arr` — runtime length check on dynamic arrays; `$__forof_idx` (i32) shared local registered by pre-scans in both `emitFunction` and `startBodyLines`; **`parseTopLevel` `collectBlock` fix** — without this, module-level loop bodies were silently stripped because brace depth was never updated for top-level pattern-4 lines; static/dynamic/param access patterns differ (`i32.const` base / `i32.load` header / `local.get` base); pre-scan extracts binding name by splitting on `=` to avoid registering `"a = 10"` as a WAT local name — 88/88 suite |
| ✅ | 26 bug fix (2026-07-28) | Nested `for...of` iterated only the first row | Every `for...of` shared one cursor local, so an inner loop clobbered its outer loop's index and the outer loop ran exactly one iteration — silently wrong, no crash: a 3×2 matrix summed to `3` instead of `21`. Each loop now gets its own cursor keyed by nesting depth. Non-nested loops are unchanged (byte-identical output). Stress tests `26_NestedForOfMatrix`, `26_ForOfBreakContinue`, `26_ArrayDestructuringDefaults` |
| ✅ | 27 (2026-04-18) | Extended string methods + Bun runtime compatibility | **String methods:** `trim`/`trimStart`/`trimEnd`, `charCodeAt`, `charAt`, `startsWith`, `endsWith`, `toUpperCase`/`toLowerCase` (ASCII), `replace`/`replaceAll`, `padStart`/`padEnd`, `repeat`, `split` → `string[]`; `for...of` over `string[]` with 8-byte `(ptr i32, len i32)` element layout; `isStringArr` flag on `arrayVars`; 15 WAT helper functions in `getStringExtHelperWat()`; **Bun compatibility:** new `src/rt.ts` runtime shim — `isBun` detection, unified `rt.readFile`/`writeFile`/`readTextFile`/`writeTextFile`/`mkdir`/`stat`/`remove`/`realPath`/`stdout`/`stderr`/`stdin`/`env`/`build`/`Command`; replaces all `Deno.*` call sites across 7 source files; `bunfig.toml` sets `@jsr` registry to `https://npm.jsr.io/`; `package.json` adds `bin` field for Bun global install; `"nodeModulesDir": "none"` in `deno.json` prevents Deno entering node_modules mode when `package.json` is present |
| ✅ | bug fix (2026-04-18) | `switch` on `number`/`f64` variables; `String(e)` and `instanceof Error` ternary in catch | **`switch` f64 type:** `switch` on a `number`-typed (`f64`) variable emitted `i32.eq`/`i32.const`, causing a Binaryen assertion abort. Fix: switch emission detects the WAT type via `locals`/`moduleGlobals` and uses `f64.eq`/`f64.const` when the type is `f64`. **Catch string patterns:** `String(e)` and `e instanceof Error ? e.message : String(e)` in catch blocks emitted undefined `$String`/`$e` symbols. Fix: two early-exit guards in `parseSingleArg` (`console_log.ts`) — both patterns now resolve to the caught string's `$e_ptr`/`$e_len` locals — 88/88 suite |
| ✅ | 27 bug fix (2026-07-28) | String methods used inline (not assigned first) printed `0` | `trim`, `trimStart`/`trimEnd`, `charAt`, `repeat`, `replace`, `replaceAll` worked when their result was assigned to a variable, but silently produced `0` when used directly as a `console.log` argument, a comparison operand, or a call argument — e.g. `console.log(s.repeat(3))` printed `0`. String **literal** receivers failed the same way for `slice`, `.at` and case conversion (`"hello".slice(1,3)` → `0`). All of these now work in every position, for variable, literal, array-element and function-call receivers alike. Stress tests `27_StringSplitAndForOf`, `27_StringTrimPadReplace`, `27_CharCodeAndSubstringQuery` |
| ✅ | 28 (2026-04-23) | Extended array methods | `every(fn)`, `some(fn)`, `findIndex(fn)`, `at(i)`, `reverse()`, `fill(val, start?, end?)`, `join(sep?)`, `sort()`, `sort(cmpFn)` — all on dynamic `i32[]` and `f64[]`; **`every`/`some`**: predicate loop helpers (`$__dynarr_every_T` / `$__dynarr_some_T`) return i32 1/0; `dotCallLookupFn` returns `type: "bool"` for `every`, `some`, and `includes` on array receivers; `parseSingleArg` maps `type === "bool"` → `boolexpr` — `true`/`false` output matches TypeScript; **`findIndex`**: predicate scan, returns index or -1; **`at`**: negative index wraps via `len + n`; **`reverse`**: two-pointer in-place swap; **`fill`**: range fill with start/end clamped to `[0, len]`; **`join`**: new `joinarr` `LogSegment` kind; `getJoinHelperWat()` emits `$__dynarr_join_to_scratch_i32/f64` which writes the joined string directly into the gather scratch buffer (avoids returning a string pair); separator allocated in data section at compile time; `needsJoinHelper` flag wired through all 6 `emitConsoleLog` call sites and `emitHelpers`; **`sort()`**: in-place insertion sort ascending; **`sort(cmpFn)`**: insertion sort with `call_indirect` comparator; `findDynamicArrays` regex extended for all Phase 28 methods; **bug fix**: `T \| undefined`-typed `.find()` variables now correctly populate `findResultVars` (nullable let match handler was returning early, bypassing `findResultVars.add()`); **`Tuples_23`**: `(a / b) \| 0` pattern documents integer-division semantics for test files where TypeScript float division would diverge — 89/89 suite |
| ✅ | bug fix (2026-04-24) | `arrptr`/`joinarr` segments in per-iov path | `console_log.ts` `emitConsoleLog` has two emission strategies: gather mode (all segments gatherable) and per-iov mode (fallback when a non-gatherable segment such as `boolexpr` is present). `arrptr` and `joinarr` LogSegment kinds were only handled in the gather path — when per-iov mode was forced (e.g. a `boolexpr` + an array in the same `console.log`), the array segment fell through to the final numeric `else` which accessed `.wat` (absent on `joinarr`), producing a TypeScript lint error and incorrect WAT at runtime. Fix: explicit `else if` branches added for both kinds in the per-iov outer chain; each initialises the iov's `buf_len` field to 0 (cursor start), sets `buf` to `scratchBase`, and calls the same array/join helper as gather mode — `mem[iovLen]` holds the byte count after the call, satisfying the iov contract without additional bookkeeping |
| ✅ | 28 bug fix (2026-07-28) | `arr.join()` usable as a string value | `join()` previously worked only *inside* `console.log`; assigning it — `const s: string = nums.join("-")` — failed to compile with *unsupported string assignment*. It now produces a real string, so it also works in concatenation (`"[" + nums.join(",") + "]"`) and comparisons. Covers `i32[]` and `f64[]` with a literal separator (default `","`). Stress test `28_ArrayJoin` |
| ✅ | 28 bug fix (2026-10-19) | Negative indices and the edge arguments of `slice`, `fill`, `splice`, `replaceAll`, `padStart` / `padEnd` behave as in JavaScript | Found by audit round 2; each one gave a wrong result while reporting success. A negative index now counts from the end in array and string `slice`, array `fill` and typed-array `fill` (it was treated as 0, and a typed-array `fill` ignored it). `splice` now inserts its items (`a.splice(1, 0, 9)`), removes to the end when no count is given, takes a negative start, and clamps an over-long count (which used to trap). An inserted item that reads the spliced array itself (`a.splice(0, 1, a[2])`) is a compile error, not a wrong value. `"abc".replaceAll("", "-")` is `-a-b-c-`, and an empty pad leaves the string unchanged. Stress tests `28_RelativeIndexMethods`, `28_SpliceItemReadsArrayRefused` |
| ✅ | 28 bug fix (2026-10-19) | Array spread literals copy every part; string arrays join and search by text | Found by audit round 2; each one gave a wrong result while reporting success. `[...a, ...b, 5]` and `[0, ...a, 7]` dropped their plain elements; `[...a]` was `a` itself, so changing the copy changed the original; spreading string arrays copied the wrong slot size; and an element containing `]` (`[b[0], ...a]`) was not recognised as a spread. A spread literal now builds a new array from every part in order. Spreading anything other than an array variable (`[...f()]`) is a compile error that names it. `string[].join(sep)` now joins the text (it printed pointers in `console.log` and templates) and can be assigned to a `string`; `string[].indexOf` / `includes` compare text. Stress tests `28_SpreadLiterals`, `28_StringArrayJoinSearch`, `28_SpreadOfExpressionRefused` |
| ✅ | 28 bug fix (2026-10-19) | Method edge cases behave as in JavaScript | Found by audit round 2; each one gave a wrong result while reporting success. `charCodeAt` past the end is `NaN` (it was `-1`; in an `i32` variable it is still `-1` until the planned out-of-range store check). `split("")` splits into characters. `reduce` without an initial value starts from the first element (a product was `0`). `find` tells a found `-1` from not found. `x.toString(16)` of a decimal number gives the same digits as Deno (`255.5` → `ff.8`, `1/3` in any base); it was truncated to a whole number, and `(2 ** 32).toString(16)` crashed. `includes(NaN)` finds `NaN`. Stress test `28_MethodEdgeCases` |
| ✅ | 28 bug fix (2026-10-19) | Parenthesised floats, `?.` with `??`, string-call lengths, typed-array sums, enum variables, struct elements | Found by audit round 2; each one gave a wrong result while reporting success. `(z / 2) === (z / 2.5)` in a boolean declaration compared truncated whole numbers. `o.inner?.z ?? -1` with `inner` null gave `0` instead of `-1`. `s.toUpperCase().length + t.length` printed `2` (and `s.toUpperCase().length` was refused in a declaration). An `Int32Array` element plus a `Float64Array` element dropped the fraction. A top-level variable of a string enum type printed its number instead of its text. A struct variable inside an array literal (`[p, …]`) became an empty struct; it is now that struct, so a later change to `p` shows through the array, as in JavaScript. Stress test `4k_LastSilentRows` |
| ✅ | 28 bug fix (2026-10-19) | An array read out of range is `undefined` | As for strings. `a[5] === undefined` was `false`, `a[5] ?? 42` ignored the `42`, `console.log(a[5])` printed whatever memory followed the array, and `a.at(9)` was never `undefined`. All of these now behave as in JavaScript, and a `T \| undefined` variable or return value set from an out-of-range element is `undefined`. An out-of-range element used directly in arithmetic still reads past the array: an `i32` or `f64` has no `undefined` value. Stress test `9c_ArrayOutOfRangeUndefined` |
| ✅ | 28 bug fix (2026-10-19) | `sort()` without a comparator sorts as JavaScript does | JavaScript's default order compares the elements as strings, so `[10, 9, 1, 100].sort()` is `1,10,100,9`; the compiled program sorted numerically. It now follows JavaScript; pass a comparator, such as `(a, b) => a - b`, for numeric order. Stress test `28_SortDefaultStringOrder` |
| ✅ | 28 bug fix (2026-10-20) | Mixed integer / float operands, getters, bigint calls and `Number(string)` compile | Found by audit round 2; each built a module that failed to load. An `i32` field, element or row length mixed with an `f64` (`p.n * p.x`, `ia[1] + fa[1]`, `-ia[0]`, `m[0].length + m.length`), an `f64` getter compared inside a method, a bigint-returning call with bigint literals, a float array's `reduce` and a string-returning call compared with a string. `Number(s)` of a string took the text's address as the number; it now converts as JavaScript does (trimmed, `""` is 0, `0x` / `0o` / `0b`, `Infinity`, else `NaN`). `new C().isBig()` printed `0` for `false`. Stress test `4l_MixedOperandTypes` |
| ✅ | 28 enhancement (2026-10-22) | Generic classes; string fields in classes | `class Pair<A, B>` with `new Pair<i32, f64>(3, 1.5)` (and `Pair<string, i32>`, a generic subclass, `return this`, generic parameter and result types) is compiled by monomorphization; type arguments must be written at each use. A class may have string fields and take string constructor and method arguments (`new Item("bolt", 12)`; refused, and the field was laid out wrongly), and a method returning a string prints in console.log (it was an invalid module). Stress test `29_GenericAndStringClasses` |
| ✅ | 28 enhancement (2026-10-22) | Callbacks that capture variables; string-array callbacks; array literal arguments | An array-method callback may capture and update a variable: `v.forEach((x) => { n += x; })`, `v.map((x) => x * k)`, `filter`, `reduce`, `some`, `findIndex`, with an index parameter (it was an invalid module, then refused). `forEach`, `some`, `every` and `findIndex` take a callback over a `string[]` (a capturing one there is still refused). An inline array literal passed to an `f64[]` parameter, `first([1, 2, 3])`, was built of integers and read as garbage: it is now built as floats. Stress tests `5h_CapturingCallbacks`, `9_ArrayLiteralArguments` |
| ✅ | 28 enhancement (2026-10-22) | `string[][]`; literal arrays of functions | Both were refused. A 2D string array is read, written, measured and printed (top level, a function, a parameter; a comma inside an element stays text). `const ops: Op[] = [add, mul]` (or `Array<(…) => T>`) is a function array: `const f: Op = ops[i]; f(x, y)` and `ops[1](5, 6)` call through it. Stress tests `63_StringMatrix`, `44_FunctionArrayLiterals` |
| ✅ | 28 enhancement (2026-10-22) | `null` and `undefined` told apart | A `T \| undefined` number or boolean holding `undefined` printed `null`, and `n === null` of it was true. Now it prints `undefined`, and `===` / `!==` distinguish the two (literals, reassignment, `find()` and `pop()` misses, out-of-range reads, and functions declared `T \| undefined` or `T \| null`); `==`, `??` and truth tests treat both as nullish, as JavaScript does. Stress test `24_NullVersusUndefined` |
| ✅ | 28 enhancement (2026-10-22) | bindgen bindings: camelCase host imports, relative paths, typed-array views; `wasmbundle` memory | Found by audit round 2. A library calling `display.showValue()` now links through its binding (the import was looked up as `display_show_value`); the Deno binding loads `loadModule("lib.wasm")` from a relative path (it went to `fetch` and failed), and every binding passes a typed-array view as given (its byteOffset was lost). `wasmbundle` keeps the memory a module declared, so a library whose stack or heap cursor sits above the first page no longer traps out of bounds |
| ✅ | 28 enhancement (2026-10-22) | Bundler: `export class`, `export { … }` lists, one basename twice; `mod` with i64 | Found by audit round 2; each was refused. An imported module may `export class Box` and `export { triple, LIMIT as MAX }` (a class in the list too); `./a/util.ts` and `./b/util.ts` can both be imported (both were `util_add`); `wasmtk mod lib.wasm add64 9007199254740993 1` calls an i64 function with exact BigInt arguments (a fraction for an i64 is refused) |
| ✅ | 28 enhancement (2026-10-22) | CLI: bad flag values, a stray `-o`, a missing target; `dync` failures | Found by audit round 2. A flag value outside its set (`--runtime=nodee`, `--any-policy`, `--on-conflict`, `--go-runtime`, `--go-target`) exits 1 naming the values it takes (it silently used the default). `-o` on `run` (of a `.wasm` / `.ts`), `info` or `mod` exits 1 (it was ignored). A command without its target exits 1 (it printed help and exited 0). A failed `dync` no longer leaves `<name>.__dync.ts` beside the source, and a failed compile reports its error once (it was printed twice) |
| ✅ | 28 enhancement (2026-10-22) | Class dispatch, abstract classes, `return this` chaining | Found by audit round 2. A method a subclass overrides now runs the instance's version when called through `this` in a base method or on a base-typed parameter (it ran the base's: wrong output). Each of these was refused: abstract classes and abstract methods; `for…of` over a class or struct array; an inherited getter; `return this` and `c.bump().bump()`; a method returning a string; `super()` when the base has no constructor; a struct alias (`const q: P = p; q.x = 9`). Generic classes (`class Box<T>`) are still refused. Stress test `29_ClassDispatchAndChaining` |
| ✅ | 28 enhancement (2026-10-22) | Chained array methods, function arrays, multi-line callbacks | Found by audit round 2; each was refused, or failed at run time. `xs.filter(…).map(…).reduce(…, 0)` (and `find`, `some`, `indexOf`, … at the end of a chain); array methods on a numeric array parameter; an untyped callback over an `f64[]` (it trapped); `const f: Fn = fns[i]; f()` for an alias `type Fn = () => i32` and `const fns: Fn[] = []`; a block-bodied callback over several lines; `(x: i32): void => console.log(x)`; `for (const s of names)` over a string-array literal. Still refused, with a message: a literal array of functions (`[add, mul]`), a callback that captures a local, a callback over a `string[]`. Stress test `5h_CallbacksChainsAndLoops` |
| ✅ | 28 enhancement (2026-10-22) | Top-level 2D arrays and booleans inside functions | Found by audit round 2; each was refused. A top-level `grid: f64[][]` (or `i32[][]`, or `Array.from({ length: N }, () => [])`) is read, written, measured, pushed into and printed from a function; a top-level `const useTri: boolean = true` is read and toggled there and prints `true` / `false`. A 2D `string[][]` is still refused. Stress test `63_ModuleGlobals2DAndBoolean` |
| ✅ | 28 enhancement (2026-10-22) | Destructuring from calls, tuples with strings, nested string conditionals, function fields, `splice` / `lastIndexOf` / `substring` | Found by audit round 2; each was refused. `const [lo, hi]: [i32, i32] = mm(8, 2)` and `const { x, y }: V = mk(4)`; `const mix: [string, f64] = ["pi", 3.25]`; `n >= 90 ? "A" : n >= 80 ? "B" : "F"` returned from a string function; `"abc" > "ab"`; `const add: Op = { name: "add", run: (a, b) => a + b }` and `add.run(3, 4)` (captures included); `const removed = xs.splice(1, 2)`; `lastIndexOf` on arrays and strings; `s.substring(7, 3)` (clamped and swapped, as JavaScript does); `(e as Error).message` in a `catch`. Stress test `28_StringsTuplesAndObjects` |
| ✅ | 28 enhancement (2026-10-22) | `++` / `--` as values, compound assignment on elements, one-line `do`, two-variable `for`, defaults that read earlier parameters | Found by audit round 2; each was refused. `console.log(++n)`, `const a = x++` and `while (m-- > 0)` work on a number variable (bigint included); `arr[i] += 10`, `arr[0]++`, `ps[1].x += 5`, `fs[0] **= 3` and a string element's `+= "!"` work (an index with a side effect, `xs[i++] += 5`, is refused rather than evaluated twice); `do { k += 3; } while (k < 10);` on one line and `do k++; while (…);`; `for (let i = 0, j = 10; i < j; i++, j--)`; `function f(a: i32, b: i32 = a * 2)`. Stress tests `5f_IncrementsAndCompoundForms`, `5f_CompoundIndexSideEffectRefused` |
| ✅ | 28 enhancement (2026-10-22) | `toFixed`, exponent literals in expressions, `**` and `typeof` in `console.log`, `.length` of any string expression | Found by audit round 2; each was refused. `x.toFixed(d)` now works and is exact as JavaScript's (`(1.005).toFixed(2)` is `"1.00"`, because 1.005 is stored a little below it; a tie takes the larger value; numbers of 1e21 or more print as `String(x)`). `1e-7 * 1.5` no longer splits at the exponent's `-`; `console.log` takes `n ** 2` of an integer, `typeof b === "boolean"` and `x > 1 \|\| s === "q"`; `.length` works on a parenthesised concatenation (`("pre" + s).length`) and on a string field of an element (`users[0].name.length`). Stress test `4m_ExpressionGaps` |
| ✅ | 28 bug fix (2026-10-20) | Index callbacks, empty `pop()`, comparators returning `f64`, nullable strings | Found by audit round 2; each trapped or built a module that failed to load. A callback taking the index, `(x, i) => …`, in `forEach`, `map`, `filter`, `find`, `findIndex`, `every` and `some`; a generic function's callback parameter; `sort((a, b): f64 => a - b)`; `string[].sort()`; `flat()` of a flat array (a copy); `pop()` / `shift()` of an empty array when the value is dropped or held as `T \| undefined`; `string \| null` and `string \| undefined` variables. `s.at(i)` past the end read a stray byte; it is `undefined`, as `s[i]` is. Stress test `28_ArrayCallbackEdges` |
| ✅ | 27 bug fix (2026-07-28) | `console.log` string concatenation printed `0` when a literal contained `]` or `)` | `console.log("[" + name + "]")` or `console.log(s + ")")` silently printed `0` instead of the string — a closing bracket inside a string literal confused the expression scanner and hid the `+`. Literals containing `{`/`}`, or an opening bracket alone, were unaffected, which made it look arbitrary. All bracket characters now work in any position. Regression test `27_ConsoleLogBracketConcat` |
| ✅ | 27 bug fix (2026-09-28) | String literals with escaped quotes in call arguments and string enums | A literal containing `\"` passed as an argument to a function called inside `console.log(...)` arrived as an empty string (`len("a\"b")` gave 0), and a string enum member such as `Escaped = "say \"hi\""` failed to compile. Both now read the literal escape-aware, as other string paths already did. Stress test `27_EscapedQuoteLiterals` |
| ✅ | 29 (2026-04-24) | Class enhancements | **Static fields:** `static count: i32 = 0` → named mutable WASM global `$ClassName_count`; registered during `parseClasses()` directly into `moduleGlobals`; `ClassName.field` reads emit `(global.get $ClassName_field)`, writes emit `(global.set ...)`; accessible from constructors, instance methods, and static methods. **Getters:** `get prop(): T { return this._prop; }` → `ClassName_get_prop(__self: i32): T`; `obj.prop` (no parens) dispatches to getter in `emitExpr`, in `structLookupFn` (console.log), and via `this.prop` inside methods — getter check runs before raw field load. **Setters:** `set prop(val: T) { this._prop = val; }` → `ClassName_set_prop(__self: i32, val: T)`; `obj.prop = val` dispatches to setter in `emitStatement` for both `this.field = val` and `obj.field = val` paths — setter check runs before raw field store. **String enums:** `enum Direction { Up = "up", Down = "down" }` → `enumStringValues: Map<string, string>`; `const dir: string = Direction.Up` allocates the string in the data section via `emitStringAssign`; `console.log(Direction.Up)` emits a `{ kind: "literal", text: "up" }` segment via new `enumStringLookup` callback threaded through `parseConsoleLogArgs` / `parseSingleArg` / `parseTemplateLiteral` in `console_log.ts`; `ClassDef.methods` entries gained `isGetter?` / `isSetter?` flags |
| ✅ | bug fix (2026-04-24) | Phase 29 `console.log(ClassName.staticField)` | Both `structLookupFn` closures in `wasic.ts` (console.log and console.error paths) only checked `classVars` (instance vars) and `structVars` (plain structs) — `console.log("Count:", Rectangle.count)` printed `0` because the lookup returned `undefined` when `vn` was a class name rather than an instance variable, causing `exprToWat` to emit `(f64.const 0)`. Fix: added a static-field branch in both closures that checks `classDefs.get(vn)` → `moduleGlobals.get("${vn}_${fn}")` and returns `(global.get $ClassName_field)` when found. Four new Phase 29 test files added (`StaticFields_29`, `GettersSetters_29`, `StringEnums_29`, `ClassEnhancementsCombined_29`) — 94/94 suite |
| ✅ | 29 bug fix (2026-07-29) | String enums usable as values, not just for printing | A **pure** string enum (`enum LogLevel { Info = "INFO", … }` with no numeric members) could only be printed. Assigning one — `const lvl: LogLevel = LogLevel.Error` — or comparing (`lvl === LogLevel.Error`) failed to compile. Both now work, and printing a string-enum **variable** or parameter shows its text (`ERROR`) rather than an internal number. Stress test `29_StringEnumDispatch` |
| ✅ | 30 (2026-04-27) | Struct/object enhancements + `namespace` | **Namespaces:** `expandNamespaces()` source-level transform runs before all parse passes in `transpile()` — rewrites `export function f()` → `function Name_f()` and `export const C` → `const Name_C`, flattens into top-level declarations; `namespaceDefs: Set<string>` tracks known names; call sites (`Name.f(args)`, `Name.C`) handled in `emitExpr`, `dotCallStmt`, and both `structLookupFn`/`dotCallLookupFn` closures; `parseTopLevel` skips already-expanded namespace blocks. **Interface inheritance:** `parseStructs()` regex captures optional `extends BaseName` group; base fields prepended at their original offsets, derived fields start at `baseDef.totalSize`; re-add guard prevents duplicate fields. **Shorthand property notation:** `return { x, y }` in function bodies — when no `:` separator present, token treated as both key and value; `structVarRuntimeInits: Map<string, Record<string, string>>` populated during pre-scan of both `emitFunction` body and `startBodyLines`; `emitStatement` struct-let match emits runtime `f64.store`/`i32.store` instructions per field from `structVarRuntimeInits`. **Bug fix:** function-returned structs now registered in both `interfaceVars` (method dispatch) and `structVars` (field reads) — enables `const v: Vec2 = makeVec(3.0, 4.0); console.log(v.x)`. Five test files: `Namespace_30`, `NamespaceAdvanced_30`, `InterfaceInheritance_30`, `ShorthandProps_30`, `Phase30Combined_30` — 99/99 suite |
| ✅ | 30 bug fix (2026-07-30) | Using a `namespace` member from inside the same namespace | A namespace function referring to one of its own members by its bare name — `export function calculateForce(m: i32) { return m * GRAVITY; }` — failed to compile with *unsupported expression*. Only qualified access from outside (`Physics.GRAVITY`) worked. Bare references to sibling constants **and** sibling functions now resolve; a member name appearing in a string literal, or as an object field (`obj.GRAVITY`), is correctly left alone. Stress test `30_NamespaceConstAndFunction`, regression `30_NamespaceInternalRefs` |
| ✅ | 30 bug fix (2026-07-30) | `string`-typed `namespace` members | `export const NAME: string = "cfg"` inside a namespace printed `0` instead of its text, and a namespace function returning a `string` failed to compile. Namespace members of every type — `string`, `i32`, `f64` — now work in all positions: read directly, assigned, concatenated, compared, and returned from a namespace function. Regression `30_NamespaceStringMembers` |
| ✅ | 31 (2026-04-29) | TypedArrays | **Types supported:** `Int8Array`, `Uint8Array`, `Int16Array`, `Uint16Array`, `Int32Array`, `Uint32Array`, `Float32Array`, `Float64Array` — all eight typed array types. **Memory layout:** 8-byte header `[length i32 at +0, 0 i32 at +4]` followed by typed data at `+8`; allocated via `$__malloc`. **Construction:** `new Int32Array(n)` (literal length), `new Int32Array(runtimeVar)` (runtime length), `new Int32Array([1, 2, 3])` (literal array initialiser — data segment + `memory.copy`). **Element access:** typed read (`i32.load8_u`, `i32.load`, `f64.load`, etc.) / write (`i32.store8`, `i32.store`, `f64.store`, etc.) at `ptr+8+idx*shift`; sub-word shift=0 case uses plain `i32.add` offset without `i32.shl`. **Properties:** `.length` (`i32.load ptr`), `.byteLength` (`length * bytesPerElem`). **Methods:** `.fill(val)`, `.fill(val, start)`, `.fill(val, start, end)` — clamped range loop via `$__ta_fill_T` helper; `.set(src)`, `.set(src, offset)` — element copy via `$__ta_set_T` helper. **TypedArray as function param:** registers in `typedArrayVars` from `p.structType`; correct load/store ops used inside callee. **`console.log`:** `Int32Array(4) [ 1, 2, 3, 4 ]`-style output — length header + `arrptr` LogSegment reusing existing i32/f64 array print helpers; `ArrayLookup` type in `console_log.ts` extended with optional `shift` and `customLoadOp` fields for sub-word load ops; `structLookupFn` extended to route `.length`/`.byteLength` via `parseSingleArg`. **Bug fix — `bracketMatch` greedy regex:** `emitExpr`'s `/^(\w+)\[(.+)\]$/` was changed to `/^(\w+)\[([^\]]*)\]$/` — prevents greedy match across binary operators so compound expressions like `nums[0] + nums[1] + nums[2]` fall through to the binary ops loop instead of misparsing as a single bracket access. Four test files: `Int32Array_31`, `Float64Array_31`, `TypedArrayAdvanced_31`, `Phase31Combined_31` — 103/103 suite |
| ✅ | 32 (2026-04-30) | Discriminated union types | **Layout:** flat "super-struct" — discriminant field at offset 0 as `i32` (4 bytes), followed by all unique variant fields from all branches laid out sequentially with natural alignment; every variant of the union shares the same memory region. **Tag mapping:** discriminant string literals (`"circle"`, `"rect"`, etc.) are mapped to integer indices (0, 1, 2…) at compile time inside the pre-scan phase — `allocStructData` only ever sees integers. **`parseDiscriminatedUnions()`:** new parse pass runs before `parseStructs()` in `transpile()`; detects multi-variant `type Name = { disc: "lit1"; … } \| { disc: "lit2"; … }` aliases via regex; identifies the common discriminant field (the one with a string literal in every variant); builds and registers the combined `StructDef` in both `structDefs` and `discUnionDefs`; `parseStructs()` skips names already registered. **Switch narrowing:** `switch (s.kind)` with `case "circle":` — switch handler detects `varName.discField` pattern, emits `(i32.load ptr)` for the dispatch value, converts string case labels to their integer tag constants via `duSwitchDef.variants`. **If/else-if narrowing:** `s.kind === "circle"` handled in `emitExpr` before the binary ops table — emits `(i32.eq (i32.load ptr) (i32.const tagIdx))`; `!==` maps to `i32.ne`. **`else if` chain support (general fix):** `emitBlock`'s if-handler now detects `} else if (cond) {` terminators from `extractBlock`, collects the full chain into a synthetic lines array, and recurses — this was a previously untested code path in wasic. **Bug fix — `as T` cast for struct fields:** `srcType` in `emitExpr`'s `as` handler now resolves struct field types via `structVars` lookup (`val.n as f64` where `n: i32` now emits `f64.convert_i32_s (i32.load …)` instead of a bare `i32.load`). **Bug fix — i32 arithmetic in `console.log`:** `parseSingleArg` in `console_log.ts` now detects a leading i32/bool identifier and returns `i32expr` (not `f64expr`); `exprToWat`'s binary-ops loop extended with an `lhsLocalType === "i32"` check (parallel to the existing i64 check) so `y + m.steps` where both are `i32` emits `i32.add` not `f64.add`. Four test files: `BasicDiscUnion_32`, `DiscUnionIfElse_32`, `DiscUnionMixed_32`, `Phase32Combined_32` — 107/107 suite |
| ✅ | 32 bug fix (2026-07-30) | A union field shared by several variants is resolved, not dropped | The flat super-struct builder skipped any field name it had already seen, so a field declared in more than one variant silently took the **first** variant's type. With `type V = { type: "intVal"; val: i32 } \| { type: "floatVal"; val: f64 }`, `val` was laid out as a 4-byte `i32`: the literal `25.5` was stored as the integer `25`, and reading it back in the narrowed `floatVal` branch emitted `i32.load` inside a function declared `(result f64)` — invalid WASM, rejected at instantiate time. Shared fields are now resolved across **all** variants before layout and widened to the type that can represent every one of them (`i32`/`f32` → `f64`, `i32` → `i64`), which is what TypeScript already means here, since `i32` and `f64` are both `number` aliases. Fields declared after a widened slot keep their natural alignment, and widening is order-independent. A collision that is **not** a numeric widening (e.g. `string` vs `f64`) is now a hard compile error naming the union, the field and both types, instead of the opaque `Offset is outside the bounds of the DataView` it used to produce. Stress tests `19_DiscUnionSuperStructLayout`, `19_SwitchCaseVariantDispatch`, `19_ElseIfNarrowingFieldCast`; regression `19_UnionSharedFieldWidening` |
| ✅ | 33 (2026-05-01) | Intersection types `A & B` | **`parseIntersectionTypes()`:** new parse pass in `wasic.ts`, called after `parseStructs()` + `parseClasses()` in `transpile()`. Detects `type Name = A & B [& C …]` declarations where the RHS is two or more `\w` identifier type names separated by `&` (regex excludes object-type `{}`, DU `\|`, tuple `[]`, and function-type `=>` forms). For each match, merges all `StructField` entries from each constituent `structDefs` entry in source order — natural alignment preserved, first definition wins on name conflict, fields already present are skipped. Registers the merged `StructDef` in `structDefs` under the intersection type name. Processes matches in source order so chained intersections (`type D = C & E` where C is itself an intersection) resolve correctly in a single pass; since each intersection is registered before the next match is processed, multi-level chains work without multiple passes. No other changes required — intersection types are ordinary `StructDef` entries so all existing infrastructure (struct literal init, `allocStructData`, field access in `emitExpr`/`emitStatement`, `structLookupFn`, function param `structType` dispatch) works unmodified. Passing a derived intersection pointer (`ColoredParticle*`) to a function expecting a base intersection pointer (`Particle*`) is safe because the first N bytes of the derived layout are identical to the base layout. Four test files: `BasicIntersection_33`, `IntersectionFunc_33`, `IntersectionThreeWay_33`, `Phase33Combined_33` — 112/112 suite |
| ✅ | 33 bug fix (2026-07-30) | Passing an intersection to a base-typed parameter is now checked, not assumed | The row above notes that handing a `A & B` value to a function expecting `A` is safe "because the first N bytes of the derived layout are identical to the base layout" — true only when `A` is the intersection's **first** constituent, and nothing enforced it. `type Sprite = Renderable & Transform` passed to `getScaleArea(t: Transform)` read `alpha`/`scaleX` where it wanted `scaleX`/`scaleY` and printed `1.6` instead of `6` — every offset a valid in-bounds slot, so no trap and no error, just wrong numbers. Structs are passed by pointer and the callee reads fields at its own parameter type's offsets, so wasic now verifies at every call that the parameter's struct layout is a byte-exact **prefix** of the argument's (same field name, offset, type and size) and otherwise **aborts the compile** with a diagnostic naming the variable, both types, the offending field, both byte offsets, and the two fixes: list the base constituent first (`type Sprite = Transform & Renderable`) or type the parameter with the intersection. The check runs on all three call-emission paths, including calls nested inside a `console.log` argument. Stress tests `33_IntersectionMixedTypeMerge`, `33_ChainedIntersectionIntDivide`, `33_IntersectionBasePointerParam`; regressions `33_IntersectionBasePrefixGuard` (rejected shape) + `33_IntersectionPrefixOk` (four shapes that must still compile) |
| ✅ | 34 (2026-05-02) | Type predicates `x is T` | **Syntax:** `function isPred(p: BaseType): p is DerivedType { … }` — the `param is Type` return annotation is parsed by `parseFunctions()` (regex extended with `[\w]+\s+is\s+[\w]+` alternative); the predicate function is registered in `typePredicateFuncs: Map<string, { paramName, targetType }>` and its WAT result type is set to `bool` (i32), so `console.log(isCircle(x))` correctly prints `true`/`false`. **Compile-time narrowing:** in `emitBlock()`'s if-handler, when the condition matches the single-arg call pattern `predFn(arg)` and `predFn` is in `typePredicateFuncs`, the argument variable is narrowed — its `structVars` (or `classVars`) entry is temporarily replaced with `{ def: targetDef, ptr: same-ptr }` before emitting the then-branch body and restored afterward. The current pointer value (static address or -1 for function params) is preserved so all existing field-access paths continue to work. **Else-if chains:** free — `emitBlock` transforms `else if` into a recursive nested-if structure, so each predicate call in a chain gets independent narrowing scope automatically. **Supported patterns:** DU types (all variant fields in the flat struct; `s.disc === "lit"` in the predicate body compiles via Phase 32 infrastructure) and interface inheritance hierarchies — a function accepting the base type can narrow the parameter to a derived type and access derived-only fields. **Limitation:** negated predicates (`!isPred(x)`) and else-branches do not apply narrowing. Four test files: `BasicTypePredicate_34`, `TypePredicateNarrowing_34`, `TypePredicateFunc_34`, `Phase34Combined_34` — 116/116 suite |
| ✅ | 34 bug fix (2026-07-30) | A predicate whose target is an inline object type now parses, and narrows to a real layout | The row above describes the `param is Type` annotation, and only a **named** `Type` was ever accepted. Writing the target as an inline object type — `function isSphere(g: Geometry): g is { type: "sphere"; r: f64 }`, the form a discriminated-union variant is normally spelled — made the whole function header fail to match, so the predicate function was **never parsed at all** and every call to it aborted the compile with `Unknown function 'isSphere' — not declared in this module`, advice that points at a typo when the function is present and correct. Inline object types are now accepted in the annotation. Fixing that uncovered a second problem behind it: an inline target names no declared type, so narrowing was silently skipped and the then-branch compiled against the un-narrowed type. For a discriminated union that is harmless — the flat super-struct already carries every variant's fields at their real offsets — but over an interface hierarchy (`s: Shape` narrowed to `{ kind: i32; radius: f64 }`) the field read compiled clean and produced **0** instead of **5**. An inline target is now resolved to the declared type that has exactly those fields, so narrowing uses that type's real offsets; and if no declared type matches **and** the variable's own type is missing a field the target names — the case with no layout to read against — the compile **aborts** with a diagnostic naming the predicate, the variable, the missing fields and the containing type, instead of emitting a wrong number. Stress tests `34_TypePredicateBasicNarrowing`, `34_TypePredicateElseIfChains`, `34_DiscUnionPredicateInlineTarget`; regressions `34_InlinePredicateTargetNarrowing` (the read that returned 0, plus a named-target guard) + `34_InlinePredicateUnresolvable` (the shape that must abort) |
| ✅ | 35 (2026-05-03) | `typeof` / `keyof T` (compile-time only) | **`typeof` comparisons:** `typeof x === "number"` (and `!==`, `==`, `!=`) is evaluated entirely at compile time in `emitExpr` before the binary ops table — the new handler resolves the variable's known WAT type to its JS typeof string (`i32`→`"number"`, `f64`→`"number"`, `bool`→`"boolean"`, `string`→`"string"`, `i64`→`"bigint"`, struct/array `i32`→`"object"`) and emits `(i32.const 1/0)`. The reversed form (`"type" === typeof x`) is also matched. **`typeof` as a value:** `const t: string = typeof x` and `const t = typeof x` (inferred as `string` via `inferInitType`) are handled in `emitStringAssign` — calls `resolveTypeofString`, allocates the type-name in the data section, sets `$t_ptr`/`$t_len`. **`console.log(typeof x)`:** `parseSingleArg` in `console_log.ts` detects the `typeof x` token and returns `{ kind: "literal", text: typeStr }` — zero runtime overhead, the type string is embedded as a static literal. **`keyof T` as type annotation:** a source pre-pass in `transpile()` (after `expandNamespaces`) rewrites every `: keyof T` type annotation to `: string` in the raw source before any parsing — making `function f(key: keyof Person)` and `const k: keyof Point = "x"` work transparently through the existing string infrastructure. `mapType()` also has a `/^keyof\s+\w+/` guard as a fallback. `type Alias = keyof T` declarations are stripped by the pre-pass. **Limitation:** `typeof x` in type positions (`param: typeof myVar`) and named `keyof` aliases (`type PK = keyof Person; let k: PK`) are not supported. Four test files: `BasicTypeof_35`, `KeyofBasic_35`, `TypeofInConditions_35`, `Phase35Combined_35` — 120/120 suite |
| ✅ | enhancement (2026-05-01) | `$__f64_to_str` shortest-round-trip pass | **Problem:** the ×1e15 approach occasionally produced a spurious extra trailing digit — e.g. `78.539816339744831` instead of `78.53981633974483` — because multiplying the fractional remainder by `1e15` in IEEE 754 introduces a ±1 ULP rounding error in the last digit. **Fix:** a "shortest round-trip" loop added after the ×1e15 step. Starting from 15 fractional digits, it repeatedly tries stripping the last digit (dividing `fpart` by 10) and checking whether `f64(ipart) + f64(trial) / f64(10^k)` still reconstructs the exact original double via `f64.eq`. Stripping stops at the first k where reconstruction diverges. Powers of 10 from `1` to `1e15` are all exactly representable in f64 (≤ 50 significant bits), so the reconstruction arithmetic introduces no additional error beyond the comparison itself. A new `$__pow10_f64` WAT helper returns `10^n` for n in [0, 15] via a chain of `if`/`return` branches. Per-binary overhead: ~200–300 bytes additional WAT (the helper function + extra locals and loop in `$__f64_to_str`). Known remaining delta: `Math.SQRT2` prints `1.414213562373095` (WASM) vs `1.4142135623730951` (JavaScript) — this requires MORE digits than ×1e15 can supply and is not fixed by the shortening pass. **(Superseded 2026-07-01 — see the pure-Dragon4 row below.)** |
| ✅ | enhancement (2026-07-01) | `$__f64_to_str` rewritten as pure Dragon4 (byte-exact f64→string) | **Replaces the ×1e15 + shortening-loop formatter entirely.** The old approach (a) capped at ~15 significant figures — diverging from V8's 17-sig-fig shortest for values like `Math.SQRT2` and `7/3` — and (b) **trapped** (`i64.trunc_f64_s` "float unrepresentable in integer range") on `\|x\| ≥ ~9.2e18` and emitted **no scientific notation** for runtime floats. The new `$__f64_to_str` is a hand-written-WAT **Dragon4 (Burger–Dybvig free-format)** implementation: fixed-size 48-limb (1536-bit) bignums (`R`, `S`, `m+`, `m-`) in a lazily-`$__malloc`'d 1 KB scratch region held in a new `$__d4s` module global; seven bignum helpers (`$__bz`, `$__bset64`, `$__bmul_u32`, `$__bshl`, `$__bcmp`, `$__badd`, `$__bsub`); a robust bidirectional scale-estimate fixup; round-to-even on ties; then ECMAScript `Number.prototype.toString` formatting (fixed-point for `pointPos ∈ (-6, 21]`, else scientific in either direction — plus sign, zero, `±Infinity`, `NaN`). Result: **100 % byte-exact parity with V8** (`Math.SQRT2` → `1.4142135623730951`, `1e21` → `1e+21`, `1e300` → `1e+300`, subnormal `5e-324`, max `1.7976931348623157e308`), validated at `0/3017` fuzz mismatches. Regression test `66_Dragon4Formatting`; the obsolete `// @allow-output-diff` markers on `1_values` / `7a_MathIntrinsics` / `45_random-numbers` were removed |
| ✅ | enhancement (2026-07-02) | `mathlib` correctly-rounded sweep — **COMPLETE (all functions)** | **Every `mathlib` elementary function now returns the IEEE-754 correctly-rounded result** via double-double arithmetic, extending the sin/cos/tan work below to the whole set: `exp`, `log`/`log2`/`log10`, `cbrt`, `atan`, `asin`/`acos`/`atan2`, `sinh`/`cosh`/`tanh`, `expm1`, `asinh`/`acosh`/`atanh`, `log1p`, and **`pow`** (now a mathlib function — a full `exp(y·log\|x\|)` CR implementation with the complete IEEE special-case ladder, routed from `Math.pow`/`**`/`**=`; exact integer powers stay exact, e.g. `2**10 = 1024`). Each was validated bit-for-bit vs an independent BigInt oracle **and** end-to-end through the full pipeline (0 mismatches across ~0.3–1.5M samples per function). Reusable oracle harness: `scripts/math_cr_oracle.ts`. Also added `wasmtk wast` (a WebAssembly `.wast` spec-script conformance runner) which validates the toolchain against the official spec testsuite. Full suite 375/375. |
| ✅ | enhancement (2026-07-01) | `mathlib` `sin`/`cos`/`tan` — correctly-rounded (double-double) | **`Math.sin`/`cos`/`tan` now return the IEEE-754 correctly-rounded result** — the unique value every correct libm agrees on, giving maximum accuracy _and_ maximum cross-language compatibility for the universal-loader ecosystem (each faithfully-rounded libm — V8/glibc/MSVC/Go/Rust — disagrees with the others by ~1 ULP, but they all cluster on the correctly-rounded value). Chosen over "match V8 bit-for-bit" because modern V8 delegates `Math.sin/cos` to LLVM-libc's `shared::sin/cos`, which are themselves only _faithfully_-rounded (~99.76 % correctly-rounded) and a moving, version-pinned target. **Implementation** (`src/wasm/mathlib.wat`): double-double (dd) arithmetic — `$__ts` (twoSum), `$__tp` (Veltkamp twoProduct, no FMA needed), `$__dda`/`$__ddm`/`$__ddmd`/`$__ddri`/`$__dddiv`, all returning `(hi, lo)` via WASM multi-value; dd Taylor kernels `$__ddsin`/`$__ddcos`; the table-free Veltkamp n-split reduction `$__trig_reduce` (dd remainder in globals `$__tr`/`$__trt`); `tan = dd sin(r)/cos(r)` via `$__dddiv` with quadrant sign. **Validated bit-for-bit against a BigInt fixed-point correctly-rounded oracle through the entire pipeline** (`wat2wasm` + merge + Binaryen `-Oz`, which preserves the dd ops): sin/cos 1032/1032 + tan 412/412, zero errors, `\|x\|` up to 1e12 (correctly-rounded to ~1e15, ≤1 ULP beyond). Pure f64 arithmetic — no Payne-Hanek table, no linear memory — so it survives the merge. Regression `67_TrigCorrectlyRounded`; full suite 375/375. _Note:_ a wasic program's trig now differs from Deno's `Math.*` (V8) on the ~0.24 % of inputs where V8 isn't correctly-rounded — intended (wasic is the more-correct one). Supersedes the earlier fdlibm/≤1-ULP row above. Regenerate after editing: `wasmtk convert src/wasm/mathlib.wat` then `bun scripts/gen_mathlib_bytes.ts` |
| ✅ | 36 (2026-05-04) | Simple conditional types `T extends U ? X : Y` | **`expandConditionalTypes(src)`:** new private method on `WasicTranspiler`, inserted after `expandGenerics` and before `expandNamespaces` in `transpile()` — pure source-level text transformation. **Generic form** (`type Toggle<T> = T extends i32 ? f64 : i32`): declaration removed from source; every `Toggle<ConcreteType>` use site is rewritten by resolving the condition against the concrete argument. **Non-generic form** (`type AlwaysI32 = f64 extends number ? i32 : string`): condition evaluated once at declaration time; all bare occurrences of the type name replaced with the resolved concrete type. **`extendsCheck(concrete, upper)`**: conservative compile-time compatibility — same string, any numeric type extends `number`, `bool`/`boolean` cross-match. Runs after `expandGenerics` so monomorphized call sites produced by generic expansion are also resolved; runs before all other parse passes so no downstream pass ever sees a conditional type declaration or use site. **Limitations:** `infer` not supported; nested conditional types require two passes; conditional types referencing other conditional types by name have source-order dependency. Four test files: `BasicConditionalType_36`, `ConditionalTypeParams_36`, `ConditionalTypeNonGeneric_36`, `Phase36Combined_36` — 124/124 suite. **Restored 2026-09-28:** the implementation had never been merged to the main line (it lived only on the `1.4.1` branch), so until then this row described a feature the compiler did not have. The tests now run as `36_BasicConditionalType`, `36_ConditionalTypeParams`, `36_ConditionalTypeNonGeneric`, `36_Phase36Combined`, plus `36_ConditionalTypeNameInString` (a type's name inside a string is no longer rewritten) |
| ✅ | 37 (2026-07-14) | `flat()` / `flatMap(fn)` | **`flat()`:** one-level flatten of `i32[][]` or `f64[][]` into a 1D array — two-pass WAT helper `$__dynarr_flat_T`: (1) walk outer array (i32 ptrs, shift=2), sum all inner `.length` headers to get `totalLen`; (2) allocate result array of `totalLen` elements; (3) copy inner elements using the element type's shift/load/store. **`flatMap(fn)`:** for each element of a 1D array, call `fn(elem)` via `call_indirect` (functype `(T) → i32`, the i32 being a pointer to an inner `T[]`), then flatten — two-pass WAT helper `$__dynarr_flatmap_T`: allocates a raw temp buffer (`len × 4` bytes, no header) to store inner array ptrs from pass 1, accumulates `totalLen`, allocates result in pass 2, copies. Calling `fn` exactly once per element avoids side-effect duplication. `findDynamicArrays` regex extended to include `flat` and `flatMap` so source arrays are auto-promoted to dynamic layout. `flat()` guards `arrInfo.is2D` — calling it on a 1D array is a compile-time stub. `flatMap` callbacks must be named functions (no inline arrows); the callback's TypeScript return type (`T[]`) maps to WAT `(result i32)` — the same convention as all other array-returning functions. Three test files: `FlatArray_37`, `FlatMapArray_37`, `Phase37Combined_37` — 127/127 suite |
| ✅ | 38 (2026-07-14) | Extended math via external `mathlib.wasm` | **Architecture:** `src/wasm/mathlib.wat` is a standalone WAT module (21 exported functions) compiled to `src/wasm/mathlib.wasm` (binary embedded as `MATHLIB_BYTES` in `src/wasm/mathlib_bytes.ts`). When any Phase 38 `Math.*` function appears in a compiled file, `transpiler.needsMathLib` is set and `compileWasiTs`/`compileLibraryTs` call `mergeOneWasmImport(wat, MATHLIB_BYTES, "mathlib", ...)` to splice the library into the WAT before Binaryen sees it — so dead-stripping and inlining work across the full merged module. **Naming:** wasic emits `(call $mathlib_sin arg)` etc.; `mergeWasmWat` applies the `"mathlib"` prefix to all exported symbols. **Global relocation:** `renameGlobalRefs()` in `wasmmerge.ts` rewrites numeric `global.get N` / `global.set N` references in merged bodies to named `$mathlib_globalN` refs, necessary because the RNG state global (i64) shifts index after the main module's globals are prepended. **`$atan` two-stage range reduction:** complement (z→1/z for z>1) + mid-range ((z-1)/(z+1) for z>tan(π/8)≈0.4142) before the fdlibm aT[0..10] minimax polynomial; four result cases based on which reductions applied; formula `r = z − z³t` (subtraction). **Bug fixes:** (1) greedy `Math.fn(...)` regex in both `wasic.ts` and `console_log.ts` now validates that argsStr has no unmatched `)` at depth 0 — compound expressions like `Math.sin(a) * Math.sin(a) + Math.cos(a) * Math.cos(a)` previously matched as a single `Math.sin(...)` call; (2) `exprToWat` in `console_log.ts` gained a `globals?: Map<string, string>` 8th parameter so module-level f64 globals used as arguments to nested Math calls (e.g. `Math.exp(x)`) emit `(global.get $x)` instead of a comment stub. Five test files: `MathTrig_38`, `MathExpLog_38`, `MathHyperbolic_38`, `MathRandom_38`, `Phase38Combined_38` — 132/132 suite |
| ✅ | 38 bug fix (2026-10-06) | `Math` results match JavaScript exactly | `Math.sign(NaN)` returned `1` and `Math.sign(-0)` returned `+0`; `Math.hypot(1e200, 1e200)` overflowed to `Infinity` and `Math.hypot(3, 4, 12)` ignored the third argument; `Math.round(0.49999999999999994)` returned `1` and `Math.round(-0.4)` lost its sign. All now return what JavaScript returns: `hypot` takes any number of arguments and matches V8 bit for bit. A `Math` result stored in an integer variable (`const x: i32 = Math.floor(y)`) built a module that would not load; it is now converted like any other float stored as an integer. Stress test `38_MathExactSemantics` |
| 🚧 | 38 enhancement (2026-10-09) | `wasMath`: WebAssembly's number types for TypeScript | A new module, `@jrmarcum/wasmtk/wasMath`, with the namespaces `f64`, `f32`, `i32`, `i64`, `u32` and `u64`: every WebAssembly number operation, written in TypeScript so that it gives exactly the wasm result when Deno runs it (`i32.div(7, 2)` is `3`, `i32.add(2147483647, 1)` wraps to `-2147483648`, `f32.add(0.1, 0.2)` is single-precision). Where wasm stops with a trap (`i32.div(1, 0)`), the TypeScript throws a `RangeError`, so both stop at the same point. **Done:** all 151 functions with a wasm counterpart match the real wasm instruction on 69,318 test calls; `wasmtk wasic` and `wasmtk modc` compile each call to its instruction, and compiled programs print the same as Deno (34,626 calls; see "The same values in TypeScript and in WebAssembly" above). **Done (2026-10-09):** the f64 / f32 `Math`-style functions (`sin`, `log`, `pow`, …) are correctly rounded and give the same bits in Deno and in wasm (both run wasmtk's math library), so all 199 functions now print the same as Deno; plain `Math.*` in Deno stays V8's (up to 1 ulp away). The math library itself now follows JavaScript's edge cases (`Math.log(-1)` is `NaN`, `Math.sin(-0)` is `-0`, `Math.pow(1, NaN)` is `NaN`); huge arguments no longer stop the program or give wrong values (`Math.sin(1e18)`, `Math.pow(1e200, 1e200)`, `Math.cosh(1e10)`; trig reduces by Payne–Hanek); `Math.atan2(0.5, 1e-310)` no longer hangs; `Math.clz32` / `Math.imul` of a non-integer number apply JavaScript's ToInt32 instead of building a module that would not load; and a `bigint` passed to `Math.*` is a compile error, as it is a `TypeError` in JavaScript. **Breaking (2026-10-13):** a float stored into an integer (a declaration, assignment, argument, `return` or field, and `x as i32` on a float or an `any`) is a compile error asking for `f64.toI32`, `f64.toI32Sat` or `f64.toI32Wrap`; it was silently truncated, and stopped the program on NaN or an out-of-range value. Array indices and string positions are unchanged. **Breaking (2026-10-09):** a plain `/` between integers is a compile error that asks for `i32.div` or `f64.div`, since TypeScript and wasm can never agree on it (before, `const r: f64 = m / n` printed `1` and `Math.floor(-7 / 2)` printed `-3`, where Deno prints `1.666…` and `-4`). **Done (2026-10-13):** a `u64` of 2⁶³ or more prints unsigned; `x | 0` and the other bitwise operators apply JavaScript's ToInt32 to a fraction or an out-of-range number (it stopped the program); bigint `&` `|` `^` `<<` `>>` `**` work (they would not compile or load), with JavaScript's shift counts, and bigint `>>>` is a compile error as it is a `TypeError` in JavaScript; `console.log(-a)` of a bigint prints its `n`. Also fixed on the way: `NaN` or `Infinity` passed where an `f32` is expected built a module that would not load; and in a program split across files, an imported name inside a string (`console.log("add")`) printed as the renamed internal name. Tests `tests/wasmath_tests.ts`, `tests/wasmath_lower_tests.ts`, `39_WasMathAllFunctions`, `39_WasMathStopsTheSame`, `38_MathEdgeCasesL3`, `39_WasMathL4Operators` |
| ✅ | 39 (2026-07-14) | `jstyper` — `.d.ts`-based JS import pre-processor | **Architecture:** `src/jstyper.ts` — pure regex/brace-counting implementation with no external dependencies. **Pipeline:** `parseJsFunctions()` extracts function bodies from `.js` (regular functions + arrow functions, block and expression bodies, nested-brace-safe via string-aware `extractBraceBlock()`); `parseDtsFunctions()` extracts typed signatures from `.d.ts` (`export declare function` / `declare function` forms); `generateTypedTs()` merges bodies + types into a typed `.ts` wasic can compile. **Type mapping:** `number→f64`, `int→i32`, `float\|double→f64`; WASM primitives (`i32`, `i64`, `f32`, `f64`, `bool`, `string`, `void`, `never`) pass through unchanged; `any` controlled by `--any-policy`. **`--dts-only` mode:** `generateSkeletonDts()` emits a `number`-typed skeleton `.d.ts` with `@auto-generated by jstyper` header for hand-editing. **`--dry-run`:** prints output to stdout without writing files. **`--any-policy` modes:** `skip` (exclude function + warning with corrected declaration), `warn` (include with `i32` fallback + warning), `default` (include with `i32` silently). **Actionable diagnostics:** every warning and error is multi-line with a "Fix:" block naming the specific file, showing the corrected declaration verbatim, listing valid WASM types, and (for skip mode) offering the `--any-policy=warn` escape hatch; `correctedDecl()` helper reconstructs the declaration with `any→i32` substituted. **CLI:** `wasmtk jstyper <file.js> [--dts-only] [--dry-run] [--any-policy=skip\|warn\|default] [-n out]`. **Tests:** four wasic-compiled `wasm_wasi` test files (`JstyperBasic_39`, `JstyperF64_39`, `JstyperMixed_39`, `Phase39Combined_39`) + `tests/jstyper_tests.ts` unit runner (73 assertions covering all parsing, generation, and pipeline paths). **New files:** `src/jstyper.ts`, `tests/jstyper_tests.ts`, `tests/jstyper_fixtures/` (3 fixture pairs). **Changed:** `main.ts` (`case "jstyper"`, `--dts-only`/`--dry-run`/`--any-policy` flags), `deno.json` (`"./jstyper"` export). Four wasic test files: `JstyperBasic_39`, `JstyperF64_39`, `JstyperMixed_39`, `Phase39Combined_39` — 136/136 suite |
| ✅ | 40 (2026-07-14) | External interface mapping via `declare const` / `declare interface` | **`declare const host: { log(ptr: i32): void; getTime(): i32 }`** — inline object type; each method compiles to `(import "env" "host_log" ...)` + `(import "env" "host_getTime" ...)`. **`declare interface Logger { ... }` + `declare const logger: Logger`** — named form; interface defined once, bound by name. **`parseExternalDeclarations()`** three-pass preprocessor strips declarations before other parsers; `externalInterfaceTypes` + `externalBindings` maps drive call-site emission; `usedExternalMethods` tracks actually-called methods and drives `emitWasiImports()` to emit `(import "env" ...)` declarations. **Runner stub proxy:** `env` import object in test runner is a JavaScript `Proxy` — any unrecognised key returns a no-op `() => 0` stub, allowing Phase 40 WASM modules to instantiate without a real host. **Error message improvement:** undeclared dot-call receivers now suggest the Phase 40 `declare const` syntax. `ExternalMapping_11b.ts` upgraded from `@expect-fail: compile` to a fully-passing test. Six test files: `BasicExternalDecl_40`, `ExternalInterfaceType_40`, `MultiMethodExternal_40`, `ExternalReturnValue_40`, `Phase40Combined_40`, `ExternalMapping_11b` (upgraded) — 142/142 suite |
| ✅ | 41 (2026-07-14) | WIT file generation | After every successful `wasic` or `modc` compilation, a `.wit` file is written alongside the `.wasm` output. **`watTypeToWit()`** maps WAT types to WIT types (`i32→s32`, `i64→s64`, `f32→f32`, `f64→f64`, `bool→bool`). **`toKebabCase()`** converts camelCase/snake_case function names to WIT-compliant kebab-case. **`generateWit(moduleName)`** public method on `WasicTranspiler` produces `package local:name; world name { import ...; export ...; }` — imports from `usedExternalMethods` (Phase 40 externals); exports from `this.functions` filtered by `exported && !isClosureFactory && !INTERNAL`. **`_start`/`_initialize` excluded from exports; `__self` params skipped.** Compile log prints `WIT: <path>` alongside the existing `WAT: <path>` line. Four test files: `BasicWitGen_41`, `WitReturnTypes_41`, `WitWithExternalImports_41`, `Phase41Combined_41` — 146/146 suite |
| ✅ | 41 enhancement (2026-09-28) | `.wit` auto-emitted for every optimised or WAT→WASM artifact | Every `.wasm` wasmtk writes through an optimise or WAT→WASM step now gets a `.wit` beside it: `modc --lang=zig` (the `-Oz` library), `modc`/`build --lang=go` (TinyGo output goes through `wasm-opt` / binaryen `-Oz`), `wasmbundle`, `convert x.wat`, and `wasic x.wat`. It is derived from the module's core signatures (`i32→s32`, `i64→s64`, `f32`, `f64`), so a string that crosses as `(ptr, len)` shows as two `s32`s, and the header says so. Exports with no WIT form (`v128`, references, multiple results) are listed in a `// skipped` comment, not silently dropped. An existing hand-written or `wasic`-generated `.wit` (which can declare `string`s) is never overwritten; a previously generated one is refreshed. TypeScript builds keep their richer source-typed `.wit` (Phase 41). Rust is outside the rule: rsxtk optimises its own output, which never passes through wasmtk's optimiser. `run` builds only to run and writes none, and a module that exports no interface (a program with only `_start`) gets none either. `tests/witgen_tests.ts`, `tests/zig_tests.ts` |
| ✅ | 42 (2026-05-13) | String-returning user functions + chained struct field access + nested struct literals | **String-return side-channel:** string-returning functions (`function f(): string`) emit as `void` WAT functions; on `return expr`, `emitStringPtrLen` evaluates the expression and stores ptr/len into module-level mutable globals `$__str_ret_ptr` / `$__str_ret_len`; call sites read the globals immediately after `(call $fn args)`. Wired into `emitStringAssign` (string variable init from function call), `parseSingleArg` in `console_log.ts` (detect string-returning calls for `console.log`), template literal emission, and the binary-ops string-comparison path in `emitExpr`. `needsStringRetGlobals` flag on `WasicTranspiler` gates emission of the two globals in the WAT header. **Chained struct field access:** `seg.from.x`, `box.topLeft.y` — `emitExpr` detects `a.b.c` patterns, loads the intermediate struct pointer from the parent field, then loads the leaf field from that pointer (two-level `i32.load`/`f64.load` chain). **Nested struct literals:** `{ from: { x: 1.0, y: 2.0 }, to: { x: 7.0, y: 8.0 } }` — pre-scan and `allocStructData` parse inline nested struct initializers and recursively allocate sub-struct data in the WAT data section. **Nested struct field as function argument:** `describePoint(seg.from)` — when the argument expression is a struct-typed field access, `emitExpr` emits the i32 pointer to the nested struct (loaded from the parent struct's field offset) as the call argument. **`struct-embedding_42.ts`** (previously failing Go-by-Example test) now passes — 215/219 Go-by-Example. Three new wasic test files: `ChainedFieldAccess_42`, `StructFieldArg_42`, `Phase42Combined_42` — 149/149 suite |
| ✅ | 43 (2026-05-14) | String arrays as function parameters | **`string[]` params:** string array parameters registered in `arrayVars` with `dynamic: true, isStringArr: true`; 8-byte-per-element interleaved layout (`[ptr i32, len i32]` pairs, shift=3); `arr[i]` inside the function body returns a ptr+len pair via `emitStringPtrLen`. **Higher-order functions with `(s: string) => boolean` callbacks:** `getOrCreateFuncType` expands `"string"` to two `"i32"` (ptr+len) via `flatMap` — a callback typed `(s: string) => boolean` registers functype `$ftype_i32_i32_r_i32`; `funcTypeVars` dispatch path uses `emitStringPtrLen` for each `string`-typed argument so `call_indirect` receives the correct ptr+len pair. **`string[]` return type:** `strFilter(arr, pred): string[]` functions return an i32 array pointer; call sites store the pointer in an `arrayVars` entry with `isStringArr: true`. **Cross-module signaling via singletons in `console_log.ts`:** `setStrCmpNeededCallback` (fires `needsStringHelpers = true` when `exprToWat` emits `$__str_cmp`) and `setFuncTableLookup` (resolves function names to WASM table indices inside `exprToWat`) — both set by `wasic.ts` before `parseConsoleLogArgs`, cleared after. **Helper dependency fix:** `needsStringExtHelpers` alone now triggers `getStringOpHelperWat()` emission (`$__str_indexof` etc. available for `s[0] === "a"` char comparisons). Four test files: `BasicStringArrParam_43`, `StringArrHigherOrder_43`, `StringArrReturn_43`, `Phase43Combined_43` — 150/150 wasic suite, 221/226 total |
| ✅ | 44 (2026-05-14) | Function pointer arrays (`Array<FunctionType>`) | **`Array<() => void>` detection (three sites):** (1) `detectModuleArrayGlobals()` regex `Array<((?:[^<>]\|=>)*)>` added before the `T[]` match — regex uses `(?:[^<>]\|=>)*` so `=>` inside the type argument is not consumed as `>`; sets `isFuncPtrArr` on the `ArrayInfo` entry; (2) `emitFunction` pre-scan handles local `Array<FuncType> = []` declarations; (3) `startBodyLines` pre-scan seeds from `moduleArrayVars`. **`liftStartBodyArrows()` — new second-pass method:** `liftInlineArrows()` runs before `parseTopLevel()` so `startBodyLines` is empty; a second pass after `parseTopLevel()` creates a synthetic `_start` `FuncDef` with `bodyLines = [...startBodyLines]` and passes it as `enclosingFn` to `substituteOneArrow` — this allows module-level capturing closures (`defer(() => console.log(n))` in a `for` loop) to generate factory/trampoline pairs with correct outer-scope capture analysis. **`emitStatement` additions:** `funcArrLetMatch` handler for `Array<...> = []` calls `emitDynArrayInit`; `arrLenAssign` handler for `arr.length = N` emits `(i32.store ptr val)`; `funcPtrArrCallMatch` handler for `arr[idx]()` emits `(local.set $__fn_tmp (i32.load elemAddr)) (call_indirect (type $ftype_i32_r_void) (local.get $__fn_tmp) (i32.load (local.get $__fn_tmp)))` — loading the closure struct ptr from the i32 element, then reading the trampoline table index from offset 0 of that struct. **`$__fn_tmp` local:** declared in both pre-scans when any body line references a function pointer array via `name[`. **`substituteOneArrow` bug fix:** expression-body arrows (`() => expr`) previously called `inferInitType(expr, ...)` whenever `anonResult === null`, including when `paramInfo.result === null` (the callee explicitly declared `() => void`). JavaScript's `??` operator coalesces `null` (e.g. `null ?? fallback = fallback`), losing the explicit void signal — `inferInitType` would then return `"f64"` as its default fallback, giving the anonymous function `(result f64)` instead of `void`. Fix: changed the condition from `if (anonResult === null)` to `if (anonResult === null && paramInfo === undefined)` so inference only runs when no callee type info is available at all. Without this fix, `() => console.log(n)` generated a trampoline with `(result f64)` causing a `call_indirect` signature mismatch at runtime. **Result:** `defer.ts` and `exit.ts` Go-by-Example tests now pass. Two new test files: `defer_44.ts`, `exit_44.ts` — 152/152 wasic suite, 224/226 total |
| ✅ | 45 (2026-05-15) | `Math.imul` + unsigned right shift (`>>>`) + hex literals | **`Math.imul(a, b)`:** emits `(i32.mul (i32.trunc_f64_s a) (i32.trunc_f64_s b))`; wrapped in `(f64.convert_i32_s ...)` when `defaultType` is f64 so the result is stored correctly in a `number` variable. **`>>>` unsigned right shift:** added to `binaryOps` table with `alwaysI32=true`; the alwaysI32 promotion block uses `f64.convert_i32_u` (unsigned) for `>>>` instead of the signed `f64.convert_i32_s` used by other bitwise ops — correctly implements the JavaScript `>>> 0` unsigned-view idiom. **Hex literals** (`0x6D2B79F5` etc.): added handler in `emitExpr` immediately after the decimal numeric literal check; `/^0[xX][0-9a-fA-F]+$/` → `parseInt(expr, 16)` → `(i32/i64/f64.const n)` based on `defaultType`. **f64→i32 truncation for arithmetic in i32 context** (Fix 3): when `baseType === "f64"` and `defaultType` needs i32, wraps the binary expression with `(i32.trunc_f64_s ...)`; the `!STRING_CMP_OPS.has(op)` guard is critical — f64 comparison instructions (`f64.lt`, `f64.eq` etc.) already return i32 so wrapping them again is invalid. **Assignment guard for mutable closure captures:** compound-assignment `s = expr` now checks `currentClosureCaptureLayout.has(name)` in addition to `locals.has(name)` so assignments to closure-captured variables work correctly in inner functions. **Closure call result type:** `closureTypedVars` lookup added to the `lhsType` chain in the binary ops block so that a closure call expression (`r1()`) uses the declared return type (`f64`) rather than the storage type of the closure pointer (`i32`). **Test:** `random-numbers_45.ts` (mulberry32 PRNG with `Math.imul`, `>>>`, and hex constants) — 154/154 wasic suite, **226/226 total (all tests passing)** |
| ✅ | 46 (2026-05-15) | String escape sequence processing | **Root cause:** wasic read TypeScript source as raw text — `"\n"` was stored as two bytes (`\` + `n`) instead of one byte (0x0A), affecting both string variable assignments and `console.log` output. **`unescapeString(raw: string): string`** — new exported function in `src/console_log.ts`; fast-path via `!raw.includes("\\")` returns immediately; character-by-character walk otherwise. Handles all TypeScript/JavaScript escape sequences: `\n`→0x0A, `\r`→0x0D, `\t`→0x09, `\b`→0x08, `\f`→0x0C, `\v`→0x0B, `\0`→0x00, `\\`→`\`, `\'` `\"` `` \` `` → literal quotes, `\xHH` → byte with hex value HH, `\uHHHH` → UTF-8 of U+HHHH, `\u{H…}` → UTF-8 of variable-length code point; malformed sequences passed through unchanged. **Two fix locations:** (1) `allocString` and `allocStringNoLog` in `wasic.ts` — apply `unescapeString` to the raw source substring before writing to the WAT data section; `dataMap` keyed by the unescaped form so two spellings that unescape to the same bytes share one allocation; (2) `parseSingleArg` double/single-quote handlers and `parseTemplateLiteral` text-segment pushes in `console_log.ts` — `console.log` gather mode directly byte-encodes `{ kind: "literal" }` segments without going through `allocString`, so needed its own fix. **Safety:** `unescapeString` on compiler-internal strings (which already contain actual characters, not escape sequences) is a no-op — the fast-path `!raw.includes("\\")` exits immediately. Four test files: `BasicEscapeSeqs_46`, `TemplateEscapes_46`, `HexUnicodeEscapes_46`, `Phase46Combined_46` — 158/158 wasic suite, 230/230 total |
| ✅ | 47 (2026-05-15) | Class inheritance | **Overview:** `class Dog extends Animal` — field layout inheritance, `super(args)` constructor chaining, and static virtual dispatch via concrete-type tracking. **Field inheritance:** `parseClasses()` regex updated to capture `extends BaseName`; when found, parent struct fields (cloned via `{ ...pf }`) are prepended to the derived class's `fields[]` before the derived class's own fields are scanned; `fieldOffset` starts at `parentCd.struct.totalSize`. Multi-level chains work automatically because parent classes appear before derived classes in source order. **Class tag header:** after all classes are parsed, if `classInheritance.size > 0`, a 4-byte tag header is added to every class in the file — `classHeaderSize = 4`, all field offsets shift by `+4`, all `totalSize` values grow by 4; integer tags assigned in parse order via `classTags: Map<string, number>`; tag written to offset 0 of each instance in `allocStructData`. **`resolveMethodFunc(className, methodName): string \| null`** — new private helper; walks `classInheritance` chain to find the WAT function name (`current_methodName`) that implements a method, falling through to the parent if not found; called at all four method-dispatch sites in `emitExpr` and `emitStatement`. **Virtual dispatch via concrete-type tracking:** `newClassPre` pre-scan now prefers `ctorName` over `typeName` — `const a: Animal = new Dog(3)` registers `classVars.className = "Dog"`, so every subsequent `a.method()` call routes through `resolveMethodFunc("Dog", ...)` automatically (no runtime tag-based dispatch table needed for concrete-type variables). **`super(args)` handler:** inserted in `emitStatement` before `callMatch`; matches `/^super\s*\((.*)\)\s*;?$/` when `currentMethodClass` is a derived class; emits `(call $ParentName_constructor (local.get $__self) args...)`. **`structLookupFn` `this` handler:** added to both `structLookupFn` closures (console.log and console.error paths); when `vn === "this"` and `currentMethodClass` is set, looks up the field in `classDefs.get(currentMethodClass).struct.fields` and emits the correct `loadOp` with `(local.get $__self)` — enables `console.log("Age:", this.age)` inside method bodies. Five test files: `BasicClassInheritance_47`, `SuperConstructor_47`, `ClassMethodOverride_47`, `VirtualDispatch_47`, `Phase47Combined_47` — 163/163 wasic suite, **235/235 total (all tests passing)** |
| ✅ | stress tests + bug fixes (2026-05-24) | Phase 18 multi-scope scale + wasmbundle pipeline fixes | **Seven compiler fixes** to enable `18_Multi-ScopeScaleAndMemoryLongevityTest.ts` (350+ line stress test): (1) `Array.from({ length: N }, () => [])` source pre-pass replaced with `__arr_from_2d__(N)` sentinel BEFORE `parseFunctions()` — prevents `liftInlineArrows()` from lifting `() => []` into a spurious `$__anon_0` with wrong return type; (2) `arr2DPre` updated in both pre-scans to match the sentinel; (3) `Array<{ field: number; ... }>` anonymous struct fields map `number→i32` (not `f64`) — pointer/id semantics; (4) `const target = arr[i]` registers `target` in `structVars` when source array has `structTypeName` so `target.field` access resolves; (5) `tryAllocStructLiteralPtr` now uses `parseDepth0FieldsWithShorthand` and rejects any non-constant field via `isCompileTimeConst()` — falls through to `emitRuntimeStructLiteral` for runtime-variable struct literals; (6) `bracket2DMatch` coerces `f64[][]` element reads to `i32` when `defaultType === "i32"` via `(i32.trunc_f64_s ...)`; (7) `wasmmerge.ts`: mutable `(mut i32)` globals in imported `.wasm` modules are relocated to the page-2 boundary (131072) and `hasMutableGlobals` propagated so `compileWasiTs` pads memory to at least 3 pages. **Four wasmbundle bug fixes** (already in Phase 20 row): `getDataMaxEnd()` regex, ENTRY_ONLY strip guard, `_start` in export overrides, import-before-memory WAT ordering. **New test files:** `18_Multi-ScopeScaleAndMemoryLongevityTest.ts` (zero delta TS vs WASM), `18_WasmImportMerge.ts` (`@test-pipeline` 4-step bundle test). **259/259 wasic suite (prior to Phase 19 stress tests), +2 new tests.** |
| ✅ | stress tests (2026-05-24) | Phase 19 discriminated union edge cases | Three stress tests for discriminated union features (Phase 32) filed as Phase 19 stress tests in the `NN_Label` naming scheme: **`19_NestedDiscriminantUnions.ts`** — outer `Message` DU (text/image/system) each containing an inner DU; `formatMessage(msg)` switch dispatches on outer tag then accesses inner tag/fields; verifies correct nested tag comparison and field access across two switch levels → `Nested Add Result: 25`, `Nested Mul Result: 30`, `Failure Mapping: -404`. **`19_PolyMorphicUnionArrayMutation.ts`** — `Shape[]` array of mixed DU values (circle/rect/triangle); `scaleShapes(arr, factor)` mutates each element's radius/width/height in-place; `sumAreas()` computes total area per variant; verifies element mutation and field reads after mutation → `Calculated Combined Weight: 112`. **`19_VariantMaximumMemoryAlignment.ts`** — DU super-struct exercising all six i32/f64 field-type combinations; verifies all field offsets, `i32.load` vs `f64.load` dispatch, and that the struct layout correctly handles mixed-width fields → `Status Code Extracted: 200`, `Data Sum Extracted: 81`. All three have zero delta between TypeScript and WASM output. **261/261 wasic suite, 364/364 total.** |
| ✅ | stress tests + bug fixes (2026-05-25) | Phase 22 enum expression evaluation + heterogeneous enum support | Three stress tests added: **`22_NUmericEvaluationsAndFlagsShift.ts`** — bit-flag enum with `Read = 1 << 0`, `Admin = Write \| Execute`, `MaxBits` auto-incrementing from a computed value; verifies RHS expression evaluation produces `Admin = 6`, `MaxBits = 7`, and `(userPerm & targetBit) === targetBit` evaluates to true. **`22_HeterogeneousAndMixedStringEnum.ts`** — mixed enum `DeployEnv { Dev = "DEVELOPMENT", Staging = "STAGING", Prod = "PRODUCTION", Local = 0 }` used as a function parameter with `=== DeployEnv.Prod` and `=== DeployEnv.Local` comparisons; verifies string members get synthetic i32 tags so comparisons disambiguate while `console.log(DeployEnv.Prod)` still prints `"PRODUCTION"`. **`22_EnumObjectMemberCompoundMap.ts`** — `enum DeviceStatus` as a class field type; constructor `this.status = DeviceStatus.Offline`; method `updateStatus(next: DeviceStatus)`. (`22_CombinedStressTest.ts` for `const enum` + bigint was already passing.) **Two bug fixes (both in `parseEnums`):** (1) **Expression evaluation** (`wasic.ts` ~line 2384) — old regex `/(\w+)\s*(?:=\s*(?:(-?\d+)\|"…"\|'…')\s*)?\s*,?/g` only matched plain integers or string literals; for `Read = 1 << 0` it grabbed `1` and treated `<< 0` as a fake member. Rewritten to strip comments, split body at top-level commas via depth-tracked scan, parse each part as `name (= rhs)?`, and route the RHS through new private helper `evalEnumExpr(rhs, resolved)` which substitutes prior-member identifiers with their numeric values and evaluates via `Function('"use strict"; return (...);')()` with `\|0` i32 coercion. Supports `<<`, `>>`, `>>>`, `\|`, `&`, `^`, `+`, `-`, `*`, `/`, `%`, parens, and identifier refs to any previously-defined member. (2) **Heterogeneous enum comparison** — when an enum had both string and numeric members, string members had no `enumValues` entry, so `emitExpr("DeployEnv.Prod")` fell to the comment-stub `(i32.const 0)` and every `env === ...` comparison collapsed to compare-with-0. Added a third pass in `parseEnums` that detects heterogeneity and assigns synthetic integer tags to string members starting at `max(numeric) + 1`. `parseSingleArg` in `console_log.ts` (~line 405) now checks `enumStringLookup` BEFORE `enumLookup` so `console.log(DeployEnv.Prod)` still prints `"PRODUCTION"` while `env === DeployEnv.Prod` uses the i32 tag for comparison. Pure numeric and pure string enums are unaffected by the third pass. **270/270 wasic suite, 446/446 total** (270 wasic + 103 bindgen + 73 jstyper). |
| ✅ | stress tests + bug fixes (2026-05-25) | Phase 21 tuple destructuring + embedded class tuple fields | Three stress tests added: **`21_HeterogeneousTypeOffset.ts`** — `const record: [i32, f64, boolean] = [42, 3.14159, true]` + `const [id, value, active] = record` with mixed-type tuple fields and natural alignment; **`21_SkippedElementsAndGaps.ts`** — `const [coordX, , coordY] = coordinates` with positional gap (`, ,`); verifies skipped slots advance the field index so `coordY` reads index 2 (`20`), not index 1 (`999`); **`21_NestedCompoundTuple.ts`** — `class NodeMetric { bounds: [i32, i32]; }` embedded class tuple field; constructor `this.bounds = [min, max]` writes inline; `const [lower, upper] = metric.bounds` destructures via pointer arithmetic on the class layout. **Four bug fixes:** (1) **Gaps in destructuring** (six sites in `wasic.ts`: `arrDestructMatch`/`arrDestructPre`/`arrDestructPre2` array sources + `tupleArrDestructStmt`/`tupleDestructPre`/`tupleDestructPre2` tuple sources) — all used `.split(",").map(trim).filter(Boolean)` which silently removed empty-string bindings; fixed by removing `filter(Boolean)` and adding `if (b === "") continue;` (or `idx++; continue;` for the array path) inside each emission/pre-scan loop so positional indices advance correctly across gaps; (2) **Embedded tuple class fields** (`parseClasses` ~line 2845) — new `(\[[^\]]+\])` regex tried before the existing `[\w\[\]]+` pattern; on match, the field is embedded inline at `tdef.totalSize` bytes (aligned by the first tuple element's natural size) with `tupleTypeName` set on the `StructField`; `StructField` interface gained optional `tupleTypeName?: string`; (3) **Constructor inline-tuple writes** (`thisWriteMatch` ~line 6946) — when the field has `tupleTypeName` and the RHS is a tuple literal, emit per-element `(i32.store offset=fieldOff+tf.offset (local.get $__self) val)` instead of the dynamic-array allocation path that previously generated an undeclared `$__arr_tmp` local; (4) **`const [a, b] = obj.field` destructure from embedded tuple field** — new `tupleFieldDestructStmt` handler in `emitStatement` + matching `tupleFieldDestructPre`/`tupleFieldDestructPre2` in both pre-scans; detects `[bindings] = receiver.field` where receiver is in `classVars` and the named field has `tupleTypeName`; emits per-field `(local.set $bind (loadOp offset=cf.offset+tf.offset baseWat))` with the WAT-correct `offset=N` modifier preceding the address argument. **267/267 wasic suite, 443/443 total** (267 wasic + 103 bindgen + 73 jstyper). |
| ✅ | stress tests + bug fixes (2026-05-24) | Phase 20 array rest destructuring edge cases | Three stress tests for array destructuring with rest syntax (`const [a, b, ...rest] = arr`): **`20_RestBufferSplitting.ts`** — `const [alpha, beta, ...omega] = source` where `source: i32[] = [100, 200, 300, 400]`; verifies static array element extraction with correct 8-byte header offset and rest array copy; `omega.length === 2`, `omega[0] === 300`, `omega[1] === 400`. **`20_EmptyRestAllocationAndSafety.ts`** — `const [first, second, ...remainder] = smallPair` where `smallPair: i32[] = [55, 66]`; rest array is empty (length=0, capacity=8 baseline); verifies `.push(77)` correctly expands the empty rest array without heap corruption. **`20_NestedDestructuringAndOjectMix.ts`** — `const [leadPoint, ...trailingPoints] = points` where `points: Coordinate[] = [{ x:1, y:10 }, ...]`; multi-line struct array literal in function body; `leadPoint.x === 1`, `trailingPoints.length === 2`, `trailingPoints[0].y === 20`. **Four bug fixes:** (1) static array element loads in `arrDestructMatch` now add `+8` to skip the 8-byte `[length, capacity]` header (both simple-binding and rest-copy sites); (2) `parseFunctions` body-line joiner now joins multi-line `const arr: T[] = [...]` declarations (bracket-depth counting) so `arrPre` regex can process them; (3) `arrDestructPre` pre-scan propagates `structTypeName` from the source array to simple bindings (via `structVars`) and the rest binding (via `arrayVars`); (4) `arr[idx].field` access in `console.log` added — new `arrElemDotMatch` handler in `parseSingleArg` (`console_log.ts`) routes to `structLookupFn("arr[idx]", "field")`, and both `structLookupFn` closures now handle the bracket-form virtual `vn` by loading the struct pointer from the array element then loading the named field. **264/264 wasic suite, 367/367 total.** |
| ✅ | stress tests + bug fix (2026-05-24) | Phase 47 class inheritance — `super.method()` in overrides and runtime vtable dispatch from arrays | **`super.method(args)` in non-constructor method bodies:** two new handlers — `superDotExprMatch` in `emitExpr` (matches `/^super\.(\w+)\s*\((.*)\)$/`, used when `super.method()` appears as a sub-expression) and `superMethodStmt` in `emitStatement` (statement-level form); both look up `classInheritance.get(currentMethodClass)` for the parent, call `resolveMethodFunc(parent, methodName)`, and emit `(call $ParentClass_method (local.get $__self) args...)`. **`arr[idx].method(args)` runtime vtable dispatch:** new `emitExpr` handler (`arrMethodCallRe`) matching `/^(\w+)\[([^\]]+)\]\.(\w+)\s*\((.*)\)$/`; checks `arrayVars` for `structTypeName` + `classDefs.has(structTypeName)`; computes the element pointer (i32 load from array at shift=2); when `classHeaderSize > 0` calls `findSubclasses(baseClass)`, sorts by `classTags`, builds a nested if-else dispatch chain reading the class tag at offset 0 of each element pointer — last class is the default. **`findSubclasses(baseClass)` helper:** new private method; iterates `classDefs.keys()` and walks each class's `classInheritance` chain to find all classes that are (or transitively extend) `baseClass`. **Class tag bug fix:** `emitExpr` `new ClassName(args)` handler now passes `this.classTags.get(ctorClassName)` to `allocStructData` — previously, the 4-byte tag at offset 0 was only written for `const obj = new ...` assignment patterns (in the pre-scan); inline `new` inside expressions like `arr.push(new Square(5))` left the tag as zero, causing all vtable reads to return 0 (no dispatch match). Three new stress test files: `17_ConstructorChainingAndFieldPrefixOffest` (three-level super constructor chain + multi-level field access), `17_Cross-PolymorphicArrayStride` (`Shape[]` holding `Square`/`Rectangle`/`Shape` — runtime dispatch via class tag → `Total Combined Area: 49`), `17_DeepHierarchyCTable` (`ExecutiveAccount extends PremiumAccount extends Account` — `super.calculateBonus()` in override + base-typed variables → `Executive Bonus: 80`). **257/257 wasic suite, 360/360 total.** |
| ✅ | 48 (2026-05-15) | Language completeness: Number API, operators, control flow | **`Number.*` constants:** `NUMBER_CONSTS` lookup map added in `emitExpr` (`wasic.ts`) and `exprToWat` (`console_log.ts`) — `Number.NaN→(f64.const nan)`, `Number.POSITIVE_INFINITY→(f64.const inf)`, `Number.NEGATIVE_INFINITY→(f64.const -inf)`, `Number.EPSILON→(f64.const 2.22e-16)`, `Number.MAX_SAFE_INTEGER→(f64.const 9007199254740991)`, `Number.MIN_SAFE_INTEGER→(f64.const -9007199254740991)`, `Number.MAX_VALUE→(f64.const 1.7976931348623157e308)`, `Number.MIN_VALUE→(f64.const 5e-324)`. **`Number.*` predicates:** `Number.isNaN(x)→(f64.ne x x)` (NaN ≠ itself); `Number.isFinite(x)→(i32.and (f64.lt x inf) (f64.gt x -inf))`; `Number.isInteger(x)→(f64.eq (f64.floor x) x)`. **`dotCallLookup` guard:** added `!token.startsWith("Number.")` alongside the existing `!token.startsWith("Math.")` guard so `Number.isNaN(x)` is not misrouted through the dot-call i32 path. **`parseSingleArg` boolexpr ordering fix (critical):** the entire boolexpr detection block (comparisons, `&&`, `\|\|`, `!`) moved BEFORE the `Number.*` and `Math.*` handlers — without this, `Number.MAX_SAFE_INTEGER > 1e16` was caught by the `Number.*` guard and returned `f64expr`, causing `$__f64_to_str` to receive the i32 result of `f64.gt` (WAT type error). **Scientific notation literals:** numeric literal regex extended from `/^-?\d+(\.\d+)?$/` to `/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/` in both `emitExpr` (`wasic.ts`) and `exprToWat` / `parseSingleArg` (`console_log.ts`) so `1e16`, `3.5e-4`, etc. are recognized. **`**=` compound assignment:** new `expAssignMatch` handler in `emitStatement` before `compoundMatch`; uses `$__math_pow` via `mathHelpers.add("math_pow")`; supports locals and module globals. **`$__math_pow` sqrt special case:** early-return branches added for `exp === 0.5` → `(f64.sqrt base)` and `exp === -0.5` → `(f64.div 1 (f64.sqrt base))` before the integer-exponent loop. **Object destructuring with defaults:** `destructMatch` block updated with 4-form binding parser (`"field"`, `"field = default"`, `"field: local"`, `"field: local = default"`); when default present, emits `(if (result T) (eqz loadWat) (then defWat) (else loadWat))` with zero-sentinel semantics (default fires when field is 0; since 2026-12-14 only when the field is `undefined`, as in JavaScript). **Labeled `continue` and switch fallthrough:** verified already implemented — no code changes needed. Seven test files: `NumberConstants_48`, `NumberPredicates_48`, `SwitchFallthrough_48`, `ObjectDestructDefault_48`, `LabeledContinue_48`, `ExponentAssign_48`, `Phase48Combined_48` — 170/170 wasic suite, 242/242 total |
| ✅ | 49 (2026-05-15) | Optional chaining and collection method completeness | **`?.` optional chaining:** global source pre-pass `src.replace(/[?][.]/g, ".")` at the start of `transpile()`, before `expandGenerics` — all `?.` on non-nullable types is stripped at compile time (safe because wasic's closed-world; nullable types use explicit `!== null` ternary per Phase 24). **`String.prototype.at(n)`:** inline pointer arithmetic without calling `$__str_char_at` (which returns multi-value `(result i32 i32)`): `normIdx = (select n (i32.add len n) (i32.ge_s n (i32.const 0)))`, result is `(ptr+normIdx, 1)`; added to `emitStringAssign` (`strAtAssignM`), `emitStringPtrLen` (`strAtSPLM`), `appendConcatPart` (`strAtCP`), and `parseSingleArg` in `console_log.ts` (returns `strexpr`). Prologue checks extended to include `.at(` alongside `.charAt(` and `.slice(`. **`Array.prototype.concat(other)`:** added `concat` to `dynArrMethod` dispatch regex with `parenDepthNeverNegative` guard; delegates to existing `$__dynarr_concat_T` helper (already present from Phase 13 spread literals) — no new WAT generation needed. **Chained array method calls** (`arr.filter(f).map(g)`): new `splitLastMethodCall(expr)` private method (backward balanced-paren scan → finds outermost `.method(args)` split) and `inferChainElemType(expr, locals)` (recursively infers element type of chained expression via `arrayVars` or method-type rules). Chain dispatch block after `dynArrMethod` block: when `parenDepthNeverNegative` fails (unbalanced `argsStr` = chained expression), `splitLastMethodCall` separates receiver and outer method; `emitExpr(receiver, "i32")` generates the inner call WAT inline as the first argument to the outer method call — no temp locals needed. Five test files: `OptionalChaining_49`, `StringAt_49`, `ArrayConcat_49`, `ChainedMethods_49`, `Phase49Combined_49` — 175/175 wasic suite, **247/247 total (all tests passing)** |
| ✅ | 50 (2026-05-18) | `bindgen`: TypeScript host binding generator | **Overview:** `wasmtk bindgen <file.wit>` reads a `.wit` interface file (produced automatically by Phase 41) and emits a self-contained TypeScript binding file with full ABI translation — no manual `WebAssembly` API usage required by the host. Completes the TypeScript-as-DLL model. **`src/bindgen.ts`** — new standalone module (pure regex/brace-counting, no external dependencies). `parseWit(src)` extracts `packageName`, `worldName`, `imports[]`, `exports[]` with types and params using regex over the WIT text. `kebabToCamel(name)` converts WIT kebab names to TypeScript camelCase for WASM export lookup; `kebabToWasmName(name)` converts to underscore format for Phase 40 `env` import keys. `generateBindings(witSrc, opts)` produces the complete TypeScript file: `ModuleExports` interface, optional `ModuleImports` interface (when WIT has `import` section), and `loadModule(source, imports?)` async function. **ABI translation in generated bindings (Canonical ABI — Stage 0):** numeric types (`s32`/`s64`/`f32`/`f64`) pass directly; `bool` params → `v ? 1 : 0`, returns → `result !== 0`; `string` params → `TextEncoder` → `cabi_realloc(0,0,1,len)` → ptr+len WASM args; `string` returns → allocate 8-byte return area via `cabi_realloc(0,0,4,8)`, pass as trailing arg, read `ptr`+`len` back via `DataView` → `TextDecoder`. **`--runtime` flag:** `deno` (default, `fetch` + `WebAssembly.instantiate`), `node` (`node:fs` + `readFileSync`), `bun` (`Bun.file().arrayBuffer()`). **`src/wasic.ts` changes:** (1) `watTypeToWit("string")` returns `"string"` (WIT-native type); (2) `generateWit()` emits `name: string` as a single param; (3) `toWat()` exports `cabi_realloc` and generates `$fn__cabi` shim wrappers for each exported string-returning function (Stage 0). **`main.ts` wiring:** `case "bindgen"`, `-o` / `--runtime` flags, help text. **`deno.json`:** `"./bindgen": "./src/bindgen.ts"` export added. Five test files: `math_50` (i32/f64 numeric round-trip), `booleans_50` (bool param/return normalization), `strings_50` (string param encoding + string return side-channel), `imports_50` (WIT import section + host callback wiring) — **102/102 bindgen assertions, 349/349 total** |
| ✅ | 52 (2026-06-11) | Leaf conveniences: `void` / chained assignment / `in` / `Array.from`-`of`-`isArray` / `String.fromCodePoint` | **`void expr;`** — evaluates for side effects, discards the result (`emitStatement`: void/string call re-emitted as a plain call statement; numeric result `(drop …)`). **Chained assignment `a = b = c = 0`** — `emitStatement` detects ≥2 top-level plain `=` (skips `==`/`===`/`=>`/`!=`/`<=`/`>=`/compound), requires bare-identifier targets, lowers to `c = 0; b = c; a = b` (rightmost first) reusing the normal assignment emitter (locals/globals/strings/types for free). **`"field" in obj`** — closed-world compile-time `1`/`0` in `emitExpr` via `findDepth0Keyword(" in ")` + new `structHasField` (resolves struct/class fields from `structVars`/`classVars`); print via a `boolean` local or an `if` condition. **`Array.from([…])` / `Array.of(…)`** — source pre-pass `expandArrayFromOf` (string-aware balanced scan, after the `Array.from({length})` 2D sentinel) rewrites to plain array literals, recursing for nested forms; non-literal `Array.from` left untouched. **`Array.isArray(x)`** — `emitExpr` closed-world const (`1` iff x is a known array/typed-array var). **`String.fromCodePoint(...)`** — UTF-8 encodes code point(s): constant args → static data string (`allocStringDecoded` + `constCodePoint`), single runtime arg → new `$__str_from_codepoint` WAT helper (1–4 byte UTF-8, multi-value ptr,len); wired into `emitStringAssign`, the concat path, `isStringExpr`, and the `$__str_op` prologue detectors. Bonus: `console_log.ts dotLenMatch` now resolves string `.length` (UTF-8 byte length) for local strings / module string consts / string globals (a pre-existing gap that also affected `fromCharCode`). Six test files: `52_VoidExpr`, `52_ChainedAssignment`, `52_InOperator`, `52_ArrayFromOf`, `52_StringFromCodePoint`, `52_Phase52Combined` — **307/307 wasic suite** (bindgen 103/103, jstyper 73/73). (Chained assignment later extended to member/element-target lvalues — `p.x = z = 5`, `arr[i] = w = 9`.) |
| ✅ | 53 bug fix (2026-10-21) | `parseFloat`, `Number(string)` and `parseInt` round correctly | Found by audit round 2; it gave a wrong result while reporting success. `parseFloat("0.123")` printed `0.12300000000000001`, and the largest double read as `1.7976931348623145e+308`: the digits were added up in floating point, rounding at every step. Decimal text now converts to the nearest double, ties to even, as JavaScript does: an exact fast path for ordinary numbers and exact big-integer arithmetic for long or extreme ones (subnormals, the overflow edge). `parseFloat` also reads `Infinity` and `-Infinity`. Checked on 4,078 values against Deno. Stress test `53_NumberParseRounding` |
| ✅ | hybrid (post-Phase-50) | `hybrid`: TypeScript/WASM split compiler | **Overview:** `wasmtk hybrid <file.ts>` splits a mixed TypeScript file into a wasic-compiled WASM core and a TypeScript runner. Functions annotated with `// @wasm` on the immediately preceding line are extracted, compiled via `modc`, bound via `bindgen`, and replaced with `lib.funcName(...)` call sites in the generated runner. **Five-step pipeline:** parse → extract annotated functions into `_core.ts` → `modc` compiles `_core.ts` → `_core.wasm` + `_core.wit` → `bindgen` reads `_core.wit` → `_core.bindings.ts` → write `_runner.ts` with imports + `const lib = await loadModule(...)` + rewritten call sites. **`src/hybrid.ts`** — new standalone module. `parseHybridFile(src)` uses regex + brace-counting to extract annotated functions and return `{ wasmFuncs, remainingSrc, warnings }`; routes `async` functions that return `Promise<T>` (added 2026-06-15 — see the Async row below); warns on non-wasic types. `generateCoreModule()` writes the wasic-compilable module — for an async fn it emits an internal `f__impl` plus a synchronous unwrapping wrapper `f` (`return await f__impl(args)`), so the host gets a real value via bindgen. `generateRunner()` injects the binding import and `loadModule` call after the last `import` statement, then rewrites bare call sites via negative-lookbehind regex `(?<![."'\x60\w])funcName\s*\(` — method calls, string literals, and backtick expressions are preserved unchanged. Runner uses top-level `await` (native Deno ES module). **Prototype constraints:** `// @wasm` must be exact; only named `function` declarations; call-site rewriting is regex-based (not AST-based); module-level shared mutable state does not cross the WASM boundary; `@wasm` functions calling back into TypeScript require manual `declare const` Phase 40 import stubs. **Test fixtures:** `math_hybrid.ts` (i32/f64/bool), `strings_hybrid.ts` (string params/returns), `async_hybrid.ts` (async fns routed via sync wrappers). **New files:** `src/hybrid.ts`, `tests/hybrid/hybrid_fixtures/`. **Changed:** `main.ts` (`case "hybrid"`), `deno.json` (`"./hybrid"` export). |
| ✅ | #13 async (2026-06-15) | Async / Promises (v1) | **Full v1 Promise surface, standalone WASI.** `async`/`await`; `Promise.resolve`/`reject`; `.then`/`.catch`/`.finally` (named **and** capturing-closure callbacks); `Promise.all`/`Promise.allSettled`. Rejections integrate with `try/catch` (a rejected `await` re-throws the reason). Implemented as a small **inline microtask runtime** (emitted only when async is used) under an **eager-execution model**: async bodies run to completion and the microtask queue is drained at each `await` and at the end of `_start`, so ordering for sequential/`.then`-chained code matches V8. **v1 limits:** intra-module only (no real async sources/timers — there is no event loop in WASI Preview 1; awaiting a never-settling promise traps with a diagnostic); interleaving order across _concurrently_-pending async fns is not preserved (eager bodies); `Promise.all`/`allSettled` take an **array literal** of i32/f64-valued promises; `Promise.race`/`any` are out. `hybrid` routes self-contained async functions into the WASM core (above). 8 tests `54_*`–`61_*`. |
| ✅ | Stage 0 | Canonical ABI alignment | `cabi_realloc` + callee-allocated string returns + `cabi_post_<name>` |
| ✅ | Stage 0.6 | Allocator unification (`wasmmerge`) | merged libraries share one bump allocator / heap cursor |
| ✅ | Stage 0.7 | Tier-1 stdlib capabilities | shared-heap `modc` caps: `Set<i32>`, `Map<i32,i32>`, `Date`, `JSON`, `RegExp` |
| ✅ | dync | `any` / `unknown` / `symbol` / generic `object` | delivered via `wasmtk dync` (embedded dynamic runtime) — not by static `wasic`; `: any` / `eval(...)` in a `wasic` file auto-merges it |
| ✅ | dync | Mapped / template-literal / complex recursive conditional types | delivered via `wasmtk dync` — beyond `wasic`'s static type system |
| ✅ | dync | Prototype / dynamic `this`, dynamic property bags, `eval` / `Function()` | delivered via `wasmtk dync` — runtime object identity, beyond static WASM |
| ⏳ | — | P2 **Component Model** container | deferred pending browser-native WASI P2; the ABI is already forward-aligned |
| ⏳ | — | Goroutines / channels / `select` (native `wasic`) | needs [Stack-Switching](https://github.com/WebAssembly/stack-switching) (WASI P3); works today via the Go producer's asyncify scheduler |
| ⏳ | — | Shared memory + atomics | needs the [Threads proposal](https://github.com/WebAssembly/threads); `wasi_threads` not standardized across P1 runners |
| ⏳ | — | True async suspension (timers, host I/O, cross-component `await`) | needs Stack-Switching / WASI P3; intra-module async already works |

### Notable Implementation Notes

- **Status.** All 50 wasic phases plus Stage 0 (Canonical ABI), Stage 0.6 (allocator unification),
  and Stage 0.7 (the Set/Map/Date/JSON/RegExp stdlib capabilities) are shipped. The DLL model —
  compile → `.wasm` + `.wit` → `bindgen` → host — is complete end-to-end; active work has moved to
  the polyglot ecosystem (see [`cmem/vision.md`](cmem/vision.md)).
- **Canonical ABI (Stage 0).** Exports use `cabi_realloc`, `(ptr, len)` string params, and
  callee-allocated string returns paired with a `cabi_post_<name>` release export — a WASI-P1 core
  module + sidecar `.wit`; only the P2 Component-Model container is deferred (see
  [`cmem/polyglot-producers.md`](cmem/polyglot-producers.md)).
- **Backends.** wasmtk runs on **`jsr:@jrmarcum/binaryang`** — one JSR package carrying
  TypeScript ports of both wabt and Binaryen. It is consumed through two
  subpaths, `compat/wabt` (assembler) and `compat/binaryen` (optimiser), which are pinned to the
  same exact version. It was two packages until **2026-08-27**, when `@jrmarcum/wabt-ts` and
  `@jrmarcum/binaryen-ts` merged; both names are retired. Fixes that shipped under the old names:
  wabt-ts 1.3.0/1.3.1 (a call-before-`return` encoder bug, hex-float-literal parsing) and
  binaryen-ts 1.3.2/1.3.4 (a doubly-merged optimizer miscompile, an exception-aware `-Oz`
  CoalesceLocals bug).
- **Output-diff hardening.** The test runner compares run-ts vs run-wasm OUTPUT (not just exit
  codes); that audit surfaced and fixed ~14 silently-wrong codegen bugs across exceptions, string
  formatting, struct-field mutation, `for…of`, and class-array literals.
- **Fully-dynamic features** (`any`/`unknown`/`symbol`/`object`, dynamic `this`, `eval`, mapped &
  template-literal types) are **✅ delivered via `wasmtk dync`** — they're out of static `wasic`'s
  scope, but the toolkit runs them through the embedded dynamic runtime (use `wasmtk dync` whole-file,
  `wasmtk hybrid` for a typed+dynamic mix, or `: any` / `eval(...)` inside a `wasic` file).
- **The ⏳ rows** are the genuinely-pending items: small deferred work (the P2 container), or
  features blocked on an upstream WASM proposal —
  Stack-Switching (goroutines / channels / true async suspension) and Threads (shared memory /
  atomics). Goroutines, channels, and `select` **already work today** via the Go producer's asyncify
  scheduler.

## Privacy

wasmtk collects nothing and sends nothing. It has no telemetry and no update check, and it makes
no network request of its own: a binding `bindgen` generates loads only the `.wasm` path or URL
you pass to it.

- **What it reads:** the files you name, and these environment variables: `WASMTK_SUBPROCESS_TIMEOUT_S`
  (the time limit on a toolchain it starts, default 1800 s), `WASMTK_MAX_SOURCE_BYTES` (the size cap
  on a program, default 1 MiB), `WASMOPT` and `WASMTK_GO_BINARYEN_ASYNCIFY` (the Go producer), and
  `PATH` (to find a toolchain). The producer commands (Go, Zig, Rust) run your installed toolchain
  with your environment, and that toolchain keeps its own build cache.
- **What a module it builds contains:** your program, never your paths, user name or environment.
  The Go builds are made without debug paths (TinyGo `-no-debug`, standard Go `-trimpath`); a Zig
  or Rust build carries what that toolchain's own settings put in it.
- **What `wasmtk run` gives a module:** its arguments, standard output and error, and random
  bytes and the clock; no environment variable and no file or folder.
- **Temporary files:** written beside the output for a moment (an atomic write) or in the system
  temp folder for a build, and removed when the command ends.

## License

wasmtk is dual-licensed under either of

- the MIT License ([LICENSE-MIT](LICENSE-MIT)), or
- the Apache License, Version 2.0 ([LICENSE-APACHE](LICENSE-APACHE)),

at your option. Third-party code included in wasmtk (fdlibm's math kernels) and its notice are
listed in [NOTICE.md](NOTICE.md); every dependency's licence is recorded in
[licences.json](licences.json).
