// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * scripts/migr/pncheck.ts — the number model's step B check (2026-11-20): every corpus program
 * rewritten to plain numbers (`plain_numbers.ts`, corpus_matrix.ts's rewrite), compiled by THIS
 * repo's compiler, run, and compared with Deno running the same TypeScript.
 *
 *   deno run -A scripts/migr/pncheck.ts [--n5] [regex] [work-dir]
 *
 * `--n5` (step C, 2026-12-11): the corpus AS WRITTEN, hints and wasMath calls kept, compiled with
 * the number model's internal switch on (`WASMTK_NUMBER_MODEL=1`: the aliases read as `number`,
 * src/number_model.ts); no program is skipped for calling wasMath. Since step F (2026-12-15) the
 * switch is on by default, so both modes compile with it on; `--n5` still differs in what it
 * compiles (the corpus as written, not rewritten to plain numbers).
 *
 * `regex` filters the corpus file names; `work-dir` (optional) keeps the copies between runs, else a
 * fresh temp folder. Programs that are pipelines or CALL wasMath are skipped, as corpus_matrix does.
 * Prints one `✗` line per program that does not match, then the totals.
 */
import { toPlainNumbers } from "./plain_numbers.ts";

const REPO = new URL("../..", import.meta.url).pathname.replace(/^\/(\w:)/, "$1").replace(
  /\/$/,
  "",
);
const N5 = Deno.args.includes("--n5");
const ARGS = Deno.args.filter((a) => a !== "--n5");
const HERE = ARGS[1] ?? Deno.makeTempDirSync({ prefix: "wasmtk_pncheck_" });
const DIR = `${HERE}/pn/tests/wasi/wasm_wasi`;
const SRC = `${REPO}/tests/wasi/wasm_wasi`;
Deno.mkdirSync(DIR, { recursive: true });
// the programs import `../../../src/…`: a copy of src beside them keeps the repo's layout
const COPY_SRC = `${HERE}/pn/src`;
try {
  Deno.statSync(COPY_SRC);
} catch {
  // every folder too: under --n5 the programs import wasMath, which imports `src/wasm/…`
  const copyDir = (from: string, to: string): void => {
    Deno.mkdirSync(to, { recursive: true });
    for (const e of Deno.readDirSync(from)) {
      if (e.isFile) Deno.copyFileSync(`${from}/${e.name}`, `${to}/${e.name}`);
      else if (e.isDirectory) copyDir(`${from}/${e.name}`, `${to}/${e.name}`);
    }
  };
  copyDir(`${REPO}/src`, COPY_SRC);
}
const re = new RegExp(ARGS[0] ?? ".");
const run = async (cmd: string, args: string[], cwd: string, env?: Record<string, string>) => {
  const o = await new Deno.Command(cmd, { args, cwd, env, stdout: "piped", stderr: "piped" })
    .output();
  const d = new TextDecoder();
  return { code: o.code, out: d.decode(o.stdout), err: d.decode(o.stderr) };
};
const CALLS_WASMATH = /\b(i32|u32|f32|f64|i64|u64)\.\w+\s*\(/;
const files = [...Deno.readDirSync(SRC)].map((e) => e.name)
  .filter((n) => n.endsWith(".ts") && re.test(n)).sort();
let ok = 0;
const bad: string[] = [];
// A progress line every 50 programs, so a log is never silent for minutes (cmem/run-times.md).
const t0 = Date.now();
let seen = 0;
for (const f of files) {
  const src = Deno.readTextFileSync(`${SRC}/${f}`);
  if (/@test-pipeline/.test(src) || (!N5 && CALLS_WASMATH.test(src))) continue;
  if (++seen % 50 === 0) {
    console.log(
      `… ${seen} programs, ${((Date.now() - t0) / 1000).toFixed(0)} s (${ok} match so far)`,
    );
  }
  Deno.writeTextFileSync(`${DIR}/${f}`, N5 ? src : toPlainNumbers(src));
  // an imported `./x.wasm` (and its `.wit`), or a `./dir/x.ts` module, beside the program, as in
  // the corpus (11c imports `./module/LoggerProvider.ts`)
  for (const m of src.matchAll(/from\s+["']\.\/([\w./-]+\.(?:wasm|ts))["']/g)) {
    const deps = m[1]!.endsWith(".wasm") ? [m[1]!, m[1]!.replace(/\.wasm$/, ".wit")] : [m[1]!];
    for (const dep of deps) {
      try {
        const to = `${DIR}/${dep}`;
        Deno.mkdirSync(to.slice(0, to.lastIndexOf("/")), { recursive: true });
        if (!dep.endsWith(".ts")) Deno.copyFileSync(`${SRC}/${dep}`, to);
        else {
          const text = Deno.readTextFileSync(`${SRC}/${dep}`);
          Deno.writeTextFileSync(to, N5 ? text : toPlainNumbers(text));
        }
      } catch { /* a .wit is optional */ }
    }
  }
  const wasm = f.replace(/\.ts$/, ".wasm");
  const ref = await run("deno", ["run", "-A", f], DIR);
  const c = await run(
    "deno",
    ["run", "-A", `${REPO}/main.ts`, "wasic", f, "-o", wasm],
    DIR,
    N5 ? { WASMTK_NUMBER_MODEL: "1" } : undefined,
  );
  if (c.code !== 0) {
    const why = (c.err + c.out).split("\n").find((l) => /error|❌/.test(l))?.slice(0, 150);
    bad.push(`${f}: COMPILE ${why}`);
    continue;
  }
  const w = await run("deno", ["run", "-A", `${REPO}/main.ts`, "run", wasm], DIR);
  if (w.code === ref.code && w.out === ref.out) {
    ok++;
    continue;
  }
  const rl = ref.out.split("\n"), wl = w.out.split("\n");
  const i = rl.findIndex((l, k) => l !== wl[k]);
  const got = (wl[i] ?? w.err.split("\n")[0])?.slice(0, 80);
  bad.push(
    `${f}: OUTPUT line ${i + 1}: deno=${JSON.stringify(rl[i]?.slice(0, 60))} wasm=${
      JSON.stringify(got)
    }`,
  );
}
for (const b of bad) console.log("✗ " + b);
console.log(
  `${N5 ? "number model (N5)" : "plain numbers"}: ${ok} match, ${bad.length} not, of ${
    ok + bad.length
  }`,
);
