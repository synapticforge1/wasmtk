// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw147, sw148, sw153 (H12 audit round 3; fixed 2026-12-15). `replace` / `replaceAll` copied the
// replacement's `$$`, `$&`, `` $` `` and `$'` literally; `trim*` kept `\v` and `\f`; a search
// position was taken as the needle or ignored (`startsWith("a", 3)`, `includes("a", 4)`,
// `endsWith("b", 2)`, `xs.indexOf(1, 1)`), an empty needle was found past the end
// (`"abc".indexOf("", 10)` was 10) and a template needle was empty. Against Deno.

const s: string = "abcabc";
console.log(
  s.indexOf("a", 1),
  s.indexOf("a", -5),
  s.indexOf("", 10),
  s.indexOf("c", 99),
);
console.log(
  s.lastIndexOf("b", 3),
  s.lastIndexOf("b", -1),
  s.lastIndexOf("", 2),
);
console.log(
  s.includes("a", 4),
  s.includes("a", 3),
  s.includes("", 99),
  s.includes("a", 0),
);
console.log(
  s.startsWith("a", 3),
  s.startsWith("a", 1),
  s.startsWith("ab", -2),
  s.startsWith("", 9),
);
console.log(
  s.endsWith("b", 2),
  s.endsWith("c", 99),
  s.endsWith("a", -1),
  s.endsWith("", 0),
);
const n: number = 3;
const t: string = "ab3c";
console.log(
  t.includes(`${n}`),
  t.indexOf(`b${n}`),
  t.startsWith(`a${"b"}`),
  t.endsWith(`${n}c`),
);

const xs: number[] = [1, 2, 1, 2, NaN];
console.log(
  xs.indexOf(1, 1),
  xs.indexOf(1, 3),
  xs.indexOf(2, -2),
  xs.indexOf(1, -99),
);
console.log(
  xs.includes(1, 3),
  xs.includes(2, 3),
  xs.includes(NaN, 4),
  xs.includes(NaN, -1),
);
console.log(xs.lastIndexOf(2, 2), xs.lastIndexOf(1, -3));
const ks: number[] = [7, 8, 9];
console.log(ks.indexOf(9, 1), ks.includes(7, 1), ks.indexOf(8, 5));

const w: string = "\v\f ab \f\v";
console.log(
  "[" + w.trim() + "]",
  "[" + w.trimStart() + "]",
  "[" + w.trimEnd() + "]",
);
console.log("[" + "\t\n\r x \r\n\t".trim() + "]");

const p: string = "John Smith";
console.log(
  p.replace("Smith", "[$&]"),
  p.replace("John", "$$"),
  p.replace(" ", "<$`|$'>"),
);
console.log(
  p.replace("o", "$x"),
  p.replace("h", "$"),
  p.replace("n", "a$&$&b"),
);
console.log("a-b-c".replaceAll("-", "[$&]"), "a-b-c".replaceAll("-", "$`"));
console.log(
  "aaa".replaceAll("a", "$'$'"),
  "x.y".replaceAll(".", "$$"),
  "ab".replaceAll("", "$&-"),
);
const long: string = "0123456789".repeat(4);
console.log(
  long.replaceAll("5", "<$`>").length,
  long.replaceAll("9", "$'").length,
);
const rep: string = "a".repeat(30).replaceAll("a", "$`");
console.log(rep.length, rep.slice(400), t.lastIndexOf(`${n}`));
const big: string = "xaxy";
const tail: string = big.slice(3);
const head: string = big.slice(0, 1);
console.log(
  tail.endsWith("a", -1),
  head.startsWith("y", 3),
  head.startsWith("a", 1),
);

const hay: number[] = [4, 5, 4, 5];
const at1: number = hay.indexOf(4, 1);
const fl: number[] = [1.5, NaN, 1.5];
const at2: number = fl.indexOf(1.5, 1);
const has: boolean = fl.includes(NaN, 1);
console.log(at1, at2, has, at1 + at2);
