// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw275, sw277, sw278 (2026-12-23, owner: "Full A"): a store past the end of a number array,
// `o[3] = 5` of a one-element array, leaves holes that read `undefined`, as in JavaScript: through the
// array, an alias, a parameter, a row, `for…of`, `??`, `typeof`, a template and `join`. A
// callback's `v: number | undefined` tests right; arithmetic on a hole is NaN and stays a number
// when stored. (Deno prints a whole holey array as `<2 empty items>`, wasic as `undefined`: no
// case prints one.)
const o_86v1t: number[] = [1];
o_86v1t[3] = 5;
console.log(o_86v1t.length, o_86v1t[0], o_86v1t[1], o_86v1t[2], o_86v1t[3]);
console.log(
  o_86v1t[1] === undefined,
  o_86v1t[3] === undefined,
  o_86v1t[2] ?? 7,
  typeof o_86v1t[1],
  typeof o_86v1t[3],
);
console.log(`${o_86v1t[1]}|${o_86v1t[3]}`, String(o_86v1t[2]), o_86v1t[1] + 1);
let n_86v1t: number = 0;
let holes_86v1t: number = 0;
for (const v of o_86v1t) {
  if (v === undefined) holes_86v1t++;
  else n_86v1t += v;
}
console.log(n_86v1t, holes_86v1t);
function gap_86v2t(a: number[], i: number, v: number): void {
  a[i] = v;
}
function isU_86v2t(a: number[], i: number): boolean {
  return a[i] === undefined;
}
const k_86v2t: number[] = [];
gap_86v2t(k_86v2t, 2, 9);
const c_86v2t: number[] = k_86v2t;
console.log(
  k_86v2t.length,
  isU_86v2t(k_86v2t, 0),
  isU_86v2t(k_86v2t, 2),
  isU_86v2t(k_86v2t, 5),
  c_86v2t[1],
  c_86v2t[2],
);
gap_86v2t(k_86v2t, 0, 4);
console.log(c_86v2t[0], c_86v2t[1] === undefined, k_86v2t.length);
const s_86v5t: string[] = ["a"];
const b_86v5t: number[] = [1, 2];
b_86v5t[2] = 3;
let t_86v5t: number = 0;
for (const v of b_86v5t) {
  t_86v5t += v * 2;
}
const m_86v5t: number[][] = [[1]];
m_86v5t[0][2] = 7;
console.log(t_86v5t, b_86v5t, m_86v5t[0][1], m_86v5t[0][2], m_86v5t[0].length, s_86v5t);
function opt_86v6t(a?: number): string {
  return a === undefined ? "none" : "some";
}
const o_86v6t: number[] = [1, 2];
o_86v6t[4] = 5;
const x_86v6t: number = o_86v6t[3];
const y_86v6t: number = o_86v6t[3] + 1;
console.log(y_86v6t === undefined, o_86v6t.join(","), o_86v6t.indexOf(5), o_86v6t.includes(2));
const d_86v6t: number[] = o_86v6t.map((v: number): number => v * 2);
console.log(d_86v6t[0], d_86v6t[4], d_86v6t.length, o_86v6t.slice(1, 4).length);
console.log(
  opt_86v6t(o_86v6t[1]),
  opt_86v6t(o_86v6t[9]),
  opt_86v6t(o_86v6t[0] + 1),
  opt_86v6t(),
  opt_86v6t(o_86v6t[3]),
  opt_86v6t(o_86v6t[3] + 1),
);
o_86v6t[0] = o_86v6t[1] + 1;
console.log(o_86v6t[0] === undefined, o_86v6t[1] === undefined);
class Box_86v7t {
  vals: number[] = [];
  put(i: number, v: number): void {
    const a: number[] = this.vals;
    a[i] = v;
  }
}
const b_86v7t: Box_86v7t = new Box_86v7t();
b_86v7t.put(2, 8);
const r_86v7t: number[] = b_86v7t.vals;
console.log(r_86v7t.length, r_86v7t[0] === undefined, r_86v7t[2]);
const bi_86v7t: bigint[] = [1n];
bi_86v7t[1] = 2n;
const st_86v7t: string[] = [];
st_86v7t[0] = "z";
console.log(bi_86v7t, st_86v7t);
const zs_86v8t: number[] = [1.5, -0, 0];
for (const z of zs_86v8t) console.log(z);
for (const z of zs_86v8t) console.log("v", z, z + 1);
const nz_86v8t: number | undefined = -0;
console.log(nz_86v8t);
console.log("n", nz_86v8t, `${nz_86v8t}`, zs_86v8t[1], `${zs_86v8t[1]}`);
function run_86v1(): void {
  const o: number[] = [1];
  o[3] = 5;
  console.log(o.length, o[0], o[1], o[2], o[3]);
  console.log(o[1] === undefined, o[3] === undefined, o[2] ?? 7, typeof o[1], typeof o[3]);
  console.log(`${o[1]}|${o[3]}`, String(o[2]), o[1] + 1);
  let n: number = 0;
  let holes: number = 0;
  for (const v of o) {
    if (v === undefined) holes++;
    else n += v;
  }
  console.log(n, holes);
}
run_86v1();
function gap_86v2(a: number[], i: number, v: number): void {
  a[i] = v;
}
function isU_86v2(a: number[], i: number): boolean {
  return a[i] === undefined;
}
function run_86v2(): void {
  const k: number[] = [];
  gap_86v2(k, 2, 9);
  const c: number[] = k;
  console.log(k.length, isU_86v2(k, 0), isU_86v2(k, 2), isU_86v2(k, 5), c[1], c[2]);
  gap_86v2(k, 0, 4);
  console.log(c[0], c[1] === undefined, k.length);
}
run_86v2();
function run_86v5(): void {
  const s: string[] = ["a"];
  const b: number[] = [1, 2];
  b[2] = 3;
  let t: number = 0;
  for (const v of b) {
    t += v * 2;
  }
  const m: number[][] = [[1]];
  m[0][2] = 7;
  console.log(t, b, m[0][1], m[0][2], m[0].length, s);
}
run_86v5();
function opt_86v6(a?: number): string {
  return a === undefined ? "none" : "some";
}
function run_86v6(): void {
  const o: number[] = [1, 2];
  o[4] = 5;
  const x: number = o[3];
  const y: number = o[3] + 1;
  console.log(y === undefined, o.join(","), o.indexOf(5), o.includes(2));
  const d: number[] = o.map((v: number): number => v * 2);
  console.log(d[0], d[4], d.length, o.slice(1, 4).length);
  console.log(
    opt_86v6(o[1]),
    opt_86v6(o[9]),
    opt_86v6(o[0] + 1),
    opt_86v6(),
    opt_86v6(o[3]),
    opt_86v6(o[3] + 1),
  );
  o[0] = o[1] + 1;
  console.log(o[0] === undefined, o[1] === undefined);
}
run_86v6();
class Box_86v7 {
  vals: number[] = [];
  put(i: number, v: number): void {
    const a: number[] = this.vals;
    a[i] = v;
  }
}
function run_86v7(): void {
  const b: Box_86v7 = new Box_86v7();
  b.put(2, 8);
  const r: number[] = b.vals;
  console.log(r.length, r[0] === undefined, r[2]);
  const bi: bigint[] = [1n];
  bi[1] = 2n;
  const st: string[] = [];
  st[0] = "z";
  console.log(bi, st);
}
run_86v7();
function run_86v8(): void {
  const zs: number[] = [1.5, -0, 0];
  for (const z of zs) console.log(z);
  for (const z of zs) console.log("v", z, z + 1);
  const nz: number | undefined = -0;
  console.log(nz);
  console.log("n", nz, `${nz}`, zs[1], `${zs[1]}`);
}
run_86v8();
function f_86v3t(a: number[]): void {
  console.log(a[0] === undefined, a[0], a[0] + 1);
  for (const v of a) {
    console.log(v);
  }
}
const h_86v3t: (number | undefined)[] = [undefined, undefined];
const c_86v3t: number[] = h_86v3t;
console.log(h_86v3t[0] === undefined, h_86v3t[0]);
console.log(c_86v3t[0] === undefined, c_86v3t[0]);
f_86v3t(h_86v3t);
const g_86v4t: (number | undefined)[] = [1];
g_86v4t.push(undefined);
g_86v4t.push(3);
console.log(g_86v4t, g_86v4t[1], g_86v4t[1] === undefined, g_86v4t.length);
let n_86v4t: number = 0;
g_86v4t.forEach((v: number | undefined): void => {
  if (v !== undefined) n_86v4t += v;
});
console.log(n_86v4t, g_86v4t.join("-"), g_86v4t.indexOf(3));
const o_87l1t: number[] = [1];
o_87l1t[2] = 5;
const a_87l1t: number[] = [0, 0];
a_87l1t[0] = o_87l1t[1] + 1;
a_87l1t[1] = o_87l1t[1];
a_87l1t.push(o_87l1t[1] * 2);
console.log(
  a_87l1t[0] === undefined,
  a_87l1t[1] === undefined,
  a_87l1t[2] === undefined,
  a_87l1t[0],
  a_87l1t[1],
  a_87l1t[2],
);
const y_87l1t: number = o_87l1t[1] + 1;
console.log(y_87l1t);
function run_87l1(): void {
  const o: number[] = [1];
  o[2] = 5;
  const a: number[] = [0, 0];
  a[0] = o[1] + 1;
  a[1] = o[1];
  a.push(o[1] * 2);
  console.log(a[0] === undefined, a[1] === undefined, a[2] === undefined, a[0], a[1], a[2]);
  const y: number = o[1] + 1;
  console.log(y);
}
run_87l1();
const o_76g1t: number[] = [1];
o_76g1t[3] = 5;
console.log(o_76g1t.length);
function run_76g1(): void {
  const o: number[] = [1];
  o[3] = 5;
  console.log(o.length);
}
run_76g1();
