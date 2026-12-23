// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw273 (2026-12-23): console.log prints an object as it is AFTER every argument has run. An object,
// a class instance, a 2D array and a string-enum array were printed as they were before a later
// argument's call changed them: `console.log(p, bump(p))` printed `{ x: 1 } 2`, Deno `{ x: 2 } 2`.
enum E_75e1t {
  A = "aa",
  B = "bb",
  C = "cc",
}
const es_75e1t: E_75e1t[] = [E_75e1t.A, E_75e1t.B, E_75e1t.C];
console.log(es_75e1t, es_75e1t.pop()!);
console.log(es_75e1t, es_75e1t.shift()!, es_75e1t);
const xs_75e2t: number[] = [1, 2, 3];
console.log(xs_75e2t, xs_75e2t.pop()!);
const ss_75e2t: string[] = ["a", "b", "c"];
console.log(ss_75e2t, ss_75e2t.pop()!);
console.log(ss_75e2t, ss_75e2t.push("z"), ss_75e2t);
interface P_75e3t {
  x: number;
}
function bump_75e3t(p_75e3t: P_75e3t): number {
  p_75e3t.x += 1;
  return p_75e3t.x;
}
const p_75e3t: P_75e3t = { x: 1 };
console.log(p_75e3t, bump_75e3t(p_75e3t));
console.log(p_75e3t.x, bump_75e3t(p_75e3t), p_75e3t.x);
enum E_75e1 {
  A = "aa",
  B = "bb",
  C = "cc",
}
function run_75e1(): void {
  const es: E_75e1[] = [E_75e1.A, E_75e1.B, E_75e1.C];
  console.log(es, es.pop()!);
  console.log(es, es.shift()!, es);
}
run_75e1();
function run_75e2(): void {
  const xs: number[] = [1, 2, 3];
  console.log(xs, xs.pop()!);
  const ss: string[] = ["a", "b", "c"];
  console.log(ss, ss.pop()!);
  console.log(ss, ss.push("z"), ss);
}
run_75e2();
interface P_75e3 {
  x: number;
}
function bump_75e3(p: P_75e3): number {
  p.x += 1;
  return p.x;
}
function run_75e3(): void {
  const p: P_75e3 = { x: 1 };
  console.log(p, bump_75e3(p));
  console.log(p.x, bump_75e3(p), p.x);
}
run_75e3();
function add_77e5t(v: number): number {
  xs_77e5t.push(v);
  return xs_77e5t.length;
}
function adds_77e5t(v: string): number {
  ss_77e5t.push(v);
  return ss_77e5t.length;
}
const xs_77e5t: number[] = [1, 2, 3];
console.log(xs_77e5t, add_77e5t(4), xs_77e5t);
const ss_77e5t: string[] = ["a"];
console.log(ss_77e5t, adds_77e5t("b"), ss_77e5t);
function addRow_77e6t(): number {
  m_77e6t.push([9]);
  m_77e6t[0][0] = 7;
  return m_77e6t.length;
}
class K_77e6t {
  n: number = 1;
  inc(): number {
    this.n += 1;
    return this.n;
  }
}
const m_77e6t: number[][] = [[1], [2]];
console.log(m_77e6t, addRow_77e6t());
const k_77e6t: K_77e6t = new K_77e6t();
console.log(k_77e6t, k_77e6t.inc());
