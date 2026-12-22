// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-exit: 1  (an uncaught TypeError must exit 1 like native TS; before H12 sw01 it exited 0)
import { i32 } from "../../../src/wasmath.ts";

function check(k: i32): i32 {
  if (k < 0) throw new TypeError("negative");
  return k;
}

console.log("before");
check(-1);
console.log("after");
