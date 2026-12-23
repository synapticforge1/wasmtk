// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw275 (2026-12-23): a store at the end of an array, `const o: number[] = []; o[0] = 1;`, did not make
// it longer: `o.length` stayed 0 and the value landed in whatever followed the array's block. Now
// `a[a.length] = v` appends, as a push does, for every element kind, a parameter, a row, an alias.
// (A store past the end leaves holes: 9_ArrayHolesAreUndefined.)
const o_75w1t: number[] = [];
o_75w1t[0] = 1;
o_75w1t[1] = 2;
console.log(o_75w1t.length, o_75w1t);
function f_75w2t(): void {
  const o: number[] = [1, 2];
  for (let i: number = 0; i < 20; i++) {
    o[i] = i * 2;
  }
  console.log(o.length, o[19], o);
}
f_75w2t();
const s_75w3t: string[] = ["a"];
s_75w3t[1] = "b";
s_75w3t[2] = "c" + s_75w3t[1];
console.log(s_75w3t.length, s_75w3t);
function fill_75w4t(a: number[], n: number): void {
  for (let i: number = 0; i < n; i++) {
    a[i] = i;
  }
}
const k_75w4t: number[] = [];
fill_75w4t(k_75w4t, 12);
console.log(k_75w4t.length, k_75w4t[11]);
const b_75w5t: boolean[] = [];
b_75w5t[0] = true;
const g_75w5t: bigint[] = [1n];
g_75w5t[1] = 5n;
console.log(b_75w5t, g_75w5t, b_75w5t.length, g_75w5t.length);
interface P_75w6t {
  x: number;
}
const ps_75w6t: P_75w6t[] = [];
ps_75w6t[0] = { x: 4 };
ps_75w6t[1] = { x: 5 };
console.log(ps_75w6t.length, ps_75w6t[1].x);
const m_75w7t: number[][] = [[1]];
m_75w7t[1] = [2, 3];
m_75w7t[0][1] = 9;
m_75w7t[0][2] = 8;
console.log(m_75w7t.length, m_75w7t[0].length, m_75w7t);
const a_75w8t: number[] = [1, 2, 3];
const c_75w8t: number[] = a_75w8t;
for (let i: number = 3; i < 30; i++) {
  a_75w8t[i] = i;
}
console.log(c_75w8t.length, c_75w8t[29], a_75w8t.length);
class C_75w9t {
  items: number[] = [];
  put(i: number, v: number): void {
    const it: number[] = this.items;
    it[i] = v;
  }
}
const c_75w9t: C_75w9t = new C_75w9t();
for (let i: number = 0; i < 12; i++) {
  c_75w9t.put(i, i);
}
console.log(c_75w9t.items.length, c_75w9t.items[11]);
function run_75w1(): void {
  const o: number[] = [];
  o[0] = 1;
  o[1] = 2;
  console.log(o.length, o);
}
run_75w1();
function f_75w2(): void {
  const o: number[] = [1, 2];
  for (let i: number = 0; i < 20; i++) {
    o[i] = i * 2;
  }
  console.log(o.length, o[19], o);
}
function run_75w2(): void {
  f_75w2();
}
run_75w2();
function run_75w3(): void {
  const s: string[] = ["a"];
  s[1] = "b";
  s[2] = "c" + s[1];
  console.log(s.length, s);
}
run_75w3();
function fill_75w4(a: number[], n: number): void {
  for (let i: number = 0; i < n; i++) {
    a[i] = i;
  }
}
function run_75w4(): void {
  const k: number[] = [];
  fill_75w4(k, 12);
  console.log(k.length, k[11]);
}
run_75w4();
function run_75w5(): void {
  const b: boolean[] = [];
  b[0] = true;
  const g: bigint[] = [1n];
  g[1] = 5n;
  console.log(b, g, b.length, g.length);
}
run_75w5();
interface P_75w6 {
  x: number;
}
function run_75w6(): void {
  const ps: P_75w6[] = [];
  ps[0] = { x: 4 };
  ps[1] = { x: 5 };
  console.log(ps.length, ps[1].x);
}
run_75w6();
function run_75w7(): void {
  const m: number[][] = [[1]];
  m[1] = [2, 3];
  m[0][1] = 9;
  m[0][2] = 8;
  console.log(m.length, m[0].length, m);
}
run_75w7();
function run_75w8(): void {
  const a: number[] = [1, 2, 3];
  const c: number[] = a;
  for (let i: number = 3; i < 30; i++) {
    a[i] = i;
  }
  console.log(c.length, c[29], a.length);
}
run_75w8();
class C_75w9 {
  items: number[] = [];
  put(i: number, v: number): void {
    const it: number[] = this.items;
    it[i] = v;
  }
}
function run_75w9(): void {
  const c: C_75w9 = new C_75w9();
  for (let i: number = 0; i < 12; i++) {
    c.put(i, i);
  }
  console.log(c.items.length, c.items[11]);
}
run_75w9();
function f_76x1t(): void {
  const k: number[] = [1, 2];
  k[2] = 3;
  k[1] += 5;
  k[0]++;
  --k[2];
  k[3] = k.length;
  console.log(k, k.length);
}
f_76x1t();
f_76x1t();
const xs_76x2t: number[] = [1, 2, 3];
const out_76x2t: number[] = [];
const names_76x2t: string[] = [];
xs_76x2t.forEach((v: number, i: number): void => {
  out_76x2t[i] = v * 2;
  names_76x2t[i] = "n" + v;
});
console.log(out_76x2t, names_76x2t, out_76x2t.length);
const m_76x3t: string[][] = [["a"], []];
m_76x3t[0][1] = "b";
m_76x3t[1][0] = "c";
m_76x3t[2] = ["d"];
console.log(m_76x3t, m_76x3t.length, m_76x3t[0].length);
const m_76x4t: number[][] = [[1, 2], [3]];
const r_76x4t: number[] = m_76x4t[1];
for (let i: number = 1; i < 12; i++) {
  m_76x4t[1][i] = i;
}
console.log(r_76x4t.length, r_76x4t[11], m_76x4t[1].length);
for (const row of m_76x4t) {
  row[row.length] = 7;
}
console.log(m_76x4t[0], m_76x4t[1].length, r_76x4t.length);
interface B_76x5t {
  items: number[];
}
function put_76x5t(b_76x5t: B_76x5t, v: number): void {
  const it: number[] = b_76x5t.items;
  it[it.length] = v;
}
const b_76x5t: B_76x5t = { items: [] };
for (let i: number = 0; i < 10; i++) {
  put_76x5t(b_76x5t, i);
}
console.log(b_76x5t.items.length, b_76x5t.items[9]);
function sieve_76x6t(n: number): number {
  const flags: boolean[] = [];
  for (let i: number = 0; i <= n; i++) {
    flags[i] = true;
  }
  let c: number = 0;
  for (let i: number = 2; i <= n; i++) {
    if (flags[i]) {
      c++;
      for (let j: number = i * 2; j <= n; j += i) {
        flags[j] = false;
      }
    }
  }
  return c;
}
console.log(sieve_76x6t(100), sieve_76x6t(1000));
function swap_76x9t(a: number[], i: number, j: number): void {
  const t: number = a[i];
  a[i] = a[j];
  a[j] = t;
}
function fillTo_76x9t(a: number[], n: number): number[] {
  for (let i: number = a.length; i < n; i++) {
    a[i] = n - i;
  }
  return a;
}
const k_76x9t: number[] = [3, 1];
swap_76x9t(k_76x9t, 0, 1);
const r_76x9t: number[] = fillTo_76x9t(k_76x9t, 20);
console.log(k_76x9t.length, r_76x9t.length, k_76x9t[19], k_76x9t[0]);
const u_76y2t: Uint8Array = new Uint8Array(4);
u_76y2t[1] = 7;
const s_76y2t: number[] = [1, 2];
const t_76y2t: [number, number] = [1, 2];
t_76y2t[1] = 5;
s_76y2t[1] = 4;
console.log(u_76y2t[1], s_76y2t, t_76y2t[1]);
const a_76y3t: number[] = [1, 2, 3];
const i_76y3t: number = 1;
a_76y3t[i_76y3t + 1] = a_76y3t[i_76y3t] + a_76y3t[i_76y3t - 1];
a_76y3t[a_76y3t.length] = a_76y3t.length;
a_76y3t[a_76y3t.length - 1] *= 2;
console.log(a_76y3t);
function f_76x1(): void {
  const k: number[] = [1, 2];
  k[2] = 3;
  k[1] += 5;
  k[0]++;
  --k[2];
  k[3] = k.length;
  console.log(k, k.length);
}
function run_76x1(): void {
  f_76x1();
  f_76x1();
}
run_76x1();
function run_76x2(): void {
  const xs: number[] = [1, 2, 3];
  const out: number[] = [];
  const names: string[] = [];
  xs.forEach((v: number, i: number): void => {
    out[i] = v * 2;
    names[i] = "n" + v;
  });
  console.log(out, names, out.length);
}
run_76x2();
function run_76x3(): void {
  const m: string[][] = [["a"], []];
  m[0][1] = "b";
  m[1][0] = "c";
  m[2] = ["d"];
  console.log(m, m.length, m[0].length);
}
run_76x3();
function run_76x4(): void {
  const m: number[][] = [[1, 2], [3]];
  const r: number[] = m[1];
  for (let i: number = 1; i < 12; i++) {
    m[1][i] = i;
  }
  console.log(r.length, r[11], m[1].length);
  for (const row of m) {
    row[row.length] = 7;
  }
  console.log(m[0], m[1].length, r.length);
}
run_76x4();
interface B_76x5 {
  items: number[];
}
function put_76x5(b: B_76x5, v: number): void {
  const it: number[] = b.items;
  it[it.length] = v;
}
function run_76x5(): void {
  const b: B_76x5 = { items: [] };
  for (let i: number = 0; i < 10; i++) {
    put_76x5(b, i);
  }
  console.log(b.items.length, b.items[9]);
}
run_76x5();
function sieve_76x6(n: number): number {
  const flags: boolean[] = [];
  for (let i: number = 0; i <= n; i++) {
    flags[i] = true;
  }
  let c: number = 0;
  for (let i: number = 2; i <= n; i++) {
    if (flags[i]) {
      c++;
      for (let j: number = i * 2; j <= n; j += i) {
        flags[j] = false;
      }
    }
  }
  return c;
}
function run_76x6(): void {
  console.log(sieve_76x6(100), sieve_76x6(1000));
}
run_76x6();
function swap_76x9(a: number[], i: number, j: number): void {
  const t: number = a[i];
  a[i] = a[j];
  a[j] = t;
}
function fillTo_76x9(a: number[], n: number): number[] {
  for (let i: number = a.length; i < n; i++) {
    a[i] = n - i;
  }
  return a;
}
function run_76x9(): void {
  const k: number[] = [3, 1];
  swap_76x9(k, 0, 1);
  const r: number[] = fillTo_76x9(k, 20);
  console.log(k.length, r.length, k[19], k[0]);
}
run_76x9();
function run_76y2(): void {
  const u: Uint8Array = new Uint8Array(4);
  u[1] = 7;
  const s: number[] = [1, 2];
  const t: [number, number] = [1, 2];
  t[1] = 5;
  s[1] = 4;
  console.log(u[1], s, t[1]);
}
run_76y2();
function run_76y3(): void {
  const a: number[] = [1, 2, 3];
  const i: number = 1;
  a[i + 1] = a[i] + a[i - 1];
  a[a.length] = a.length;
  a[a.length - 1] *= 2;
  console.log(a);
}
run_76y3();
function add_76x8t(v: number): void {
  g_76x8t[g_76x8t.length] = v;
}
let g_76x8t: number[] = [];
for (let i: number = 0; i < 10; i++) {
  add_76x8t(i);
}
console.log(g_76x8t.length, g_76x8t[9]);
g_76x8t = [5];
g_76x8t[1] = 6;
console.log(g_76x8t);
const a_83z1t: number[] = [1, 2, 3];
const c_83z1t: number[] = a_83z1t;
for (let i: number = 3; i < 30; i++) {
  a_83z1t[i] = i;
}
c_83z1t[0] = 99;
c_83z1t[c_83z1t.length] = 5;
c_83z1t[1] += 40;
console.log(a_83z1t[0], a_83z1t[1], a_83z1t.length, c_83z1t[0], c_83z1t[30]);
function grow_83z2t(a: number[], n: number): void {
  for (let i: number = a.length; i < n; i++) {
    a[i] = i;
  }
}
function setFirst_83z2t(a: string[], b: string[]): void {
  for (let i: number = 1; i < 20; i++) {
    a[i] = "s" + i;
  }
  b[0] = "changed";
  b[b.length] = "end";
}
const k_83z2t: number[] = [7];
grow_83z2t(k_83z2t, 25);
k_83z2t[0] = 70;
k_83z2t[25] = 26;
console.log(k_83z2t[0], k_83z2t[24], k_83z2t.length);
const s_83z2t: string[] = ["first"];
setFirst_83z2t(s_83z2t, s_83z2t);
console.log(s_83z2t[0], s_83z2t[19], s_83z2t[20], s_83z2t.length);
function local_83z3t(n: number): number {
  const o: number[] = [1, 2];
  const p: number[] = o;
  for (let i: number = 2; i < n; i++) {
    o[i] = i;
  }
  p[1] = 50;
  p[p.length] = 9;
  return o[1] + o.length;
}
console.log(local_83z3t(20), local_83z3t(3));
function run_83z1(): void {
  const a: number[] = [1, 2, 3];
  const c: number[] = a;
  for (let i: number = 3; i < 30; i++) {
    a[i] = i;
  }
  c[0] = 99;
  c[c.length] = 5;
  c[1] += 40;
  console.log(a[0], a[1], a.length, c[0], c[30]);
}
run_83z1();
function grow_83z2(a: number[], n: number): void {
  for (let i: number = a.length; i < n; i++) {
    a[i] = i;
  }
}
function setFirst_83z2(a: string[], b: string[]): void {
  for (let i: number = 1; i < 20; i++) {
    a[i] = "s" + i;
  }
  b[0] = "changed";
  b[b.length] = "end";
}
function run_83z2(): void {
  const k: number[] = [7];
  grow_83z2(k, 25);
  k[0] = 70;
  k[25] = 26;
  console.log(k[0], k[24], k.length);
  const s: string[] = ["first"];
  setFirst_83z2(s, s);
  console.log(s[0], s[19], s[20], s.length);
}
run_83z2();
function local_83z3(n: number): number {
  const o: number[] = [1, 2];
  const p: number[] = o;
  for (let i: number = 2; i < n; i++) {
    o[i] = i;
  }
  p[1] = 50;
  p[p.length] = 9;
  return o[1] + o.length;
}
function run_83z3(): void {
  console.log(local_83z3(20), local_83z3(3));
}
run_83z3();
function ext_84q1t(v: number): void {
  base_84q1t[base_84q1t.length] = v;
  names_84q1t[names_84q1t.length] = "n" + v;
}
const base_84q1t: number[] = [1, 2];
const names_84q1t: string[] = ["a"];
ext_84q1t(3);
ext_84q1t(4);
console.log(base_84q1t, base_84q1t.length, names_84q1t);
function tail_84q2t(n: number): number {
  const k: number[] = [5, 6];
  let i: number = k.length;
  while (i < n) {
    k[i] = i;
    i++;
  }
  return k[n - 1] + k.length;
}
console.log(tail_84q2t(2), tail_84q2t(12));
function has_84q3t(a?: number): string {
  return a == null ? "none" : "some";
}
const w_84q3t: number[] = [1];
w_84q3t[2] = 3;
console.log(has_84q3t(w_84q3t[1] + 1), has_84q3t(w_84q3t[1]), has_84q3t(w_84q3t[0]), has_84q3t());
