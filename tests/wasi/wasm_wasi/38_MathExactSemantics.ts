// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// wasm-math-plan.md Phase 1 (2026-10-06): Math functions with JavaScript's exact results.
//   sw38: Math.sign(NaN) was 1 and Math.sign(-0) was +0
//   sw39: Math.hypot overflowed at 1e200 and read only two arguments (now V8's algorithm, n-ary)
//   sw40: Math.round(0.49999999999999994) was 1 and Math.round(-0.4) was +0
//   ld15: a Math result in an i32 / f32 declaration built an invalid module
//   ld04: Math.max in an i32 console context called a helper nothing emitted
// A zero's sign is shown through `1 / x`: console.log(-0) itself is sw41 (the printer).
import { i32, f64 } from "../../../src/wasmath.ts";

const nan: f64 = NaN;
const nz: f64 = -0;
const big: f64 = 1e200;
const tiny: f64 = 5e-324;
const inf: f64 = Infinity;

console.log(Math.sign(nan), Math.sign(-3.5), Math.sign(2), 1 / Math.sign(nz), 1 / Math.sign(0));
console.log(Math.hypot(big, big), Math.hypot(3, 4, 12), Math.hypot(1, 2, 3, 4), Math.hypot(-5));
console.log(Math.hypot(), Math.hypot(tiny, tiny), Math.hypot(inf, nan), Math.hypot(nan, 1));
console.log(Math.hypot(0.1, 0.2), Math.hypot(1e-200, 3e-200), Math.hypot(nz, 0));
console.log(Math.round(0.49999999999999994), Math.round(2.5), Math.round(-2.5), Math.round(-2.6));
console.log(1 / Math.round(-0.4), 1 / Math.round(-0.5), Math.round(4503599627370495.5));
console.log(Math.round(nan), Math.round(inf), Math.round(1.5), Math.round(-1.5));

// A Math result (always a float) into an i32 says its conversion with wasMath since the owner's D3
// (2026-10-13): `const q: i32 = Math.sqrt(17)` was silently 4 in wasm and 4.123… in Deno; it is now
// a compile error, and `f64.toI32(Math.sqrt(17))` is 4 in both (design-decisions.md § "Wasm types
// in TypeScript").
const y: f64 = 3.7;
const fl: i32 = f64.toI32(Math.floor(y));
const ce: i32 = f64.toI32(Math.ceil(y));
const tr: i32 = f64.toI32(Math.trunc(-y));
const ro: i32 = f64.toI32(Math.round(y));
const sq: i32 = f64.toI32(Math.sqrt(16));
const sg: i32 = f64.toI32(Math.sign(-y));
const hy: i32 = f64.toI32(Math.hypot(3, 4));
console.log(fl, ce, tr, ro, sq, sg, hy);

function pick(a: i32, b: i32, c: i32): i32 {
  console.log(Math.max(a, b), Math.min(a, b), Math.abs(c));
  return Math.max(a, c);
}
console.log(pick(3, 9, -4));
