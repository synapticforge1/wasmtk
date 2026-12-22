// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { i32 } from "../../../src/wasmath.ts";

export function testArrayRest(): i32 {
  const nums: i32[] = [10, 20, 30];
  
  // Destructuring using the 'rest' pattern
  const [_first, ...rest]: i32[] = nums; 
  
  // Verification: The 'rest' array should be a new dynamic array
  return rest.length; // Expected: 2
}

console.log(testArrayRest()); // Should output: 2