// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// The plain-number rewrite, the one copy (corpus_matrix.ts re-exports it; pncheck and bench use it).
export const TYPE_NAMES: Record<string, string> = {
  i32: "number",
  u32: "number",
  f32: "number",
  f64: "number",
  i64: "bigint",
  u64: "bigint",
};
/** Rewrite type tokens outside strings and comments; a namespace use (`i32.add`) is left alone. */
export function toPlainNumbers(src: string): string {
  src = src.replace(/\btype\s+(i32|u32|f32|f64|i64|u64)\s*=\s*\w+\s*;?/g, "");
  // Most of the corpus imports its type NAMES from wasMath (`import { i32 } from ".../wasmath.ts"`);
  // with plain numbers that import goes. A program that CALLS wasMath is skipped instead (CALLS_WASMATH).
  src = src.replace(
    /^\s*import\s+(type\s+)?\{[^}]*\}\s*from\s*["'][^"']*wasmath(\.ts)?["'];?[^\n]*$/gim,
    "",
  );
  // A VARIABLE named like a type (`const f32: Float32Array`, 7d_ConsoleArrays) keeps its name: its
  // token is rewritten only in a type position (after `:`, `<`, `|`, `&` or `as`).
  const valueNames = new Set(
    [...src.matchAll(/\b(?:const|let|var)\s+(i32|u32|f32|f64|i64|u64)\b/g)].map((v) => v[1]!),
  );
  const inTypePosition = (at: number): boolean =>
    /(?:[:<|&]|\bas)\s*$/.test(src.slice(Math.max(0, at - 8), at));
  let out = "", i = 0;
  while (i < src.length) {
    const c = src[i]!, n = src[i + 1];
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
    if (c === '"' || c === "'" || c === "`") {
      let j = i + 1;
      while (j < src.length && src[j] !== c) j += src[j] === "\\" ? 2 : 1;
      out += src.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    const m = /^(i32|u32|f32|f64|i64|u64)\b/.exec(src.slice(i, i + 4));
    const prev = src[i - 1] ?? " ";
    if (
      m && !/[\w$.]/.test(prev) &&
      !/^\s*\./.test(src.slice(i + m[1]!.length, i + m[1]!.length + 3)) &&
      (!valueNames.has(m[1]!) || inTypePosition(i))
    ) {
      out += TYPE_NAMES[m[1]!];
      i += m[1]!.length;
      continue;
    }
    out += c;
    i++;
  }
  return out;
}
