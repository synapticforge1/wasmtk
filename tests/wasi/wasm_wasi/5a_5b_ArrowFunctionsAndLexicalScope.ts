// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { i32 } from "../../../src/wasmath.ts";

export function testLexicalCapture(multiplier: i32): i32 {
  // Capture 'multiplier' from the local scope
  const simpleScale = (val: i32): i32 => val * multiplier;
  return simpleScale(10);
}

console.log(testLexicalCapture(5)); // Output: 50