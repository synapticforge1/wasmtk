// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * src/number_model.ts — the number model's N5 (owner, 2026-11-20): the wasMath aliases `i32`,
 * `u32`, `f32` and `f64` are read as what they are in TypeScript, `number`.
 *
 * Step F (4.0.0) made it the behaviour. Staged before that behind an internal switch (owner,
 * 2026-12-11: "Internal switch"); the switch stays only the other way round, for wasmtk's OWN
 * runtime libraries (owner, 2026-12-15: "Internal typed build"): their sources are written in the
 * typed dialect (i32 pointers), so their `modc` build (scripts/gen_caps_bytes.ts says how) and
 * the wasi suite's `@typed-runtime` pipelines set `WASMTK_NUMBER_MODEL=0`. Not a user option: it
 * is not documented for programs.
 *
 * A source pre-pass, before wasic parses: each alias token in a TYPE position becomes `number`, and
 * a `type i32 = number;` declaration goes. Strings, comments and template text are kept; so are a
 * namespace use (`i32.add(…)`, `f64.toI32(x)`: wasMath calls), an import or export line, and a
 * VARIABLE named like a type (`const f32: Float32Array`) outside a type position. Every line keeps
 * its place, so a diagnostic still names the line the program wrote. `i64` / `u64` are bigints
 * already and are left alone.
 *
 * @license MIT OR Apache-2.0
 */

import { host } from "./host.ts";

/** True unless this process builds wasmtk's own typed runtime (`WASMTK_NUMBER_MODEL=0`). */
export function numberModelOn(): boolean {
  return host.env.get("WASMTK_NUMBER_MODEL") !== "0";
}

const ALIASES = /^(i32|u32|f32|f64)\b/;

/** The source with the number aliases read as `number` (N5). */
export function readAliasesAsNumber(src: string): string {
  // `type i32 = number;` (any of the four): the alias goes, its line stays
  src = src.replace(/\btype\s+(?:i32|u32|f32|f64)\s*=\s*number\s*;?/g, "");
  const valueNames = new Set(
    [...src.matchAll(/\b(?:const|let|var)\s+(i32|u32|f32|f64)\b/g)].map((v) => v[1]!),
  );
  const inTypePosition = (at: number): boolean =>
    /(?:[:<|&]|=>|\bas|\bextends)\s*$/.test(src.slice(Math.max(0, at - 10), at));
  let out = "", i = 0;
  let lineStart = true;
  while (i < src.length) {
    const c = src[i]!, n = src[i + 1];
    // an import / export-from line is kept as written (its names are wasMath's, not types)
    if (lineStart) {
      const rest = src.slice(i);
      const m = /^[ \t]*(?:import\b|export\s+(?:type\s+)?\{[^}]*\}\s*from\b)[^\n]*/.exec(rest);
      if (m) {
        out += m[0];
        i += m[0].length;
        lineStart = false;
        continue;
      }
    }
    lineStart = c === "\n";
    if (c === "/" && n === "/") {
      const e = src.indexOf("\n", i);
      const j = e < 0 ? src.length : e;
      out += src.slice(i, j);
      i = j;
      continue;
    }
    if (c === "/" && n === "*") {
      const e = src.indexOf("*/", i + 2);
      const j = e < 0 ? src.length : e + 2;
      out += src.slice(i, j);
      i = j;
      continue;
    }
    if (c === '"' || c === "'") {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== "\n") j += src[j] === "\\" ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === "`") {
      // template text is kept; a `${…}` hole is code, and is rewritten
      let j = i + 1;
      out += c;
      while (j < src.length && src[j] !== "`") {
        if (src[j] === "\\") {
          out += src.slice(j, j + 2);
          j += 2;
          continue;
        }
        if (src[j] === "$" && src[j + 1] === "{") {
          let depth = 1, k = j + 2;
          while (k < src.length && depth > 0) {
            if (src[k] === "{") depth++;
            else if (src[k] === "}") depth--;
            k++;
          }
          out += "${" + readAliasesAsNumber(src.slice(j + 2, k - 1)) + "}";
          j = k;
          continue;
        }
        out += src[j];
        j++;
      }
      out += "`";
      i = j + 1;
      continue;
    }
    const m = ALIASES.exec(src.slice(i, i + 4));
    const prev = src[i - 1] ?? " ";
    if (
      m && !/[\w$.]/.test(prev) &&
      !/^\s*\./.test(src.slice(i + m[1]!.length, i + m[1]!.length + 3)) &&
      (!valueNames.has(m[1]!) || inTypePosition(i))
    ) {
      out += "number";
      i += m[1]!.length;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}
