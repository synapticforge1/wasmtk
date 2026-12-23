// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw251, sw253 (2026-12-23), each alone (9_SharedArrays.ts calls a function VALUE, which shares every
// array parameter): an array returned by the function it was passed to, and the length of a
// parameter nothing resizes, which console.log printed as 0.
type i32 = number;

function same(a: i32[]): i32[] {
  return a;
}
function lengths(a: i32[]): void {
  console.log(a.length);
  console.log("n", a.length, a.length + 1, `${a.length}`);
}
function returned(): void {
  const x: i32[] = [1, 2];
  const y: i32[] = same(x);
  for (let i: i32 = 0; i < 20; i++) y.push(i);
  console.log(x.length, y.length, x[21]);
}
/** sw257: the only way this program shares a row is `m.push(r)` */
function rowPushed(): void {
  const r: i32[] = [1];
  const m: i32[][] = [];
  m.push(r);
  for (let i: i32 = 0; i < 20; i++) r.push(i);
  console.log(m[0].length, m[0][20]);
}

returned();
rowPushed();
lengths([4, 5, 6]);
