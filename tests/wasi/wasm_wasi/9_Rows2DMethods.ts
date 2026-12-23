// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw266 (2026-12-23): the methods of a 2D array used the slots' width of the rows' ELEMENTS:
// `m.slice(1)`, `m.reverse()`, `m.every(…)` of a number[][] read 8-byte slots where a row is a
// 4-byte address. With it: a callback's array parameter knows its elements (`r[0]` read 0), a `map`
// or a `reduce` to another type than the elements' (a trap), `r === m[0]`, and rows that move.
function m_slice(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  const k: number[][] = m.slice(1);
  console.log(k.length, k[0][0], k[1][1]);
  console.log(m.slice(0, 2), m.slice(-1));
}
m_slice();
function m_rev(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  m.reverse();
  console.log(m);
  console.log(m.reverse());
}
m_rev();
function m_concat(): void {
  const m: number[][] = [[1, 2], [3]];
  const n: number[][] = [[7]];
  const k: number[][] = m.concat(n);
  console.log(k, k.length);
  console.log(m.concat([[5, 6]]));
}
m_concat();
function m_filter(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  const k: number[][] = m.filter((r: number[]): boolean => r.length > 1);
  console.log(k);
  console.log(m.filter((r: number[]): boolean => r[0] === 3));
}
m_filter();
function m_map(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  const k: number[] = m.map((r: number[]): number => r.length);
  console.log(k);
  const j: number[] = m.map((r: number[]): number => r[0] * 1.5);
  console.log(j);
  console.log(m.map((r: number[]): number => r.length));
}
m_map();
function m_mapstr(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  const k: string[] = m.map((r: number[]): string => r.join("-"));
  console.log(k);
}
m_mapstr();
function m_every(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  console.log(m.every((r: number[]): boolean => r.length > 0));
  console.log(m.some((r: number[]): boolean => r.length > 2));
  console.log(m.findIndex((r: number[]): boolean => r.length === 1));
}
m_every();
function m_sort(): void {
  const m: number[][] = [[1, 2, 3], [3], [4, 5]];
  m.sort((a: number[], b: number[]): number => a.length - b.length);
  console.log(m);
}
m_sort();
function m_reduce(): void {
  const m: number[][] = [[1, 2, 3], [3], [4, 5]];
  const t: number = m.reduce((acc: number, r: number[]): number => acc + r.length, 0);
  console.log(t);
}
m_reduce();
function m_at(): void {
  const m: number[][] = [[1, 2], [3]];
  const r: number[] = m.at(-1)!;
  console.log(r[0], r.length);
}
m_at();
function m_pop(): void {
  const m: number[][] = [[1, 2], [3]];
  const r: number[] = m.pop()!;
  console.log(r[0], r.length, m.length);
  const q: number[] = m.shift()!;
  console.log(q[1], m.length);
}
m_pop();
function m_find(): void {
  const m: number[][] = [[1, 2], [3]];
  const r: number[] = m.find((x: number[]): boolean => x.length === 1)!;
  console.log(r[0]);
}
m_find();
function m_idx(): void {
  const a: number[] = [1];
  const b: number[] = [2];
  const m: number[][] = [a, b];
  console.log(m.indexOf(b), m.includes(a), m.lastIndexOf(a));
}
m_idx();
function m_flat(): void {
  const m: number[][] = [[1, 2], [3]];
  const f: number[] = m.flat();
  console.log(f.length, f[2]);
  console.log(m.flat());
}
m_flat();
function m_pushx(): void {
  const m: number[][] = [[1, 2], [3]];
  const n: number = m.push([4, 5]);
  const k: number = m.unshift([0]);
  console.log(n, k, m);
}
m_pushx();
function m_strs(): void {
  const m: string[][] = [["a", "b"], ["c"], ["d"]];
  const k: string[][] = m.slice(1);
  console.log(k);
  m.reverse();
  console.log(m, m.concat(k), m.length);
  console.log(m.filter((r: string[]): boolean => r.length === 1));
}
m_strs();
function m_bigs(): void {
  const m: bigint[][] = [[1n, 2n], [3n]];
  console.log(m.slice(1), m.reverse());
}
m_bigs();
function m_bools(): void {
  const m: boolean[][] = [[true], [false, true]];
  console.log(m.slice(1), m.reverse());
}
m_bools();
function m_moved(): void {
  const m: number[][] = [[1], [2]];
  const r: number[] = m[0];
  for (let i: number = 0; i < 30; i++) {
    r.push(i);
  }
  const k: number[][] = m.slice(0, 1);
  console.log(k[0].length, m.filter((x: number[]): boolean => x.length > 5).length);
  r.push(7);
  console.log(k[0].length, m[0].length);
}
m_moved();
function m_moved2(): void {
  const m: number[][] = [[1], [2]];
  const r: number[] = m[0];
  for (let i: number = 0; i < 30; i++) {
    r.push(i);
  }
  console.log(m.indexOf(r), m.includes(r));
  const all: number[] = m.flat();
  console.log(all.length, all[31]);
}
m_moved2();
function f_minfn(m: number[][]): number {
  const k: number[][] = m.slice(1);
  m.reverse();
  return k[0][0] * 10 + m[0][0];
}
function m_infn(): void {
  console.log(f_minfn([[1, 2], [3], [4]]));
}
m_infn();
function m_splice(): void {
  const m: number[][] = [[1, 2], [3], [4]];
  const k: number[][] = m.splice(0, 1);
  console.log(k, m);
  m.splice(1, 0, [8, 9]);
  console.log(m);
}
m_splice();
function m_fill(): void {
  const z: number[] = [0];
  const m: number[][] = [[1, 2], [3]];
  m.fill(z);
  console.log(m, m[0] === m[1]);
}
m_fill();
function m_k1(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  const base: number = 10;
  console.log(m.map((r: number[], i: number): number => r[0] + i + base));
  const s: string[] = m.map((r: number[]): string => r.join("-") + base);
  console.log(s, m.map((r: number[]): boolean => r.length > 1));
  console.log(m.filter((r: number[]): boolean => r[0] < base).length);
}
m_k1();
function m_k2(): void {
  const m: number[][] = [[3, 1], [1, 5], [2]];
  m.sort((a: number[], b: number[]): number => a[0] - b[0]);
  console.log(m, m.slice(1).map((r: number[]): number => r[0]));
  console.log(m.slice(1).reverse());
  console.log(m.filter((r: number[]): boolean => r[0] > 1).flat());
}
m_k2();
function m_k3(): void {
  const m: number[][] = [[1], [2]];
  m.forEach((r: number[]): void => {
    for (let i: number = 0; i < 20; i++) r.push(i);
  });
  console.log(m[0].length, m[1].length);
  m.forEach((r: number[]): void => {
    console.log(r.length);
  });
}
m_k3();
function m_k4(): void {
  const m: number[][] = [[1], [2]];
  const k: number[][] = m.slice();
  for (let i: number = 0; i < 20; i++) k[0].push(i);
  console.log(m[0].length, k.length, k[0].length);
}
m_k4();
function m_k5(): void {
  const m: string[][] = [["b", "a"], ["c"]];
  console.log(m.flat(), m.map((r: string[]): number => r.length));
  console.log(m.map((r: string[]): string => r[0]));
  m.push(["z", "y"]);
  const t: string[][] = m.concat([["q"], ["r", "s"]]);
  console.log(t, t.length);
}
m_k5();
const m: number[][] = [[1, 2, 3], [3], [4, 5]];
let t: number = 0;
m.forEach((r: number[]): void => {
  t += r.length;
});
m.forEach((r: number[], i: number): void => {
  console.log(i, r);
});
console.log(t);
function w_a1(): void {
  const m: number[][] = [[1, 2], [3]];
  const z: number[] = m[0];
  console.log(m[0] === m[0], m[0] === m[1], m[0] === z, z === m[0]);
  if (m[0] === z) console.log("same");
}
w_a1();
function f_wa3(r: number[]): number[] {
  return r.slice(0, 1);
}
function w_a3(): void {
  const m: number[][] = [[1, 2], [3], [4, 5]];
  const k: number[][] = m.map(f_wa3);
  console.log(k);
}
w_a3();
function w_a8(): void {
  const m: number[][] = [[1, 2], [3]];
  for (const r of m) console.log(r === m[0]);
}
w_a8();
interface P_tm1 {
  x: number;
}
function t_m1(): void {
  const ps: P_tm1[] = [{ x: 1.5 }, { x: 2 }];
  const k: number[] = ps.map((p: P_tm1): number => p.x);
  console.log(k);
}
t_m1();
function t_m2(): void {
  const xs: number[] = [1, 5];
  const k: boolean[] = xs.map((v: number): boolean => v > 2);
  console.log(k);
}
t_m2();
function t_m3(): void {
  const xs: number[] = [1, 5];
  const k: string[] = xs.map((v: number): string => "n" + v);
  console.log(k);
}
t_m3();
function t_m4(): void {
  const xs: string[] = ["a", "bcd"];
  const k: number[] = xs.map((v: string): number => v.length);
  console.log(k);
}
t_m4();
interface P_tm5 {
  x: number;
}
function t_m5(): void {
  const ps: P_tm5[] = [{ x: 1.5 }, { x: 2 }];
  const t: number = ps.reduce((a: number, p: P_tm5): number => a + p.x, 0);
  console.log(t, ps.length);
}
t_m5();
function t_m7(): void {
  const xs: number[] = [1, 5];
  console.log(xs.map((v: number): boolean => v > 2));
  const ys: bigint[] = xs.map((v: number): bigint => BigInt(v));
  console.log(ys);
}
t_m7();
