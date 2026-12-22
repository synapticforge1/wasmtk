// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Number model step E (2026-12-11, sw145): `%` on doubles is JavaScript's exactly (C's fmod). The
// old formula `a - trunc(a / b) * b` gave NaN for `5 % Infinity` (JavaScript: 5), 0 for `1e17 % 7`
// (JavaScript: 2), and lost the last digits when the quotient rounded (`248.143 % 5.38`). Every
// pair of the values below against Deno: the inline fast path (two integers below 2^53), the exact
// helper (fractions, huge quotients, subnormals, ±Infinity, ±0, NaN), and both signs.

const xs: number[] = [
  0, -0, 1, -1, 7, -7, 2.5, -2.5, 0.3, 0.1, 248.143, 5.38, 1e17, -1e17, 9007199254740991,
  9007199254740992, 9007199254740993, 2147483648, -2147483649, 1e300, 1e-300, 5e-324, -5e-324,
  1.7976931348623157e308, Infinity, -Infinity, NaN,
];

let line: string = "";
let count: number = 0;
for (let i: number = 0; i < xs.length; i++) {
  line = "";
  for (let j: number = 0; j < xs.length; j++) {
    const r: number = xs[i] % xs[j];
    // print -0 visibly (String(-0) is "0"), and every value exactly
    let text: string = String(r);
    if (r === 0 && 1 / r < 0) text = "-0";
    line = line + text + " ";
    count = count + 1;
  }
  console.log(line);
}
console.log("pairs", count);

// the compound form and an f32 slot take the same path
let m: number = 1e17;
m %= 7;
console.log("compound", m);
let q: number = 248.143;
q %= 5.38;
console.log("compound frac", q);
let inf: number = -5.5;
inf %= -Infinity;
console.log("by -Infinity", inf);
