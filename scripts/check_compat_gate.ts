// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * check_compat_gate.ts — proves the compatibility gate (H6.3: `scripts/api-surface.ts` +
 * `scripts/bump.ts`) FAILS on purpose, as `../workspace/cmem/layout-and-packaging.md` requires ("invert it
 * before trusting it"). Re-run it whenever either script changes, and before a bump.
 *
 * Everything happens in THROWAWAY clones of the CURRENT BRANCH's last commit (uncommitted edits
 * are not included): the real repo's version, files and tags are never touched, and the test tags
 * exist only in the clones. Each section has its own clone, so the sections run side by side.
 *
 *   P  the precondition: the commit's api-surface.json matches its code. A stale one makes every
 *      `bump` refuse for that reason alone (10 cases failed so on 2026-12-22), so nothing else runs
 *   A  against the real last release tag: every kind below its floor is refused, nothing written;
 *      the floor's own kind is written
 *   B  Rule 5: a surface change without its re-baseline commit is refused before any floor
 *   C  no change → patch; an export removed → patch refused, major floor, the symbol named; an
 *      export added → minor floor
 *   D  reviewed changes: a review lowers its member's floor; an edited signature voids it; a
 *      review cannot excuse a removal
 *   E  the CLI surface: a flag removed → major; a dispatcher command added → minor
 *   F  Rule 4: a removal without a deprecation release is refused at any kind; after a release
 *      that deprecated it, allowed; CI's `--verify-tag` passes a major tag and refuses a minor one
 *
 * Only A looks at the real last release, and it reads the floor instead of expecting one: cases that
 * named a level went stale at each release (2026-10-09, 2026-11-10). C to F tag their own clone's
 * commit, a KNOWN surface, and make the change they judge.
 *
 * Usage (from the repo root):  bun scripts/check_compat_gate.ts
 */
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

type Out = { code: number; out: string };
const run = (cmd: string, args: string[], cwd: string): Promise<Out> =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { cwd, stdio: ["ignore", "pipe", "pipe"] });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    child.on("error", (e) => resolve({ code: 1, out: out + String(e) }));
    child.on("close", (code) => resolve({ code: code ?? 1, out }));
  });

const KINDS = ["patch", "minor", "major"] as const;
type Kind = typeof KINDS[number];

function bumpOf(v: string, k: Kind): string {
  const [a, b, c] = v.split(".").map(Number) as [number, number, number];
  return k === "patch" ? `${a}.${b}.${c + 1}` : k === "minor" ? `${a}.${b + 1}.0` : `${a + 1}.0.0`;
}

/** `text` with `from` replaced by `to`; an edit that changes nothing is an error, never a pass. */
function edit(text: string, from: string, to: string): string {
  const out = text.replace(from, () => to);
  if (out === text) throw new Error(`test edit did nothing: not found: ${from}`);
  return out;
}

const repo = process.cwd();
const work = await mkdtemp(join(tmpdir(), "wasmtk_gate_"));
let bad = 0;

/** One throwaway clone, and the scripts under test run in it on this runtime (Bun). */
class Clone {
  readonly lines: string[] = [];
  constructor(readonly dir: string, readonly v0: string) {}
  git = (...args: string[]) => run("git", args, this.dir);
  bump = (kind: Kind) => run(process.execPath, ["scripts/bump.ts", kind], this.dir);
  surface = (...args: string[]) =>
    run(process.execPath, ["scripts/api-surface.ts", ...args], this.dir);
  read = async (file: string) =>
    (await readFile(join(this.dir, file), "utf8")).replace(/\r\n/g, "\n");
  write = (file: string, text: string) => writeFile(join(this.dir, file), text);
  version = async () => JSON.parse(await this.read("deno.json")).version as string;
  reset = () => this.git("checkout", "--", ".");
  /** A git command that must succeed: a tag or commit that was not made proves nothing. */
  must = async (...args: string[]) => {
    const r = await this.git(...args);
    if (r.code !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.out}`);
  };
  /** A commit in the clone only, under the noreply identity; the clone is deleted. */
  commit = (msg: string) =>
    this.must(
      "-c",
      "user.email=81428316+jrmarcum@users.noreply.github.com",
      "-c",
      "user.name=gate",
      "commit",
      "--quiet",
      "-am",
      msg,
    );
  check(name: string, ok: boolean, detail: string): void {
    if (!ok) bad++;
    // the head and the END of the output: a refusal's reason is usually its last line
    const shown = detail.length > 900
      ? `${detail.slice(0, 300)}\n…\n${detail.slice(-600)}`
      : detail;
    this.lines.push(
      `${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : `\n     ${shown.replace(/\n/g, "\n     ")}`}`,
    );
  }
}

const WAST = "src/wast.ts";
const IS_LIST = "export const isList =";
const unexport = (src: string) => edit(src, IS_LIST, "const isList =");
const SIG_END = "  opts: WastOptions = {},\n): Promise<WastResult> {";
/** `runWast` with one more optional parameter: its signature text CHANGES (major, unreviewed). */
const changeSig = (src: string, param: string) =>
  edit(
    src,
    `  path: string,\n${SIG_END}`,
    `  path: string,\n  opts: WastOptions = {},\n  ${param}?: number,\n): Promise<WastResult> {`,
  );

const sections: Record<string, (c: Clone) => Promise<void>> = {
  async A(c) {
    const f = await c.surface("--floor");
    const floor = f.out.match(/surface floor since \S+ .*: (PATCH|MINOR|MAJOR)$/m)?.[1]
      ?.toLowerCase() as Kind | undefined;
    c.check("A0 the floor since the real last release is reported", floor !== undefined, f.out);
    if (!floor) return;
    for (const k of KINDS.slice(0, KINDS.indexOf(floor))) {
      const r = await c.bump(k);
      c.check(
        `A1 ${k} below the real ${floor.toUpperCase()} floor is refused, nothing written`,
        r.code !== 0 && await c.version() === c.v0 &&
          r.out.includes(`below the surface floor (${floor})`),
        r.out,
      );
    }
    const r = await c.bump(floor);
    c.check(
      `A2 ${floor} at the real floor is allowed and written`,
      r.code === 0 && await c.version() === bumpOf(c.v0, floor),
      r.out,
    );
  },

  async B(c) {
    await c.write(WAST, unexport(await c.read(WAST)));
    let r = await c.bump("major");
    c.check(
      "B1 stale api-surface.json refused (even for major), nothing written",
      r.code !== 0 && await c.version() === c.v0 && /does not match the code/.test(r.out) &&
        /isList REMOVED/.test(r.out),
      r.out,
    );
    r = await c.surface("--check");
    c.check("B2 --check fails on the stale snapshot", r.code !== 0, r.out);
  },

  async C(c) {
    const src = await c.read(WAST);
    await c.must("tag", "v99.0.0");
    let r = await c.surface("--floor");
    c.check(
      "C1 no change since the tag: floor PATCH",
      /floor since v99\.0\.0.*PATCH/.test(r.out) && /no surface change/.test(r.out),
      r.out,
    );
    r = await c.bump("patch");
    c.check(
      "C2 patch at a PATCH floor is allowed",
      r.code === 0 && await c.version() === bumpOf(c.v0, "patch"),
      r.out,
    );
    await c.reset();
    // Remove an export, re-baseline (as Rule 5 demands), then try a patch.
    await c.write(WAST, unexport(src));
    await c.surface("--record");
    r = await c.bump("patch");
    c.check(
      "C3 export REMOVED: patch refused, floor MAJOR, the symbol named",
      r.code !== 0 && /floor.*MAJOR/.test(r.out) && /\.\/wast isList REMOVED/.test(r.out),
      r.out,
    );
    await c.reset();
    await c.write(
      WAST,
      src + "\n/** Probe export for the gate test. */\nexport const gateProbe = 1;\n",
    );
    await c.surface("--record");
    r = await c.bump("patch");
    c.check(
      "C4 export ADDED: patch refused, floor MINOR",
      r.code !== 0 && /floor.*MINOR/.test(r.out) && /gateProbe added/.test(r.out),
      r.out,
    );
    r = await c.bump("minor");
    c.check(
      "C5 export ADDED: minor allowed",
      r.code === 0 && await c.version() === bumpOf(c.v0, "minor"),
      r.out,
    );
  },

  async D(c) {
    const src = await c.read(WAST);
    await c.must("tag", "v99.0.0");
    await c.write(WAST, changeSig(src, "extra"));
    await c.surface("--record");
    const before = await c.surface("--floor");
    let r = await c.surface("--review", "./wast", "runWast", "(whole)", "minor", "gate test");
    const after = await c.surface("--floor");
    c.check(
      "D1 a review lowers a CHANGED signature from MAJOR to minor, shown as REVIEWED",
      /floor.*MAJOR/.test(before.out) && r.code === 0 && /floor.*MINOR/.test(after.out) &&
        /^\s*minor\s+\.\/wast runWast signature CHANGED — REVIEWED/m.test(after.out),
      before.out + r.out + after.out,
    );
    // Change the signature AGAIN: the review no longer matches its exact before / after.
    await c.write(WAST, changeSig(src, "extra2"));
    await c.surface("--record");
    r = await c.surface("--floor");
    c.check(
      "D2 an edited signature voids its review: floor MAJOR, the stale review reported",
      /floor.*MAJOR/.test(r.out) && /\.\/wast runWast signature CHANGED\s*$/m.test(r.out) &&
        /review of \.\/wast runWast .* matches no change/.test(r.out),
      r.out,
    );
    await c.reset();
    await c.write(WAST, unexport(src));
    await c.surface("--record");
    r = await c.surface("--review", "./wast", "isList", "(whole)", "minor", "should be refused");
    c.check(
      "D3 --review refuses to excuse a removed export",
      r.code !== 0 && /not a CHANGED member/.test(r.out),
      r.out,
    );
  },

  async E(c) {
    await c.must("tag", "v99.0.0");
    const main = await c.read("main.ts");
    // Remove the `--auto` boolean flag from parseArgs: a script passing `--auto` breaks.
    await c.write("main.ts", edit(main, `"dry-run", "auto", "verbose"`, `"dry-run", "verbose"`));
    await c.surface("--record");
    let r = await c.surface("--floor");
    c.check(
      "E1 a CLI flag REMOVED: floor MAJOR, `(cli) flag:--auto REMOVED` named",
      /floor since v99\.0\.0.*MAJOR/.test(r.out) && /\(cli\) flag:--auto REMOVED/.test(r.out),
      r.out,
    );
    const probe = `    case "gate-probe":\n      break;\n    case "clean":`;
    await c.write("main.ts", edit(main, `    case "clean":`, probe));
    await c.surface("--record");
    r = await c.surface("--floor");
    c.check(
      "E2 a CLI command ADDED: floor MINOR, `(cli) command:gate-probe added` named",
      /floor since v99\.0\.0.*MINOR/.test(r.out) && /\(cli\) command:gate-probe added/.test(r.out),
      r.out,
    );
  },

  async F(c) {
    const src = await c.read(WAST);
    await c.must("tag", "v99.0.0");
    await c.write(WAST, unexport(src));
    await c.surface("--record");
    let r = await c.bump("major");
    c.check(
      "F1 an export removed WITHOUT a deprecation release is refused, even for major",
      r.code !== 0 && await c.version() === c.v0 && /never deprecated \(Rule 4\)/.test(r.out) &&
        /Rule 4: \.\/wast isList is removed/.test(r.out),
      r.out,
    );
    await c.reset();
    await c.must("tag", "-d", "v99.0.0");
    // Deprecate isList, re-baseline, commit, and tag THAT as the release; then remove it.
    await c.write(WAST, edit(src, IS_LIST, `/**\n * @deprecated gate test\n */\n${IS_LIST}`));
    await c.surface("--record");
    await c.commit("gate test: deprecate isList");
    await c.must("tag", "v99.0.0");
    await c.write(WAST, unexport(src));
    await c.surface("--record");
    r = await c.bump("major");
    c.check(
      "F2 an export deprecated in the last release may be removed (major)",
      r.code === 0 && await c.version() === bumpOf(c.v0, "major"),
      r.out,
    );
  },

  // CI's `--verify-tag`: the last release is this clone's commit, then a MAJOR change is committed.
  // A major made by `bump` passes; a minor written BY HAND (bump would refuse it: the case CI exists
  // for, a tag pushed without the local gate) is refused below the floor.
  async V(c) {
    await c.must("tag", "-f", `v${c.v0}`);
    await c.write(WAST, changeSig(await c.read(WAST), "extra"));
    await c.surface("--record");
    await c.commit("gate test: a changed signature, re-baselined");
    for (const k of ["major", "minor"] as const) {
      const v = bumpOf(c.v0, k);
      if (k === "major") await c.bump(k);
      else {
        const dj = await c.read("deno.json");
        await c.write("deno.json", edit(dj, `"version": "${c.v0}"`, `"version": "${v}"`));
      }
      await c.commit(`gate test: ${k}`);
      await c.must("tag", `v${v}`);
      const r = await c.surface("--verify-tag", `v${v}`);
      c.check(
        k === "major"
          ? `F3 --verify-tag v${v} passes`
          : `F4 --verify-tag v${v} is refused, below the floor`,
        k === "major"
          ? r.code === 0 && /compatibility gate holds/.test(r.out)
          : r.code !== 0 && /below the surface floor \(major\)/.test(r.out),
        r.out,
      );
      await c.must("tag", "-d", `v${v}`);
      await c.must("reset", "--quiet", "--hard", "HEAD~1");
    }
  },
};

try {
  const branch = (await run("git", ["rev-parse", "--abbrev-ref", "HEAD"], repo)).out.trim();
  const base = join(work, "base");
  // This drive records no file ownership, so git refuses the repo as a clone source; a per-command
  // exception, not a global config change.
  const safe = `safe.directory=${repo.split("\\").join("/")}/.git`;
  const cl = await run(
    "git",
    // --no-hardlinks: the repo and the temp dir may be on two drives; hard links cannot cross them.
    ["-c", safe, "clone", "--quiet", "--no-hardlinks", "--branch", branch, repo, base],
    repo,
  );
  if (cl.code !== 0) throw new Error(`clone failed: ${cl.out}`);
  const v0 = JSON.parse(await readFile(join(base, "deno.json"), "utf8")).version as string;
  const p = new Clone(base, v0);
  const fresh = await p.surface("--check");
  p.check(
    "P  the committed api-surface.json matches the committed code",
    fresh.code === 0,
    fresh.out,
  );
  console.log(`clones of ${branch} in ${work}, version ${v0}\n${p.lines.join("\n")}`);
  if (fresh.code !== 0) {
    console.log(
      "\nSTOPPED: every bump would be refused for the stale snapshot alone. Re-baseline it in its own" +
        "\ncommit (`deno task api-surface`), stating the reason (Rule 5), then run this again.",
    );
  } else {
    const done = await Promise.all(
      Object.entries(sections).map(async ([name, body]) => {
        const c = new Clone(join(work, name), v0);
        const r = await run("git", ["clone", "--quiet", "--branch", branch, base, c.dir], work);
        if (r.code !== 0) throw new Error(`clone ${name} failed: ${r.out}`);
        await body(c);
        return c;
      }),
    );
    for (const c of done) console.log(c.lines.join("\n"));
  }
} finally {
  await rm(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

console.log(bad === 0 ? "\nall gate cases pass" : `\n${bad} gate case(s) FAILED`);
if (bad) process.exit(1);
