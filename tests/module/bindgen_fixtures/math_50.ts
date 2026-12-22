// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// bindgen_math_50: numeric math functions — compiled to WASM library for bindgen test
// deno-lint-ignore-file
import { i32, f64 } from "../../../src/wasmath.ts";

export function add(a: i32, b: i32): i32 {
  return a + b;
}

export function multiply(a: f64, b: f64): f64 {
  return a * b;
}

export function square(x: i32): i32 {
  return x * x;
}
