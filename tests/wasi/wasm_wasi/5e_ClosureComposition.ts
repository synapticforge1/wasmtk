// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { i32 } from "../../../src/wasmath.ts";
function compose(initial: i32) {
  const inner = (x: i32): i32 => x + initial;
  return (y: i32) => inner(y) * 2; // Captures a closure pointer
}

console.log(compose(5)(10)); // Output: 30