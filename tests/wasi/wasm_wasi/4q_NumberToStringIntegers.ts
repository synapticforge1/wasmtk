// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Number model step D (2026-12-11): an integral number below 2^53 prints through an integer digit
// loop, not the shortest-digits search. Each boundary against Deno: 2^31, 2^32, 2^53 - 1, 2^53,
// 2^53 + 1, 1e21 (exponent form), fractions, a subnormal and -0, printed and concatenated.
const xs: number[] = [1, 7, 9, 10, 99, 100, 12345, -1, -10, -987654321, 2147483647, 2147483648,
  -2147483649, 4294967296, 9007199254740991, -9007199254740991, 9007199254740992, 9007199254740993,
  1e15, 1e16, 1e20, 1e21, 123456789012345680000, 0.5, 1.5, -0.25, 3.0, 1e-7, 5e-324, -0];
for (const x of xs) console.log(x);
let s: string = "";
for (const x of xs) s = s + x + ",";
console.log(s);
console.log(`${9007199254740991} ${-42} ${1000000}`);
