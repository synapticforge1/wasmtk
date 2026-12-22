// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { i32 } from "../../../src/wasmath.ts";

export function testMatrix(): i32 {
  const matrix: i32[][] = [[1, 2], [3, 4]];
  // Accessing a nested pointer
  return matrix[1][0]; // Expected: 3
}
console.log(testMatrix()); // Should output 3