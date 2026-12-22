// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Phase 48: object destructuring with defaults
// A default applies only when the field is undefined, as in JavaScript: a field that is always
// there and holds 0 keeps 0 (N3, 2026-12-14; a zero sentinel applied the default to 0 before).
import { i32, f64 } from "../../../src/wasmath.ts";

interface Vec2 {
  x: f64;
  y: f64;
}

interface Counter {
  a: i32;
  b: i32;
}

function main(): void {
  // y is 0, not undefined → its default is not used
  const v: Vec2 = { x: 3.5, y: 0.0 };
  const { x = 1.0, y = 2.0 }: Vec2 = v;
  console.log(x);  // 3.5
  console.log(y);  // 0

  // b is 0 → its default is not used
  const p: Counter = { a: 5, b: 0 };
  const { a = 10, b = 20 }: Counter = p;
  console.log(a);  // 5
  console.log(b);  // 0

  // renamed destructuring with default
  const q: Counter = { a: 0, b: 7 };
  const { a: qa = 100, b: qb = 200 }: Counter = q;
  console.log(qa);  // 0
  console.log(qb);  // 7
}

main();
// Expected output:
// 3.5
// 0
// 5
// 0
// 0
// 7