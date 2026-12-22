// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Benchmark (number model item 8): an integer loop — the loop index and an accumulator that
// integer inference should keep in i32. Kept in range by `%`, so no i32 range check fires.
type i32 = number;

function run(n: i32): i32 {
  let acc: i32 = 0;
  for (let i: i32 = 0; i < n; i++) {
    acc = (acc + (i % 1000) * 7) % 1000003;
  }
  return acc;
}

let total: i32 = 0;
for (let r: i32 = 0; r < 60; r++) total = (total + run(5000000)) % 1000003;
console.log(total);
