// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw251, sw253-sw255 (2026-12-23): an array is one object, whoever holds it. `push` on a parameter
// moved a full array and only the callee's variable followed (and stored 4-byte slots into an array
// of numbers); the caller read the old block. Every line must print what TypeScript prints.
type i32 = number;
type f64 = number;
interface P {
  x: i32;
  name: string;
}

function add(a: i32[], n: i32): void {
  for (let i: i32 = 0; i < n; i++) a.push(i);
}
function addWord(a: string[], w: string): void {
  a.push(w);
}
function addBig(a: bigint[]): void {
  a.push(5n);
}
function addPoint(ps: P[], n: i32): void {
  for (let i: i32 = 0; i < n; i++) ps.push({ x: i, name: "n" });
}
function through(a: i32[]): void {
  add(a, 3);
  console.log("through", a.length);
}
function recurse(a: i32[], n: i32): void {
  if (n === 0) return;
  a.push(n);
  recurse(a, n - 1);
}
function reassigned(a: i32[]): i32 {
  a = [9, 9, 9];
  a.push(1);
  return a.length;
}
function giveBack(a: f64[]): f64[] {
  a.push(2.5);
  return a;
}
function edit(a: i32[]): void {
  a.unshift(9);
  a.splice(1, 1, 7, 8);
}
function cut(a: i32[]): void {
  a.length = 1;
}
function empty(a: i32[]): void {
  while (a.length > 0) a.pop();
}
function both(a: i32[], b: i32[]): void {
  a.push(1);
  b.push(2);
  console.log("both", a.length, b.length);
}
function twice(g: (a: i32[]) => void, a: i32[]): void {
  g(a);
  g(a);
}
function one(a: i32[]): void {
  a.push(1);
}
function addRow(m: i32[][]): void {
  m.push([5, 6]);
  m[0].push(9);
}
function lengths(a: f64[]): void {
  console.log(a.length);
  console.log("n", a.length > 1, a.length + 1);
  console.log(a.length, a[1], `${a.length}/${a[0]}`);
}
function setFirst(a: i32[]): i32 {
  a[0] = 9;
  return a.length;
}
function grow2(a: i32[]): i32 {
  for (let i: i32 = 0; i < 20; i++) a.push(i);
  return a.length;
}
function walk(n: i32, path: i32[], all: i32[]): void {
  path.push(n);
  all.push(n);
  if (n < 12) {
    walk(n * 2, path, all);
    walk(n * 2 + 1, path, all);
  }
  path.pop();
}
class Filler {
  n: i32 = 0;
  run(a: i32[]): void {
    add(a, 10);
    this.n = a.length;
  }
}

// a module-level array, grown by another function while a callee holds it
const shared: i32[] = [1];
function growShared(): void {
  for (let i: i32 = 0; i < 20; i++) shared.push(i);
}
function watch(a: i32[]): i32 {
  growShared();
  return a.length + a[20];
}

function numbers(): void {
  const x: i32[] = [6, 2];
  add(x, 1);
  console.log(x.length, x[2], x.join(","));
  for (let i: i32 = 0; i < 12; i++) add(x, 2);
  let s: i32 = 0;
  for (const v of x) s += v;
  console.log(x.length, s, x.indexOf(6), x.slice(24));
  through(x);
  const r: i32[] = [];
  recurse(r, 20);
  console.log(r.length, r[0], r[19]);
  console.log(reassigned(r), r.length);
  const w: i32[] = [];
  w.push(grow2(w)); // the argument moves the array it is pushed to
  console.log(w.length, w[20]);
  w.length = 0;
  while (w.length < 30) add(w, 7);
  console.log(w.length, w[29]);
}
function others(): void {
  const ws: string[] = [];
  for (let i: i32 = 0; i < 12; i++) addWord(ws, "w" + i);
  console.log(ws.length, ws[11], ws.join(""));
  const bs: bigint[] = [1n, 2n];
  for (let i: i32 = 0; i < 9; i++) addBig(bs);
  console.log(bs.length, bs[10]);
  const ps: P[] = [{ x: 1, name: "a" }];
  addPoint(ps, 9);
  console.log(ps.length, ps[9].x, ps[9].name);
  const m: i32[][] = [[1], [2]];
  addRow(m);
  m.push([3, 4]);
  console.log(m.length, m[2][1], m[3][0], m[0].length);
}
function same(a: i32[]): i32[] {
  return a;
}
function aliasOnly(): void {
  const a: i32[] = [1, 2];
  const b: i32[] = a;
  for (let i: i32 = 0; i < 20; i++) b.push(i);
  console.log("alias", a.length, b.length, a[21]);
}
function returnedOnly(): void {
  const x: i32[] = [1, 2];
  const y: i32[] = same(x);
  for (let i: i32 = 0; i < 20; i++) y.push(i);
  console.log("returned", x.length, y.length, x[21]);
}
function aliases(): void {
  const a: i32[] = [1, 2];
  const b: i32[] = a;
  b.push(3);
  a.push(4);
  console.log(a.length, b.length, a[2], b[3]);
  for (let i: i32 = 0; i < 20; i++) b.push(i);
  console.log(a.length, b.length, a[23]);
  both(a, a);
  const x: f64[] = [1.5];
  const y: f64[] = giveBack(x);
  for (let i: i32 = 0; i < 20; i++) y.push(3.5);
  const z: f64[] = giveBack(giveBack(x));
  console.log(x.length, y.length, z.length, x[2]);
}
function changes(): void {
  const x: i32[] = [1, 2, 3];
  edit(x);
  edit(x);
  console.log(x);
  cut(x);
  console.log(x.length, x);
  empty(x);
  console.log(x.length);
  const f: Filler = new Filler();
  const fresh: i32[] = [];
  f.run(fresh);
  console.log(f.n, fresh.length, fresh[9]);
  const byValue: i32[] = [];
  for (let i: i32 = 0; i < 6; i++) twice(one, byValue);
  console.log(byValue.length);
}
function callbacks(): void {
  const out: i32[] = [];
  const xs: i32[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  xs.forEach((v: i32): void => {
    out.push(v);
    out.push(v * 2);
  });
  let s: i32 = 0;
  for (const o of out) s += o;
  console.log(out.length, out[19], s);
}

numbers();
others();
aliases();
aliasOnly();
returnedOnly();
changes();
callbacks();
console.log(watch(shared), shared.length);
const path: i32[] = [];
const all: i32[] = [];
walk(1, path, all);
console.log(path.length, all.length, all.join(" "));
lengths([1.5, 2.5]); // sw253: a parameter's length printed 0
const y: i32[] = [4, 5];
console.log(y.join(" "), setFirst(y), y.join(" ")); // sw255: each text is made in its turn

/** sw257: a copy of a 2D array holds the same rows. */
function rowsCopied(): void {
  const m: i32[][] = [[1], [2]];
  const c: i32[][] = m.slice();
  for (let i: i32 = 0; i < 20; i++) m[0].push(i);
  console.log("rowsCopied", c[0].length, c[0][20]);
}
rowsCopied();
