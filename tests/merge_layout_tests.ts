// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * merge_layout_tests.ts — merged and bundled modules keep their own data (2026-10-19).
 *
 *   sw109  `wasmbundle` seated every module's data at the same address (its data-extent regex
 *          missed binaryang 1.12's `(offset (i32.const N))`), so the second library's bytes were
 *          read at the first's address.
 *   sw110  a wasic merge seated the heap INSIDE a merged library's data (it advanced by global
 *          0's initial value, else 260), so the program's pushes overwrote the library's bytes.
 *   ld86   the merge scanners counted `(` / `)` inside data strings ("expected EOF, got )").
 *   ld81   `wasmbundle` made a 1-page bundle of a library whose cursor sat at 131072 (2026-10-22).
 *   ld84   the bundler handled neither `export class` nor `export { name }` (2026-10-22).
 *   ld85   two imports with one basename collided (`duplicate func $util_add`, 2026-10-22).
 *   2026-06-24 follow-up (closed 2026-10-23): `wasmbundle` dropped a module's NON-WASI import
 *          (`mergeWasmWat`'s `importWat`), so a library calling a host function did not bundle.
 *   sw139  `wasmbundle` seated the shared heap at 0 when no module had data, below wasic's
 *          reserved area: two libraries' empty arrays became one (2026-10-26).
 *   sw178–sw181  the regex bundler dropped a start function and non-function exports, moved
 *          every mutable global to 131072, and wrote over an input (round 3, 2026-10-26); fixed
 *          by bundling on binaryang's bundle() (H11).
 *
 * Runs the INSTALLED wasmtk in a temp directory. Usage: deno run -A tests/merge_layout_tests.ts
 */
import { join } from "jsr:@std/path";

const dec = new TextDecoder();
let passed = 0, failed = 0;

async function wasmtk(args: string[], cwd: string): Promise<{ code: number; out: string }> {
  const o = await new Deno.Command("wasmtk", { args, cwd, stdout: "piped", stderr: "piped" }).output();
  return { code: o.code, out: (dec.decode(o.stdout) + dec.decode(o.stderr)).replace(/\r\n/g, "\n") };
}

const ALPHA = "ABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKLMNOPQRSTUVWXYZABCDEFGHIJKL"; // [40] = 'O' (79)
const libWat = (fn: string, text: string) =>
  `(module (memory 1) (func $${fn} (param $i i32) (result i32) local.get $i i32.const 300 i32.add i32.load8_u)\n` +
  `  (export "${fn}" (func $${fn})) (export "memory" (memory 0)) (data (i32.const 300) "${text}"))\n`;
const arrLib = (p: string) =>
  `type i32 = number;\nconst items: i32[] = [];\nexport function ${p}push(n: i32): i32 {\n` +
  `  for (let i: i32 = 0; i < n; i++) {\n    items.push(i);\n  }\n  return items.length;\n}\n`;
const FILES: Record<string, string> = {
  "dlib.wat": libWat("getb", ALPHA),
  "elib.wat": libWat("getc", "zyxwvutsrqponmlkjihgfedcbazyxwvutsrqponmlkjihgfedcbazyxwvutsrqpon"),
  "plib2.wat": `(module (memory 1) (func $get (result i32) i32.const 1024 i32.load8_u offset=1)\n` +
    `  (export "get" (func $get)) (export "memory" (memory 0)) (data (i32.const 1024) "x(y"))\n`,
  "used.ts": `type i32 = number;\nimport { getb } from "./dlib.wasm";\nconst before: i32 = getb(40);\n` +
    `const arr: i32[] = [];\nfor (let i: i32 = 0; i < 200; i++) {\n  arr.push(7);\n}\n` +
    `const after: i32 = getb(40);\nconsole.log(before, after, arr.length);\n`,
  "usep2.ts": `type i32 = number;\nimport { get } from "./plib2.wasm";\nconst g: i32 = get();\nconsole.log(g);\n`,
  // sw112: a dependency's PRIVATE top-level name equal to the entry's
  "dep.ts": `type i32 = number;\nconst scale: i32 = 3;\nexport function helper(n: i32): i32 {\n  return n * scale;\n}\n`,
  "entry2.ts": `type i32 = number;\nimport { helper } from "./dep.ts";\nconst scale: i32 = 100;\nconsole.log(helper(2), scale);\n`,
  // ...and no refusal when the names differ (`scale` private to the dependency only)
  "entry3.ts": `type i32 = number;\nimport { helper } from "./dep.ts";\nconst factor: i32 = 100;\nconsole.log(helper(2), factor);\n`,
  // ld81: a library whose mutable cursor sits at 131072, in the 3 pages it declares
  "stk.wat": `(module (memory 3) (global $sp (mut i32) (i32.const 131072))\n` +
    `  (func $put (param $v i32) (result i32) (i32.store (global.get $sp) (local.get $v)) (i32.load (global.get $sp)))\n` +
    `  (export "memory" (memory 0)) (export "put" (func $put)))\n`,
  // a library that calls a HOST function (a non-WASI import), bundled with an ordinary one
  "hostlib.wat": `(module (import "env" "twice" (func $twice (param i32) (result i32))) (memory 1)\n` +
    `  (func $calc (param $x i32) (result i32) (i32.add (call $twice (local.get $x)) (i32.const 1)))\n` +
    `  (export "calc" (func $calc)) (export "memory" (memory 0)))\n`,
  // ld85: two imports with one basename
  "a/util.ts": `type i32 = number;\nexport function add(a: i32, b: i32): i32 {\n  return a + b;\n}\n`,
  "b/util.ts": `type i32 = number;\nexport function add(a: i32, b: i32): i32 {\n  return a * 10 + b;\n}\n`,
  "twoutil.ts": `type i32 = number;\nimport { add } from "./a/util.ts";\nimport { add as addB } from "./b/util.ts";\n` +
    `const x: i32 = add(2, 3);\nconst y: i32 = addB(2, 3);\nconsole.log(x, y);\n`,
  // ld84: `export class` and an export list (with an alias, and a class in it)
  "shapes.ts": `type i32 = number;\nexport class Box {\n  w: i32;\n  constructor(w: i32) {\n    this.w = w;\n  }\n` +
    `  area(): i32 {\n    return this.w * this.w;\n  }\n}\nclass Pt {\n  x: i32;\n  constructor(x: i32) {\n` +
    `    this.x = x;\n  }\n}\nfunction triple(n: i32): i32 {\n  return n * 3;\n}\nconst LIMIT: i32 = 7;\n` +
    `export { triple, LIMIT as MAX, Pt };\n`,
  "useshapes.ts": `type i32 = number;\nimport { Box, triple, MAX, Pt } from "./shapes.ts";\nconst b: Box = new Box(4);\n` +
    `const a: i32 = b.area();\nconst p: Pt = new Pt(6);\nconst px: i32 = p.x;\nconsole.log(a, triple(5), MAX, px);\n`,
  // sw139: two wasic libraries, no data, each with a module-level array
  "arra.ts": arrLib("a"),
  "arrb.ts": arrLib("b"),
  // sw178 / sw179 / sw180 (round 3, t12–t14): a start function, a global export, a counter
  "startmem.wat": `(module (memory 1) (func $init (i32.store (i32.const 64) (i32.const 42))) (start $init)\n` +
    `  (func (export "get") (result i32) (i32.load (i32.const 64))))\n`,
  "startlib.wat": `(module (global $g (mut i32) (i32.const 0)) (global $ver i32 (i32.const 3))\n` +
    `  (func $init (global.set $g (i32.const 42))) (start $init)\n` +
    `  (func (export "get") (result i32) (global.get $g)) (export "version" (global $ver)))\n`,
  "counter.wat": `(module (global $n (mut i32) (i32.const 0)) (func (export "next") (result i32)\n` +
    `  (global.set $n (i32.add (global.get $n) (i32.const 1))) (global.get $n)))\n`,
  // a library that throws, bundled with another wasic library: ONE exception tag (ld114)
  "thrower.ts": `type i32 = number;\nexport function check(n: i32): i32 {\n  if (n < 0) {\n` +
    `    throw new Error("negative");\n  }\n  return n * 2;\n}\n`,
};

/** One step's output must equal `want` (trimmed) with exit 0. */
async function expectOut(name: string, args: string[], dir: string, want: string): Promise<void> {
  const r = await wasmtk(args, dir);
  const got = r.out.trim().split("\n").filter((l) => !/^\s*(✅|ℹ️|\s*WAT:|\s*WIT:)/.test(l)).pop()?.trim() ?? "";
  if (r.code === 0 && got === want) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}: exit ${r.code}, got "${got}", want "${want}"\n      ${r.out.trim().split("\n").slice(-3).join("\n      ")}`);
  }
}

async function step(args: string[], dir: string): Promise<void> {
  const r = await wasmtk(args, dir);
  if (r.code !== 0) throw new Error(`wasmtk ${args.join(" ")} failed:\n${r.out}`);
}

const dir = await Deno.makeTempDir({ prefix: "wasmtk_layout_" });
try {
  for (const [f, body] of Object.entries(FILES)) {
    if (f.includes("/")) await Deno.mkdir(join(dir, f.slice(0, f.lastIndexOf("/"))), { recursive: true });
    await Deno.writeTextFile(join(dir, f), body);
  }
  for (const w of ["dlib", "elib", "plib2", "stk", "hostlib", "startmem", "startlib", "counter"]) {
    await step(["convert", `${w}.wat`], dir);
  }

  console.log("── merged and bundled modules keep their own data (sw109, sw110, ld86) ──");
  await step(["wasmbundle", "dlib.wasm", "elib.wasm", "-o", "de.wasm"], dir);
  await expectOut("wasmbundle: the first library reads its own data (sw109)", ["mod", "de.wasm", "getb", "0"], dir, "65");
  await expectOut("wasmbundle: the second library reads its own data (sw109)", ["mod", "de.wasm", "getc", "0"], dir, "122");
  await step(["wasic", "used.ts", "-o", "used.wasm"], dir);
  await expectOut("wasic merge: the heap is above the library's data (sw110)", ["run", "used.wasm"], dir, "79 79 200");
  await step(["wasic", "usep2.ts", "-o", "usep2.wasm"], dir);
  await expectOut("wasic merge: a `(` inside a data string (ld86)", ["run", "usep2.wasm"], dir, "40");
  await step(["wasmbundle", "plib2.wasm", "-o", "p2b.wasm"], dir);
  await expectOut("wasmbundle: a `(` inside a data string (ld86)", ["mod", "p2b.wasm", "get"], dir, "40");
  await step(["wasmbundle", "stk.wasm", "-o", "stkb.wasm"], dir);
  await expectOut("wasmbundle: a module's memory and its cursor at 131072 (ld81)", ["mod", "stkb.wasm", "put", "7"], dir, "7");
  // A non-WASI import survives the bundle, before every function, so the index space holds: the
  // host's `twice` is called, and the other library's function is still its own.
  {
    const name = "wasmbundle: a library's host import is kept and called";
    const r = await wasmtk(["wasmbundle", "hostlib.wasm", "dlib.wasm", "-o", "hb.wasm"], dir);
    let got = `exit ${r.code}: ${r.out.trim().split("\n").slice(-2).join(" | ")}`;
    if (r.code === 0) {
      const mod = new WebAssembly.Module(await Deno.readFile(join(dir, "hb.wasm")));
      const imports = WebAssembly.Module.imports(mod).map((i) => `${i.module}.${i.name}`);
      const inst = new WebAssembly.Instance(mod, { env: { twice: (x: number) => x * 2 } });
      const ex = inst.exports as Record<string, (n: number) => number>;
      got = `imports ${imports.join(",")} calc(5)=${ex.calc(5)} getb(40)=${ex.getb(40)}`;
    }
    const want = "imports env.twice calc(5)=11 getb(40)=79";
    if (got === want) {
      passed++;
      console.log(`  ✓ ${name}`);
    } else {
      failed++;
      console.log(`  ✗ ${name}: got "${got}", want "${want}"`);
    }
  }

  // sw139: the shared heap of a bundle starts above wasic's reserved area. It began at 0 when no
  // module had data, so the first allocation overwrote the zero header every empty array points
  // at: after apush(10), bpush(10) returned 18. One instance, so the calls share the heap.
  {
    const name = "wasmbundle: two wasic libraries keep their own arrays (sw139)";
    await step(["modc", "arra.ts"], dir);
    await step(["modc", "arrb.ts"], dir);
    const r = await wasmtk(["wasmbundle", "arra.wasm", "arrb.wasm", "-o", "arrab.wasm"], dir);
    let got = `exit ${r.code}: ${r.out.trim().split("\n").slice(-2).join(" | ")}`;
    if (r.code === 0) {
      const mod = new WebAssembly.Module(await Deno.readFile(join(dir, "arrab.wasm")));
      const ex = new WebAssembly.Instance(mod, {}).exports as Record<string, (n: number) => number>;
      got = `apush(10)=${ex.apush(10)} bpush(10)=${ex.bpush(10)} apush(1)=${ex.apush(1)}`;
    }
    const want = "apush(10)=10 bpush(10)=10 apush(1)=11";
    if (got === want) {
      passed++;
      console.log(`  ✓ ${name}`);
    } else {
      failed++;
      console.log(`  ✗ ${name}: got "${got}", want "${want}"`);
    }
  }

  // 2026-10-26, wasmbundle on binaryang's bundle() (H11): what the regex bundler lost
  console.log("── wasmbundle keeps a module whole (sw178–sw181) ──");
  await step(["wasmbundle", "startmem.wasm", "-o", "smb.wasm"], dir);
  await expectOut("wasmbundle: a start function is kept and runs (sw178)", ["mod", "smb.wasm", "get"], dir, "42");
  await step(["wasmbundle", "startlib.wasm", "-o", "sb.wasm"], dir);
  {
    const name = "wasmbundle: a global export is kept (sw179)";
    const ex = new WebAssembly.Instance(new WebAssembly.Module(await Deno.readFile(join(dir, "sb.wasm"))), {})
      .exports as Record<string, unknown>;
    const got = `version=${(ex.version as WebAssembly.Global | undefined)?.value} get=${(ex.get as () => number)()}`;
    if (got === "version=3 get=42") {
      passed++;
      console.log(`  ✓ ${name}`);
    } else {
      failed++;
      console.log(`  ✗ ${name}: got "${got}", want "version=3 get=42"`);
    }
  }
  await step(["wasmbundle", "counter.wasm", "-o", "cb.wasm"], dir);
  await expectOut(
    "wasmbundle: a counter keeps its initial value (sw180)",
    ["mod", "cb.wasm", "next"],
    dir,
    "1",
  );
  // the wasic merge (`import … from "x.wasm"`), which keeps wasmmerge: the same two (2026-12-15)
  await Deno.writeTextFile(
    join(dir, "usestart.ts"),
    `type i32 = number;\nimport { get } from "./startmem.wasm";\nconst v: i32 = get();\nconsole.log(v);\n`,
  );
  await step(["wasic", "usestart.ts"], dir);
  await expectOut(
    "wasic merge: a start function runs first, in a program (sw178)",
    ["run", "usestart.wasm"],
    dir,
    "42",
  );
  await Deno.writeTextFile(
    join(dir, "libstart.ts"),
    `type i32 = number;\nimport { get } from "./startmem.wasm";\nexport function val(): i32 {\n  return get();\n}\n`,
  );
  await step(["modc", "libstart.ts"], dir);
  await expectOut(
    "wasic merge: … and in a library (sw178)",
    ["mod", "libstart.wasm", "val"],
    dir,
    "42",
  );
  await Deno.writeTextFile(
    join(dir, "usectr.ts"),
    `type i32 = number;\nimport { next } from "./counter.wasm";\nconst a: i32 = next();\nconst b: i32 = next();\nconsole.log(a, b);\n`,
  );
  await step(["wasic", "usectr.ts"], dir);
  await expectOut(
    "wasic merge: a counter keeps its initial value (sw180)",
    ["run", "usectr.wasm"],
    dir,
    "1 2",
  );
  {
    const name = "wasmbundle: -o naming an input is refused, the input untouched (sw181)";
    const before = await Deno.readFile(join(dir, "counter.wasm"));
    const r = await wasmtk(
      ["wasmbundle", "counter.wasm", "startmem.wasm", "-o", "counter.wasm"],
      dir,
    );
    const after = await Deno.readFile(join(dir, "counter.wasm"));
    const same = before.length === after.length && before.every((b, i) => b === after[i]);
    if (r.code === 1 && same && /would be overwritten/.test(r.out)) {
      passed++;
      console.log(`  ✓ ${name}`);
    } else {
      failed++;
      console.log(`  ✗ ${name}: exit ${r.code}, input unchanged ${same}\n      ${r.out.trim().split("\n").slice(-1)}`);
    }
  }
  {
    // ONE exception tag: a library's throw is a WebAssembly.Exception of the bundle's exported
    // __exn_tag, which is what the runner decodes the message from (ld114).
    const name = "wasmbundle: a wasic library's throw carries the bundle's one tag";
    await step(["modc", "thrower.ts"], dir);
    await step(["wasmbundle", "thrower.wasm", "arra.wasm", "-o", "ta.wasm"], dir);
    const ex = new WebAssembly.Instance(new WebAssembly.Module(await Deno.readFile(join(dir, "ta.wasm"))), {})
      .exports as Record<string, unknown>;
    let got = `check(4)=${(ex.check as (n: number) => number)(4)}`;
    try {
      (ex.check as (n: number) => number)(-1);
      got += " no throw";
    } catch (e) {
      got += e instanceof WebAssembly.Exception && e.is(ex.__exn_tag as WebAssembly.Tag) ? " throws __exn_tag" : ` threw ${e}`;
    }
    got += ` apush(3)=${(ex.apush as (n: number) => number)(3)}`;
    const want = "check(4)=8 throws __exn_tag apush(3)=3";
    if (got === want) {
      passed++;
      console.log(`  ✓ ${name}`);
    } else {
      failed++;
      console.log(`  ✗ ${name}: got "${got}", want "${want}"`);
    }
  }

  // sw112: the same top-level value name in two files is refused (it was silently ONE name)
  const r = await wasmtk(["wasic", "entry2.ts", "-o", "entry2.wasm"], dir);
  if (r.code === 1 && /top-level name 'scale' is declared in both/.test(r.out)) {
    passed++;
    console.log("  ✓ bundler: a private top-level name equal to the entry's is refused (sw112)");
  } else {
    failed++;
    console.log(`  ✗ bundler: sw112 not refused: exit ${r.code}\n      ${r.out.trim().split("\n").slice(-2).join("\n      ")}`);
  }
  await step(["wasic", "entry3.ts", "-o", "entry3.wasm"], dir);
  await expectOut("bundler: a private name of its own still compiles (sw112)", ["run", "entry3.wasm"], dir, "6 100");

  // ld85: `a/util.ts` and `b/util.ts` each keep their `add` (both were `util_add`: refused)
  await step(["wasic", "twoutil.ts", "-o", "twoutil.wasm"], dir);
  await expectOut("bundler: two imports with one basename (ld85)", ["run", "twoutil.wasm"], dir, "5 23");
  // ld84: `export class`, and `export { a, b as c, Class }` without `from`
  await step(["wasic", "useshapes.ts", "-o", "useshapes.wasm"], dir);
  await expectOut("bundler: export class and an export list (ld84)", ["run", "useshapes.wasm"], dir, "16 15 7 6");
} finally {
  await Deno.remove(dir, { recursive: true });
}

console.log(`\n  merge layout: ${passed} passed, ${failed} failed`);
if (failed > 0) Deno.exit(1);
