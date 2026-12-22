// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Gaps listed with sw238-sw242 (2026-12-15): a for…of over a method's result or a literal was
// refused ("Unsupported statement: const v of xs.slice(1)"), and so was a member of a call's
// result, `mk().map(f)` / `mk().length`. The value is bound to a temporary first, evaluated once
// and in the statement's order (`calls` records each call of mk). Against Deno.

let calls: string = "";
function mk(): number[] {
  calls = calls + "m";
  return [1, 2, 3];
}
function names(): string[] {
  const r: string[] = ["a", "bb"];
  return r;
}
const xs: number[] = [3, 1, 2];

for (const v of xs.slice(1)) {
  console.log("slice", v);
}
for (const w of [7, 8]) {
  console.log("lit", w);
}
for (const s of names()) console.log("names", s);
for (const t of xs.map((x: number): number => x * 10)) {
  console.log("map", t);
}
for (const u of mk()) {
  console.log("mk", u);
}

const d: number[] = mk().map((x: number): number => x * 2);
console.log(d, mk().length, calls);
function f(): number {
  const n: number = 2;
  return n * mk().length + mk().indexOf(3);
}
console.log(f(), calls);
let t2: number = 0;
t2 = mk().reduce((a: number, b: number): number => a + b, 0);
console.log(t2, names().join("-"), calls);
