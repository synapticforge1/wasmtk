// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Number model step C (2026-12-11): the hint-only refusals retired, each value converting as
// JavaScript converts it. Plain TypeScript: every number is `number`.

// ── a string index: integral indexes; a fraction, NaN or Infinity is undefined; -0 is 0 ──────
const s: string = "hello";
const one: number = 1;
const half: number = 1.5;
const negZero: number = -0;
const nan: number = NaN;
const inf: number = Infinity;
const c1: string = s[one];
const c2: string = "<" + s[half] + ">";
console.log(s[one], s[half], c1, c2, s[negZero], s[nan], s[inf], s[one + 0.5], s[one * 4]);
console.log(s[one] === "e", s[half] === "e", `${s[one + 1]}|${s[half]}`);
let found: number = 0;
for (let i: number = 0; i < s.length; i++) if (s[i] === "l") found++;
console.log(found);

// ── an integer typed array's element: ToInt32, then the width wraps it ──────────────────────────
const ia: Int32Array = new Int32Array(6);
ia[0] = 1e10;
ia[1] = -1.5;
ia[2] = NaN;
ia[3] = Infinity;
ia[4] = 2147483648;
ia[5] = -2147483649.75;
console.log(ia[0], ia[1], ia[2], ia[3], ia[4], ia[5]);
const u8: Uint8Array = new Uint8Array(4);
u8[0] = 300.7;
u8[1] = -1;
u8[2] = 255.99;
u8[3] = 1e10 + 3;
console.log(u8[0], u8[1], u8[2], u8[3]);
const i16: Int16Array = new Int16Array(2);
i16[0] = 40000.5;
i16[1] = -40000;
console.log(i16[0], i16[1]);
const sq: Int32Array = new Int32Array(4);
for (let i: number = 0; i < 4; i++) sq[i] = i * i * 31 + 0.5;
console.log(sq[0], sq[1], sq[2], sq[3]);
const filled: Int32Array = new Int32Array(3);
filled.fill(2.9);
console.log(filled[0], filled[2]);

// ── a typed array's runtime length: ToIndex, the integer part ───────────────────────────────────
const len: number = 2.7;
const t2: Int32Array = new Int32Array(len);
console.log(t2.length);
const n0: number = NaN;
const t0: Float64Array = new Float64Array(n0);
console.log(t0.length);
let calls: number = 0;
function nextLen(): number {
  calls++;
  return 3;
}
const t3: Uint8Array = new Uint8Array(nextLen());
console.log(t3.length, calls);

// ── an unannotated returned arrow returns what its factory's type says ──────────────────────────
type Scaler = (v: number) => number;
function doubler(f: Scaler): Scaler {
  return (v: number) => f(v) * 2;
}
function compose(k: number) {
  const inner = (x: number): number => x + k + 0.25;
  return (y: number) => inner(y) * 2;
}
// ── a tuple's number elements in arithmetic: f64 fields, not the tuple's pointer ───────────────
function sumPair(p: [number, number]): number {
  return p[0] + p[1];
}
function scalePair(p: [number, number], k: number): number {
  return k * p[1] - p[0];
}
const pair: [number, number] = [6, 7.5];
console.log(sumPair(pair), scalePair(pair, 2), pair[0] / 4);

// (a capture-free or module-level arrow passed to a factory, or `half2: Scaler = …`: sw221, open)
function scaled(): void {
  const by: number = 2;
  const half2 = (v: number): number => v / by;
  const d: Scaler = doubler(half2);
  console.log(d(5), compose(1)(2));
}
scaled();
