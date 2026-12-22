// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Benchmark (number model item 8): an array kernel — a sieve of Eratosthenes over a typed array,
// repeated; integer indexing into memory, the case integer inference must keep cheap.
type i32 = number;

function sieve(n: i32): i32 {
  const flags: Uint8Array = new Uint8Array(n + 1);
  let count: i32 = 0;
  for (let i: i32 = 2; i <= n; i++) {
    if (flags[i] === 0) {
      count++;
      for (let j: i32 = i * 2; j <= n; j += i) flags[j] = 1;
    }
  }
  return count;
}

let total: i32 = 0;
for (let r: i32 = 0; r < 60; r++) total = total + sieve(2000000);
console.log(total);
