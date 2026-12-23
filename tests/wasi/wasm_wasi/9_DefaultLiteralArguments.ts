// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw274 (2026-12-23): the default of an omitted array parameter, `a: number[] = [1, 2]`, was laid out
// in 4-byte slots where its elements are 8 bytes: `a[0]` read garbage (a bigint one was an invalid
// module). An object default, `p: P = { x: 1, y: 2 }`, was refused; a tuple default was an array.
// Each call takes a new one (sw269).
function f_71d1(a: number[] = [1, 2]): number {
  a[0] += 1;
  return a[0];
}
function run_71d1(): void {
  const r: number = f_71d1() + f_71d1();
  console.log(r, f_71d1(), "n" + f_71d1());
  console.log(`${f_71d1()}`);
}
run_71d1();
function f_71d2(b: number[] = [1.5, 2]): number {
  b.push(4);
  return b[0] + b.length;
}
function g_71d2(c: bigint[] = [3n, 5n]): bigint {
  c[0] += 1n;
  return c[0] + c[1];
}
function run_71d2(): void {
  console.log(f_71d2(), g_71d2());
  const h: bigint = g_71d2();
  console.log(h, f_71d2([1]), g_71d2([1n, 1n]));
}
run_71d2();
interface P_71d3 {
  x: number;
  y: number;
}
function f_71d3(p: P_71d3 = { x: 1, y: 2 }): number {
  p.x += 1;
  return p.x + p.y;
}
function run_71d3(): void {
  const r: number = f_71d3();
  console.log(r, f_71d3(), f_71d3({ x: 5, y: 5 }));
}
run_71d3();
function f_71d5(b: boolean[] = [true, false], s: string[] = ["a"]): string {
  b[1] = !b[1];
  s.push("z");
  return s.join("") + b[1];
}
function run_71d5(): void {
  const r: string = f_71d5();
  console.log(r, f_71d5());
}
run_71d5();
function f_71d6(t: [number, number] = [1, 2]): number {
  t[0] += 1;
  return t[0] + t[1];
}
function run_71d6(): void {
  const r: number = f_71d6();
  console.log(r, f_71d6(), f_71d6([4, 4]));
}
run_71d6();
function f_69s9(a: number[] = [1, 2]): number {
  a[0] += 1;
  return a[0];
}
function run_69s9(): void {
  console.log(f_69s9());
  console.log(f_69s9());
}
run_69s9();
function f_70a3(a: number[] = [1, 2]): number {
  a[0] += 1;
  return a[0];
}
function run_70a3(): void {
  console.log(f_70a3());
  console.log(f_70a3());
  const r: number = f_70a3([5, 6]);
  console.log(r);
}
run_70a3();
function f_70a7(a: string[] = ["p", "q"]): string {
  a[0] += "1";
  return a[0];
}
function run_70a7(): void {
  console.log(f_70a7());
  console.log(f_70a7());
}
run_70a7();
