// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw234 and sw237 (2026-12-15):
// - sw234: a `bigint[]` the program pushes to was an INVALID module: the dynamic-array helpers
//   took the element as an i32 (`param $val i32`) and stepped 4 bytes, not 8. Push, unshift, pop,
//   includes, indexOf, map, filter, slice and sort on bigints.
// - sw237: `concat` with an array LITERAL argument was silently wrong (an f64 literal read as
//   integers, 4.4e-323), and a `string[]` concat read raw memory.
// Against Deno.

const xs: bigint[] = [];
for (let i: number = 0; i < 20; i++) xs.push(BigInt(i) * 1000000000000n - 5n);
console.log(xs.length, xs[0], xs[19]);
const ys: bigint[] = [1n, 2n];
ys.push(3n);
ys.unshift(0n);
console.log(ys);
const last: bigint = ys.pop()!;
console.log(last, ys);
console.log(ys.includes(2n), ys.indexOf(2n), ys.map((v: bigint): bigint => v * 2n));
console.log(ys.filter((v: bigint): boolean => v > 0n), ys.slice(1));
const s: bigint[] = [5n, -1n, 3n];
s.sort((a: bigint, b: bigint): number => (a < b ? -1 : a > b ? 1 : 0));
console.log(s);

const ns: number[] = [1, 2, 3];
const c: number[] = ns.concat([9, 0.5]);
console.log(c, ns.concat([7]));
const more: number[] = [9, 8.5];
console.log(ns.concat(more));
const bs: bigint[] = [1n];
console.log(bs.concat([2n, -3n]));
const ss: string[] = ["a"];
const tt: string[] = ["b", "c d"];
const u: string[] = ss.concat(tt);
console.log(ss.concat(tt), u, u.length, u[2]);
