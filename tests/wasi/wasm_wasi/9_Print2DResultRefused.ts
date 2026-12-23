// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-fail: compile
// sw262 (2026-12-23): the rows an array method gives back, printed whole. `console.log(m.slice(1))`
// printed the new array's address; it is refused until those methods know a row's width (sw266).
const m: number[][] = [[1, 2], [3], [4]];
console.log(m.slice(1));
