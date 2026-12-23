// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-fail: compile
// sw250 (2026-12-22): a callback that captures a string is not supported. With a module-level
// variable of the same name it must be refused too, never compiled to read the module's.
let s: string = "global";

function show(): void {
  const s: string = "captured";
  const xs: i32[] = [1, 2];
  xs.forEach((x: i32): void => {
    console.log(s, x);
  });
}

show();
console.log(s);
