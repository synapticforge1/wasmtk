// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-fail: compile
// sw262 (2026-12-23): a row an array method gives back, printed whole. `console.log(m.at(0))` printed
// the row's address; it may be `undefined`, so it is refused. (`m.slice(1)` prints since sw266.)
const m: number[][] = [[1, 2], [3], [4]];
console.log(m.at(0));
