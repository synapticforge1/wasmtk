// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw154, sw155, sw156, sw158, sw159 (H12 audit round 3; fixed 2026-12-15). An escaped `\${` in a
// template was substituted; a `readonly f64[]` / `Array<f64>` / `ReadonlyArray<f64>` parameter was
// read as an i32 array; a value of `type Flag = boolean` printed `1`; a string enum's value in a
// concatenation printed its tag (`d=0`); console's join / template of a `boolean[]`, a `bigint[]`
// and a 2-D array printed `1|0`, the bigints' 4-byte halves and the rows' pointers. Against Deno.

const n: number = 3;
const esc: string = `a\`b \${n} ${n}\n|`;
console.log(esc, `\${n}`, `\\${n}`, `$${n}`, `\\\${n}`);

function sumRo(xs: readonly number[]): number {
  let t: number = 0;
  for (const x of xs) t += x;
  return t;
}
function sumGen(xs: Array<number>): number {
  let t: number = 0;
  for (let i: number = 0; i < xs.length; i++) t += xs[i];
  return t;
}
function sumRoGen(xs: ReadonlyArray<number>): number {
  let t: number = 0;
  for (const x of xs) t += x;
  return t;
}
const a: number[] = [1, 2.5];
const g: Array<number> = [0.25, 4];
console.log(sumRo(a), sumGen(a), sumRoGen(a), sumGen(g), g.length);

type Flag = boolean;
type Count = number;
type Label = string;
const f: Flag = true;
const c: Count = 2.5;
const l: Label = "lbl";
function flip(v: Flag): Flag {
  return !v;
}
console.log(f, !f, flip(f), c * 2, l + "!", `${f}`);

enum D {
  Up = "UP",
  Down = "DOWN",
}
const d: D = D.Up;
const sd: string = "d=" + d;
function lbl(x: D): string {
  return "dir:" + x + "/" + x;
}
console.log(sd, `${d}`, lbl(D.Down), lbl(d));

const bs: boolean[] = [true, false];
const ys: bigint[] = [1n, -20n, 300n];
const rows: number[][] = [[1, 2.5], [3]];
const brows: boolean[][] = [[true], [false, true]];
console.log(bs.join("|"), `${bs}`, ys.join("+"), `${ys}`);
console.log(`${rows}`, rows.join(";"), brows.join(" / "));

type Op = (p: number, q: number) => number;
function add(p: number, q: number): number {
  return p + q;
}
function applyAll(ops: Array<Op>): number {
  let t: number = 0;
  for (const op of ops) t += op(2, 3);
  return t;
}
const ops: Array<Op> = [add, add];
const filled: number[] = new Array<number>(2).fill(1.5);
console.log(applyAll(ops), filled);

type Unit = string;
const Unit: number = 7;
console.log(Unit);
class Calc {
  add(a: number, b: number = 1): number { return a + b; }
  twice(a: number): number { return this.add(a) + this.add(a, 5); }
  mix(a: number): number { return this.add(a, 2) * this.add(a) - 1; }
}
const calc: Calc = new Calc();
console.log(calc.twice(1), calc.mix(0.5));
