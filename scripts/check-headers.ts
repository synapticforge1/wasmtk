// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// check-headers.ts — every source file wasmtk commits says whose it is and under which licence
// (workspace letter H49, owner 2026-12-22: "All, src too"). Each tracked or new source file opens
// with two lines, in its language's comment:
//   Copyright (c) 2024 Jon Marcum
//   SPDX-License-Identifier: MIT OR Apache-2.0
// (2024: the year in LICENSE, the work's first publication). Exempt, each with its reason: the
// copied collections (their own LICENSE and PROVENANCE.md, THIRD-PARTY-NOTICES.md), the bug
// repros kept exactly as found, and the stamped copy of the workspace's check-cmem.ts.
//
// Usage (from the repository root; in the gate):
//   bun scripts/check-headers.ts              exit 1 on any file without its header
//   bun scripts/check-headers.ts --fix        add the header where it is missing
//   bun scripts/check-headers.ts --self-test  the check against cases it must pass and fail
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const COPYRIGHT = "Copyright (c) 2024 Jon Marcum";
export const SPDX = "MIT OR Apache-2.0";

/** Comment marker per extension; a file of another extension is not checked. */
const MARKER: Record<string, string> = {
  ts: "//",
  tsx: "//",
  js: "//",
  mjs: "//",
  cjs: "//",
  rs: "//",
  zig: "//",
  go: "//",
  c: "//",
  wat: ";;",
  wast: ";;",
  sh: "#",
  py: "#",
};

/** Paths not checked, each with the reason it is exempt. */
const EXEMPT: { prefix: string; why: string }[] = [
  {
    prefix: "tests/module/wasm_wast/testsuite-main/",
    why:
      "the WebAssembly spec test suite, copied: Apache-2.0, its LICENSE and PROVENANCE.md beside it",
  },
  {
    prefix: "tests/module/wasm_wast/ArtOfWebAssembly_tests/",
    why:
      "the code of the book The Art of WebAssembly, copied: MIT, its LICENSE (with provenance) beside it",
  },
  {
    prefix: "tests/module/wasm_wast/wasm-wat-samples-main/",
    why:
      "wasm-wat-samples, copied: public domain (the Unlicense), its LICENSE and PROVENANCE.md beside it",
  },
  ...["1_fib-rs.wat", "1_fib-rs-opt.wat", "1_fib-zig-opt.wat"].map((f) => ({
    prefix: `tests/wasi/wasm_wasi/${f}`,
    why:
      "the text form of a module built by rustc / zig, holding their standard libraries' code: " +
      "THIRD-PARTY-NOTICES.md covers it, as it does the .wasm",
  })),
  {
    prefix: "scripts/phase0/",
    why:
      "bug repros, kept exactly as found (a changed repro no longer reproduces what was recorded)",
  },
  {
    prefix: "scripts/check-cmem.ts",
    why: "a byte-for-byte stamped copy of the workspace's tools/check-cmem.ts (letter H38)",
  },
];

/** Files whose licence is more than wasmtk's own: the expression their SPDX line must carry. */
const SPDX_OF: Record<string, string> = {
  // adapts fdlibm (NOTICE.md): its notice is the SPDX list's SunPro
  "src/wasm/mathlib.wat": "(MIT OR Apache-2.0) AND SunPro",
  "src/wasm/mathlib_bytes.ts": "(MIT OR Apache-2.0) AND SunPro",
};

const ext = (f: string) => f.slice(f.lastIndexOf(".") + 1).toLowerCase();

/** The two header lines a file must open with (`spdx` overrides the expression). */
export function headerLines(file: string, spdx?: string): [string, string] | null {
  const c = MARKER[ext(file)];
  if (!c) return null;
  return [`${c} ${COPYRIGHT}`, `${c} SPDX-License-Identifier: ${spdx ?? SPDX_OF[file] ?? SPDX}`];
}

/** Why a file's text fails its header, or null when it has it. */
export function problem(file: string, text: string, spdx?: string): string | null {
  const want = headerLines(file, spdx);
  if (!want) return null;
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  if (lines[0] !== want[0]) return `line 1 is not "${want[0]}"`;
  if (lines[1] !== want[1]) return `line 2 is not "${want[1]}"`;
  return null;
}

/** The text with the header put first, in the file's own line ending. */
export function withHeader(file: string, text: string, spdx?: string): string {
  const want = headerLines(file, spdx)!;
  const bom = text.startsWith("\uFEFF") ? "\uFEFF" : "";
  const body = bom ? text.slice(1) : text;
  const eol = body.includes("\r\n") ? "\r\n" : "\n";
  return bom + want[0] + eol + want[1] + eol + body;
}

export function exemptWhy(file: string): string | undefined {
  return EXEMPT.find((e) => file === e.prefix || file.startsWith(e.prefix))?.why;
}

function selfTest(): number {
  const dir = mkdtempSync(join(tmpdir(), "wasmtk-headers-"));
  let bad = 0;
  const expect = (label: string, got: string | null, fails: boolean) => {
    const ok = fails ? got !== null : got === null;
    if (!ok) bad++;
    console.log(`  ${ok ? "✓" : "✗"} ${label}${got ? ` (${got})` : ""}`);
  };
  try {
    const good = `// ${COPYRIGHT}\n// SPDX-License-Identifier: ${SPDX}\nexport const x = 1;\n`;
    expect("a .ts file with the header passes", problem("a.ts", good), false);
    expect("CRLF line endings pass", problem("a.ts", good.replace(/\n/g, "\r\n")), false);
    expect("a byte-order mark before it passes", problem("a.ts", "\uFEFF" + good), false);
    expect("no header fails", problem("a.ts", "export const x = 1;\n"), true);
    expect("only the copyright line fails", problem("a.ts", `// ${COPYRIGHT}\nexport {};\n`), true);
    expect(
      "another licence fails",
      problem("a.ts", `// ${COPYRIGHT}\n// SPDX-License-Identifier: MIT\n`),
      true,
    );
    expect("another year fails", problem("a.ts", good.replace("2024", "2026")), true);
    expect("the header on line 3 fails", problem("a.ts", "\n\n" + good), true);
    expect("a .wat file with ;; passes", problem("m.wat", good.replace(/\/\//g, ";;")), false);
    expect("a .wat file with // fails", problem("m.wat", good), true);
    expect(
      "mathlib.wat without SunPro fails",
      problem("src/wasm/mathlib.wat", good.replace(/\/\//g, ";;")),
      true,
    );
    expect("a .md file is not checked", problem("a.md", "# x\n"), false);
    const fixed = withHeader("b.ts", "export {};\r\n");
    expect("--fix gives a passing file", problem("b.ts", fixed), false);
    expect(
      "--fix keeps CRLF",
      fixed.includes("\n") && !/[^\r]\n/.test(fixed) ? null : "LF found",
      false,
    );
    expect("--fix keeps the body", fixed.endsWith("export {};\r\n") ? null : "body changed", false);
    expect(
      "the bug repros are exempt",
      exemptWhy("scripts/phase0/r/x.ts") ? null : "not exempt",
      false,
    );
    expect("src is not exempt", exemptWhy("src/wasic.ts") ? "exempt" : null, false);
    // the files on disk path: what the check reads is what --fix wrote
    const p = join(dir, "c.ts");
    writeFileSync(p, withHeader("c.ts", "export {};\n"));
    expect(
      "a file written by --fix passes when read back",
      problem("c.ts", readFileSync(p, "utf8")),
      false,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n  check-headers --self-test: ${bad === 0 ? "every case right" : `${bad} wrong`}`);
  return bad === 0 ? 0 : 1;
}

function main(): number {
  const args = process.argv.slice(2);
  if (args.includes("--self-test")) return selfTest();
  const fix = args.includes("--fix");
  const git = (a: string[]) =>
    execFileSync("git", a, { encoding: "utf8", maxBuffer: 64 << 20 }).split("\n").filter(Boolean);
  // tracked files, and new ones not yet added (so a new file fails before its commit)
  const files = [
    ...new Set([...git(["ls-files"]), ...git(["ls-files", "--others", "--exclude-standard"])]),
  ]
    .filter((f) => MARKER[ext(f)] && !exemptWhy(f))
    .sort();
  const missing: string[] = [];
  for (const f of files) {
    let text: string;
    try {
      text = readFileSync(f, "utf8");
    } catch {
      continue; // deleted in the work tree, not yet staged
    }
    const why = problem(f, text);
    if (!why) continue;
    if (fix) writeFileSync(f, withHeader(f, text));
    else missing.push(`  ${f}: ${why}`);
  }
  const exempt = EXEMPT.map((e) => `  ${e.prefix} — ${e.why}`).join("\n");
  if (fix) {
    console.log(`check-headers --fix: ${files.length} files read; headers added where missing`);
    return 0;
  }
  if (missing.length > 0) {
    console.log(missing.join("\n"));
    console.log(
      `\ncheck-headers: ${missing.length} of ${files.length} files lack the header ` +
        `(bun scripts/check-headers.ts --fix adds it)`,
    );
    return 1;
  }
  console.log(`Exempt:\n${exempt}`);
  console.log(`\ncheck-headers: all ${files.length} files carry the header`);
  return 0;
}

process.exit(main());
