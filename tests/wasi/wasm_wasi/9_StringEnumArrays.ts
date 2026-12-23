// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw268 (2026-12-23): an array of a string enum's members printed their numbers, `[ 0, 1 ]` for
// `[ "aa", "bb" ]`, and so did its elements, a `for…of` over it, a callback's parameter, `join`, a
// call that returns the enum, and `s = es[0]`. A name that is an enum in one function is not one in the
// next. `[s.split(",")]` printed an address.
enum E_ee2 {
  A = "aa",
  B = "bb",
}
function e_e2(): void {
  const m: E_ee2[] = [E_ee2.A, E_ee2.B];
  for (const e of m) console.log(e);
  const f: E_ee2 = m[1];
  console.log(f, f === E_ee2.B, m[0] === E_ee2.A, `${m[0]}!`, "v" + m[1]);
}
e_e2();
enum E_ee3 {
  A = "aa",
  B = "bb",
}
function f_ee3(m: E_ee3[], i: number): void {
  console.log(m, m[i]);
}
function e_e3(): void {
  f_ee3([E_ee3.A, E_ee3.B], 1);
  const m: E_ee3[] = [];
  m.push(E_ee3.B);
  f_ee3(m, 0);
}
e_e3();
enum E_ee4 {
  A = "aa",
  B = "bb",
}
interface O_ee4 {
  e: E_ee4;
  es: E_ee4[];
}
function e_e4(): void {
  const es: E_ee4[] = [E_ee4.A];
  const o: O_ee4 = { e: E_ee4.B, es: es };
  console.log(o.e);
  console.log(o);
}
e_e4();
enum E_ee5 {
  A = "aa",
  B = "bb",
}
function e_e5(): void {
  const m: E_ee5[][] = [[E_ee5.A, E_ee5.B], [E_ee5.B]];
  console.log(m);
  console.log(m[0], m[0][1]);
}
e_e5();
enum E_ee6 {
  A = "aa",
  B = "bb",
}
function e_e6(): void {
  const m: E_ee6[] = [E_ee6.A, E_ee6.B];
  console.log(m.join("-"), m.indexOf(E_ee6.B), m.includes(E_ee6.A));
}
e_e6();
enum E_ee7 {
  A = "aa",
  B = "bb",
}
function e_e7(): void {
  const m: E_ee7[] = [E_ee7.A, E_ee7.B];
  m.forEach((e: E_ee7): void => {
    console.log(e);
  });
  const t: string[] = m.map((e: E_ee7): string => e + "!");
  console.log(t);
}
e_e7();
enum E_ef3 {
  A = "aa",
  B = "bb",
}
function e_f3(): void {
  console.log([E_ef3.A, E_ef3.B]);
  const m: E_ef3[] = [E_ef3.A];
  const s: string = m[0];
  console.log(s, s.length, m[0].length, m[0].toUpperCase());
}
e_f3();
enum E_eg1 {
  A = "aa",
  B = "bb",
}
function a_eg1(e: E_eg1): void {
  console.log(e);
}
function b_eg1(e: number): void {
  console.log(e, `${e}`, "" + e);
}
function e_g1(): void {
  a_eg1(E_eg1.B);
  b_eg1(3.5);
}
e_g1();
enum E_eg2 {
  A = "aa",
  B = 3,
  C = "c",
}
function e_g2(): void {
  const x: E_eg2 = E_eg2.B;
  const y: E_eg2 = E_eg2.C;
  console.log(x, y, `${x}|${y}`);
}
e_g2();
enum E_eg3 {
  A = "aa",
  B = "bb",
}
function e_g3(): void {
  const m: E_eg3[] = [E_eg3.A, E_eg3.B, E_eg3.A];
  console.log(m.filter((e: E_eg3): boolean => e === E_eg3.A), m.slice(1), m.reverse());
  const k: E_eg3[] = m.filter((e: E_eg3): boolean => e !== E_eg3.A);
  console.log(k, k.length, `${m.join("|")}`, "j " + m.join());
}
e_g3();
enum E_eg4 {
  A = "aa",
  B = "bb",
}
interface O_eg4 {
  e: E_eg4;
}
function e_g4(): void {
  const os: O_eg4[] = [{ e: E_eg4.A }, { e: E_eg4.B }];
  console.log(os[1].e, os);
  for (const o of os) console.log(o.e);
}
e_g4();
enum E_eh1 {
  A = "aa",
  B = "bb",
}
class K_eh1 {
  e: E_eh1;
  constructor() {
    this.e = E_eh1.B;
  }
  get(): E_eh1 {
    return this.e;
  }
}
function e_h1(): void {
  const g = (n: number): E_eh1 => n > 0 ? E_eh1.B : E_eh1.A;
  const k: K_eh1 = new K_eh1();
  console.log(g(1), `${g(0)}`, k.e, k.get());
  const s: string = "z";
  console.log([s, "b"], [g(1), E_eh1.A], [s + "q", String(3)]);
}
e_h1();
enum E_eh2 {
  A = "aa",
  B = "bb",
}
function e_h2(): void {
  const m: E_eh2[] = [E_eh2.A, E_eh2.B];
  m[0] = E_eh2.B;
  m.push(E_eh2.A);
  const p: E_eh2 = m.pop()!;
  const t: string = m[1];
  console.log(p, t, m.at(0), m.find((e: E_eh2): boolean => e === E_eh2.B), m.concat([E_eh2.A]));
  console.log(m.map((e: E_eh2): number => e === E_eh2.B ? 1 : 0), m.length);
}
e_h2();
function e_h3(): void {
  const s: string = "a,b";
  console.log([s.split(","), ["z"]], [[s, "k"], ["q"]]);
  const o: string[][] = [s.split(","), [s]];
  console.log(o);
}
e_h3();
enum E {
  A = "aa",
  B = "bb",
}
const mMod: E[] = [E.A, E.B];
function fMod(): void {
  console.log(mMod[1], mMod);
}
fMod();
mMod[0] = E.B;
fMod();
