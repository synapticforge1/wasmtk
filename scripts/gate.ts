// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// gate.ts — the full gate (cmem/workflow.md § "The full gate"), one run at a time, timed.
// Run from the repository root, AFTER `deno task install`:
//   bun scripts/gate.ts [--logs <dir>] [--only <regex>] [--update-times]
// Each run's start is stamped; a run still going past its "suspect after" time (from
// tests/run_times.json: max(2 x usual, usual + 120 s)) prints a warning every minute, so a hang is
// seen while it happens. The end prints every run's time against its usual one. --update-times
// writes the measured times back (only after a fully green gate). Exit 1 if any run failed.
// The child's stdin is closed (a gate runner that leaves it open hangs on a prompt). No dependencies.
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const opt = (name: string) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const logDir = opt("--logs") ?? mkdtempSync(join(tmpdir(), "wasmtk_gate_"));
const only = opt("--only") ? new RegExp(opt("--only")!) : null;
const updateTimes = args.includes("--update-times");
mkdirSync(logDir, { recursive: true });

const TIMES = "tests/run_times.json";
const times = JSON.parse(readFileSync(TIMES, "utf8")) as {
  measured: string;
  runs: Record<string, number>;
};
const PERMS = ["--allow-read", "--allow-write", "--allow-run", "--allow-env", "--allow-net"];

type Run = { name: string; cmd: string; args: string[] };
const runs: Run[] = [
  {
    name: "wasi_tests.ts",
    cmd: "deno",
    args: ["run", ...PERMS, "tests/wasi_tests.ts", "tests/wasi/wasm_wasi"],
  },
];
for (
  const f of readdirSync("tests").filter((f) => f.endsWith("_tests.ts") && f !== "wasi_tests.ts")
    .sort()
) {
  // A Deno.test file run with `deno run` runs nothing and exits 0 (workflow.md, 2b).
  const isTest = readFileSync(join("tests", f), "utf8").includes("Deno.test(");
  runs.push({
    name: f,
    cmd: "deno",
    args: isTest ? ["test", "--no-check", ...PERMS, `tests/${f}`] : ["run", ...PERMS, `tests/${f}`],
  });
}
// The host gate (workflow.md, 2d): the installed CLI's own permissions, not -A.
runs.push({ name: "check-host", cmd: "bun", args: ["scripts/check-host.ts"] });
runs.push({
  name: "check-host --self-test",
  cmd: "bun",
  args: ["scripts/check-host.ts", "--self-test"],
});
runs.push({ name: "wasmtk --self-check", cmd: "wasmtk", args: ["--self-check"] });
// Every committed source file carries its attribution header (letter H49).
runs.push({ name: "check-headers", cmd: "bun", args: ["scripts/check-headers.ts"] });
runs.push({
  name: "check-headers --self-test",
  cmd: "bun",
  args: ["scripts/check-headers.ts", "--self-test"],
});

// The committed API snapshot matches the code (Rule 5). Nothing here looked until 2026-12-22, and it
// had been stale since the number model's steps: every `bump` would have been refused.
runs.push({ name: "api-surface --check", cmd: "bun", args: ["scripts/api-surface.ts", "--check"] });

const stamp = () => new Date().toTimeString().slice(0, 8);
const fmt = (s: number) => (s >= 120 ? `${(s / 60).toFixed(1)} min` : `${s.toFixed(0)} s`);
const suspectAfter = (usual: number) => Math.max(2 * usual, usual + 120);

function runOne(r: Run): Promise<{ code: number | null; secs: number; tail: string }> {
  const usual = times.runs[r.name];
  console.log(
    `[${stamp()}] start ${r.name}` +
      (usual === undefined
        ? " (no usual time yet)"
        : ` (usual ${fmt(usual)}, suspect after ${fmt(suspectAfter(usual))})`),
  );
  const t0 = Date.now();
  return new Promise((resolve) => {
    const child = spawn(r.cmd, r.args, {
      stdio: ["ignore", "pipe", "pipe"],
      shell: process.platform === "win32",
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    const ticker = setInterval(() => {
      const secs = (Date.now() - t0) / 1000;
      if (usual !== undefined && secs > suspectAfter(usual)) {
        console.log(
          `[${stamp()}] ⚠ ${r.name} has run ${fmt(secs)}, usual ${
            fmt(usual)
          }: check whether it is hung`,
        );
      }
    }, 60_000);
    child.on("close", (code) => {
      clearInterval(ticker);
      const secs = (Date.now() - t0) / 1000;
      writeFileSync(join(logDir, `${r.name.replace(/[^\w.-]+/g, "_")}.log`), out);
      const tail =
        out.replace(new RegExp(String.fromCharCode(27) + "\\[[0-9;]*m", "g"), "").trim().split("\n")
          .filter((l) => l.trim()).slice(-1)[0] ?? "";
      resolve({ code, secs, tail: tail.trim().slice(0, 140) });
    });
  });
}

const results: { name: string; ok: boolean; secs: number }[] = [];
for (const r of runs) {
  if (only && !only.test(r.name)) continue;
  const { code, secs, tail } = await runOne(r);
  results.push({ name: r.name, ok: code === 0, secs });
  console.log(
    `[${stamp()}] ${code === 0 ? "PASS" : `FAIL (exit ${code})`} ${r.name} in ${
      fmt(secs)
    } :: ${tail}`,
  );
}

console.log(`\n  run                                   result   time      usual     ratio`);
for (const x of results) {
  const usual = times.runs[x.name];
  const ratio = usual ? x.secs / Math.max(usual, 1) : NaN;
  const flag = usual === undefined ? "  (new)" : x.secs > suspectAfter(usual) ? "  ⚠ slow" : "";
  console.log(
    `  ${x.name.padEnd(37)} ${(x.ok ? "pass" : "FAIL").padEnd(8)} ${fmt(x.secs).padEnd(9)} ${
      (usual === undefined ? "-" : fmt(usual)).padEnd(9)
    } ${Number.isNaN(ratio) ? "-" : ratio.toFixed(2)}${flag}`,
  );
}
const failed = results.filter((x) => !x.ok);
console.log(`\n  logs: ${logDir}`);
console.log(
  failed.length
    ? `  ❌ ${failed.length} failed: ${failed.map((x) => x.name).join(", ")}`
    : "  ✅ every run passed",
);

if (updateTimes) {
  if (failed.length || only) {
    console.log("  times NOT updated: only a full, green gate re-records them");
  } else {
    for (const x of results) times.runs[x.name] = Math.max(1, Math.round(x.secs));
    times.measured = new Date().toISOString().slice(0, 10);
    writeFileSync(TIMES, JSON.stringify(times, null, 2) + "\n");
    console.log(`  times written to ${TIMES}`);
  }
}
process.exit(failed.length ? 1 : 0);
