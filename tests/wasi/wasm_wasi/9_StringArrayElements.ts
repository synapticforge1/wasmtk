// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw267 (2026-12-23): `const r: string[] = [s, "b"]` held the source TEXT of an element that is no
// literal, `"s"`; and the literal ended at its first `]` (`[a[1], a[0]]`, `["[x]"]`). A backtick
// literal kept its quotes, and `"c:\\new"` in an array that is pushed to was unescaped twice.
// An empty literal, `this.a = []` of a string[], had half the room its pushes used: the next array
// was overwritten.
function s_v1(): void {
  const s: string = "q" + "z";
  const r: string[] = [s, "b"];
  console.log(r[0], r);
}
s_v1();
function mk_sv2(s: string, n: number): string[] {
  const r: string[] = [s, `n${n}`, s + "!", "lit\n", s.toUpperCase()];
  r.push("end");
  return r;
}
function s_v2(): void {
  console.log(mk_sv2("q", 4));
}
s_v2();
function g_sv3(): string {
  return "g_sv3";
}
function s_v3(): void {
  const r: string[] = [g_sv3(), g_sv3() + "x"];
  console.log(r, r.length);
}
s_v3();
function f_sv5(a: string[]): string {
  return a[0] + a.length;
}
function s_v5(): void {
  const s: string = "ab";
  console.log(f_sv5([s, "c"]));
}
s_v5();
function s_v6(): void {
  const s: string = "ab";
  const m: string[][] = [[s, "c"], ["d"]];
  console.log(m[0][0], m);
}
s_v6();
function f_sv9(s: string): string[] {
  return [s, "b"];
}
function s_v9(): void {
  console.log(f_sv9("k"));
}
s_v9();
function s_w1(): void {
  const a: string[] = ["x", "y"];
  const r: string[] = [a[1], a[0]];
  console.log(r);
}
s_w1();
class P_sw3 {
  n: string;
  constructor(n: string) {
    this.n = n;
  }
}
function s_w3(): void {
  const p: P_sw3 = new P_sw3("nm");
  const r: string[] = [p.n, "b"];
  console.log(r);
}
s_w3();
function s_w4(): void {
  const c: boolean = 1 > 0;
  const r: string[] = [c ? "yes" : "no", c ? "n" : "m"];
  console.log(r);
}
s_w4();
function s_w6(): void {
  const n: number = 5;
  const r: string[] = [String(n), n.toFixed(2), 'it\'s, "q" [x]'];
  for (const v of r) console.log(v);
}
s_w6();
function s_w7(): void {
  const r: string[] = ["a\tb", "c'd", `t`];
  console.log(r, r[0].length);
}
s_w7();
function s_w8(): void {
  const s: string = "ab";
  const xs: string[] = ["k"];
  xs.push(s);
  const all: string[] = [...xs, s];
  console.log(all);
}
s_w8();
function s_w9(): void {
  let s: string = "one";
  const r: string[] = [s];
  s = "two";
  console.log(r[0], s);
}
s_w9();
function s_x1(): void {
  for (let i: number = 0; i < 2; i++) {
    const r: string[] = ["i" + i, "k"];
    r[1] = r[0] + "z";
    console.log(r);
  }
}
s_x1();
function f_sy1(a: string[]): string {
  return a.join("|");
}
function s_y1(): void {
  const s: string = "ab";
  const n: number = 3;
  console.log(
    f_sy1(["a" + s + "b"]),
    f_sy1([s.toUpperCase(), String(n), `n${n}`]),
    f_sy1(["x", "y"]),
  );
}
s_y1();
function s_y2(): void {
  let r: string[] = ["a"];
  r = [];
  for (let i: number = 0; i < 20; i++) r.push("v" + i);
  const other: string[] = ["o1", "o2"];
  other.push("o3");
  console.log(r.join(), other);
}
s_y2();
function s_y3(): void {
  const p: string[] = ["c:\\new", "q\\t"];
  p.push("z");
  console.log(p, p.join());
}
s_y3();
function s_y4(): void {
  const s: string = "ab";
  const m: string[][] = [[s + "!", "c"], [String(3), s.toUpperCase(), `t${s}`]];
  console.log(m);
}
s_y4();
interface P_sy6 {
  x: number;
  n: string;
}
function s_y6(): void {
  const v: number[] = [4, 5];
  const ps: P_sy6[] = [{ x: v[1], n: "b]" }, { x: 2, n: "c" }];
  console.log(ps[0].x, ps[0].n, ps.length);
}
s_y6();
function g_sy7(k: string): string {
  return "<" + k + ">";
}
function f_sy7(k: string): string {
  const r: string[] = [g_sy7(k), g_sy7(g_sy7(k)), k.slice(1), k[0], k.charAt(1)];
  return r.join(",");
}
function s_y7(): void {
  console.log(f_sy7("kz"));
}
s_y7();
const s: string = "gl";
const r: string[] = [s, "b"];
function f(): void {
  console.log(r[0], r);
}
f();
class Bag {
  a: string[];
  b: string[];
  constructor() {
    this.a = [];
    this.b = [];
  }
}
function fields(): void {
  const g: Bag = new Bag();
  for (let i: number = 0; i < 7; i++) {
    g.a.push("a" + i);
    g.b.push("b" + i);
  }
  console.log(g.a.join(), g.b.join());
}
fields();
interface P_qt5 {
  x: number;
  n: string;
}
function q_t5(): void {
  const ps: P_qt5[] = [{ x: 1, n: "b]" }, { x: 2, n: "c" }];
  console.log(ps[0].n);
  console.log(ps[0].x, ps[1].n);
}
q_t5();
interface P_qt7 {
  x: number;
  n: string;
  t: string[];
}
function q_t7(): void {
  const s: string = "ab";
  const p: P_qt7 = { x: 1, n: "a}, b: {", t: [s, "q,]"] };
  console.log(p);
  const xs: string[] = [`a, b`, "c, d", 'e"f, g'];
  console.log(xs, xs.length);
}
q_t7();
interface P_fb2 {
  x: number;
  n: string;
}
function f_b2(): void {
  const k: number = 2;
  const p: P_fb2 = { x: k, n: "a, b" };
  console.log(p);
}
f_b2();
interface P_fb3 {
  x: number;
  n: string;
}
function f_b3(): void {
  const k: number = 2;
  const p: P_fb3 = { x: k, n: "a}, b: {" };
  console.log(p.n);
}
f_b3();
