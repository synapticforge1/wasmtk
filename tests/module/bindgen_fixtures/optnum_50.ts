// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// N3: exported functions taking `number | undefined` (WIT option<f64>), for the bindgen test.
// deno-lint-ignore-file

export function area(w: number, h?: number): number {
  return w * (h ?? w);
}

export function isMissing(x: number | undefined): boolean {
  return x === undefined;
}

export function plusOne(x?: number): number {
  return x! + 1;
}

// N3: a `number | undefined` RESULT is WIT option<f64> (a return area: discriminant, f64)
export function half(x: number): number | undefined {
  if (x < 0) return undefined;
  return x / 2;
}

export function pick(x?: number): number | undefined {
  return x;
}
