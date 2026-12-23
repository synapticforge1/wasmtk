// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw257 (2026-12-23): an array held by a FIELD and by a variable (or by two fields). When it outgrew
// its block through one of them, the other kept the old block. Each function is one way to share.
type i32 = number;
interface Box {
  items: i32[];
  n: i32;
}
interface Copy {
  items: i32[];
  n: i32;
}
interface Named {
  names: string[];
}
interface Maybe {
  list: i32[] | null;
  n: i32;
}
interface Outer {
  box: Box;
  k: i32;
}
/** `items` is a number here: a field of the same name must not be followed as an array. */
interface Num {
  items: i32;
}
type Shape = { kind: "line"; pts: i32[] } | { kind: "dot"; k: i32 };

class Bag {
  items: i32[];
  constructor(items: i32[]) {
    this.items = items;
  }
  add(v: i32): void {
    this.items.push(v);
  }
  size(): i32 {
    return this.items.length;
  }
  last(): i32 {
    return this.items[this.items.length - 1];
  }
  get(): i32[] {
    return this.items;
  }
}
class Hist {
  private log: string[] = [];
  get lines(): string[] {
    return this.log;
  }
  add(s: string): void {
    this.log.push(s);
  }
}

function fill(a: i32[], n: i32): void {
  for (let i: i32 = 0; i < n; i++) a.push(i);
}
function len(a: i32[]): i32 {
  return a.length;
}

function literal(): void {
  const x: i32[] = [1, 2];
  const o: Box = { items: x, n: 1 };
  fill(x, 20);
  console.log("literal", o.items.length, o.items[21], len(o.items));
  o.items.push(99);
  console.log(x.length, x[22], x === o.items);
  console.log(o.items.join(","), o.items.indexOf(19));
  console.log(o);
}
function assigned(): void {
  const x: i32[] = [1, 2];
  const o: Box = { items: [], n: 1 };
  o.items = x;
  for (let i: i32 = 0; i < 20; i++) o.items.push(i);
  console.log("assigned", o.items.length, x.length, x[21]);
}
function readBack(): void {
  const o: Box = { items: [1, 2], n: 1 };
  const y: i32[] = o.items;
  for (let i: i32 = 0; i < 20; i++) o.items.push(i);
  console.log("readBack", y.length, y[21]);
}
function twoFields(): void {
  const o: Box = { items: [1, 2], n: 1 };
  const p: Box = { items: o.items, n: 2 };
  const q: Copy = { ...o, n: 3 };
  for (let i: i32 = 0; i < 20; i++) o.items.push(i);
  console.log("twoFields", p.items.length, q.items.length, q.items[21]);
}
function toFunction(): void {
  const o: Box = { items: [1, 2], n: 1 };
  fill(o.items, 20);
  console.log("toFunction", o.items.length, o.items[21]);
}
function destructured(): void {
  const o: Box = { items: [1, 2], n: 1 };
  const { items, n }: Box = o;
  for (let i: i32 = 0; i < 20; i++) o.items.push(i);
  console.log("destructured", items.length, items[21], n);
}
function strings(): void {
  const x: string[] = ["a", "b"];
  const o: Named = { names: x };
  for (let i: i32 = 0; i < 20; i++) x.push("s" + i);
  const s: string = o.names[21];
  console.log("strings", o.names.length, s, o.names.join("-"));
}
function nullable(): void {
  const x: i32[] = [1];
  const o: Maybe = { list: null, n: 1 };
  console.log("nullable", o.list === null);
  o.list = x;
  fill(x, 20);
  if (o.list !== null) console.log(o.list.length);
  o.list = null;
  console.log(o.list === null, x.length);
}
function nested(): void {
  const x: i32[] = [1, 2];
  const b: Box = { items: x, n: 1 };
  const o: Outer = { box: b, k: 1 };
  const bs: Box[] = [];
  bs.push({ items: x, n: 1 });
  fill(x, 20);
  const z: i32[] = o.box.items;
  const w: i32[] = bs[0].items;
  console.log("nested", z.length, w.length, w[21]);
}
function choice(c: boolean): void {
  const x: i32[] = [1];
  const y: i32[] = [2];
  const o: Box = { items: c ? y : x, n: 1 };
  const z: i32[] = c ? x : y;
  let w: i32[] = [];
  if (c) {
    w = x;
  }
  fill(y, 20);
  fill(z, 30);
  console.log("choice", x.length, y.length, o.items.length, w.length);
}
function numbers(): void {
  const e: Num = { items: 2000000000 };
  console.log("numbers", e.items, e.items + 1);
}

literal();
assigned();
readBack();
twoFields();
toFunction();
destructured();
strings();
nullable();
nested();
choice(true);
numbers();

const arr: i32[] = [1, 2];
const bag: Bag = new Bag(arr);
fill(arr, 20);
console.log("class", bag.size(), bag.last(), bag.items.length);
for (let i: i32 = 0; i < 40; i++) bag.add(i);
console.log(arr.length, arr[61]);
const got: i32[] = bag.get();
for (let i: i32 = 0; i < 90; i++) got.push(i);
console.log(bag.size(), arr.length, bag);

const hist: Hist = new Hist();
const lines: string[] = hist.lines;
for (let i: i32 = 0; i < 12; i++) hist.add("e" + i);
console.log("getter", lines.length, lines.join(","));

const pts: i32[] = [1, 2];
const shape: Shape = { kind: "line", pts: pts };
fill(pts, 20);
if (shape.kind === "line") {
  const p: i32[] = shape.pts;
  console.log("union", p.length, p[21]);
}
