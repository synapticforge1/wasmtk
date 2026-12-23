// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// The rows of a 2D array (2026-12-23):
//   sw257  a row held by a variable as well (`const r = m[0]`, `m.push(r)`, `for (const r of m)`):
//          grown through one, the other kept the old block
//   sw258  a row that is an array of its own, `[x, [1, 2]]` and `m[1] = x`, was not stored as a row:
//          `[x, y]` had no rows at all
type i32 = number;

function fill(a: i32[], n: i32): void {
  for (let i: i32 = 0; i < n; i++) a.push(i);
}
function total(m: i32[][]): i32 {
  let t: i32 = 0;
  for (const r of m) {
    t += r.length;
  }
  return t;
}

function alias(): void {
  const m: i32[][] = [[1], [2]];
  const r: i32[] = m[0];
  fill(r, 20);
  console.log("alias", m[0].length, m[0][20], total(m));
  for (let i: i32 = 0; i < 40; i++) m[0].push(i);
  console.log(r.length, r[60]);
}
function pushed(): void {
  const r: i32[] = [1];
  const m: i32[][] = [];
  m.push(r);
  m.push(r);
  fill(r, 20);
  console.log("pushed", m[0].length, m[1].length, m[1][20]);
}
function handedOver(): void {
  const m: i32[][] = [];
  for (let i: i32 = 0; i < 3; i++) {
    const row: i32[] = [];
    for (let j: i32 = 0; j < 12; j++) row.push(i * j);
    m.push(row);
  }
  m[1].push(5);
  console.log("handedOver", m[1].length, m[1][12], m[2][11]);
}
function loop(): void {
  const m: i32[][] = [[1], [2]];
  for (const row of m) {
    fill(row, 20);
  }
  console.log("loop", m[0].length, m[1].length, m[1][20]);
}
function copies(): void {
  const m: i32[][] = [[1], [2]];
  const c: i32[][] = m.slice();
  const d: i32[][] = [m[0], m[1]];
  for (let i: i32 = 0; i < 20; i++) m[0].push(i);
  console.log("copies", c[0].length, d[0].length, d[0][20], d[1][0]);
}
function toFunction(): void {
  const m: i32[][] = [[1], [2]];
  fill(m[1], 20);
  console.log("toFunction", m[1].length, m[1][20]);
}
function named(): void {
  const x: number[] = [1.5, 2];
  const y: number[] = [3];
  const m: number[][] = [x, y];
  const k: number[][] = [x, [7, 8, 9]];
  console.log("named", m.length, m[0][0], m[1][0], k[1][2]);
  for (let i: i32 = 0; i < 20; i++) x.push(i);
  console.log(m[0].length, k[0][21], total([x, y]), total([[1], x]));
}
function stored(): void {
  const m: i32[][] = [[1], [2]];
  const x: i32[] = [9];
  m[1] = x;
  fill(x, 20);
  console.log("stored", m[1].length, m[1][20]);
  m[1][0] = 55;
  m[0] = [7, 8];
  console.log(x[0], m[0][1], m[0].length);
}
function strings(): void {
  const m: string[][] = [["a"], ["b"]];
  const r: string[] = ["z", "y"];
  m[1] = r;
  const k: string[][] = [r, ["p"]];
  for (let i: i32 = 0; i < 20; i++) r.push("x" + i);
  console.log("strings", m[1].length, m[1][21], k[0][1], k[1][0]);
}

alias();
pushed();
handedOver();
loop();
copies();
toFunction();
named();
stored();
strings();
