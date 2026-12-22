// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw225 (found 2026-12-11, step E): a comparison whose left side is led by a literal, `1 / w > 3`,
// took the CONTEXT's type for that side (i32 in a condition) and compared the truncated value:
// `2 / n > 0` with n = 7 was `0 > 0`, false; `1 / w` with w = 0 trapped ("float unrepresentable").
// The same for a compound right side, `0 < 2 / n`. Silent wrong (3.0.0 too). A side that is a
// float (a float literal or name inside, or a top-level `/`) now compares as f64.
type i32 = number;

const w: number = 0.3;
const n: number = 7;
const zero: number = 0;

if (1 / w > 3) console.log("1/w > 3 true");
else console.log("1/w > 3 false");
if (2 / n > 0) console.log("2/n > 0 true");
else console.log("2/n > 0 false");
if (0 < 2 / n) console.log("0 < 2/n true");
else console.log("0 < 2/n false");
if (2 * w < 1) console.log("2*w < 1 true");
else console.log("2*w < 1 false");
if (1 - w > 0.5) console.log("1-w > 0.5 true");
else console.log("1-w > 0.5 false");

// pure literals and parentheses
if (1 / 3 > 0) console.log("1/3 > 0 true");
else console.log("1/3 > 0 false");
if ((1 / 3) > 0) console.log("(1/3) > 0 true");
else console.log("(1/3) > 0 false");
if (7 / 2 === 3.5) console.log("7/2 === 3.5 true");
else console.log("7/2 === 3.5 false");

// a division by zero: Infinity and -Infinity compare, NaN is never greater
if (1 / zero > 0) console.log("1/0 > 0 true");
if (-1 / zero < 0) console.log("-1/0 < 0 true");
if (zero / zero > 0) console.log("0/0 > 0 true");
else console.log("0/0 > 0 false");

// in a declaration, a while, a ternary and an && chain
const flag: boolean = 10 / w > 33;
console.log("decl", flag);
let loops: number = 0;
while (1 / (loops + 1) > 0.3) loops = loops + 1;
console.log("while", loops);
console.log("ternary", 3 / n < 0.5 ? "small" : "big");
if (n > 1 && 1 / n < 0.2 && 0.1 < 1 / n) console.log("chain true");

// an integer comparison stays an integer comparison (typed i32)
const k: i32 = 3;
if (2 * k < 7) console.log("2*k < 7 true");
if (10 - k === 7) console.log("10-k === 7 true");
