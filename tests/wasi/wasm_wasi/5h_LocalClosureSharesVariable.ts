// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw218: a closure held in a LOCAL shares the variable with the function around it.
// The outer function's write is seen by the closure, and the closure's write by the function.
type i32 = number;
type f64 = number;

// the function writes after the capture; the closure reads (an expression-body closure value)
function outerToInner(): f64 {
  let b: f64 = 10;
  const read = (): f64 => b;
  b += 1;
  return read();
}

// the closure writes; the function reads (a block-body arrow, called directly)
function innerToOuter(): i32 {
  let m: i32 = 10;
  const inc = (): void => { m += 1; };
  inc();
  inc();
  return m;
}

// both directions, f64, a multi-line body, in a loop
function both(n: i32): f64 {
  let total: f64 = 0.5;
  const addTwice = (x: f64): void => {
    total += x;
    total += x;
  };
  for (let i: i32 = 0; i < n; i++) {
    addTwice(1.25);
    total = total * 2;
  }
  return total;
}

// a parameter captured and written by the closure
function fromParam(start: i32): i32 {
  const bump = (): void => { start = start * 3; };
  bump();
  return start + 1;
}

// a bool flag set by the closure
function flag(): boolean {
  let seen: boolean = false;
  const mark = (): void => { seen = true; };
  mark();
  return seen;
}

// the closure's own parameter shadows nothing it should not: `k` is its own
function shadow(): i32 {
  let k: i32 = 5;
  const twice = (k2: i32): i32 => k2 * 2;
  k = twice(k);
  return k;
}

// several closures over one variable in one function
function counter(): i32 {
  let c: i32 = 0;
  const up = (): void => { c += 2; };
  const down = (): void => { c -= 1; };
  const get = (): i32 => c;
  up();
  up();
  down();
  c = c * 10;
  return get();
}

console.log(outerToInner(), innerToOuter());
console.log(both(3));
console.log(fromParam(4), flag(), shadow(), counter());
