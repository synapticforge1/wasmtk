// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Benchmark (number model item 8): recursion — call overhead and integer arguments.
type i32 = number;

function fib(n: i32): i32 {
  return n < 2 ? n : fib(n - 1) + fib(n - 2);
}

console.log(fib(38));
