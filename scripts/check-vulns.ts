// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * scripts/check-vulns.ts — the dependency vulnerability gate (workspace review standard § 10:
 * "the vulnerability check ... run[s] as [a script]"; review-process.md listed it as missing,
 * 2026-11-20).
 *
 * Reads every package `deno.lock` resolves and asks OSV.dev (https://osv.dev, Google's open
 * vulnerability database; it holds the GitHub advisories for npm) about each npm package at its
 * exact version, in one batch request. Only public package names and versions are sent.
 * JSR has no advisory database: JSR packages are listed as NOT COVERED, which is reported and does
 * not fail (the owner's own packages and `@std` are the JSR dependencies, 2026-12-10).
 *
 *   bun scripts/check-vulns.ts              exit 0 clean, 1 a known vulnerability,
 *                                           2 the check could not run (offline, an API error)
 *   bun scripts/check-vulns.ts --self-test
 */
import { readFileSync } from "node:fs";
import process from "node:process";
import { lockPackages } from "./check-licences.ts";

const OSV_BATCH = "https://api.osv.dev/v1/querybatch";
const TIME_LIMIT_MS = 30_000;

export interface NpmPackage {
  name: string;
  version: string;
}

/** Splits the lock's `npm:<name>@<version>` / `jsr:…` entries into what OSV can check and not. */
export function splitPackages(pkgs: string[]): { npm: NpmPackage[]; uncovered: string[] } {
  const npm: NpmPackage[] = [];
  const uncovered: string[] = [];
  for (const p of pkgs) {
    // `npm:@scope/name@1.2.3` or `npm:name@1.2.3`; a peer-dependency suffix (`_peer@x`) is dropped
    const m = /^npm:(@?[^@]+)@([^_]+)/.exec(p);
    if (m) npm.push({ name: m[1], version: m[2] });
    else uncovered.push(p);
  }
  return { npm, uncovered };
}

/** The findings from OSV's batch answer, one line per package with an advisory. Throws on a
 *  malformed answer: a gate that cannot read its answer must not pass. */
export function vulnFindings(pkgs: NpmPackage[], answer: unknown): string[] {
  const results = (answer as { results?: unknown })?.results;
  if (!Array.isArray(results) || results.length !== pkgs.length) {
    throw new Error(
      `OSV answered ${
        Array.isArray(results) ? results.length : "no"
      } results for ${pkgs.length} queries`,
    );
  }
  const out: string[] = [];
  results.forEach((r, i) => {
    const vulns = (r as { vulns?: { id?: string }[] })?.vulns ?? [];
    if (vulns.length) {
      const ids = vulns.map((v) => v.id ?? "<no id>");
      const p = pkgs[i];
      out.push(
        `npm:${p.name}@${p.version}: ${ids.join(", ")} (https://osv.dev/vulnerability/${ids[0]})`,
      );
    }
  });
  return out;
}

async function queryOsv(pkgs: NpmPackage[]): Promise<unknown> {
  const res = await fetch(OSV_BATCH, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      queries: pkgs.map((p) => ({
        package: { name: p.name, ecosystem: "npm" },
        version: p.version,
      })),
    }),
    signal: AbortSignal.timeout(TIME_LIMIT_MS),
  });
  if (!res.ok) throw new Error(`OSV answered HTTP ${res.status}`);
  return await res.json();
}

function selfTest(): boolean {
  const two = [{ name: "a", version: "1.0.0" }, { name: "@s/b", version: "2.0.0" }];
  const throws = (f: () => unknown): boolean => {
    try {
      f();
      return false;
    } catch {
      return true;
    }
  };
  const cases: [string, boolean][] = [
    [
      "npm entries are split from JSR ones, scoped names and peer suffixes read",
      JSON.stringify(
        splitPackages(["jsr:@std/path@1.1.6", "npm:@s/b@2.0.0_x@1.0.0", "npm:a@1.0.0"]),
      ) ===
        JSON.stringify({
          npm: [{ name: "@s/b", version: "2.0.0" }, { name: "a", version: "1.0.0" }],
          uncovered: ["jsr:@std/path@1.1.6"],
        }),
    ],
    ["a clean answer gives no finding", vulnFindings(two, { results: [{}, {}] }).length === 0],
    [
      "an advisory is a finding naming the package and the id",
      /npm:@s\/b@2\.0\.0: GHSA-xxxx/.test(
        vulnFindings(two, { results: [{}, { vulns: [{ id: "GHSA-xxxx" }] }] }).join(),
      ),
    ],
    [
      "an answer with the wrong count throws (never passes)",
      throws(() => vulnFindings(two, { results: [{}] })),
    ],
    ["a malformed answer throws (never passes)", throws(() => vulnFindings(two, { error: "x" }))],
  ];
  for (const [n, ok] of cases) console.log(`${ok ? "  ✓" : "  ✗"} ${n}`);
  return cases.every(([, ok]) => ok);
}

if (import.meta.main) {
  if (process.argv.includes("--self-test")) process.exit(selfTest() ? 0 : 1);
  let lock: unknown;
  try {
    lock = JSON.parse(readFileSync("deno.lock", "utf8"));
  } catch (e) {
    console.error(`check-vulns: cannot read deno.lock: ${(e as Error).message}`);
    process.exit(2);
  }
  const { npm, uncovered } = splitPackages(
    lockPackages(lock as Parameters<typeof lockPackages>[0]),
  );
  let findings: string[] = [];
  if (npm.length) {
    try {
      findings = vulnFindings(npm, await queryOsv(npm));
    } catch (e) {
      console.error(`check-vulns: the check did not run: ${(e as Error).message}`);
      process.exit(2);
    }
  }
  for (const f of findings) console.error(`check-vulns: ${f}`);
  console.log(
    `check-vulns: ${npm.length} npm package(s) checked against OSV, ${findings.length} with an advisory; ` +
      `${uncovered.length} JSR / remote package(s) not covered by any advisory database`,
  );
  process.exit(findings.length ? 1 : 0);
}
