// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// N3 (number model, owner 2026-12-14: option (a)), arrays: a `(number | undefined)[]` (or
// `Array<number | undefined>`) holds `undefined` as the reserved NaN, so an element that is
// undefined reads, compares, prints and `typeof`s as undefined, and arithmetic on it is NaN.
// `new Array(n)` is n undefined elements; `new Array(n).fill(v)` is n copies of v. Against Deno.
// (Deno prints a hole of `new Array(n)` as `<1 empty item>`; wasic's are explicit undefined, so
// this test never prints one.)

function isUndef(x?: number): boolean {
  return x === undefined;
}
function total(xs: (number | undefined)[]): number {
  let s: number = 0;
  for (let i: number = 0; i < xs.length; i++) {
    s += xs[i] ?? 0;
  }
  return s;
}
function firstMissing(xs: Array<number | undefined>): number {
  for (let i: number = 0; i < xs.length; i++) {
    if (xs[i] === undefined) return i;
  }
  return -1;
}
function countMissing(xs: (number | undefined)[]): number {
  let n: number = 0;
  for (const x of xs) {
    if (x === undefined) n++;
  }
  return n;
}

// a literal with undefined: reads, comparisons, ??, templates and String()
const a: (number | undefined)[] = [1, undefined, 3.5];
console.log(a.length, a[0], a[1], a[2], a[9]);
console.log(a[1] === undefined, a[0] === undefined, a[1] == null, a[1] ?? -1, a[0] ?? -1);
console.log(`${a[1]}`, String(a[1]), a[1]! + 1, typeof a[1], typeof a[0]);

// writes: an element set to undefined, push(undefined)
a[0] = undefined;
a.push(undefined);
a.push(7);
console.log(a.length, a[0], a[3], a[4]);
let sum: number = 0;
for (let i: number = 0; i < a.length; i++) {
  const v: number | undefined = a[i];
  if (v !== undefined) sum += v;
}
console.log(sum, a);

// passed on: to an optional number (arithmetic on undefined is NaN, not undefined), to array
// parameters of both spellings, and iterated with for-of
const b: (number | undefined)[] = [2, undefined, 4];
const i: number = 1;
console.log(total(b), firstMissing(b), countMissing(b), countMissing(a));
console.log(isUndef(b[i]), isUndef(b[0]), isUndef(b[7]), isUndef(b[i]! * 2), isUndef(b[0]! - 2));
let j: number = 0;
j = j + 1;
console.log(isUndef(b[j]! * 2), isUndef(2 * b[j]!), isUndef(b[j]! / 3), isUndef(b[j]! + 1));
const w: number | undefined = b[i];
console.log(w === undefined, w ?? 5);
let cnt: number = 0;
for (const x of b) {
  if (x === undefined) cnt++;
}
console.log(cnt, b.indexOf(4));
const c: Array<number | undefined> = [undefined];
console.log(c[0] === undefined, c.length);

// new Array(n): n undefined elements until written; .fill(v)
const h: number[] = new Array(3);
console.log(h.length, h[0] === undefined, h[2] === undefined);
h[0] = 1.5;
h[1] = 4;
h[2] = -2;
console.log(h[0] + 1, h, isUndef(h[1]));
const k: number = 2;
const g: number[] = new Array(k);
console.log(g.length, g[1] === undefined);
const f: number[] = new Array(4).fill(2.5);
console.log(f.length, f[3], f);

// two forms found on the way, on a plain `number[]`: an element cast `as number` (converted as an
// i32: an invalid module) and `x! - 2` (its `-` read as a unary minus after `!`: refused)
const p: number[] = [1.5, 2.25];
const pv: number = p[1] as number;
const pi: number = 0;
console.log(pv / 4, p[pi]! - 2, p[1]! - p[0]!, (p[pi] as number) * 2);
