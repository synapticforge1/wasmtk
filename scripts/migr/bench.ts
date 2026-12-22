// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * bench.ts — the number model's benchmark set (work item 8; owner, 2026-12-10: measured on the typed
 * layout BEFORE step B). For every program in `tests/bench/`:
 *   - both layouts: `typed` (as written, with the i32 / f64 / i64 hints) and `number` (the plain
 *     rewrite of corpus_matrix.ts's `toPlainNumbers`), each compiled with the repo's `main.ts wasic`
 *     in a temp folder (the repo is never written); with `--n5` (step D, 2026-12-11) a third, `n5`:
 *     the source as written compiled with the number model's internal switch
 *     (`WASMTK_NUMBER_MODEL=1`, the aliases read as `number`), which is also passed to `number`;
 *   - the module's size, and its output checked against Deno running the TypeScript;
 *   - run time: the median of `--runs` (default 5) runs of the module through
 *     scripts/migr/wasi_host.ts on each runtime, and of the TypeScript itself, one after another
 *     (no parallel jobs: timings need a quiet machine). Each figure is wall time of a whole process,
 *     so the median start-up of an empty module (`floor`) is measured too and reported beside it.
 *
 *   bun scripts/migr/bench.ts --out <file.json> [--runs 5] [--filter <regex>] [--runtimes deno,bun]
 *   bun scripts/migr/bench.ts --summary <file.json> [<other.json>]    (print one, or compare two)
 */
import { spawn } from "node:child_process";
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import process from "node:process";
import { toPlainNumbers } from "./corpus_matrix.ts";

const REPO = resolve(import.meta.dir, "..", "..");
const BENCH = join(REPO, "tests", "bench");
const HOST = join(REPO, "scripts", "migr", "wasi_host.ts");
const arg = (k: string, d?: string) => {
  const i = process.argv.indexOf(`--${k}`);
  return i >= 0 ? process.argv[i + 1] : d;
};

type Run = { code: number; out: string; ms: number };
type Layout = {
  compiled: boolean;
  err?: string;
  size: number;
  same: boolean;
  wasm: Record<string, number>;
};
type Rec = {
  file: string;
  ref: string;
  ts: Record<string, number>;
  typed: Layout;
  number: Layout;
  n5?: Layout;
};
const N5 = process.argv.includes("--n5");

const RUNTIMES: Record<string, (f: string) => [string, string[]]> = {
  deno: (f) => ["deno", ["run", "-A", f]],
  bun: (f) => ["bun", [f]],
};

function run(
  cmd: string,
  args: string[],
  cwd: string,
  limitMs = 300_000,
  env?: Record<string, string>,
): Promise<Run> {
  return new Promise((done) => {
    const t0 = performance.now();
    const p = spawn(cmd, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: env ? { ...process.env, ...env } : process.env,
    });
    let out = "";
    p.stdout.on("data", (b) => (out += b));
    p.stderr.on("data", () => {});
    const timer = setTimeout(() => p.kill(), limitMs);
    p.on("close", (code) => {
      clearTimeout(timer);
      done({ code: code ?? -1, out: out.replace(/\r\n/g, "\n"), ms: performance.now() - t0 });
    });
    p.on("error", () => done({ code: -2, out: "", ms: 0 }));
  });
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return Math.round(s[Math.floor(s.length / 2)]!);
};

async function timed(
  cmd: string,
  args: string[],
  cwd: string,
  runs: number,
): Promise<{ ms: number; out: string }> {
  const ms: number[] = [];
  let out = "";
  for (let i = 0; i < runs; i++) {
    const r = await run(cmd, args, cwd);
    if (r.code !== 0) return { ms: -1, out: r.out };
    ms.push(r.ms);
    out = r.out;
  }
  return { ms: median(ms), out };
}

async function compile(
  dir: string,
  name: string,
  switchOn = false,
): Promise<{ ok: boolean; err?: string; wasm: string }> {
  const wasm = name.replace(/\.ts$/, ".wasm");
  const r = await run(
    "deno",
    [
      "run",
      "-A",
      "--config",
      join(REPO, "deno.json"),
      join(REPO, "main.ts"),
      "wasic",
      name,
      "-o",
      wasm,
    ],
    dir,
    300_000,
    switchOn ? { WASMTK_NUMBER_MODEL: "1" } : undefined,
  );
  const ok = r.code === 0 && existsSync(join(dir, wasm));
  return ok
    ? { ok, wasm }
    : { ok, wasm, err: r.out.split("\n").find((l) => /error|❌/.test(l))?.trim().slice(0, 160) };
}

async function measure(): Promise<void> {
  const runs = Number(arg("runs", "5"));
  const filter = arg("filter") ? new RegExp(arg("filter")!) : null;
  const rts = (arg("runtimes", "deno,bun")!).split(",").filter((r) => RUNTIMES[r]);
  const outPath = resolve(arg("out", "bench.json")!);
  const files = readdirSync(BENCH).filter((n) => n.endsWith(".ts") && (!filter || filter.test(n)))
    .sort();
  const work = mkdtempSync(join(tmpdir(), "wtkbench_"));
  const recs: Rec[] = [];
  try {
    // the start-up floor: an empty program's module, timed the same way
    writeFileSync(join(work, "empty.ts"), "console.log(0);\n");
    const e = await compile(work, "empty.ts");
    const floor: Record<string, number> = {};
    for (const rt of rts) {
      const [c, a] = RUNTIMES[rt]!(HOST);
      floor[rt] = e.ok ? (await timed(c, [...a, e.wasm], work, runs)).ms : -1;
    }
    for (const name of files) {
      const src = readFileSync(join(BENCH, name), "utf8");
      const rec: Rec = { file: name, ref: "", ts: {}, typed: undefined!, number: undefined! };
      for (const rt of rts) {
        const [c, a] = RUNTIMES[rt]!(join(BENCH, name));
        const t = await timed(c, a, work, runs);
        rec.ts[rt] = t.ms;
        if (rt === "deno") rec.ref = t.out;
      }
      for (
        const layout
          of (N5 ? ["typed", "number", "n5"] : ["typed", "number"]) as ("typed" | "number" | "n5")[]
      ) {
        const dir = mkdtempSync(join(work, `${layout}_`));
        writeFileSync(join(dir, name), layout === "number" ? toPlainNumbers(src) : src);
        const c = await compile(dir, name, N5 && layout !== "typed");
        const l: Layout = { compiled: c.ok, size: 0, same: false, wasm: {} };
        if (!c.ok) l.err = c.err;
        else {
          l.size = statSync(join(dir, c.wasm)).size;
          for (const rt of rts) {
            const [cmd, a] = RUNTIMES[rt]!(HOST);
            const t = await timed(cmd, [...a, c.wasm], dir, runs);
            l.wasm[rt] = t.ms;
            if (rt === "deno") l.same = t.out === rec.ref;
          }
        }
        rec[layout] = l;
      }
      recs.push(rec);
      console.log(`  ${name}`);
    }
    const versions: Record<string, string> = {};
    for (const rt of rts) {
      versions[rt] = (await run(rt, ["--version"], work)).out.split("\n")[0]!.trim();
    }
    const head = (await run("git", ["rev-parse", "--short", "HEAD"], REPO)).out.trim();
    const dirty =
      (await run("git", ["status", "--porcelain", "--", "src", "main.ts"], REPO)).out.trim() !== "";
    writeFileSync(
      outPath,
      JSON.stringify(
        { date: new Date().toISOString(), head, dirty, n5: N5, runs, versions, floor, recs },
        null,
        1,
      ),
    );
    summary(outPath);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

function summary(a: string, b?: string): void {
  const A = JSON.parse(readFileSync(a, "utf8"));
  const B = b ? JSON.parse(readFileSync(b, "utf8")) : null;
  const rts = Object.keys(A.floor);
  console.log(
    `${a}: ${A.date} at ${A.head}${A.dirty ? " + uncommitted src" : ""}, median of ${A.runs}`,
  );
  console.log(`  ${JSON.stringify(A.versions)}; start-up floor (ms) ${JSON.stringify(A.floor)}`);
  const cell = (l: Layout | undefined, rt: string) =>
    !l ? "—" : !l.compiled ? `refused` : `${l.wasm[rt]}${l.same ? "" : " WRONG"}`;
  const size = (l: Layout | undefined) => !l ? "—" : String(l.size);
  const row = (label: string, r: Rec, rt: string) =>
    `  ${label.padEnd(22)} ${String(r.ts[rt]).padStart(6)} | ${cell(r.typed, rt).padStart(10)} | ` +
    `${cell(r.number, rt).padStart(11)} | ${cell(r.n5, rt).padStart(8)} | ${
      size(r.typed).padStart(10)
    } | ` +
    `${size(r.number).padStart(11)} | ${size(r.n5).padStart(7)}`;
  for (const rt of rts) {
    console.log(
      `\n  ${rt} (ms; size in bytes)  ts | typed wasm | number wasm |  n5 wasm | typed size | number size | n5 size`,
    );
    for (const r of A.recs as Rec[]) {
      console.log(row(r.file, r, rt));
      const o = B?.recs.find((x: Rec) => x.file === r.file);
      if (o) console.log(row("  (other)", o, rt));
    }
  }
}

if (import.meta.main) {
  if (arg("summary")) {
    summary(resolve(arg("summary")!), process.argv[process.argv.indexOf("--summary") + 2]);
  } else await measure();
}
