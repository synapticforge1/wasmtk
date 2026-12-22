// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Benchmark (number model item 8): string building — number-to-string and concatenation. Heap
// bytes are never freed in typed code today (memory-model-design.md), so the size is moderate.
type i32 = number;

function build(n: i32): i32 {
  let total: i32 = 0;
  for (let i: i32 = 0; i < n; i++) {
    const s: string = "row-" + i + ":" + (i % 97);
    total = (total + s.length) % 1000003;
  }
  return total;
}

console.log(build(1200000));
