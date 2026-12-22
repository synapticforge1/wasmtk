// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/** @export */
export function sq(x: bigint): bigint {
  // BG1: JavaScript's x * x out of the i64 range: a RangeError (sw119's library path: its message
  // is built when thrown)
  return x * x;
}

/** @export */
export function divByYear(days: number): number {
  // a constant a merge must not take for a data pointer: this library has NO data (its RangeError
  // message is built when thrown), so nothing here is relocated (sw138)
  return days % 365;
}
