// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw270 (2026-12-23): a tuple's string element was given 4 bytes; it is an 8-byte (ptr, len) pair. So
// `[number, string]` printed the memory after its string, and in `[string, boolean, string]` the
// boolean lay on the first string's length. Also: a boolean element printed 1, `v[0] + v[1]` of two
// string elements added their pointers, and `t[1].length` in a function read 0.
const t_75t1t: [number, string] = [1, "a"];
console.log(t_75t1t[0], t_75t1t[1]);
function f_75t2t(): void {
  const t: [number, string] = [1, "a"];
  console.log(t[0], t[1]);
  console.log(t[1], t[0]);
  console.log(t[1]);
  const u: [string, boolean, string] = ["xy", true, "z"];
  console.log(u[0], u[1], u[2]);
}
f_75t2t();
function mk_75t3t(n: number): [number, string] {
  return [n, "s" + n];
}
const t_75t3t: [number, string] = mk_75t3t(2);
console.log(t_75t3t[0], t_75t3t[1]);
const s_75t3t: string = t_75t3t[1];
console.log(s_75t3t, s_75t3t.length, t_75t3t[1].length);
console.log(`${t_75t3t[0]}-${t_75t3t[1]}`);
function run_75t1(): void {
  const t: [number, string] = [1, "a"];
  console.log(t[0], t[1]);
}
run_75t1();
function f_75t2(): void {
  const t: [number, string] = [1, "a"];
  console.log(t[0], t[1]);
  console.log(t[1], t[0]);
  console.log(t[1]);
  const u: [string, boolean, string] = ["xy", true, "z"];
  console.log(u[0], u[1], u[2]);
}
function run_75t2(): void {
  f_75t2();
}
run_75t2();
function mk_75t3(n: number): [number, string] {
  return [n, "s" + n];
}
function run_75t3(): void {
  const t: [number, string] = mk_75t3(2);
  console.log(t[0], t[1]);
  const s: string = t[1];
  console.log(s, s.length, t[1].length);
  console.log(`${t[0]}-${t[1]}`);
}
run_75t3();
const t_77t1t: [number, string] = [1, "a"];
console.log(t_77t1t[0], t_77t1t[1]);
const u_77t1t: [string, boolean, string] = ["xy", true, "z"];
console.log(u_77t1t[0], u_77t1t[1], u_77t1t[2]);
const v_77t1t: [string, string] = ["p", "qq"];
console.log(v_77t1t[0] + v_77t1t[1], v_77t1t[1].length);
function show_77t5t(p: [string, bigint, string]): string {
  return p[0] + p[1] + p[2];
}
console.log(show_77t5t(["a", 5n, "b"]));
const n_77t5t: [[string, number], string] = [["in", 1], "out"];
console.log(n_77t5t[1]);
function run_77t1(): void {
  const t: [number, string] = [1, "a"];
  console.log(t[0], t[1]);
  const u: [string, boolean, string] = ["xy", true, "z"];
  console.log(u[0], u[1], u[2]);
  const v: [string, string] = ["p", "qq"];
  console.log(v[0] + v[1], v[1].length);
}
run_77t1();
function show_77t5(p: [string, bigint, string]): string {
  return p[0] + p[1] + p[2];
}
function run_77t5(): void {
  console.log(show_77t5(["a", 5n, "b"]));
  const n: [[string, number], string] = [["in", 1], "out"];
  console.log(n[1]);
}
run_77t5();
const w_78a3t: [boolean, string, number, string] = [false, "mid", 2.5, "end"];
console.log(w_78a3t[0], w_78a3t[1], w_78a3t[2], w_78a3t[3]);
const s_78a3t: string = w_78a3t[1] + "-" + w_78a3t[3];
console.log(s_78a3t, s_78a3t.length, w_78a3t[3].length, w_78a3t[1] === "mid");
if (w_78a3t[0]) console.log("yes");
else console.log("no");
const x_78a3t: [string, bigint] = ["big", 12345678901n];
console.log(x_78a3t[0], x_78a3t[1]);
function pick_78a4t(t_78a4t: [string, number, string], k: number): string {
  if (k > 0) return t_78a4t[2];
  return t_78a4t[0];
}
const t_78a4t: [string, number, string] = ["first", 7, "third"];
console.log(pick_78a4t(t_78a4t, 0), pick_78a4t(t_78a4t, 1), t_78a4t[1]);
let acc_78a4t: string = "";
for (let i: number = 0; i < 3; i++) {
  const p: [string, string] = ["k" + i, "v" + i * 2];
  acc_78a4t += p[0] + "=" + p[1] + ";";
}
console.log(acc_78a4t);
function run_78a3(): void {
  const w: [boolean, string, number, string] = [false, "mid", 2.5, "end"];
  console.log(w[0], w[1], w[2], w[3]);
  const s: string = w[1] + "-" + w[3];
  console.log(s, s.length, w[3].length, w[1] === "mid");
  if (w[0]) console.log("yes");
  else console.log("no");
  const x: [string, bigint] = ["big", 12345678901n];
  console.log(x[0], x[1]);
}
run_78a3();
function pick_78a4(t: [string, number, string], k: number): string {
  if (k > 0) return t[2];
  return t[0];
}
function run_78a4(): void {
  const t: [string, number, string] = ["first", 7, "third"];
  console.log(pick_78a4(t, 0), pick_78a4(t, 1), t[1]);
  let acc: string = "";
  for (let i: number = 0; i < 3; i++) {
    const p: [string, string] = ["k" + i, "v" + i * 2];
    acc += p[0] + "=" + p[1] + ";";
  }
  console.log(acc);
}
run_78a4();
function pick_79b1t(t_79b1t: [string, number, string], k: number): string {
  if (k > 0) return t_79b1t[2];
  return t_79b1t[0];
}
const t_79b1t: [string, number, string] = ["first", 7, "third"];
console.log(pick_79b1t(t_79b1t, 1));
console.log(pick_79b1t(t_79b1t, 0));
const r_79b1t: string = pick_79b1t(t_79b1t, 1);
console.log(r_79b1t, r_79b1t.length);
function last_79b2t(t_79b2t: [string, number, string]): string {
  return t_79b2t[2];
}
const t_79b2t: [string, number, string] = ["first", 7, "third"];
console.log(last_79b2t(t_79b2t));
console.log(t_79b2t[2], t_79b2t[2].length, t_79b2t[0].length);
function last_79b3t(t_79b3t: [number, string]): string {
  return t_79b3t[1];
}
function len_79b3t(t_79b3t: [number, string]): number {
  return t_79b3t[1].length;
}
const t_79b3t: [number, string] = [7, "third"];
console.log(last_79b3t(t_79b3t), len_79b3t(t_79b3t));
function pick_79b1(t: [string, number, string], k: number): string {
  if (k > 0) return t[2];
  return t[0];
}
function run_79b1(): void {
  const t: [string, number, string] = ["first", 7, "third"];
  console.log(pick_79b1(t, 1));
  console.log(pick_79b1(t, 0));
  const r: string = pick_79b1(t, 1);
  console.log(r, r.length);
}
run_79b1();
function last_79b2(t: [string, number, string]): string {
  return t[2];
}
function run_79b2(): void {
  const t: [string, number, string] = ["first", 7, "third"];
  console.log(last_79b2(t));
  console.log(t[2], t[2].length, t[0].length);
}
run_79b2();
function last_79b3(t: [number, string]): string {
  return t[1];
}
function len_79b3(t: [number, string]): number {
  return t[1].length;
}
function run_79b3(): void {
  const t: [number, string] = [7, "third"];
  console.log(last_79b3(t), len_79b3(t));
}
run_79b3();
function pick_80s2t(t_80s2t: [string, string], k: number): string {
  if (k > 0) return t_80s2t[1];
  return t_80s2t[0];
}
const t_80s2t: [string, string] = ["first", "third"];
console.log(pick_80s2t(t_80s2t, 1));
console.log(pick_80s2t(t_80s2t, 0));
function pick_80s2(t: [string, string], k: number): string {
  if (k > 0) return t[1];
  return t[0];
}
function run_80s2(): void {
  const t: [string, string] = ["first", "third"];
  console.log(pick_80s2(t, 1));
  console.log(pick_80s2(t, 0));
}
run_80s2();
