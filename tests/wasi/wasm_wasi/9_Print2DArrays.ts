// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw262 (2026-12-23): a whole 2D array on console.log is laid out as Deno lays it out: a row of more
// than 6 elements in columns, a wide array one row a line, at most 100 rows. It was one line,
// whatever its size, for numbers; other elements, and one beside other arguments, were refused, and
// `m[0]`, `[[1], [2]]`, `m as T` and a method's result printed an address.
interface Grid {
  rows: number[][];
  n: number;
}

class Maker {
  rows(k: number): number[][] {
    return [[k, k + 1], [k * 2]];
  }
  line(): number[] {
    return [4, 5];
  }
  show(): void {
    console.log(this.rows(3));
  }
  static of(): number[][] {
    return [[1.5]];
  }
}

class Other extends Maker {
  override rows(k: number): number[][] {
    return [[k], [], [k, k, k, k, k, k, k, k]];
  }
}

class Third extends Maker {
  twice(): number {
    return 2;
  }
}

// numbers: columns, wide rows, empty rows, special values
const small: number[][] = [[1, 2], [3]];
const seven: number[][] = [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6], [2]];
const many: number[][] = [[1], [2], [3], [4], [5], [6], [7]];
const wide: number[][] = [[1.25, 2.5, 1000000], [3.125, 4.5, 123456789], [1.5, 2, 3], [100000, 9]];
const none: number[][] = [];
const holes: number[][] = [[], [0.1, -0, NaN], [Infinity, -1.5]];
console.log(small);
console.log(seven);
console.log(many);
console.log(wide);
console.log(none);
console.log(holes);
const big: number[][] = [];
for (let i: number = 0; i < 105; i++) {
  const r: number[] = [];
  for (let j: number = 0; j < i; j++) {
    r.push(i * j);
  }
  big.push(r);
}
console.log(big);

// other elements
const flags: boolean[][] = [[true, false, true, true, false, true, false, true], [false]];
const bigs: bigint[][] = [[1n, 20n, 300n, 4n, 5n, 6n, 7n, 80n], [30000000000n]];
const words: string[][] = [["a", "it's"], ["b\nc"], []];
const wideWords: string[][] = [
  ["alpha beta gamma delta", "epsilon zeta eta theta"],
  ["iota kappa lambda mu", "nu"],
];
console.log(flags);
console.log(bigs);
console.log(words);
console.log(wideWords);

// beside other arguments, a row, a cast, console.error
console.log("small:", small, small.length, small[1], words[0], flags[1]);
console.log(small as number[][], many);
console.error("e", small);
const c: boolean = small.length > 5;
console.log(c ? small : wide, c ? small[0] : small[1]);

// literals of rows
const xs: number[] = [1, 2];
const ss: string[] = ["p", "q"];
console.log([xs, [3, 4], xs]);
console.log([ss, ["r"]]);
console.log([[true, false], [1 > 2]]);
console.log([[1n], [2n, 3n]]);
console.log([[], [1, 2.5], [xs[0] + xs[1]]]);

// calls and methods returning rows
function mk(n: number): number[][] {
  const r: number[][] = [];
  for (let i: number = 0; i < n; i++) {
    r.push([i, i + 1]);
  }
  return r;
}
const a: Maker = new Maker();
const b: Other = new Other();
console.log(mk(3), mk(0));
console.log(a.rows(1), b.rows(9), a.line());
const d: Third = new Third();
console.log(d.rows(6), d.twice());
a.show();
b.show();
console.log(Maker.of());

// in a function: a parameter, a local, a module array
function show(m: number[][], label: string): void {
  const own: number[][] = [[9, 8], [7]];
  console.log(label, m, own, small);
}
show([[1, 2, 3, 4, 5, 6, 7, 8]], "in");
show(small, "same");

// a row that grew elsewhere, through an object too
const grid: number[][] = [[1], [3]];
const g: Grid = { rows: grid, n: 4 };
const row: number[] = grid[0];
for (let i: number = 0; i < 30; i++) {
  row.push(i);
}
console.log(grid);
console.log(g);
console.log(g.rows, g.rows[0], g.rows[1]);
