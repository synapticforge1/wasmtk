// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Phase 33 — Intersection types: three-way A & B & C merge
import { i32, f64 } from "../../../src/wasmath.ts";

interface HasA { a: i32; }
interface HasB { b: i32; }
interface HasC { c: f64; }
type ABC = HasA & HasB & HasC;

function sumABC(v: ABC): f64 {
  return (v.a as f64) + (v.b as f64) + v.c;
}

const abc: ABC = { a: 1, b: 2, c: 3.14 };
console.log(abc.a);       // 1
console.log(abc.b);       // 2
console.log(abc.c);       // 3.14
console.log(sumABC(abc)); // 6.14
