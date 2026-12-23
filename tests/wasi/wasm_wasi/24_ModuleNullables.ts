// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw252 (2026-12-23): a module-level `T | null` assigned inside a function. The value was stored and
// its null flag was not (it stayed null), or the module was refused; a string had no valid global.
type i32 = number;
type f64 = number;
let count: i32 | null = null;
let best: f64 | undefined = undefined;
let on: boolean | null = null;
let big: bigint | null = null;
let word: string | null = null;
let first: string | null = "init";
let last: i32 | null = null;

function setCount(n: i32): i32 {
  count = n;
  return n * 2;
}
function clearCount(): void {
  count = null;
}
function inc(): void {
  count = (count ?? 0) + 1;
}
function bump(): void {
  if (count === null) count = 0;
  count += 1;
}
function see(x: f64): void {
  if (best === undefined || x > best) best = x;
}
function flip(): void {
  on = on === null ? true : !on;
}
function setBig(): void {
  big = 7n;
}
function setWord(s: string): void {
  word = s;
}
function clearWord(): void {
  word = null;
}
function getWord(): string {
  return word ?? "none";
}
function dropFirst(): void {
  console.log(first);
  first = null;
  console.log(first, first === null);
}
function over(n: i32): i32 | null {
  if (n > 3) return n;
  return null;
}
function keep(n: i32): void {
  last = over(n);
}
function shadow(count: i32): i32 {
  count = 9;
  return count;
}

console.log(count, `count=${count}`);
console.log(setCount(3), count, count === null);
clearCount();
console.log(count ?? -1);
inc();
inc();
console.log(count);
clearCount();
bump();
bump();
console.log(count, shadow(1), count);
see(2.5);
see(1);
see(7);
console.log(best);
flip();
console.log(on);
flip();
console.log(on, on === null);
setBig();
console.log(big);
console.log(getWord(), word);
setWord("ab");
console.log(getWord(), word, word === null);
if (word !== null) console.log("has a word");
clearWord();
console.log(getWord(), word);
dropFirst();
keep(5);
console.log(last);
keep(1);
console.log(last);
