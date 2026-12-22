// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// N3 (number model, owner 2026-12-14: option (a)): `undefined` in a `number`. An optional number
// parameter took 0 for an omitted argument, so `b === undefined` was true for `f(1, 0)`, `x ?? 9`
// of a passed 0 gave 9, and `undefined + 1` was 1, not NaN. The caller now passes a reserved NaN;
// the callee turns it into its undefined flag and a plain NaN (the read barrier), so arithmetic on
// it is NaN whatever an engine does with a NaN's payload. Fields declared `z?: number` carry the
// flag a `z: number | undefined` field has, and a field nobody wrote reads `undefined`, as does
// `typeof`, a template and `String()` of every undefined value. Against Deno.

function opt(a: number, b?: number): number {
  if (b === undefined) return a * 10;
  return a + b;
}
console.log(opt(1), opt(1, 2), opt(1, 0), opt(1, 0.5), opt(1, -0.25));

function show(x?: number): void {
  console.log(x === undefined, x == null, x === null, x ?? -1, x);
}
show();
show(undefined);
show(0);
show(NaN);
show(2.5);

// arithmetic on undefined is NaN (`x!` and a cast are TypeScript's way to write it)
function plusOne(x?: number): number {
  return x! + 1;
}
function twice(x?: number): number {
  return (x as number) * 2;
}
console.log(plusOne(), plusOne(1), twice(), twice(4));
console.log(Number.isNaN(plusOne()), plusOne() === plusOne());

// typeof decided at run time
function kind(x?: number): string {
  if (typeof x === "undefined") return "U";
  if (typeof x === "number") return "N" + x;
  return "?";
}
function kindNot(x?: number): boolean {
  return typeof x !== "undefined";
}
console.log(kind(), kind(3), kindNot(), kindNot(0));
function typeName(x?: number): void {
  console.log(typeof x);
}
typeName();
typeName(1);

// the text of undefined
function text(x: number | undefined): string {
  return `v=${x}`;
}
function str(x?: number): string {
  return String(x);
}
function cat(x?: number): string {
  return "x:" + x;
}
console.log(text(undefined), text(7), str(), str(0.5), cat(), cat(-1));
console.log(String(text(undefined)));

// passed on: undefined stays undefined through a second optional parameter
function inner(y?: number): number {
  return y ?? 100;
}
function pass(x?: number): number {
  return inner(x);
}
console.log(pass(), pass(3), pass(0));

// a local that can be undefined, into an optional parameter
let maybe: number | undefined = undefined;
console.log(inner(maybe), typeof maybe, String(maybe), `${maybe}`);
maybe = 4;
console.log(inner(maybe), typeof maybe, String(maybe), `${maybe}`);
maybe = undefined;
console.log(maybe === undefined, maybe == null, maybe ?? 8);

// methods, static methods, arrows, constructors
class Scaler {
  base: number;
  constructor(base: number, offset?: number) {
    this.base = base + (offset ?? 0);
  }
  scale(v: number, by?: number): number {
    return by === undefined ? v * this.base : v * by;
  }
  static clamp(v: number, hi?: number): number {
    return hi !== undefined && v > hi ? hi : v;
  }
  label(v?: number): string {
    return v === undefined ? "scale none" : `scale ${v}`;
  }
}
const s: Scaler = new Scaler(2);
const t: Scaler = new Scaler(2, 3);
console.log(s.base, t.base, s.scale(3), s.scale(3, 4), Scaler.clamp(9), Scaler.clamp(9, 5));
console.log(s.label(), s.label(6));
const arrow = (a: number, b?: number): number => b === undefined ? -a : a - b;
console.log(arrow(5), arrow(5, 2), arrow(5, 0));

// optional fields: never written reads undefined, written reads its value
interface Box {
  w: number;
  z?: number;
}
const box: Box = { w: 1 };
console.log(box.z === undefined, box.z ?? 9, `${box.z}`);
box.z = 0;
console.log(box.z === undefined, box.z ?? 9, `${box.z}`);
box.z = undefined;
console.log(box.z === undefined, box.z ?? 9);

class Cell {
  z?: number;
  n: number | undefined;
  m: number | null = null;
}
const cell: Cell = new Cell();
console.log(cell.z === undefined, cell.z ?? 7, cell.n === undefined, cell.m === null);
console.log(cell.m === undefined, cell.m == undefined, String(cell.z), String(cell.m));
cell.z = 2.5;
cell.n = 0;
console.log(cell.z, cell.n ?? 7, cell.n === undefined);

// NaN is not undefined, undefined is == null
const nan: number = NaN;
function isUndef(x?: number): boolean {
  return x === undefined;
}
console.log(isUndef(nan), isUndef(), isUndef(undefined), undefined == null);

// a destructuring default applies to undefined only (not to 0 or null)
interface Dims {
  w: number;
  h?: number;
  d: number | null;
}
const d1: Dims = { w: 0, d: null };
const { w = 4, h = 5, d = 6 }: Dims = d1;
console.log(w, h, d);
const d2: Dims = { w: 1, h: 0, d: 0 };
const { h: h2 = 5, d: dd = 6 }: Dims = d2;
console.log(h2, dd);

// the read barrier: arithmetic on undefined gives a plain NaN, never the tag again
console.log(isUndef(plusOne()), isUndef(twice()), isUndef(plusOne() * 0));
