// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw276 (2026-12-23): `if (k > 0) return this.b; return this.a;` returned a broken string (a pointer
// of 5 and a length of 265) when `b` is a string field: the backend's size levels swapped the
// (ptr, len) pair on its way through two locals before a `return` inside a block. wasic now stores
// a pair read from memory one value at a time (`s = p.b; return s.length;` returned the pointer).
interface P_80s1t {
  a: string;
  n: number;
  b: string;
}
function pick_80s1t(p_80s1t: P_80s1t, k: number): string {
  if (k > 0) return p_80s1t.b;
  return p_80s1t.a;
}
const p_80s1t: P_80s1t = { a: "first", n: 7, b: "third" };
console.log(pick_80s1t(p_80s1t, 1));
console.log(pick_80s1t(p_80s1t, 0));
interface P_80s1 {
  a: string;
  n: number;
  b: string;
}
function pick_80s1(p: P_80s1, k: number): string {
  if (k > 0) return p.b;
  return p.a;
}
function run_80s1(): void {
  const p: P_80s1 = { a: "first", n: 7, b: "third" };
  console.log(pick_80s1(p, 1));
  console.log(pick_80s1(p, 0));
}
run_80s1();
interface P_81f1t {
  a: string;
  n: number;
  b: string;
}
function pick_81f1t(p_81f1t: P_81f1t, k: number): string {
  let s: string = "";
  if (k > 0) {
    s = p_81f1t.b;
  } else {
    s = p_81f1t.a;
  }
  return s;
}
const p_81f1t: P_81f1t = { a: "first", n: 7, b: "third" };
console.log(pick_81f1t(p_81f1t, 1), pick_81f1t(p_81f1t, 0));
function pick_81f2t(ss_81f2t: string[], k: number): string {
  if (k > 0) return ss_81f2t[1];
  return ss_81f2t[0];
}
const ss_81f2t: string[] = ["first", "third"];
console.log(pick_81f2t(ss_81f2t, 1), pick_81f2t(ss_81f2t, 0));
class C_81f3t {
  a: string = "first";
  b: string = "third";
  pick(k: number): string {
    if (k > 0) return this.b;
    return this.a;
  }
}
const c_81f3t: C_81f3t = new C_81f3t();
console.log(c_81f3t.pick(1), c_81f3t.pick(0));
interface P_81f4t {
  a: string;
  b: string;
}
function pick_81f4t(p_81f4t: P_81f4t, k: number): string {
  switch (k) {
    case 0:
      return p_81f4t.a;
    case 1:
      return p_81f4t.b;
  }
  return p_81f4t.a + p_81f4t.b;
}
const p_81f4t: P_81f4t = { a: "first", b: "third" };
console.log(pick_81f4t(p_81f4t, 1), pick_81f4t(p_81f4t, 0), pick_81f4t(p_81f4t, 2));
interface P_81f5t {
  a: string;
  b: string;
}
function pick_81f5t(p_81f5t: P_81f5t, k: number): string {
  return k > 0 ? p_81f5t.b : p_81f5t.a;
}
function both_81f5t(p_81f5t: P_81f5t, q_81f5t: P_81f5t, k: number): string {
  if (k > 1) return q_81f5t.b;
  if (k > 0) return q_81f5t.a;
  return p_81f5t.b;
}
const p_81f5t: P_81f5t = { a: "first", b: "third" };
const q_81f5t: P_81f5t = { a: "qa", b: "qb" };
console.log(
  pick_81f5t(p_81f5t, 1),
  pick_81f5t(p_81f5t, 0),
  both_81f5t(p_81f5t, q_81f5t, 2),
  both_81f5t(p_81f5t, q_81f5t, 1),
  both_81f5t(p_81f5t, q_81f5t, 0),
);
interface P_81f1 {
  a: string;
  n: number;
  b: string;
}
function pick_81f1(p: P_81f1, k: number): string {
  let s: string = "";
  if (k > 0) {
    s = p.b;
  } else {
    s = p.a;
  }
  return s;
}
function run_81f1(): void {
  const p: P_81f1 = { a: "first", n: 7, b: "third" };
  console.log(pick_81f1(p, 1), pick_81f1(p, 0));
}
run_81f1();
function pick_81f2(ss: string[], k: number): string {
  if (k > 0) return ss[1];
  return ss[0];
}
function run_81f2(): void {
  const ss: string[] = ["first", "third"];
  console.log(pick_81f2(ss, 1), pick_81f2(ss, 0));
}
run_81f2();
class C_81f3 {
  a: string = "first";
  b: string = "third";
  pick(k: number): string {
    if (k > 0) return this.b;
    return this.a;
  }
}
function run_81f3(): void {
  const c: C_81f3 = new C_81f3();
  console.log(c.pick(1), c.pick(0));
}
run_81f3();
interface P_81f4 {
  a: string;
  b: string;
}
function pick_81f4(p: P_81f4, k: number): string {
  switch (k) {
    case 0:
      return p.a;
    case 1:
      return p.b;
  }
  return p.a + p.b;
}
function run_81f4(): void {
  const p: P_81f4 = { a: "first", b: "third" };
  console.log(pick_81f4(p, 1), pick_81f4(p, 0), pick_81f4(p, 2));
}
run_81f4();
interface P_81f5 {
  a: string;
  b: string;
}
function pick_81f5(p: P_81f5, k: number): string {
  return k > 0 ? p.b : p.a;
}
function both_81f5(p: P_81f5, q: P_81f5, k: number): string {
  if (k > 1) return q.b;
  if (k > 0) return q.a;
  return p.b;
}
function run_81f5(): void {
  const p: P_81f5 = { a: "first", b: "third" };
  const q: P_81f5 = { a: "qa", b: "qb" };
  console.log(
    pick_81f5(p, 1),
    pick_81f5(p, 0),
    both_81f5(p, q, 2),
    both_81f5(p, q, 1),
    both_81f5(p, q, 0),
  );
}
run_81f5();
interface P_82h1t {
  a: string;
  b: string;
  n: number;
}
function find_82h1t(ps_82h1t: P_82h1t[], k: number): string {
  let s: string = "none";
  for (const p of ps_82h1t) {
    if (p.n === k) {
      s = p.b;
      break;
    }
  }
  return s;
}
function count_82h1t(p: P_82h1t, k: number): number {
  let s: string = "";
  if (k > 0) {
    s = p.b;
    return s.length;
  }
  s = p.a;
  return s.length + 100;
}
const ps_82h1t: P_82h1t[] = [{ a: "a0", b: "b0", n: 0 }, { a: "a1", b: "bb1", n: 1 }];
console.log(find_82h1t(ps_82h1t, 1), find_82h1t(ps_82h1t, 0), find_82h1t(ps_82h1t, 5));
console.log(count_82h1t(ps_82h1t[1], 1), count_82h1t(ps_82h1t[1], 0));
class C_82h2t {
  a: string = "first";
  b: string = "third";
  n: number = 0;
  pick(k: number): string {
    if (k > 1) return this.b + "!";
    if (k > 0) return this.b;
    return this.a;
  }
  walk(): string {
    while (true) {
      this.n += 1;
      if (this.n > 2) return this.b;
      if (this.n > 5) return this.a;
    }
  }
}
const c_82h2t: C_82h2t = new C_82h2t();
console.log(c_82h2t.pick(2), c_82h2t.pick(1), c_82h2t.pick(0), c_82h2t.walk(), c_82h2t.n);
interface P_82h1 {
  a: string;
  b: string;
  n: number;
}
function find_82h1(ps: P_82h1[], k: number): string {
  let s: string = "none";
  for (const p of ps) {
    if (p.n === k) {
      s = p.b;
      break;
    }
  }
  return s;
}
function count_82h1(p: P_82h1, k: number): number {
  let s: string = "";
  if (k > 0) {
    s = p.b;
    return s.length;
  }
  s = p.a;
  return s.length + 100;
}
function run_82h1(): void {
  const ps: P_82h1[] = [{ a: "a0", b: "b0", n: 0 }, { a: "a1", b: "bb1", n: 1 }];
  console.log(find_82h1(ps, 1), find_82h1(ps, 0), find_82h1(ps, 5));
  console.log(count_82h1(ps[1], 1), count_82h1(ps[1], 0));
}
run_82h1();
class C_82h2 {
  a: string = "first";
  b: string = "third";
  n: number = 0;
  pick(k: number): string {
    if (k > 1) return this.b + "!";
    if (k > 0) return this.b;
    return this.a;
  }
  walk(): string {
    while (true) {
      this.n += 1;
      if (this.n > 2) return this.b;
      if (this.n > 5) return this.a;
    }
  }
}
function run_82h2(): void {
  const c: C_82h2 = new C_82h2();
  console.log(c.pick(2), c.pick(1), c.pick(0), c.walk(), c.n);
}
run_82h2();
