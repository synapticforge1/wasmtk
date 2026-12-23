// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw269 (2026-12-23): an array, object or tuple literal of constants was ONE block laid out at compile
// time, not a new object each time it runs: in a function called twice or a loop, `const k = [7, 8];
// k[0] = 9;` read 9 the second time, `return k` gave every caller one array, `all.push({ x: 1 })`
// pushed one object. A variable that is only read keeps the one block (69s6, 71b5).
function f_69p3(): void {
  const k: number[] = [7, 8];
  console.log(k[0]);
  k[0] = 9;
  k[1] += 1;
  console.log(k);
}
function run_69p3(): void {
  f_69p3();
  f_69p3();
}
run_69p3();
function run_69p4(): void {
  for (let i: number = 0; i < 2; i++) {
    const s: string[] = ["a", "b"];
    console.log(s[0]);
    s[0] = "z" + i;
    console.log(s);
  }
}
run_69p4();
interface P_69p5 {
  x: number;
}
function f_69p5(): void {
  const ps: P_69p5[] = [{ x: 1 }];
  console.log(ps[0].x);
  ps[0].x = 7;
}
function run_69p5(): void {
  for (let i: number = 0; i < 2; i++) {
    const p: P_69p5 = { x: 1 };
    console.log(p.x);
    p.x = 5;
  }
  f_69p5();
  f_69p5();
}
run_69p5();
function f_69p6(): number[] {
  const k: number[] = [1, 2];
  return k;
}
function run_69p6(): void {
  const a: number[] = f_69p6();
  const b: number[] = f_69p6();
  a[0] = 50;
  console.log(a, b);
}
run_69p6();
function g_69p7(a: number[]): void {
  a[0] = 9;
}
function f_69p7(): void {
  const k: number[] = [7, 8];
  console.log(k[0]);
  g_69p7(k);
}
function run_69p7(): void {
  f_69p7();
  f_69p7();
}
run_69p7();
function run_69p8(): void {
  const all: number[][] = [];
  for (let i: number = 0; i < 2; i++) {
    const k: number[] = [0, 1];
    k[0] = i;
    all.push(k);
  }
  console.log(all);
}
run_69p8();
function f_69q1(): void {
  const t: [number, number] = [1, 2];
  console.log(t[0]);
  t[0] = 9;
}
function run_69q1(): void {
  f_69q1();
  f_69q1();
}
run_69q1();
function f_69q2(): void {
  const k: number[] = [3, 1, 2];
  console.log(k[0]);
  k.sort();
  console.log(k);
}
function run_69q2(): void {
  f_69q2();
  f_69q2();
}
run_69q2();
interface P_69r3 {
  x: number;
}
function g_69r3(p: P_69r3): number {
  p.x += 1;
  return p.x;
}
function f_69r3(): number {
  return g_69r3({ x: 1 });
}
function run_69r3(): void {
  f_69r3();
  console.log(f_69r3(), g_69r3({ x: 1 }));
  for (let i: number = 0; i < 2; i++) {
    console.log(g_69r3({ x: 1 }));
  }
}
run_69r3();
function g_69r4(a: string[]): string {
  a[0] += "!";
  return a[0];
}
function f_69r4(): string {
  return g_69r4(["x", "y"]);
}
function run_69r4(): void {
  f_69r4();
  console.log(f_69r4());
  for (let i: number = 0; i < 2; i++) {
    console.log(g_69r4(["x", "y"]));
  }
}
run_69r4();
interface P_69r6 {
  x: number;
}
function mk_69r6(): P_69r6 {
  return { x: 1 };
}
function run_69r6(): void {
  const a: P_69r6 = mk_69r6();
  const b: P_69r6 = mk_69r6();
  a.x = 4;
  console.log(a.x, b.x);
}
run_69r6();
function fact_69r7(n: number): number {
  const box: number[] = [0, 0];
  box[0] = n;
  if (n <= 1) return 1;
  const r: number = fact_69r7(n - 1);
  return box[0] * r;
}
function run_69r7(): void {
  console.log(fact_69r7(5));
}
run_69r7();
interface P_69r8 {
  x: number;
}
function fact_69r8(n: number): number {
  const box: P_69r8 = { x: 0 };
  box.x = n;
  if (n <= 1) return 1;
  const r: number = fact_69r8(n - 1);
  return box.x * r;
}
function run_69r8(): void {
  console.log(fact_69r8(5));
}
run_69r8();
interface P_69r9 {
  x: number;
}
function f_69r9(): void {
  const p: P_69r9 = { x: 1 };
  const ps: P_69r9[] = [p, { x: 2 }];
  ps[0].x = 3;
  ps[1].x += 1;
  console.log(p.x, ps[1].x);
}
function run_69r9(): void {
  f_69r9();
  f_69r9();
}
run_69r9();
function f_69s1(): void {
  const k: number[] = [1, 2];
  const j: number[] = k;
  j[0] = 5;
  console.log(k);
}
function run_69s1(): void {
  f_69s1();
  f_69s1();
}
run_69s1();
function f_69s3(): void {
  const k: number[] = [0, 2];
  const xs: number[] = [1, 2, 3];
  xs.forEach((v: number): void => {
    k[0] += v;
  });
  console.log(k);
}
function run_69s3(): void {
  f_69s3();
  f_69s3();
}
run_69s3();
type Pair_69s4 = [number, number];
function f_69s4(): Pair_69s4 {
  const t: Pair_69s4 = [1, 2];
  return t;
}
function run_69s4(): void {
  const a: Pair_69s4 = f_69s4();
  const b: Pair_69s4 = f_69s4();
  a[0] = 7;
  console.log(a[0], b[0]);
}
run_69s4();
interface P_69s5 {
  x: number;
  ok: boolean;
  n: number | null;
}
function f_69s5(): P_69s5 {
  const p: P_69s5 = { x: 1, ok: true, n: null };
  return p;
}
function run_69s5(): void {
  const a: P_69s5 = f_69s5();
  const b: P_69s5 = f_69s5();
  a.x = 3;
  a.ok = false;
  a.n = 4;
  console.log(a.x, b.x, a.ok, b.ok, a.n === null, b.n === null);
}
run_69s5();
function f_69s6(i: number): string {
  const names: string[] = ["a", "b", "c"];
  const w: number[] = [1, 2, 3];
  let t: number = 0;
  for (const v of w) {
    t += v;
  }
  return names[i] + w.length + t + w[1];
}
function run_69s6(): void {
  console.log(f_69s6(0), f_69s6(1));
}
run_69s6();
type S_69t1 = { kind: "a"; n: number } | { kind: "b"; m: number };
function mk_69t1(): S_69t1 {
  const s: S_69t1 = { kind: "a", n: 1 };
  return s;
}
function run_69t1(): void {
  const x: S_69t1 = mk_69t1();
  const y: S_69t1 = mk_69t1();
  if (x.kind === "a") {
    x.n = 9;
  }
  if (y.kind === "a") {
    console.log(y.n);
  }
}
run_69t1();
function f_69t2(): string[] {
  return ["a", "b"];
}
function run_69t2(): void {
  const a: string[] = f_69t2();
  const b: string[] = f_69t2();
  a[0] = "z";
  console.log(a, b);
}
run_69t2();
interface P_69t3 {
  x: number;
}
function run_69t3(): void {
  const ps: P_69t3[] = [{ x: 0 }, { x: 0 }];
  for (let i: number = 0; i < 2; i++) {
    ps[i] = { x: 1 };
  }
  ps[0].x = 8;
  console.log(ps[0].x, ps[1].x);
}
run_69t3();
interface P_69t6 {
  x: number;
}
function f_69t6(n: number): P_69t6 {
  if (n > 0) {
    const p: P_69t6 = { x: 1 };
    p.x += n;
    return p;
  }
  const p: P_69t6 = { x: 1 };
  return p;
}
function run_69t6(): void {
  console.log(f_69t6(1).x, f_69t6(0).x, f_69t6(2).x, f_69t6(0).x);
}
run_69t6();
class C_70a4 {
  items: number[] = [1, 2];
  tags: string[] = ["a"];
  add(n: number): void {
    this.items.push(n);
    this.tags.push("q" + n);
  }
}
function run_70a4(): void {
  const a: C_70a4 = new C_70a4();
  const b: C_70a4 = new C_70a4();
  a.add(5);
  console.log(a.items, b.items, a.tags, b.tags);
}
run_70a4();
function f_70b1(): void {
  const k: boolean[] = [false, false];
  k[1] = !k[1];
  console.log(k);
  const b: bigint[] = [1n, 2n];
  b[0] += 5n;
  console.log(b);
}
function run_70b1(): void {
  f_70b1();
  f_70b1();
}
run_70b1();
interface P_70b2 {
  x: number;
}
function f_70b2(n: number): void {
  const ps: P_70b2[] = [{ x: 1 }, { x: n }];
  for (const p of ps) {
    p.x += 1;
  }
  console.log(ps[0].x, ps[1].x);
}
function run_70b2(): void {
  f_70b2(3);
  f_70b2(4);
}
run_70b2();
interface P_70b9 {
  x: number;
}
function f_70b9(): void {
  let p: P_70b9 = { x: 1 };
  const all: P_70b9[] = [];
  for (let i: number = 0; i < 2; i++) {
    all.push(p);
    p = all[0];
    p.x += 1;
  }
  console.log(p.x);
}
function run_70b9(): void {
  f_70b9();
  f_70b9();
}
run_70b9();
class C_71a1 {
  n: number = 0;
  m(v: number): number {
    const k: number[] = [1, 2];
    k[0] += v;
    return k[0];
  }
  s(v: number): number {
    const t: [number, number] = [1, 2];
    t[0] += v;
    return t[0] + t[1];
  }
}
function run_71a1(): void {
  const c: C_71a1 = new C_71a1();
  console.log(c.m(1), c.m(1), c.s(1), c.s(1));
}
run_71a1();
function run_71a2(): void {
  for (let i: number = 0; i < 2; i++) {
    const k: number[] = [1, 2];
    k[0] += 1;
    console.log(k[0]);
  }
}
run_71a2();
interface P_71a6 {
  x: number;
}
function sum_71a6(ps: P_71a6[]): number {
  let t: number = 0;
  for (let i: number = 0; i < ps.length; i++) {
    t += ps[i].x;
    ps[i].x = 0;
  }
  return t;
}
function f_71a6(): number {
  const ps: P_71a6[] = [{ x: 1 }, { x: 2 }];
  return sum_71a6(ps);
}
function run_71a6(): void {
  console.log(f_71a6(), f_71a6());
}
run_71a6();
function f_71a8(): number {
  const k: number[] = [1, 2];
  let i: number = 0;
  while (i < 2) {
    const j: number[] = [0];
    j[0] += i + 1;
    k[i] += j[0];
    i++;
  }
  return k[0] * 10 + k[1];
}
function run_71a8(): void {
  console.log(f_71a8(), f_71a8());
}
run_71a8();
interface P_71a9 {
  x: number;
  o: number | null;
}
function f_71a9(b: boolean): void {
  const p: P_71a9 = { x: 1, o: 3 };
  if (b) p.o = null;
  console.log(p.o === null, p.x);
}
function run_71a9(): void {
  f_71a9(true);
  f_71a9(false);
}
run_71a9();
function f_71b1(): void {
  const k: number[] = [1, 2];
  k[0]++;
  --k[1];
  console.log(k[0], k[1]);
}
function run_71b1(): void {
  f_71b1();
  f_71b1();
}
run_71b1();
interface P_71b2 {
  x: number;
}
function f_71b2(n: number): void {
  const p: P_71b2 = { x: 1 };
  switch (n) {
    case 1:
      p.x = 7;
      break;
    default:
      break;
  }
  console.log(p.x);
}
function run_71b2(): void {
  f_71b2(1);
  f_71b2(2);
}
run_71b2();
interface P_71b4 {
  x: number;
}
function run_71b4(): void {
  const all: P_71b4[] = [];
  for (let i: number = 0; i < 2; i++) {
    all.push({ x: 1 });
    all.unshift({ x: 5 });
    all.splice(1, 0, { x: 7 });
  }
  all[0].x = 0;
  all[1].x = 3;
  let t: string = "";
  for (const p of all) {
    t += p.x + " ";
  }
  console.log(t);
}
run_71b4();
interface P_70a1t {
  x: number;
  s: string;
}
function f_70a1t(): void {
  pushed.push({ x: 1, s: "a" });
}
const pushed: P_70a1t[] = [];
f_70a1t();
f_70a1t();
pushed[0].x = 5;
console.log(pushed[0].x, pushed[1].x, pushed[0].s, pushed[1].s);
interface P_69p9t {
  x: number;
}
const all: P_69p9t[] = [];
for (let i: number = 0; i < 3; i++) {
  const p: P_69p9t = { x: 1 };
  p.x += i;
  all.push(p);
}
console.log(all[0].x, all[2].x);
interface P_70b3t {
  x: number;
  y: number;
}
for (let i: number = 0; i < 2; i++) {
  const p: P_70b3t = { x: 1, y: i * 2 };
  p.x += 5;
  p.y += 1;
  console.log(p.x, p.y);
}
const q3: P_70b3t = { x: 1, y: 2 };
q3.x += 5;
console.log(q3.x, q3);
interface I_72a1 {
  v: number;
}
interface O_72a1 {
  i: I_72a1;
  ns: number[];
  tags: string[];
}
function bump_72a1(i: I_72a1): void {
  i.v += 1;
}
function mk_72a1(): O_72a1 {
  const o: O_72a1 = { i: { v: 1 }, ns: [1, 2], tags: ["a"] };
  return o;
}
function run_72a1(): void {
  const a: O_72a1 = mk_72a1();
  const b: O_72a1 = mk_72a1();
  bump_72a1(a.i);
  const n: number[] = a.ns;
  n[0] = 8;
  const s: string[] = a.tags;
  s[0] = "z";
  console.log(a.i.v, b.i.v);
  console.log(a.ns, b.ns);
  console.log(a.tags, b.tags);
}
run_72a1();
function g_72a2(n: number, k: number[]): number {
  k[0] += n;
  return k[0];
}
function f_72a2(): void {
  const k: number[] = [1, 2];
  console.log(g_72a2(1, k));
}
function run_72a2(): void {
  f_72a2();
  f_72a2();
}
run_72a2();
function f_72a3(): void {
  const k: number[] = [1, 2];
  ++k[0];
  console.log(k[0]);
}
function run_72a3(): void {
  f_72a3();
  f_72a3();
}
run_72a3();
interface P_72b1 {
  x: number;
}
function f_72b1(n: number): number {
  const ps: P_72b1[] = [{ x: n }, { x: 1 }];
  if (n > 0) f_72b1(n - 1);
  return ps[0].x + ps[1].x;
}
function run_72b1(): void {
  console.log(f_72b1(3), f_72b1(0));
}
run_72b1();
interface P_72b2 {
  x: number;
}
function f_72b2(n: number): number {
  const q: P_72b2 = { x: 4 };
  const ps: P_72b2[] = [{ x: 1 }, q];
  q.x += n;
  return ps[1].x + ps[0].x;
}
function run_72b2(): void {
  console.log(f_72b2(3), f_72b2(0));
}
run_72b2();
interface P_72b3 {
  x: number;
}
function run_72b3(): void {
  for (let i: number = 0; i < 2; i++) {
    const x: number = i;
    const ps: P_72b3[] = [{ x }, { x: 2 }];
    const es: P_72b3[] = [];
    console.log(ps[0].x, ps[1].x, es.length);
  }
}
run_72b3();
interface P_72b4 {
  x: number;
  o: number | null;
}
function f_72b4(n: number): string {
  const ps: P_72b4[] = [
    { x: 1, o: null },
    { x: 2, o: 5 },
  ];
  let s: string = "";
  for (let i: number = 0; i < ps.length; i++) {
    s += ps[i].x + ",";
  }
  return s + n;
}
function run_72b4(): void {
  console.log(f_72b4(3), f_72b4(0));
}
run_72b4();
interface P_72b5 {
  x: number;
}
function f_72b5(): number {
  const ps: P_72b5[] = [{ x: 1 }, { x: 2 }];
  let t: number = 0;
  for (const p of ps) {
    p.x += 1;
    t += p.x;
  }
  return t;
}
function run_72b5(): void {
  console.log(f_72b5(), f_72b5());
}
run_72b5();
for (let i: number = 0; i < 2; i++) {
  const w: number[] = [1, 2];
  w[1] += i + 1;
  const ws: string[] = ["a"];
  ws[0] += "b";
  console.log(w, ws);
}
interface Q_72a5t {
  v: number;
}
interface N_72a5t {
  q: Q_72a5t;
}
function bump_72a5t(q: Q_72a5t): number {
  q.v += 1;
  return q.v;
}
for (let i: number = 0; i < 2; i++) {
  const o: N_72a5t = { q: { v: 1 } };
  console.log(bump_72a5t(o.q));
}
interface P_71a3t {
  x: number;
}
async function f_71a3t(): Promise<number> {
  const p: P_71a3t = { x: 1 };
  const k: number[] = [1];
  p.x += 1;
  k[0] += 1;
  return p.x + k[0];
}
async function main_71a3t(): Promise<void> {
  const a: number = await f_71a3t();
  const b: number = await f_71a3t();
  console.log(a, b);
}
main_71a3t();
