// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { i32 } from "../../../src/wasmath.ts";
const matrix: i32[][] = [[1, 2], [3, 4]];
matrix[0].push(5);
console.log(matrix); // Output: [[1, 2, 5], [3, 4]]