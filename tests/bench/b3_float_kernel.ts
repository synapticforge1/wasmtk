// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Benchmark (number model item 8): a float kernel — Mandelbrot escape counts over a grid; f64
// arithmetic with i32 loop indices. The same under both layouts if inference keeps the indices.
type i32 = number;
type f64 = number;

function mandel(w: i32, h: i32, maxIter: i32): i32 {
  const fw: f64 = w;
  const fh: f64 = h;
  let count: i32 = 0;
  for (let y: i32 = 0; y < h; y++) {
    const fy: f64 = y;
    const ci: f64 = (fy / fh) * 2.0 - 1.0;
    for (let x: i32 = 0; x < w; x++) {
      const fx: f64 = x;
      const cr: f64 = (fx / fw) * 3.0 - 2.0;
      let zr: f64 = 0.0;
      let zi: f64 = 0.0;
      let k: i32 = 0;
      while (k < maxIter && zr * zr + zi * zi <= 4.0) {
        const t: f64 = zr * zr - zi * zi + cr;
        zi = 2.0 * zr * zi + ci;
        zr = t;
        k++;
      }
      count = count + k;
    }
  }
  return count;
}

console.log(mandel(1500, 1000, 300));
