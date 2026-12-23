// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw257 (2026-12-23): one way of sharing per FIELD NAME. The compiler groups the holders of an array
// by field name, so with one name for all (9_SharedArrayFields) a missed link is hidden by another.
type i32 = number;
interface CopyRec {
  a1: i32[];
}
interface SpreadRec {
  b1: i32[];
  n: i32;
}
interface KeptRec {
  c1: i32[];
}
interface AliasRec {
  d1: i32[];
}
class Holder {
  e1: i32[] = [];
  get(): i32[] {
    return this.e1;
  }
  add(v: i32): void {
    this.e1.push(v);
  }
}

function keep(xs: i32[]): KeptRec {
  return { c1: xs };
}
function same(xs: i32[]): i32[] {
  return xs;
}

function fieldToField(): void {
  const o: CopyRec = { a1: [1] };
  const p: CopyRec = { a1: o.a1 };
  for (let i: i32 = 0; i < 20; i++) o.a1.push(i);
  console.log("fieldToField", p.a1.length, p.a1[20]);
}
function spread(): void {
  const o: SpreadRec = { b1: [1], n: 1 };
  const p: SpreadRec = { ...o, n: 2 };
  for (let i: i32 = 0; i < 20; i++) o.b1.push(i);
  console.log("spread", p.b1.length, p.b1[20]);
}
function keptByCallee(): void {
  const x: i32[] = [1];
  const o: KeptRec = keep(x);
  for (let i: i32 = 0; i < 20; i++) x.push(i);
  console.log("keptByCallee", o.c1.length, o.c1[20]);
}
function aliasOfHandedOver(): void {
  const x: i32[] = [1];
  const w: i32[] = x;
  const o: AliasRec = { d1: x };
  for (let i: i32 = 0; i < 20; i++) w.push(i);
  console.log("aliasOfHandedOver", o.d1.length, o.d1[20]);
}
function returnedParameter(): void {
  const x: i32[] = [1];
  const y: i32[] = same(x);
  for (let i: i32 = 0; i < 20; i++) x.push(i);
  console.log("returnedParameter", y.length, y[20]);
}
function tuple(): void {
  const x: i32[] = [1];
  const t: [i32[], i32] = [x, 4];
  for (let i: i32 = 0; i < 20; i++) x.push(i);
  const y: i32[] = t[0];
  console.log("tuple", y.length, t[0].length, t[1]);
}

fieldToField();
spread();
keptByCallee();
aliasOfHandedOver();
returnedParameter();
tuple();
const h: Holder = new Holder();
const g: i32[] = h.get();
for (let i: i32 = 0; i < 20; i++) h.add(i);
console.log("methodResult", g.length, g[19]);
