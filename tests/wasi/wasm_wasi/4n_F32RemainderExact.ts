// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Review round 7, re-review 5 (RB7, 2026-12-10): an f32 `%` was computed in f32 as
// `a - trunc(a / b) * b`, and the f32 quotient lost the low bits: `8589934080 % 1000` (exact in an
// f32) gave 0, JavaScript's is 80. It now runs in f64 and rounds once to f32. Every value below
// is exact in an f32, so the output equals Deno's.
type i32 = number;
type f32 = number;
type f64 = number;

const big: f32 = 8589934080;
const r: f32 = big % 1000;
console.log(r);
const x: i32 = -256;
const p: f32 = (x >>> 0) * 0.5 % 10;
const q: f32 = 3 * (x >>> 0) % 1000;
console.log(p, q);
const s: f32 = 7.5 % 2;
const t: f32 = -7.5 % 2;
let u: f32 = 100;
u %= 7;
console.log(s, t, u);
function rem(a: f32, b: f32): f32 {
  return a % b;
}
console.log(rem(big, 1000), rem(16777216, 3));
const g: f64 = big % 1000;
console.log(g, big % 1000);
// Re-review 6: `%=` had its own copies of the f32 formula (a local or global, a boxed capture, a
// closure's capture); they now share the f64 one.
let gm: f32 = 8589934080;
gm %= 1000;
function localRem(): f32 {
  let m: f32 = 8589934080;
  m %= 1000;
  return m;
}
function remBox() {
  let s: f32 = 8589934080;
  return { rem: (d: f32) => { s %= d; return s; } };
}
const rb: { rem: (d: f32) => f32 } = remBox();
console.log(gm, localRem(), rb.rem(1000));
