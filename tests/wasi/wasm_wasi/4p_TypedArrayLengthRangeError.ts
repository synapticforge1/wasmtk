// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Number model step C (2026-12-11): a typed array's runtime `number` length converts as
// JavaScript's ToIndex: the integer part (`new Int32Array(2.7)` has length 2, NaN 0), and a
// negative one throws a RangeError, which the program may catch. (V8's message adds the value,
// "Invalid typed array length: -1"; the name is what is compared.)
function make(n: number): number {
  const t: Int32Array = new Int32Array(n);
  return t.length;
}
try {
  console.log(make(3.9));
  console.log(make(-1));
  console.log("not reached");
} catch (e) {
  if (e instanceof RangeError) console.log("RangeError");
  else console.log("other");
}
console.log("after");
