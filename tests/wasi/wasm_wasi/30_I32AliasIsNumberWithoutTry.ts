// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Step F (4.0.0, the number model's N5): in a program with no exception handling of its own, an
// `i32` (a `number`) past 2^31 is JavaScript's result too. Was 30_I32OverflowTrapsWithoutTry
// (sw119): the store trapped with "RangeError: the result of '*' does not fit an i32", and this
// test expected the wasm run to fail.
type i32 = number;

const m: i32 = 65536;
console.log("before");
const sq: i32 = m * m;
console.log(sq);
let n: i32 = -2147483648;
n--;
console.log(n, sq * 2, 7 / 2);
