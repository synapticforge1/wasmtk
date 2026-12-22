// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Benchmark (number model item 8): matrix multiply — f64 values in a Float64Array, i32 index
// arithmetic (`i * n + k`) in the inner loop.
type i32 = number;
type f64 = number;

function matmul(n: i32): f64 {
  const a: Float64Array = new Float64Array(n * n);
  const b: Float64Array = new Float64Array(n * n);
  const c: Float64Array = new Float64Array(n * n);
  for (let i: i32 = 0; i < n * n; i++) {
    a[i] = (i % 7) * 0.5;
    b[i] = (i % 5) * 0.25;
  }
  for (let i: i32 = 0; i < n; i++) {
    for (let j: i32 = 0; j < n; j++) {
      let s: f64 = 0.0;
      for (let k: i32 = 0; k < n; k++) s = s + a[i * n + k] * b[k * n + j];
      c[i * n + j] = s;
    }
  }
  let sum: f64 = 0.0;
  for (let i: i32 = 0; i < n * n; i++) sum = sum + c[i];
  return sum;
}

console.log(matmul(500));
