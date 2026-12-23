// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-fail: compile
// sw251 (2026-12-23): an array FIELD passed to a function that adds elements. The field cannot follow
// the array when it moves, so it is refused, never compiled to read the old elements.
type i32 = number;
interface Box {
  items: i32[];
}

function fill(a: i32[]): void {
  a.push(9);
}

const o: Box = { items: [1, 2] };
fill(o.items);
console.log(o.items.length);
