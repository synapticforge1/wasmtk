// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw238, sw243-sw247 (2026-12-15). console.log evaluates every argument before it prints, as
// JavaScript does: `console.log(ys, ys.pop(), ys)` printed the first `ys` before the pop. A
// string array's pop() / shift() as a value printed a pointer (`260`) or was refused; a discarded
// `ss.shift()` moved 4-byte halves of its (ptr, len) pairs and scrambled the array; a string
// array's push() as a value was an invalid module or refused. An array literal as a console
// argument printed a pointer or was an invalid module. Against Deno.

const ys: bigint[] = [0n, 1n, 2n, 3n];
console.log(ys, ys.pop(), ys);
const ns: number[] = [1, 2, 3];
console.log(ns, ns.shift(), ns.length, ns.push(7), ns);
const bs: boolean[] = [true, false];
console.log(bs, bs.pop(), bs);

function local(): void {
  const q: number[] = [5, 6];
  console.log(q, q.pop(), q.unshift(1), q);
}
local();

const ss: string[] = ["a", "bb", "ccc", "dddd"];
ss.shift();
console.log(ss);
ss.pop();
console.log(ss, ss.length);
const ts: string[] = ["p", "q", "r"];
console.log(ts.shift());
console.log(ts.pop(), ts);
const first: string = ss.shift();
let last: string = "";
last = ss.pop();
console.log(first + "|" + last, ss.length, `${ts.pop()}!`);

const us: string[] = ["a"];
console.log(us.push("b"), us.unshift("z" + us.length), us);
function pushed(w: string): number {
  const vs: string[] = [];
  const n: number = vs.push(w);
  return n + vs.push(w + "!");
}
console.log(pushed("x"));
const empty: string[] = [];
empty.pop();
empty.shift();
console.log(empty.length);

console.log([1, 2]);
console.log("b", [1.5, 2], ["p", "q"], [true]);

// a string array's pop() as a concatenation's operand, in a template and in a comparison
const names: string[] = ["a", "bb", "ccc", "dddd"];
console.log(`${names.pop()}`, names.pop() === "ccc");
const t3: string = names.pop() + "?";
console.log(t3, names.length);
