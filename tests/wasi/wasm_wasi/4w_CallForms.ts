// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// ld116 / ld117 (H12 audit round 3; fixed 2026-12-15): forms that built an invalid module or
// trapped: an omitted optional string parameter (`string.const`), a rest parameter's arguments in
// an expression (passed one by one), a reduce callback that takes the index (a signature-mismatch
// trap), and a switch on a float field (an f64 / i32 compare). Against Deno.

function greet(name?: string): string {
  if (name === undefined) return "anon";
  return "hi " + name;
}
function len(s?: string): number {
  return s === undefined ? -1 : s.length;
}
function tag(s?: string): string {
  return s ?? "none";
}
function show(s?: string): void {
  console.log(s, s ?? "dflt", s === undefined, "<" + s + ">");
}
const empty: string = "";
console.log(greet(), "[" + greet("") + "]", greet("x"), greet(empty));
console.log(len(), len(""), len("ab"), tag(), tag(""), tag("t"));
show();
show("v");

function sum(...ns: number[]): number {
  let t: number = 0;
  for (const n of ns) t += n;
  return t;
}
function cnt(lbl: string, ...xs: number[]): string {
  return lbl + xs.length;
}
class K {
  base: number = 1;
  add(...vs: number[]): number {
    let t: number = this.base;
    for (const v of vs) t += v;
    return t;
  }
}
const k: K = new K();
console.log(sum(1, 2.5), sum(), sum(0.5), cnt("n", 1, 2), sum(1, 2) * 2);
const z: number = sum(1, 2.5) + 1;
console.log(z, `${sum(4, 0.25)}`, k.add(0.5, 2), k.add());
const kk: number = k.add(1.5) * 2;
console.log(kk);

const xs: number[] = [5, 6, 7];
const r0: number = xs.reduce((acc: number, v: number, i: number): number => acc + v * i, 0);
const r1: number = xs.reduce((acc: number, v: number, i: number): number => acc + v + i);
let w: number = 10;
const r2: number = xs.reduce((acc: number, v: number, i: number): number => acc + v * i + w, 0);
function wsum(acc: number, v: number, i: number): number {
  return acc + v * (i + 1);
}
const r3: number = xs.reduce(wsum, 0);
const r4: number = xs.reduce((q: number, v: number): number => q + v, 0);
console.log(r0, r1, r2, r3, r4, xs.reduce(wsum, 1));
xs.reduce(wsum, 0);
const is: number[] = [1, 2];
console.log(is.reduce((q: number, v: number, i: number): number => q * 10 + v + i, 0));

interface Pt {
  x: number;
  n: number;
}
const pts: Pt[] = [{ x: 1.9, n: 2 }, { x: 1, n: 1 }];
for (const pt of pts) {
  let r: number = 0;
  switch (pt.x) {
    case 1:
      r = 1;
      break;
    case 1.9:
      r = 19;
      break;
    default:
      r = 3;
  }
  switch (pt.n) {
    case 2:
      r += 100;
      break;
  }
  console.log(r);
}
