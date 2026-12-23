// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw250 (2026-12-22): a function's own name (a local, a parameter, a loop variable, a block's) beside
// a module-level variable of the same name. The function wrote the module's string and read its own
// never-set local; every line below must print what TypeScript prints.
let s: string = "global";
const c: string = "const";
let n: i32 = 7;
let ok: boolean = true;
let big: bigint = 5n;
let i: i32 = 100;
let list: i32[] = [1, 2, 3];

function localLet(): void {
  let s: string = "local";
  s += "!";
  console.log(s, s.length);
}
function param(s: string): string {
  s += "?";
  return s;
}
function constParam(c: string): i32 {
  console.log(c);
  return c.length;
}
function recursion(s: string, left: i32): string {
  if (left <= 0) return s;
  return recursion(s + "x", left - 1);
}
function otherType(): void {
  let s: i32 = 5;
  s += 2;
  const n: string = "str";
  const ok: string = "fine";
  let big: string = "b";
  big += "c";
  console.log(s, n, ok, big);
}
function arrayName(): void {
  const list: string = "text";
  console.log(list, list.length);
}
function addToList(): void {
  list.push(4);
}

// the module's variable and a block's own, in one function
function mixed(b: boolean): string {
  let t: string = "";
  if (b) {
    const s: string = "block";
    t = s;
  } else {
    t = s;
  }
  return t;
}
function forOf(): void {
  const xs: string[] = ["a", "b"];
  for (const s of xs) {
    console.log(s + "!");
  }
  for (const c of xs) {
    console.log(c);
  }
  console.log(s, c);
}
function counter(): i32 {
  let t: i32 = 0;
  for (let i: i32 = 0; i < 3; i++) {
    t += i;
  }
  return t + i;
}
function inCallback(): void {
  const xs: i32[] = [1, 2];
  xs.forEach((x: i32): void => {
    const s: string = "cb" + x;
    console.log(s);
  });
  console.log(s);
}
function capturedNumber(): void {
  const n: i32 = 2;
  const xs: i32[] = [1, 2];
  const ys: i32[] = xs.map((x: i32): i32 => x * n);
  console.log(ys[1], n);
}

class Box {
  v: i32 = 1;
  label(): string {
    let s: string = "in";
    s += this.v;
    return s;
  }
}

function setModule(): void {
  s = "set";
}
function whileLocal(): void {
  let s: string = "mine";
  setModule();
  console.log(s);
}

localLet();
console.log(s);
console.log(param("param"), s);
console.log(constParam("pa"), c);
console.log(recursion("p", 3), s);
otherType();
console.log(s, n, ok, big);
arrayName();
addToList();
console.log(list.length);
console.log(mixed(true), mixed(false), s);
forOf();
console.log(counter(), i);
inCallback();
capturedNumber();
console.log(n);
const box: Box = new Box();
console.log(box.label(), s);
whileLocal();
console.log(s);
