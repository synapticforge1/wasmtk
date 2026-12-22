// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Benchmark (number model item 8): bigint arithmetic — a linear congruential generator in i64
// (bigint stays i64 under the number model: a control that should not move). Values stay below
// 2^62, so 64-bit wasm and arbitrary-precision BigInt agree.
type i64 = bigint;

function lcg(n: number): i64 {
  let x: i64 = 12345n;
  let acc: i64 = 0n;
  for (let i: number = 0; i < n; i++) {
    x = (x * 1103515245n + 12345n) % 2147483648n;
    acc = (acc + (x % 1000n)) % 1000000007n;
  }
  return acc;
}

console.log(lcg(30000000));
