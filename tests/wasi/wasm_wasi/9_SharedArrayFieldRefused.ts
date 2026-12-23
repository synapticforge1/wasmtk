// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-fail: compile
// sw251 (2026-12-23): a class's STATIC array passed to a function that adds elements. The static
// field cannot follow the array when it moves, so it is refused, never compiled to read the old
// elements. (An instance's or an object's field can, since sw257: 9_SharedArrayFields.)
type i32 = number;
class Reg {
  static all: i32[] = [1, 2];
}

function fill(a: i32[]): void {
  a.push(9);
}

fill(Reg.all);
console.log("unreachable");
