// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Number model step D (2026-12-11): integer inference (src/int_infer.ts). A `number` local is held as
// an i32 only where every value it can take is PROVEN an integer in the i32 range, never -0 or NaN.
// Each case below sits at or past a boundary of a rule; the output must be Deno's, so a wrong proof
// is a failing test, never a silent one.

// a counter whose last increment reaches 2^31: `i <= 2147483647` makes the final i 2147483648
let reach: number = 0;
for (let i: number = 2147483645; i <= 2147483647; i++) reach = i;
console.log("le max", reach);
// ... and with `<`, the counter stays in range: proven, and the values are exact
let below: number = 0;
for (let i: number = 2147483644; i < 2147483647; i++) below = below + (i - 2147483640);
console.log("lt max", below);

// a counter going down past the i32 minimum
let low: number = 0;
for (let i: number = -2147483646; i > -2147483650; i--) low = i;
console.log("down", low);

// doubling past 2^31: widening must give up on it
let p: number = 1;
for (let i: number = 0; i < 40; i++) p = p * 2;
console.log("pow", p);

// -0 from `%` of a negative dividend, and from `0 * -1`
let r: number = 0;
for (let i: number = 0; i < 3; i++) r = (r - 4) % 4;
console.log("rem -0", r, 1 / r);
let z: number = 0;
z = z * -1;
console.log("mul -0", z, 1 / z);
let nz: number = 3;
nz = -(nz - 3);
console.log("neg -0", nz, 1 / nz);

// a fraction reaching an otherwise integer local
let h: number = 0;
for (let i: number = 0; i < 3; i++) h = h + 1;
h = h + 0.5;
console.log("frac", h);

// an accumulator kept in range by `%`, whose intermediate product leaves the i32 range
let acc: number = 7;
for (let i: number = 0; i < 1000; i++) acc = (acc * 31 + i) % 1000000007;
console.log("acc", acc);

// a modulus that can be zero gives NaN
let m: number = 5;
for (let i: number = 0; i < 3; i++) m = 10 % (m - 4 - i);
console.log("nan", m);

// a parameter bounded by its call sites, one of them past 2^31
function countTo(n: number): number {
  let c: number = 0;
  for (let i: number = 0; i < n; i = i + 1000000000) c = i;
  return c;
}
console.log("calls", countTo(5), countTo(3000000001));

// a parameter that is a fraction bounds a counter, and is not itself an integer
function upTo(n: number): number {
  let last: number = -1;
  for (let i: number = 0; i < n; i++) last = i;
  return last + n;
}
console.log("frac bound", upTo(2.5), upTo(3));

// a counter written inside the body as well as by its update
let skips: number = 0;
for (let i: number = 0; i < 20; i++) {
  if (i % 3 === 0) i = i + 2;
  skips = skips + i;
}
console.log("body write", skips);

// a bound that is NaN: the body never runs
let never: number = 0;
for (let i: number = 0; i < NaN; i++) never = never + 1;
console.log("nan bound", never);

// indexes built from proven counters and a proven parameter, at the edge of an array
function sumGrid(n: number): number {
  const g: Float64Array = new Float64Array(n * n);
  for (let i: number = 0; i < n * n; i++) g[i] = i * 0.5;
  let s: number = 0;
  for (let i: number = 0; i < n; i++) {
    for (let j: number = 0; j < n; j++) s = s + g[i * n + j];
  }
  return s + g[n * n - 1];
}
console.log("grid", sumGrid(3), sumGrid(7));

// a typed-array store of a proven counter's value
const bytes: Int8Array = new Int8Array(4);
for (let i: number = 0; i < 4; i++) bytes[i] = i * 100;
console.log("int8", bytes[0], bytes[1], bytes[2], bytes[3]);

// a proven local printed, concatenated and compared with a float
let k: number = 0;
for (let i: number = 0; i < 10; i++) k = (k + i) % 7;
console.log("print", k, "k=" + k, `${k}`, k < 2.5, k === 2, k / 4);
