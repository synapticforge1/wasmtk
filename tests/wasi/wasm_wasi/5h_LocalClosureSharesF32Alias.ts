// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Step F (4.0.0, the number model's N5): `type f32 = number` is a `number`, so a closure held in
// a local shares an f32 capture with the function around it as it does any number (sw218: a heap
// cell). Was 5h_LocalClosureUnsharableRefused: an f32 had no cell, so the capture was refused at
// compile time ("cannot be shared with a closure yet"). Deno prints 2.5.
type f32 = number;

function f32Read(): f32 {
  let v: f32 = 1.5;
  const read = (): f32 => v;
  v += 1;
  return read();
}

console.log(f32Read());
