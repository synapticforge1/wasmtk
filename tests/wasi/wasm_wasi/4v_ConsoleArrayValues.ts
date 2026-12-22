// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw219, sw235 and sw236 (2026-12-15): console.log of an array a program holds but has not named.
// - sw219: an array FIELD of a class instance or an interface value, `b.items`, printed the heap
//   address (`268`); `console.log(b)` was right. Every element kind, alone and among others.
// - sw235: `console.log(a.pop())` of a number, boolean or bigint array was an invalid module or
//   printed 0 / 1 for the element.
// - sw236: an array a method returns, `ns.map(f)`, `ns.slice(1)`, printed as pointers.
// Against Deno.

class Bag {
  items: number[] = [];
  names: string[] = [];
  flags: boolean[] = [];
  add(v: number): void {
    this.items.push(v);
    this.names.push("n" + v);
    this.flags.push(v > 1);
  }
}
interface Rec {
  xs: number[];
  tags: string[];
}
class Box {
  ns: number[] = [];
  bs: bigint[] = [];
  ok: boolean[] = [];
  put(v: number): void {
    this.ns.push(v);
    this.bs.push(BigInt(v) * 10n);
    this.ok.push(v % 2 === 0);
  }
  show(): void {
    console.log("in:", this.ns, this.bs, this.ok);
  }
}

const b: Bag = new Bag();
b.add(1.5);
b.add(2);
console.log(b.items);
console.log("items:", b.items, b.names.length);
console.log(b.names);
console.log(b.flags);
console.log(b);
const r: Rec = { xs: [0.5, -1, 3], tags: ["a", "b c"] };
console.log(r.xs, r.tags);
console.log("len", r.xs.length, r.xs);
const bx: Box = new Box();
bx.put(1);
bx.put(4);
bx.show();
console.log(bx.ns, bx.bs);
const empty: Rec = { xs: [], tags: [] };
console.log(empty.xs, empty.tags);

const fs: number[] = [1.5, 2.5];
console.log(fs.pop());
const zs: boolean[] = [true, false];
console.log(zs.pop());
const ys: bigint[] = [1n, 2n];
const p: bigint = ys.pop()!;
console.log(p);
console.log(ys.pop());

const ns: number[] = [1, 2, 3];
console.log(ns.map((v: number): number => v * 2), ns.slice(1));
console.log(ns.filter((v: number): boolean => v > 1));
console.log(ns.map((v: number): number => v * 2).length);
const bools: boolean[] = [true, false];
console.log(bools.slice(1), bools.map((v: boolean): boolean => !v));
const ss: string[] = ["a", "b(c)"];
console.log(ss.slice(1));
const bigs: bigint[] = [1n, 2n, 3n];
console.log(bigs.map((v: bigint): bigint => v * 2n), bigs.slice(1));
console.log(bigs.filter((v: bigint): boolean => v > 1n), bigs.reverse());
console.log("tail:", ns.slice(1), ns.concat([9]));
