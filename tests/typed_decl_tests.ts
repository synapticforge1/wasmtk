// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * typed_decl_tests.ts — the typed-declaration rule (owner ruling 2026-09-28)
 *
 * Every let/const/var states its type on its FIRST definition; a later assignment needs none. A
 * counting-`for` counter written without a type is an integer by standard, and anything that could
 * make it fractional is an error. This suite asserts the REASON each program is refused (the
 * diagnostic text, and the line it names in the file as written), so a program cannot pass here by
 * failing for some other cause. The accepted forms are checked by compiling AND running them.
 *
 *   refused: untyped number / string / `new` / call result; untyped array or object pattern;
 *            an arrow missing its return type or a parameter type; a counter that starts
 *            fractional, is updated with `/=`, or is assigned a fraction in the loop body
 *            (multi-line AND one-line `for`, which are parallel emitters in wasic). Step F (4.0.0)
 *            retired the typed integer rules (int-division, D3, i32 literal range): accepted now
 *   accepted: reassignment without a type; for-of / counting-for bindings; a typed pattern;
 *            a fully typed arrow or function expression; `Promise<…>`, an object type literal,
 *            a tuple from a call, a union alias from a member, a `T | null` destructured
 *   line:    the line number is the one in the file, even after a block comment
 *
 * Everything runs in a temp dir.
 *
 * Usage:
 *   deno run --allow-read --allow-write --allow-run --allow-env tests/typed_decl_tests.ts
 *
 * @license MIT OR Apache-2.0
 */

import { join } from "jsr:@std/path";

const WASMTK = "wasmtk";

let passed = 0;
let failed = 0;
function ok(desc: string, cond: boolean, detail = ""): void {
  if (cond) {
    passed++;
    console.log(`  ✓ ${desc}`);
  } else {
    failed++;
    console.error(`  ✗ ${desc}${detail ? `\n${detail}` : ""}`);
  }
}

async function run(args: string[], cwd: string): Promise<{ code: number; text: string }> {
  const out = await new Deno.Command(WASMTK, { args, cwd, stdout: "piped", stderr: "piped" })
    .output();
  const dec = new TextDecoder();
  return { code: out.code, text: dec.decode(out.stdout) + dec.decode(out.stderr) };
}

const H = "type i32 = number;\ntype f64 = number;\n";

// [name, source, expected fragment(s)]. The source is ONE fault, so the fragments are its cause and,
// since the D6 report (2026-10-13), where it is: `--> <file>:<line>:<col>` in the file as written
// (the header H is lines 1–2, so the body starts on line 3).
const at = (name: string, line: number, col = 1) =>
  `--> r_${name.replace(/\W+/g, "_")}.ts:${line}:${col}`;
const REFUSED: [string, string, string | string[]][] = [
  [
    "untyped number",
    `let a = 100000;\nconsole.log(a);`,
    ["error[untyped-declaration]: Declaration needs a type: 'let a = 100000;'", at("untyped number", 3)],
  ],
  [
    "untyped string",
    `const s = "hi";\nconsole.log(s);`,
    ["Declaration needs a type: 'const s = \"hi\";'", at("untyped string", 3)],
  ],
  [
    // ld109 (2026-10-23): a comment quoting the failing code came first and took the location
    "located past a comment",
    `// let a = 100000; is refused below\n/* and here: let a = 100000; */\nlet a = 100000;\nconsole.log(a);`,
    ["Declaration needs a type: 'let a = 100000;'", at("located past a comment", 5)],
  ],
  [
    "untyped new",
    `const m = new Map<string, i32>();\nconsole.log(m.size);`,
    ["Declaration needs a type", at("untyped new", 3)],
  ],
  [
    "untyped call result",
    `function f(): i32 { return 1; }\nconst v = f();\nconsole.log(v);`,
    ["Declaration needs a type: 'const v = f();'", at("untyped call result", 4)],
  ],
  [
    "untyped array pattern",
    `const p: [i32, i32] = [1, 2];\nconst [x, y] = p;\nconsole.log(x + y);`,
    "Type the pattern, e.g. 'const [a, b]: [number, number] = …'",
  ],
  [
    "untyped object pattern",
    `interface P { x: i32; y: i32; }\nconst p: P = { x: 1, y: 2 };\nconst { x, y } = p;\nconsole.log(x + y);`,
    "Type the pattern, e.g. 'const { x, y }: Point = …'",
  ],
  [
    "arrow without return type",
    `const k: i32 = 3;\nconst f = (x: i32) => x + k;\nconsole.log(f(1));`,
    ["Declaration needs a type", at("arrow without return type", 4)],
  ],
  [
    "arrow with untyped param",
    `const g = (x): i32 => x;\nconsole.log(g(1));`,
    ["Declaration needs a type", at("arrow with untyped param", 3)],
  ],
  [
    "counter starts fractional",
    `for (let i = 0.5; i < 3; i++) {\n  console.log(i);\n}`,
    "for-loop counter 'i' must stay an integer: it starts as '0.5'",
  ],
  [
    "counter divided",
    `for (let i = 64; i > 1; i /= 2) {\n  console.log(i);\n}`,
    "for-loop counter 'i' must stay an integer: 'i /= …'",
  ],
  [
    "counter given a fraction",
    `for (let i = 0; i < 3; i++) {\n  i += 0.5;\n  console.log(i);\n}`,
    "for-loop counter 'i' must stay an integer: it is assigned '0.5'",
  ],
  [
    "one-line loop, fractional start",
    `for (let i = 0.5; i < 3; i++) console.log(i);`,
    "it starts as '0.5'",
  ],
  ["one-line loop, divided", `for (let i = 64; i > 1; i /= 2) console.log(i);`, "'i /= …'"],
  // Step F (4.0.0, owner 2026-12-15): i32 / u32 / f32 / f64 are read as `number`, so the typed
  // dialect's integer rules (int-division, D3's float-into-i32, an i32 literal out of range) are
  // retired: those programs now compile and print what TypeScript prints (in ACCEPTED below).
  // `>>>` on a bigint is a TypeError in JavaScript (wasMath L4, 2026-10-13).
  ["bigint >>>", `const a: bigint = 7n;\nconst s: bigint = a >>> 1n;\nconsole.log(s);`, "'>>>' on a bigint is a TypeError"],
  [
    "line number counts a block comment",
    `/**\n * four\n * lines\n */\nconst ok: i32 = 1;\nlet n = 5; // the fault\nconsole.log(ok + n);`,
    ["Declaration needs a type: 'let n = 5;'", at("line number counts a block comment", 8)],
  ],
  [
    // the off-by-one D6 fixed: an import the bundler drops must not shift the line
    "line number after a wasMath import",
    `import { i32 } from "${new URL("../src/wasmath.ts", import.meta.url).href}";\nconst ok: i32 = 1;\nlet n = 5;\nconsole.log(ok + n);`,
    ["Declaration needs a type: 'let n = 5;'", at("line number after a wasMath import", 3)],
  ],
  [
    // the full report: the rule, the column inside the line, its notes, and the summary
    "the report: notes and a column inside the line",
    `for (let i = 0; i < 3; i++) {\n  i += 0.5;\n}`,
    [
      "error[float-to-int]: float stored as an integer in 'i += 0.5;' (stored into 'i')",
      at("the report: notes and a column inside the line", 4, 3),
      "= TypeScript: keeps the float as it is",
      "= help: with wasMath: f64.toI32(x) truncates",
      "error[loop-counter]: for-loop counter 'i' must stay an integer",
      "2 errors in r_the_report_notes_and_a_column_inside_the_line.ts; no .wasm was written.",
    ],
  ],
  // sw231 (2026-12-15): a method on an array literal whose elements are not all literals (or in a
  // one-line block) kept the literal and dropped the call; it is refused with the way round
  [
    "a method on an array literal of names",
    `const a: number = 1;\nconst r: number[] = [a, 2].map((n: number): number => n * 10);\nconsole.log(r);`,
    ["A method on an array literal is not supported in this declaration yet: '[a, 2].map(", "Declare the array on a line of its own first"],
  ],
  // sw237: concat of a literal onto a string[] read raw memory
  [
    "concat of a literal onto a string[]",
    `const ss: string[] = ["a"];\nconst u: string[] = ss.concat(["z"]);\nconsole.log(u);`,
    "concat of an array literal onto a string[] is not supported",
  ],
  // sw191 (2026-12-15): a function that returns a value with no return type was void: an invalid
  // module (in a library, `undefined` silently). A nested arrow's `return` does not count.
  [
    "a value returned with no return type",
    `function dbl(a: number) {\n  const f = (x: number): number => {\n    return x;\n  };\n  if (a > 0) {\n    return f(a) * 2;\n  }\n  return 0;\n}\nconsole.log(dbl(4));`,
    "function 'dbl' returns a value but declares no return type",
  ],
];

// [name, source, expected stdout]. Each is compiled and RUN, so acceptance is also correctness.
const ACCEPTED: [string, string, string][] = [
  // sw191: a function with no return type whose only `return` with a value is a nested arrow's
  [
    "a void function holding an arrow that returns",
    `function show(n: number) {\n  const sq = (x: number): number => {\n    return x * x;\n  };\n  console.log(sq(n));\n  return;\n}\nshow(3);`,
    "9",
  ],
  [
    // sw160's accepted forms: a bitwise operand wraps (ToInt32, as in JavaScript); the i32 limits
    // fit; a big literal printed or stored as f64. (A typed-array element store wraps too:
    // 7d_ConsoleArrays; reading a Uint32Array element back is unsigned, sw193.)
    "i32 literals: masks wrap, limits fit, f64 keeps a big one",
    `const big: f64 = 3000000000;
const x: i32 = -5;
const m: i32 = x & 0xFFFFFFFF;
const w: i32 = x ^ 0xFFFFFFFF;
const lo: i32 = -2147483648;
const hi: i32 = 2147483647;
console.log(3000000000, big, m, w, lo, hi);`,
    "3000000000 3000000000 -5 4 -2147483648 2147483647",
  ],
  [
    // the float string index said as a conversion, and out of range undefined (2026-10-15)
    "string index from f64.toI32, out of range undefined",
    `import { f64 } from "${new URL("../src/wasmath.ts", import.meta.url).href}";
const s: string = "hello";
const p: f64 = 1.5;
const far: i32 = 9;
console.log(s[f64.toI32(p)], s[far], s[far] === undefined);`,
    "e undefined true",
  ],
  [
    // A `number` string index (step C, 2026-12-11; was refused 2026-10-15, a hint-only rule):
    // JavaScript's rule, an integral value indexes, 1.5 / NaN give undefined, -0 is 0. In
    // console.log, a declaration, a concat and a comparison.
    "number string index: integral indexes, fractional and NaN undefined",
    `const s: string = "hello";
const p: number = 1;
const q: number = 1.5;
const z: number = -0;
const nan: number = NaN;
const c: string = s[p];
const d: string = "x" + s[q];
const ok: boolean = s[p] === "e";
console.log(s[p], s[q], c, d, ok, s[q] === "e", s[z], s[nan], s[p + 0.5]);`,
    "e undefined e xundefined true false h undefined undefined",
  ],
  [
    "reassignment, loops, typed pattern, typed function values",
    `let total: number = 0;
total = total + 2.5;
const nums: number[] = [1, 2, 3];
for (const v of nums) { total = total + v; }
for (let i = 0; i < 3; i++) { total = total + i; }
const pair: [i32, i32] = [4, 5];
const [a, b]: [i32, i32] = pair;
const add = (x: i32, y: i32): i32 => x + y;
const twice = function (n: number): number { return n * 2; };
total = total + add(1, 2) + twice(1.5);
console.log(total, a + b);`,
    "17.5 9",
  ],
  [
    "Promise<T> on a promise-holding variable",
    `async function c(n: i32): Promise<i32> { return n * 2; }
async function main(): Promise<void> {
  const p: Promise<i32> = c(3);
  const v: i32 = await p;
  console.log(v);
}
main();`,
    "6",
  ],
  [
    "union alias from a member",
    `interface AddOp { type: "add"; value: i32; }
interface MulOp { type: "mul"; value: i32; }
type MathOp = AddOp | MulOp;
interface Ok { ok: true; operation: MathOp; }
function f(res: Ok): i32 {
  const op: MathOp = res.operation;
  if (op.type === "add") return op.value + 1;
  return op.value * 2;
}
const r: Ok = { ok: true, operation: { type: "mul", value: 4 } };
console.log(f(r));`,
    "8",
  ],
  [
    "T | null tuple alias, then a typed pattern",
    `type NT = [i32 | null, f64];
function g(flag: boolean): NT | null { if (!flag) return null; return [7, 0.5]; }
const v: NT | null = g(true);
if (v !== null) {
  const [a, b]: NT = v;
  console.log(a, b);
}`,
    "7 0.5",
  ],
  [
    "division that agrees: f64, bigint, and wasMath's i32.div / f64.div",
    `import { f64, i32 } from "${new URL("../src/wasmath.ts", import.meta.url).href}";
type i64 = bigint;
const x: f64 = 7;
const y: f64 = 2;
const p: i64 = 7n;
const s: i64 = 2n;
const a: i32 = 7;
const b: i32 = -2;
console.log(x / y, p / s, i32.div(a, b), f64.div(a, b));`,
    "3.5 3n -3 -3.5",
  ],
  [
    "D3's accepted forms: an index or position from a number, wasMath's conversions, x | 0",
    `import { f64, i32 } from "${new URL("../src/wasmath.ts", import.meta.url).href}";
const arr: i32[] = [10, 20, 30];
const s: string = "hello";
let total: i32 = 0;
for (let i: number = 0; i < 3; i++) total = total + arr[i];
const pos: number = 1;
const y: f64 = 3.7;
const big: f64 = 1e10;
const a: i32 = f64.toI32(Math.floor(y));
const b: i32 = f64.toI32Sat(big);
const c: i32 = f64.toI32Wrap(big);
const d: i32 = big | 0;
// a STRING index is an integer since 2026-10-15 (the owner): said with wasMath, not converted
const ch: string = s[f64.toI32(pos)];
console.log(total, ch, s.indexOf("l", pos), a, b, c, d);`,
    "60 e 2 3 2147483647 1410065408 1410065408",
  ],
  // Step F: the typed dialect's retired integer rules; each prints what TypeScript prints.
  ["i32 division, declared f64 (sw36)", `const m: i32 = 5;\nconst n: i32 = 3;\nconst r: f64 = m / n;\nconsole.log(r);`, "1.6666666666666667"],
  ["i32 division inside Math (sw37)", `const a: i32 = -7;\nconst b: i32 = 2;\nconst f: f64 = Math.floor(a / b);\nconsole.log(f);`, "-4"],
  ["i32 division in a function", `function q(a: i32, b: i32): i32 { return a / b; }\nconsole.log(q(7, 2));`, "3.5"],
  ["i32 division, the | 0 idiom", `const a: i32 = 7;\nconst b: i32 = 2;\nconst q: i32 = (a / b) | 0;\nconsole.log(q);`, "3"],
  ["i32 /= ", `let a: i32 = 7;\na /= 2;\nconsole.log(a);`, "3.5"],
  ["i32 division in console.log", `const a: i32 = 7;\nconst b: i32 = 2;\nconsole.log(a / b);`, "3.5"],
  ["float into an i32 declaration", `const f: f64 = 3.7;\nconst x: i32 = f;\nconsole.log(x);`, "3.7"],
  ["Math result into an i32", `const y: f64 = 3.7;\nconst q: i32 = Math.floor(y);\nconsole.log(q);`, "3"],
  ["float assigned to an i32", `let n: i32 = 0;\nconst f: f64 = 2.5;\nn = f;\nconsole.log(n);`, "2.5"],
  ["float returned as an i32", `function g(f: f64): i32 { return f; }\nconsole.log(g(2.5));`, "2.5"],
  ["float passed to an i32 parameter", `function h(n: i32): i32 { return n + 1; }\nconst f: f64 = 2.5;\nconsole.log(h(f));`, "3.5"],
  ["float into an i32 field", `interface P { n: i32; }\nconst f: f64 = 2.5;\nconst p: P = { n: 0 };\np.n = f;\nconsole.log(p.n);`, "2.5"],
  ["f as i32", `const f: f64 = 2.5;\nconst x: i32 = f as i32;\nconsole.log(x);`, "2.5"],
  ["float literal into an i32", `const z: i32 = 1.5;\nconsole.log(z);`, "1.5"],
  ["float literal in an i32[]", `const a: i32[] = [1, 2.5];\nconsole.log(a[1]);`, "2.5"],
  ["float literal into an i32 field", `interface Q { n: i32; }\nconst q: Q = { n: 1.5 };\nconsole.log(q.n);`, "1.5"],
  ["float passed to a wasMath i32 function", `import { f64, i32 } from "${new URL("../src/wasmath.ts", import.meta.url).href}";\nconst f: f64 = 2.5;\nconst x: i32 = i32.add(f, 1);\nconsole.log(x);`, "3"],
  ["i32 literal out of range", `const a: i32 = 3000000000;\nconsole.log(a);`, "3000000000"],
  ["i32 hex literal out of range", `const a: i32 = 0xFFFFFFFF;\nconsole.log(a);`, "4294967295"],
  ["i32 literal argument out of range", `function id(x: i32): i32 { return x; }\nconsole.log(id(2147483648));`, "2147483648"],
  ["integer division in a function, | 0", `function avg(t: i32, c: i32): i32 {\n  return (t / c) | 0;\n}\nconsole.log(avg(7, 2));`, "3"],
];

const dir = await Deno.makeTempDir({ prefix: "wasmtk_typed_decl_" });
try {
  console.log("\n  refused, for the stated reason:");
  for (const [name, body, frag] of REFUSED) {
    const file = `r_${name.replace(/\W+/g, "_")}.ts`;
    await Deno.writeTextFile(join(dir, file), (body.startsWith("import") ? "" : H) + body + "\n");
    const r = await run(["wasic", file], dir);
    ok(
      `${name}`,
      r.code !== 0 && [frag].flat().every((f) => r.text.includes(f)),
      `    exit ${r.code}; wanted: ${[frag].flat().join(" + ")}\n${r.text}`,
    );
  }
  console.log("\n  accepted, and correct when run:");
  for (const [name, body, want] of ACCEPTED) {
    const file = `a_${name.replace(/\W+/g, "_")}.ts`;
    // A program importing wasMath takes its types from it, not from the header.
    await Deno.writeTextFile(join(dir, file), (body.startsWith("import") ? "" : H) + body + "\n");
    const c = await run(["wasic", file], dir);
    if (c.code !== 0) {
      ok(name, false, `    compile failed:\n${c.text}`);
      continue;
    }
    const r = await run(["run", file.replace(/\.ts$/, ".wasm")], dir);
    const got = r.text.replace(/\r\n/g, "\n").trim();
    ok(name, r.code === 0 && got === want, `    exit ${r.code}; wanted "${want}", got "${got}"`);
  }
} finally {
  await Deno.remove(dir, { recursive: true });
}

console.log(`\n  typed-declaration rule: ${passed} passed, ${failed} failed`);
if (failed > 0) Deno.exit(1);
