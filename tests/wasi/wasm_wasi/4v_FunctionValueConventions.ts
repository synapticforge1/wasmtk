// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw221 and sw226 (2026-12-15): a function value is a plain function's table index (a named
// function, an arrow that captures nothing) or a closure (an arrow that captures), and a
// function-typed parameter receives both. The callee chose one convention by the parameter's
// annotation (an alias, `f: Scaler`, a closure; inline, `f: (v: number) => number`, an index) and
// the caller the other, and the mismatch trapped ("function signature mismatch", "table index is
// out of bounds") or built an invalid module. A call through a function value now tells them apart.
// A module-level `const half: Scaler = (v) => …` was no function ("undefined func $half"). A
// top-level `let` (or `const`) with a computed initialiser that a callback or a function uses was a
// _start local: captured by value (the callback's `x += 1` changed a copy), or not readable at all.
// Against Deno.

type Scaler = (v: number) => number;
type Op = (a: number, b: number) => number;

function add(a: number, b: number): number {
  return a + b;
}
function mul(a: number, b: number): number {
  return a * b;
}
function run(f: Op, a: number, b: number): number {
  return f(a, b);
}
function runInline(f: (a: number, b: number) => number, a: number, b: number): number {
  return f(a, b);
}
function applyScaler(f: Scaler, v: number): number {
  return f(v);
}
function doubler(f: Scaler): Scaler {
  return (v: number): number => f(v) * 2;
}
function makeAdder(k: number): (v: number) => number {
  return (v: number): number => v + k;
}
function twice(f: (v: number) => number, v: number): number {
  return f(f(v));
}
function check(p: (v: number) => boolean, v: number): boolean {
  return p(v);
}
function wrap(f: (s: string) => string, s: string): string {
  const r: string = f(s);
  return "<" + r + ">";
}
function upper(s: string): string {
  return s.toUpperCase();
}
function each(xs: number[], f: (v: number) => void): void {
  for (const x of xs) f(x);
}

// sw221: an arrow declared with a function-type alias at module level, called and passed on
const half: Scaler = (v: number): number => v / 2;
const third: (v: number) => number = (v: number): number => v / 3;
console.log(half(5), third(9), applyScaler(half, 5), applyScaler(third, 3));
console.log(doubler(half)(5), doubler((v: number): number => v + 1)(1));

// either convention into either kind of parameter
const base: number = 10;
console.log(run(add, 2, 3), run(mul, 2, 3), runInline(add, 4, 5));
console.log(run((a: number, b: number): number => a - b, 9, 4));
console.log(run((a: number, b: number): number => a + b + base, 1, 1));
console.log(runInline((a: number, b: number): number => a * b * base, 2, 2));
const add5: (v: number) => number = makeAdder(5);
console.log(add5(1), twice(add5, 1), twice((v: number): number => v * 3, 2));
const lim: number = 3;
console.log(check((v: number): boolean => v > 2, 5), check((v: number): boolean => v > lim, 1));
console.log(wrap(upper, "hi"), wrap((s: string): string => s + s, "ab"));
const ops: Op[] = [add, mul];
for (let i: number = 0; i < ops.length; i++) {
  const f: Op = ops[i];
  console.log(f(6, 7), run(f, 1, 2));
}

function inside(): void {
  const q: Scaler = (v: number): number => v / 4;
  const k: number = 2;
  const byK: Scaler = (v: number): number => v / k;
  console.log(applyScaler(q, 8), applyScaler(byK, 8), doubler(q)(8));
  console.log(applyScaler((v: number): number => v + 1, 10));
}
inside();

// sw226: a top-level `let` from another global, used by a callback
const m: number = 5;
function tryIt(name: string, f: () => number): void {
  console.log(name, f());
}
tryIt("b", (): number => 1 + 1);
let x: number = m;
tryIt("x", (): number => {
  x += 1;
  return x;
});
console.log(x);
const mb: bigint = 5n;
function tryBig(name: string, f: () => bigint): void {
  console.log(name, f());
}
let xb: bigint = mb;
tryBig("xb", (): bigint => {
  xb += 1n;
  return xb;
});
console.log(xb);
let y: number = m * 2;
const inc = (): number => {
  y += 1;
  return y;
};
console.log(inc(), inc(), y);
function bump(): void {
  y += 100;
}
bump();
console.log(y);
let n: number = Math.floor(m / 2);
const xs: number[] = [1, 2, 3];
xs.forEach((v: number): void => {
  n += v;
});
console.log(n);
let total: number = 0;
each([1, 2, 3], (v: number): void => {
  total += v;
});
console.log(total);
let flag: boolean = m > 2;
function flip(): void {
  flag = !flag;
}
flip();
console.log(flag);
const kc: number = m + 1;
const addK = (v: number): number => v + kc;
function timesK(v: number): number {
  return v * kc;
}
console.log(addK(1), timesK(2));
