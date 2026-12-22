// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { i32 } from "../../../src/wasmath.ts";
export function testClosure(multiplier: i32): i32 {
  // 'multiplier' is captured from the outer scope
  const scale = (val: i32): i32 => val * multiplier;

  return scale(10);
}

console.log(testClosure(5)); // Output: 50