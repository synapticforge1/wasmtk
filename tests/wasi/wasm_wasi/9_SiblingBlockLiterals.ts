// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw265 (2026-12-23): two blocks each declaring an array, an object or a tuple of ONE name shared the
// last one's literal: `{ const k = [5, 6]; … } { const k = [7]; … }` printed 7 for both.
// sw271: `xs = [5, 6]` on an array declared from a literal changed nothing: the reads went to the
// literal's own address.
function f_siba1(): void {
  if (1 > 0) {
    const k: number[] = [5, 6];
    console.log(k[0], k.length);
  }
  for (let i: number = 0; i < 2; i++) {
    const k: number[] = [7];
    k.push(i);
    console.log(k[0], k.length);
  }
}
function sib_a1(): void {
  f_siba1();
}
sib_a1();
function sib_a2(): void {
  if (1 > 0) {
    const k: number[] = [5, 6];
    console.log(k[0], k.length);
  }
  for (let i: number = 0; i < 2; i++) {
    const k: number[] = [7];
    console.log(k[0], k.length);
  }
}
sib_a2();
function sib_a3(): void {
  if (1 > 0) {
    const s: string[] = ["a", "b"];
    console.log(s[0], s.join("-"));
  } else {
    const s: string[] = ["c"];
    console.log(s[0]);
  }
  if (1 > 0) {
    const s: string[] = ["d"];
    console.log(s[0], s.length);
  }
}
sib_a3();
interface P_siba4 {
  x: number;
  y: number;
}
function sib_a4(): void {
  if (1 > 0) {
    const p: P_siba4 = { x: 1, y: 2 };
    console.log(p.x, p);
  }
  if (1 > 0) {
    const p: P_siba4 = { x: 3, y: 4 };
    console.log(p.x, p);
  }
}
sib_a4();
interface P_siba5 {
  x: number;
}
function sib_a5(): void {
  if (1 > 0) {
    const ps: P_siba5[] = [{ x: 1 }, { x: 2 }];
    console.log(ps[0].x, ps.length);
  }
  if (1 > 0) {
    const ps: P_siba5[] = [{ x: 3 }];
    console.log(ps[0].x, ps.length);
  }
}
sib_a5();
function sib_a8(): void {
  if (1 > 0) {
    const k: number[] = [1, 2, 3];
    const n: number[] = k.map((v: number): number => v * 2);
    console.log(n.join());
  }
  if (1 > 0) {
    const k: number[] = [9];
    const n: number[] = k.map((v: number): number => v * 3);
    console.log(n.join(), k.length);
  }
}
sib_a8();
function f_sibb4(n: number): void {
  if (n > 1) {
    const k: number[] = [n, 6];
    console.log(k[0], k.length);
  } else {
    const k: number[] = [7];
    console.log(k[0], k.length);
  }
}
function sib_b4(): void {
  f_sibb4(2);
  f_sibb4(1);
}
sib_b4();
function sib_b7(): void {
  for (const v of [1, 2]) {
    const k: string[] = ["x", "y"];
    console.log(v, k);
  }
  for (const v of [3]) {
    const k: string[] = ["z"];
    console.log(v, k);
  }
}
sib_b7();
function sib_d2(): void {
  if (1 > 0) {
    const k: number[] = [7, 8];
    const add = (v: number): number => v + k[0];
    console.log(add(1), [1, 2].map((q: number): number => q + k[1]));
  }
  if (1 > 0) {
    const k: number[] = [70, 80, 90];
    const add2 = (v: number): number => v + k[0];
    console.log(add2(1), [1, 2].map((q: number): number => q + k[1]));
  }
}
sib_d2();
function g_sibd3(): number[] {
  return [4, 5, 6];
}
function f_sibd3(): void {
  if (1 > 0) {
    const k: number[] = [7, 8];
    console.log(k.length);
  }
  if (1 > 0) {
    const k: number[] = g_sibd3();
    k.push(1);
    console.log(k.length, k);
  }
  if (1 > 0) {
    const m: number[][] = [[1, 2], [3]];
    console.log(m, m[0][1]);
  }
  if (1 > 0) {
    const m: number[][] = [[5], [6, 7, 8]];
    console.log(m, m[1][2]);
  }
}
function sib_d3(): void {
  f_sibd3();
}
sib_d3();
function sib_d5(): void {
  if (1 > 0) {
    const k: number[] = [
      5,
      6,
    ];
    console.log(k);
  }
  if (1 > 0) {
    const k: number[] = [
      5,
      7,
      8,
    ];
    console.log(k);
  }
}
sib_d5();
if (1 > 0) {
  const k: number[] = [5, 6];
  console.log(k[0], k.length);
}
for (let i: number = 0; i < 2; i++) {
  const k: number[] = [7];
  console.log(k[0], k.length);
}
for (const v of [1, 2]) {
  const k: string[] = ["x", "y"];
  console.log(v, k);
}
for (const v of [3]) {
  const k: string[] = ["z"];
  console.log(v, k);
}
function re_t1(): void {
  let r: string[] = ["a"];
  const s: string = "ab";
  r = [s, "z"];
  console.log(r[0]);
}
re_t1();
function re_t2(): void {
  let r: number[] = [1];
  r = [5, 6];
  console.log(r[0], r);
  let q: string[] = ["a"];
  q = ["k", "z"];
  console.log(q[0], q);
}
re_t2();
function f_ret6(c: boolean): number[] {
  let r: number[] = [1, 2];
  if (c) r = [7, 8, 9];
  return r;
}
function re_t6(): void {
  console.log(f_ret6(true), f_ret6(false));
  let k: number[] = [1];
  if (k.length > 0) k = f_ret6(true);
  console.log(k, k.length);
}
re_t6();
