/**
 * scripts/migr/pncheck.ts — the number model's step B check (2026-11-20): every corpus program
 * rewritten to plain numbers (`plain_numbers.ts`, corpus_matrix.ts's rewrite), compiled by THIS
 * repo's compiler, run, and compared with Deno running the same TypeScript.
 *
 *   deno run -A scripts/migr/pncheck.ts [regex] [work-dir]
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
const HERE = Deno.args[1] ?? Deno.makeTempDirSync({ prefix: "wasmtk_pncheck_" });
const DIR = `${HERE}/pn/tests/wasi/wasm_wasi`;
const SRC = `${REPO}/tests/wasi/wasm_wasi`;
Deno.mkdirSync(DIR, { recursive: true });
// the programs import `../../../src/…`: a copy of src beside them keeps the repo's layout
const COPY_SRC = `${HERE}/pn/src`;
try {
  Deno.statSync(COPY_SRC);
} catch {
  Deno.mkdirSync(COPY_SRC, { recursive: true });
  for (const e of Deno.readDirSync(`${REPO}/src`)) {
    if (e.isFile) Deno.copyFileSync(`${REPO}/src/${e.name}`, `${COPY_SRC}/${e.name}`);
  }
}
const re = new RegExp(Deno.args[0] ?? ".");
const run = async (cmd: string, args: string[], cwd: string) => {
  const o = await new Deno.Command(cmd, { args, cwd, stdout: "piped", stderr: "piped" }).output();
  const d = new TextDecoder();
  return { code: o.code, out: d.decode(o.stdout), err: d.decode(o.stderr) };
};
const CALLS_WASMATH = /\b(i32|u32|f32|f64|i64|u64)\.\w+\s*\(/;
const files = [...Deno.readDirSync(SRC)].map((e) => e.name)
  .filter((n) => n.endsWith(".ts") && re.test(n)).sort();
let ok = 0;
const bad: string[] = [];
for (const f of files) {
  const src = Deno.readTextFileSync(`${SRC}/${f}`);
  if (/@test-pipeline/.test(src) || CALLS_WASMATH.test(src)) continue;
  Deno.writeTextFileSync(`${DIR}/${f}`, toPlainNumbers(src));
  const wasm = f.replace(/\.ts$/, ".wasm");
  const ref = await run("deno", ["run", "-A", f], DIR);
  const c = await run("deno", ["run", "-A", `${REPO}/main.ts`, "wasic", f, "-o", wasm], DIR);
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
console.log(`plain numbers: ${ok} match, ${bad.length} not, of ${ok + bad.length}`);
