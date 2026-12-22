// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Phase 41: WIT generation covers all wasic numeric return types.
// deno-lint-ignore-file
import { i32, i64, f32, f64 } from "../../../src/wasmath.ts";
type bool = boolean;

export function getInt(): i32 {
  return 42;
}

export function getFloat(): f64 {
  return 3.14;
}

export function getFlag(): bool {
  return true;
}

export function noReturn(): void {
  const _x: i32 = 1;
}

console.log(getInt());
