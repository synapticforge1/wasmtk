// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw231 (2026-12-15): a method, or `.length`, on an array LITERAL is the same call on a variable
// holding it. Declared as `const r: number[] = [1, 2].map(f)`, the literal was kept and the call
// dropped: `map`, `filter` and `sort` gave the literal back unchanged, and `reduce`, `some`,
// `indexOf`, `join` and `.length` were refused. Each element kind, at the top level, in a function,
// in a `return`, an `if` and a call's argument. Against Deno.

function squares(): number[] {
  return [1, 2, 3].map((n: number): number => n * n);
}
function hasB(): boolean {
  const ok: boolean = ["a", "b"].includes("b");
  return ok;
}

const r1: number[] = [1, 2].map((n: number): number => n * n);
const r2: number[] = [1, 2, 3, 4].filter((n: number): boolean => n % 2 === 0);
const r3: number = [1, 2, 3].reduce((a: number, n: number): number => a + n, 0);
const r4: boolean = [1, 2, 3].some((n: number): boolean => n > 2);
const r5: number = [5, 6, 7].indexOf(6);
const r6: string = [1, 2, 3].join("-");
const r7: number[] = [3, 1, 2].sort((a: number, b: number): number => a - b);
const r8: number = [1, 2, 3].length;
console.log(r1, r2, r3, r4, r5, r6, r7, r8);
console.log(squares(), hasB());

console.log([3, 1, 2].sort((a: number, b: number): number => a - b));
console.log(["x", "y", "z"].join("+"));
const bs: bigint[] = [1n, 2n, 3n].map((v: bigint): bigint => v * 2n);
console.log(bs);
const t: number = [true, false, true].filter((b: boolean): boolean => b).length;
console.log(t);
[4, 5].forEach((n: number): void => {
  console.log("each", n);
});
let total: number = 0;
total = [1.5, 2.5].reduce((a: number, n: number): number => a + n, 0);
console.log(total);
console.log("[1, 2].map", [7, 8].indexOf(8));
const s: string[] = ["b", "a"].sort();
console.log(s);
if ([1, 2, 3].includes(2)) {
  console.log("has 2");
}
const e: number = 3;
if ([1, 2].indexOf(e) < 0) console.log("no e");
for (let i: number = 0; i < 2; i++) {
  const d: number[] = [10, 20].map((n: number): number => n + 1);
  console.log(i, d);
}
