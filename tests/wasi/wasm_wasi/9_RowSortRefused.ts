// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-fail: compile
// sw266 (2026-12-23): `sort()` with no compare function orders the rows by their text in JavaScript;
// it ordered them by their addresses. Refused: give a compare function.
const m: number[][] = [[3], [1, 2]];
m.sort();
console.log(m);
