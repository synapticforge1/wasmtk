// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Found fixing sw262 (2026-12-23), each a silent wrong value.
// sw263: an array literal returned from a function, a method or an arrow holds the DECLARED element
// type. `return [[1, 2], [3]]` of a number[][] was built of 4-byte rows, and an arrow's or a
// method's `return [1, 2]`, and `return c ? [1, 2] : [3]`, of 4-byte elements.
// sw264: a module-level array that functions read is ONE variable. The top level had an empty local
// of a 2D one's name beside it, which `f(g)`, `g = other` and `g.push(…)` used; and `for (const v of
// xs)` in a function ran no times over a module-level array.
function rows(): number[][] {
  return [[1, 2, 3], [4]];
}
function bigRows(): bigint[][] {
  return [[1n, 2n], [4n]];
}
function pick(c: boolean): number[] {
  return c ? [1.5, 2] : [3];
}
function pickRows(c: boolean): number[][] {
  return c ? [[1, 2]] : [[3], [4, 5]];
}
const line = (): number[] => {
  return [1, 2];
};
const expr = (k: number): number[] => [k, 2.5];
const grid = (): number[][] => {
  return [[5, 6], [7]];
};
class A {
  cells(): number[][] {
    return [[1, 2], [3]];
  }
  line(): number[] {
    return [8, 9];
  }
}
function inner(): void {
  const mk = (): number[][] => {
    return [[1, 2], [3]];
  };
  const m: number[][] = mk();
  console.log(m[0][1], m[1][0]);
}
const r: number[][] = rows();
const br: bigint[][] = bigRows();
const p: number[] = pick(true);
const q: number[] = pick(false);
const pr: number[][] = pickRows(false);
const l: number[] = line();
const e: number[] = expr(3);
const gr: number[][] = grid();
const a: A = new A();
const cells: number[][] = a.cells();
const al: number[] = a.line();
console.log(r[0][1], r[1][0], br[0][1], br[1][0]);
console.log(p[0], p[1], q[0], pr[1][1]);
console.log(l[1], e[0], e[1], gr[0][1], cells[0][1], cells[1][0], al[1]);
inner();

// module-level arrays that functions read
let g: number[][] = [[1, 2, 3], [4, 5, 6]];
const h: number[] = [5, 4, 9];
const s: string[] = ["a", "b"];
const t: boolean[] = [true, false];
function second(m: number[][]): number {
  return m[0][1] * 100 + g[1][1];
}
function count(): number {
  return g.length;
}
function each(): void {
  for (const row of g) {
    console.log(row.length, row[0]);
  }
  for (const v of h) {
    console.log(v);
  }
  for (const w of s) {
    console.log(w);
  }
  for (const f of t) {
    console.log(f);
  }
}
console.log(second(g), count());
each();
g.push([7]);
g.unshift([0, 1]);
g.splice(1, 1);
console.log(count(), g.length);
s.push("c");
each();
g = [[8, 8]];
each();
const other: number[][] = [[9]];
g = other;
console.log(count(), g[0][0]);
for (const row of g) {
  console.log(row[0]);
}
