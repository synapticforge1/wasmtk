// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Found with sw257 (2026-12-23):
//   sw257  an array held by a tuple's element and by a variable
//   sw259  `t[0].length` of an array element printed 132 (the tuple read as rows), and a number[]
//          taken out by `const [xs, n] = t` or `const { v } = o` was read as 4-byte slots
//   sw260  a tuple literal as an argument, `pr([4, 6])`, was built as an array
//   sw261  a literal inside a literal's element, `sum([sum([1, 2]), 5])`, lost the outer one
type i32 = number;
interface Rec {
  v: number[];
  s: string[];
  n: number;
}
class Adder {
  add(p: [i32, i32]): i32 {
    return p[0] + p[1];
  }
}

function lengths(): void {
  const t: [number[], i32] = [[1.5, 2], 4];
  const ts: [string[], i32] = [["a", "b", "c"], 5];
  console.log("lengths", t[0].length, t[1], ts[0].length, ts[1]);
}
function shared(): void {
  const x: number[] = [1.5, 2];
  const t: [number[], i32] = [x, 4];
  const [a, b]: [number[], i32] = t;
  for (let i: i32 = 0; i < 20; i++) x.push(i);
  const y: number[] = t[0];
  console.log("shared", t[0].length, a.length, a[0], a[21], y[21], b);
}
function made(): Rec {
  return { v: [4, 5], s: ["q"], n: 6 };
}
function fields(o: Rec): void {
  const { v, s, n }: Rec = o;
  console.log("fields", v[1], v.length, s[1], s.length, n);
}
function pr(p: [i32, i32]): i32 {
  const [a, b]: [i32, i32] = p;
  return a * 10 + b;
}
function text(p: [string, number], k: i32): string {
  return p[0] + p[1] + k;
}
function scaled(p: [i32[], i32]): i32 {
  return p[0].length * p[1];
}
function sum(xs: i32[]): i32 {
  let t: i32 = 0;
  for (const v of xs) t += v;
  return t;
}
function rows(m: i32[][]): i32 {
  let t: i32 = 0;
  for (const r of m) {
    t = t * 10 + sum(r);
  }
  return t;
}

lengths();
shared();
const rec: Rec = { v: [1.5, 2.5], s: ["a", "bc"], n: 3 };
fields(rec);
const md: Rec = made();
console.log(md.v[1], md.v.length, md.n);
console.log(pr([4000000, 6]), pr([1, 2]) + pr([3, 4]), pr([pr([1, 2]), 3]));
console.log(text(["a", 2.5], 3), scaled([[1, 2, 3], 5]));
const adder: Adder = new Adder();
console.log(adder.add([1, 2]), adder.add([sum([1, 2]), sum([3, 4])]));
console.log(sum([sum([1, 2]), 5]), sum([sum([sum([1, 1]), 2]), 3]));
console.log(rows([[sum([1, 2]), 3], [1, sum([1]), 1]]));
