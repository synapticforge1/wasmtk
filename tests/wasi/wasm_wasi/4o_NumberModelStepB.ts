// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// The number model, step B (2026-12-11): `number` is a double on every path. Plain TypeScript, no
// hints: each line is a case the plain-number corpus check (scripts/migr/pncheck.ts) found wrong,
// with the edge values the corpus program did not hold.

// `||=` / `&&=` test JavaScript's truthiness of a double: 0, -0 and NaN are false
let g: number = 0;
g ||= 4.5;
function logicalAssign(): void {
  let a: number = NaN;
  a ||= 5;
  let b: number = -0;
  b ||= 3;
  let c: number = 0.5;
  c &&= 2;
  let d: number = NaN;
  d &&= 9;
  let e: number = 0.25;
  e ||= 7;
  console.log(a, b, c, d, e, g);
}
logicalAssign();

// a method of a fresh instance, and a field of a call's result, inside arithmetic
class Cell {
  v: number;
  constructor(x: number) {
    this.v = x;
  }
  get(): number {
    return this.v;
  }
  self(): Cell {
    this.v = this.v + 0.5;
    return this;
  }
}
const cell: Cell = new Cell(1.25);
console.log(new Cell(2.5).get() + new Cell(0.25).get(), 1 + new Cell(0.5).get() * 3);
console.log(cell.self().v * 2 + 1, 10 - cell.self().v, cell.self().v / 4);
console.log(`v=${new Cell(2.5).get() + 1} w=${cell.self().v * 2}`);

// `for…of` over a `number[][]`: each row is an array of doubles
function matrixSum(): number {
  const m: number[][] = [[1.5, 2], [3, 4.25], [0.125]];
  let total: number = 0;
  let cells: number = 0;
  for (const row of m) {
    cells += row.length;
    total += row[0];
    for (const v of row) total += v;
  }
  return total * 100 + cells;
}
console.log(matrixSum());
const grid: number[][] = [[0.5, 0.25], [2]];
let gridSum: number = 0;
for (const row of grid) {
  for (const v of row) gridSum += v;
}
console.log(gridSum);

// an integer (`.length`, folded to a constant) passed to a `number` parameter
function mean(xs: number[], n: number): number {
  let s: number = 0;
  for (let i: number = 0; i < n; i++) s += xs[i];
  return s / n;
}
const xs: number[] = [1, 2, 4];
const avg: number = mean(xs, xs.length);
console.log(mean(xs, xs.length), avg, mean([0.5, 1], 2));

// an index from a chained array method, stored in a `number`
const at6: number = xs.map((x: number): number => x * 3).indexOf(6);
const firstBig: number = xs.filter((x: number): boolean => x > 1).findIndex((x: number): boolean => x > 3);
console.log(at6, firstBig, at6 + 0.5);

// a module-level `number[]` read and printed inside a function, in range and out of range, -0 kept
const totals: number[] = [1, -0, 2.5];
function showTotals(): void {
  console.log("totals", totals[1], totals[2], totals[5], totals.length);
}
showTotals();

// an `i32`-hinted callback (`type i32 = number`) over a `number[]` gets each element as it is
type i32 = number;
const ys: number[] = [3, 1.5, 4, 1, 5.25];
const doubled: number[] = ys.map((y: i32) => y * 2);
console.log(`kept ${ys.filter((y: i32) => y > 2).length}`, doubled[1]);

// array literals stored where the elements are doubles: a 2-D argument, an assignment, fields
function corner(rows: number[][]): number {
  return rows[1][0] + rows[0][1] + rows.length;
}
let rowsG: number[][] = [[0.5]];
let flat: number[] = [0];
function refill(): void {
  rowsG = [[2.5, 3], [7.25]];
  flat = [1.5, 2.5];
}
refill();
console.log(corner([[1, 2.5], [3.25, 4, 5]]), rowsG[1][0], rowsG.length, flat[1]);
class Bag {
  items: number[] = [];
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  reset(): void {
    this.items = [0.5, 1.5];
  }
}
const bag: Bag = new Bag("bag");
for (let i: number = 0; i < 30; i++) bag.items.push(i + 0.5);
console.log(bag);
bag.reset();
bag.items.push(9);
bag.items.push(10.25);
console.log(bag);
bag.items = [7.5, 8];
for (let i: number = 0; i < 10; i++) bag.items.push(i * 0.25);
console.log(bag);
interface Holder {
  v: number[];
  tag: string;
}
const holder: Holder = { v: [1.5], tag: "t" };
holder.v = [2.5, 3.5];
for (let i: number = 0; i < 10; i++) holder.v.push(i);
console.log(holder);

// a Float32Array element printed, in a template and in a concatenation (in range, -0, out of range)
const fa: Float32Array = new Float32Array(3);
fa[1] = 1.5;
fa[2] = -0;
console.log(fa[1], fa[2], fa[0], fa[7]);
const faText: string = `${fa[1]}`;
console.log(faText, "f=" + fa[1], `${fa[2]}|${fa[1] * 2}`);
// -0 converted to a string is "0", printed alone `-0` (a runtime-length array's element)
const dz: number[] = [];
dz.push(-0);
console.log(dz[0], dz[3], "c" + fa[2], "d" + dz[0], `${dz[0]}|${dz[3]}`);

// a promise of an integer (`Promise.resolve(5)`) meets `number` callbacks and arrays
function third(v: number): number {
  return v / 3;
}
function recover(e: string): number {
  return 0.5;
}
async function later(v: number): Promise<number> {
  return v + 0.25;
}
async function promises(): Promise<void> {
  const a: number = await Promise.resolve(5).then(third);
  const b: number = await Promise.resolve(7).catch(recover);
  const all: number[] = await Promise.all([Promise.resolve(2), later(1), Promise.resolve(-3)]);
  console.log(a, b, all[0], all[1], all[2]);
  const st: PromiseSettledResult<number>[] = await Promise.allSettled([
    Promise.resolve(4),
    later(2),
  ]);
  console.log(st[0].status, st[0].value, st[1].value);
}
promises();
