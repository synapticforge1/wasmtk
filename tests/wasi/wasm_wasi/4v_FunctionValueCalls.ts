// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw241, sw242 and the gaps listed with them (2026-12-15). A string function value in a
// concatenation or a template, `f(s) + "!"`, was an invalid module; a callback capturing a loop
// counter or a for…of binding was "Unsupported expression: i"; a call of what a call returns,
// `pick(true)(3, 4)`, and `const p: Op = pick(false)` were refused; `for (const g of fs) g(a, b)`
// over a function array called an undefined `$g`, and a function-array parameter, `fs: Op[]`, was
// no array. Found with them: such a function value in a declared template was an invalid module,
// in a console comparison refused; `isBig(2)(5)` of a boolean printed `1`. Against Deno.

type Fmt = (s: string) => string;
type Op = (a: number, b: number) => number;

function wrap(s: string): string {
  return "[" + s + "]";
}
function run(f: Fmt, s: string): void {
  console.log(f(s) + "!");
  const t: string = f(s) + "?" + f("y");
  console.log(t);
  console.log(`<${f(s)}>`, f(s).length);
  let u: string = "a";
  u = u + f(s);
  console.log(u, f(s) === "[x]");
}
run(wrap, "x");
const twice: Fmt = (s: string): string => s + s;
console.log(twice("ab") + "!");

for (let i = 0; i < 2; i++) {
  console.log([10, 20].map((n: number): number => n + i));
  const add1 = (n: number): number => n + i;
  console.log(add1(1));
}
function loops(xs: number[]): void {
  for (let i = 0; i < 2; i++) {
    console.log(xs.map((n: number): number => n * i));
  }
  for (const x of xs) {
    const plus = (n: number): number => n + x;
    console.log(plus(1), xs.filter((v: number): boolean => v !== x));
  }
}
loops([1.5, 2]);
for (let k: number = 0.5; k < 2; k++) {
  console.log([1].map((v: number): number => v + k));
}

function add(a: number, b: number): number {
  return a + b;
}
function mul(a: number, b: number): number {
  return a * b;
}
function pick(p: boolean): Op {
  return p ? add : mul;
}
function adder(k: number): Op {
  return (a: number, b: number): number => a + b + k;
}
console.log(pick(true)(3, 4), adder(10)(1, 2));
const r: number = pick(true)(3, 4) + pick(false)(pick(true)(1, 1), 5);
let s2: number = 0;
s2 = pick(true)(3, 4) * 2;
console.log(r, s2);
function viaReturn(): number {
  return pick(false)(6, 7);
}
console.log(viaReturn());
const p: Op = pick(false);
console.log(p(3, 4));

const fs: Op[] = [add, mul];
for (const g of fs) console.log(g(3, 4));
function all(ops: Op[]): number {
  let total: number = 0;
  for (const g of ops) {
    total += g(2, 5);
  }
  return total + ops[0](1, 1);
}
console.log(all(fs));

// a string function value in a declared template, a ternary and a comparison; a boolean result
// of a call of a call; a for…of binding of a local array captured by a callback
function kit(f: Fmt, on: boolean): void {
  const t2: string = `<${f("x")}>`;
  const pk: string = on ? f("a") : "z";
  console.log(t2, pk, on ? f("b") : "y", `${on ? f("c") : "w"}`);
  const lt: boolean = f("a") < f("b");
  console.log(lt, f("a") < f("b"), f("c") !== "c");
}
kit(wrap, true);
kit(wrap, false);
type Pred = (v: number) => boolean;
function above(t: number): Pred {
  return (v: number): boolean => v > t;
}
function isBig(t: number): (v: number) => boolean {
  return (v: number): boolean => v > t;
}
const gb: Pred = above(2);
console.log(gb(5), above(2)(5), above(9)(5), isBig(2)(5), `${isBig(2)(1)}`);
function local(): void {
  const ys: number[] = [1.5, 2.5];
  for (const y of ys) {
    const plusY = (n: number): number => n + y;
    console.log(plusY(1), [1].map((v: number): number => v * y));
  }
  const bs: boolean[] = [true, false];
  for (const b of bs) {
    const q = (n: number): boolean => b && n > 0;
    console.log(q(1));
  }
}
local();
