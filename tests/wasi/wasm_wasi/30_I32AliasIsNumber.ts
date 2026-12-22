// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Step F (4.0.0, the number model's N5): `type i32 = number` is what TypeScript says it is, a
// `number`, so `+ - *` past 2^31, `++` and `+= 1` give JavaScript's results and nothing throws.
// Was 30_I32OverflowThrows (sw119, the owner's rule 4 of 2026-10-19): a store into a slot declared
// i32 threw a RangeError when the result did not fit, and this test expected the wasm run to fail.
// Rule 4 is gone for programs; wasmtk's own typed runtime keeps it (18zz_LibraryRangeErrorCaught).
type i32 = number;

const m: i32 = 65536;
let caught: i32 = 0;
try {
  const sq: i32 = m * m;
  console.log(sq);
} catch (e) {
  if (e instanceof RangeError) caught++;
}
let j: i32 = 2147483647;
try {
  j++;
} catch (e) {
  if (e instanceof RangeError) caught++;
}
let k: i32 = 2147483647;
try {
  k += 1;
} catch (e) {
  if (e instanceof RangeError) caught++;
}
console.log("caught", caught, j, k);
const again: i32 = m * m * m;
console.log(again, -again, again / 3);
