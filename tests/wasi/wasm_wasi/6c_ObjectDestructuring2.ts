// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { f64 } from "../../../src/wasmath.ts";
interface Vec2 {
  x: f64;
  y: f64;
}

export function testDestructuring(): f64 {
  const v: Vec2 = { x: 10.5, y: 20.5 };
  // Mapping 'x' and 'y' to memory loads
  const { x, y }: Vec2 = v;
  return x + y;
}

console.log(testDestructuring()); // Should output 31.0