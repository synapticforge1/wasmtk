// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw193: a Uint32Array element reads back unsigned (a number); and a float index expression in
// console.log, `xs[k - 2]` (an invalid module).
function top(v: Uint32Array): number { return v[0] + v[1]; }
function scan(v: Uint32Array): number {
  let best: number = 0;
  for (let i = 0; i < v.length; i++) { if (v[i] > best) best = v[i]; }
  return best;
}
const u: Uint32Array = new Uint32Array(3);
u[0] = 4000000000;
u[1] = 3;
u[2] = -1;
const k: number = u[1];
console.log(top(u), scan(u), k, u[0] | 0, u[2] >>> 0, u[2] === 4294967295);
const half: number = u[0] / 2;
console.log(half, u[0] % 7, Math.max(u[0], 1), u[1] * u[2]);
u.fill(4294967290);
console.log(u[0], u[2]);
const xs: number[] = [1, 2, 3];
console.log(xs[k - 2]);
const w: Uint32Array = new Uint32Array(2);
w[0] = 4000000000;
const big: number = w[0];
console.log(w[0], big, `${w[0]}`, String(w[0]), w[0] + 1 > 4e9);
const kk: number = 3;
const ys: number[] = [1, 2, 3];
console.log(ys[kk - 2], ys[kk / 3]);
const bits: number = w[0] | 0;
const sh: number = w[0] >>> 1;
console.log(bits, sh);
const ix: Uint32Array = new Uint32Array(1);
ix[0] = 2;
ys[ix[0]] = 9;
console.log(ys[2]);
