// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// BG1 (owner, 2026-12-10; number model step E): a bigint is an i64, and an operation whose
// JavaScript result leaves the i64 range throws a RangeError; it used to wrap silently
// (`max + 1n` printed min, an LCG `x * 6364136223846793005n` printed garbage) or trap
// (`min / -1n`, `1n / 0n`). Every operator one step inside and one past each limit, against Deno:
// Deno's exact result goes through `fit`, which throws the RangeError a wasm module throws itself,
// so both print the same line. Division by zero and a negative exponent are JavaScript's own
// RangeErrors, at any size. `BigInt.asIntN(64, …)` is the explicit wrap.

const MAX: bigint = 9223372036854775807n;
const MIN: bigint = -9223372036854775808n;

function fit(r: bigint): bigint {
  if (r > MAX || r < MIN) throw new RangeError("does not fit a 64-bit bigint");
  return r;
}

function show(name: string, f: () => bigint): void {
  try {
    console.log(name, fit(f()));
  } catch (e) {
    if (e instanceof RangeError) console.log(name, "RangeError");
    else console.log(name, "not a RangeError");
  }
}

// + - (both limits, both sides)
show("max + 0n", () => MAX + 0n);
show("max + 1n", () => MAX + 1n);
show("1n + max", () => 1n + MAX);
show("min + -1n", () => MIN + -1n);
show("min + max", () => MIN + MAX);
show("min - 1n", () => MIN - 1n);
show("max - -1n", () => MAX - -1n);
show("0n - min", () => 0n - MIN);
show("-1n - min", () => -1n - MIN);
// *
show("max * 1n", () => MAX * 1n);
show("max * 2n", () => MAX * 2n);
show("min * -1n", () => MIN * -1n);
show("-1n * min", () => -1n * MIN);
show("min * 1n", () => MIN * 1n);
show("3037000499n squared", () => 3037000499n * 3037000499n);
show("3037000500n squared", () => 3037000500n * 3037000500n);
show("-4611686018427387904n * 2n", () => -4611686018427387904n * 2n);
show("4611686018427387904n * 2n", () => 4611686018427387904n * 2n);
show("0n * min", () => 0n * MIN);
// ...and of two variables (a literal side takes a shorter check), and a variable divisor
function mulv(x: bigint, y: bigint): bigint {
  return x * y;
}
function divv(x: bigint, y: bigint): bigint {
  return x / y;
}
function remv(x: bigint, y: bigint): bigint {
  return x % y;
}
show("mulv max 1", () => mulv(MAX, 1n));
show("mulv max 2", () => mulv(MAX, 2n));
show("mulv min -1", () => mulv(MIN, -1n));
show("mulv -1 min", () => mulv(-1n, MIN));
show("mulv 3037000499 squared", () => mulv(3037000499n, 3037000499n));
show("mulv 3037000500 squared", () => mulv(3037000500n, 3037000500n));
show("mulv -3037000500 * 3037000500", () => mulv(-3037000500n, 3037000500n));
show("mulv -2^62 * 2", () => mulv(-4611686018427387904n, 2n));
show("mulv 2^62 * -2", () => mulv(4611686018427387904n, -2n));
show("mulv 2^62 * 2", () => mulv(4611686018427387904n, 2n));
show("mulv 0 min", () => mulv(0n, MIN));
show("divv min -1", () => divv(MIN, -1n));
show("divv min 1", () => divv(MIN, 1n));
show("divv -7 2", () => divv(-7n, 2n));
show("divv 7 0", () => divv(7n, 0n));
show("remv min -1", () => remv(MIN, -1n));
show("remv -7 2", () => remv(-7n, 2n));
show("remv 7 0", () => remv(7n, 0n));
show("-4611686018427387904n * -2n", () => -4611686018427387904n * -2n);
show("4611686018427387904n * -2n", () => 4611686018427387904n * -2n);
show("max * -1n", () => MAX * -1n);
show("3n * 3074457345618258602n", () => 3n * 3074457345618258602n);
show("3n * 3074457345618258603n", () => 3n * 3074457345618258603n);
show("-3n * 3074457345618258603n", () => -3n * 3074457345618258603n);
show("-3n * -3074457345618258603n", () => -3n * -3074457345618258603n);
show("-3n * 3074457345618258602n", () => -3n * 3074457345618258602n);
// unary -
show("-max", () => -MAX);
show("-min", () => -MIN);
// / and %
show("min / -1n", () => MIN / -1n);
show("min / 1n", () => MIN / 1n);
show("max / -1n", () => MAX / -1n);
show("min % -1n", () => MIN % -1n);
show("-7n / 2n", () => -7n / 2n);
show("-7n % 2n", () => -7n % 2n);
// **
show("2n ** 62n", () => 2n ** 62n);
show("2n ** 63n", () => 2n ** 63n);
show("-2n ** 63n", () => (-2n) ** 63n);
show("-2n ** 64n", () => (-2n) ** 64n);
show("3n ** 39n", () => 3n ** 39n);
show("3n ** 40n", () => 3n ** 40n);
show("0n ** 0n", () => 0n ** 0n);
show("-1n ** 1000001n", () => (-1n) ** 1000001n);
show("1n ** 9999999999n", () => 1n ** 9999999999n);
// << and >> (a negative count shifts the other way)
show("1n << 62n", () => 1n << 62n);
show("1n << 63n", () => 1n << 63n);
show("-1n << 63n", () => -1n << 63n);
show("-1n << 64n", () => -1n << 64n);
show("0n << 1000n", () => 0n << 1000n);
show("5n << -1n", () => 5n << -1n);
show("-5n << -100n", () => -5n << -100n);
show("1n >> -62n", () => 1n >> -62n);
show("1n >> -63n", () => 1n >> -63n);
show("-9n >> 1n", () => -9n >> 1n);
show("max >> 64n", () => MAX >> 64n);

// the compound forms and the steps, at module level
let a: bigint = 9223372036854775806n;
show("a += 1n", () => {
  a += 1n;
  return a;
});
show("a += 1n again", () => {
  a += 1n;
  return a;
});
let b: bigint = -9223372036854775807n;
show("b -= 1n", () => {
  b -= 1n;
  return b;
});
show("b -= 1n again", () => {
  b -= 1n;
  return b;
});
let c: bigint = 4611686018427387904n;
show("c *= 2n", () => {
  c *= 2n;
  return c;
});
let d: bigint = -9223372036854775808n;
show("d /= -1n", () => {
  d /= -1n;
  return d;
});
let e2: bigint = 3n;
show("e2 **= 40n", () => {
  e2 **= 40n;
  return e2;
});
let s: bigint = 1n;
show("s <<= 63n", () => {
  s <<= 63n;
  return s;
});
let s2: bigint = 1n;
show("s2 >>= -62n", () => {
  s2 >>= -62n;
  return s2;
});
let up: bigint = 9223372036854775806n;
show("up++", () => {
  up++;
  return up;
});
show("up++ again", () => {
  up++;
  return up;
});
let down: bigint = -9223372036854775807n;
show("--down", () => {
  --down;
  return down;
});
show("--down again", () => {
  --down;
  return down;
});

// inside a function, on parameters and locals
function lcgChecked(x: bigint): bigint {
  return x * 6364136223846793005n + 1442695040888963407n;
}
show("lcg checked", () => lcgChecked(498750800n));
function sumTo(n: bigint): bigint {
  let t: bigint = 0n;
  for (let i: bigint = 1n; i <= n; i++) t += i * i * i;
  return t;
}
show("sum of cubes to 50000", () => sumTo(50000n));
show("sum of cubes to 100000", () => sumTo(100000n));

// a class field, an object field, an array element, a closure's cell: each store is checked
class Acc {
  total: bigint = 9223372036854775806n;
  bump(): bigint {
    this.total += 1n;
    return this.total;
  }
  step(): bigint {
    this.total++;
    return this.total;
  }
  times(k: bigint): bigint {
    this.total *= k;
    return this.total;
  }
}
interface Cell {
  v: bigint;
}
function counter(): () => bigint {
  let n: bigint = 9223372036854775806n;
  return () => {
    n++;
    return n;
  };
}
function storeForms(): void {
  const acc: Acc = new Acc();
  try {
    console.log("this.total += 1n", fit(acc.bump()));
    console.log("this.total += 1n", fit(acc.bump()));
  } catch (err) {
    console.log("this.total += 1n RangeError", err instanceof RangeError);
  }
  const acc2: Acc = new Acc();
  try {
    console.log("this.total++", fit(acc2.step()));
    console.log("this.total++", fit(acc2.step()));
  } catch (err) {
    console.log("this.total++ RangeError", err instanceof RangeError);
  }
  const acc3: Acc = new Acc();
  try {
    console.log("this.total *= 2n", fit(acc3.times(2n)));
  } catch (err) {
    console.log("this.total *= 2n RangeError", err instanceof RangeError);
  }
  const cell: Cell = { v: 9223372036854775807n };
  try {
    cell.v *= 1n;
    console.log("cell.v *= 1n", fit(cell.v));
    cell.v += 1n;
    console.log("cell.v += 1n", fit(cell.v));
  } catch (err) {
    console.log("cell.v += 1n RangeError", err instanceof RangeError);
  }
  const arr: bigint[] = [9223372036854775807n, 1n];
  try {
    arr[1] -= 2n;
    console.log("arr[1] -= 2n", fit(arr[1]));
    arr[0] += 1n;
    console.log("arr[0] += 1n", fit(arr[0]));
  } catch (err) {
    console.log("arr[0] += 1n RangeError", err instanceof RangeError);
  }
  const arr2: bigint[] = [9223372036854775807n, -1n];
  try {
    arr2[1]++;
    console.log("arr2[1]++", fit(arr2[1]));
    arr2[0]++;
    console.log("arr2[0]++", fit(arr2[0]));
  } catch (err) {
    console.log("arr2[0]++ RangeError", err instanceof RangeError);
  }
  const ctr: () => bigint = counter();
  try {
    console.log("closure n++", fit(ctr()));
    console.log("closure n++", fit(ctr()));
  } catch (err) {
    console.log("closure n++ RangeError", err instanceof RangeError);
  }
}
storeForms();

// JavaScript's own RangeErrors, with their messages
try {
  console.log(7n / 0n);
} catch (err) {
  console.log("7n / 0n:", (err as Error).message);
}
try {
  console.log(7n % 0n);
} catch (err) {
  console.log("7n % 0n:", (err as Error).message);
}
try {
  const z: bigint = 0n;
  console.log(2n ** (z - 1n));
} catch (err) {
  console.log("2n ** -1n:", (err as Error).message);
}

// the console path: checked, and in range prints the value
console.log("printed", MAX - 1n, MIN + 1n, -MAX, MIN / 2n, MAX % 10n, 3n ** 39n, 1n << 62n);

// BigInt.asIntN / asUintN: the explicit wrap (an LCG's state, a 32-bit hash)
console.log("asIntN max + 1n", BigInt.asIntN(64, MAX + 1n));
console.log("asIntN -min", BigInt.asIntN(64, -MIN));
console.log("asIntN min / -1n", BigInt.asIntN(64, MIN / -1n));
console.log("asIntN 3n ** 41n", BigInt.asIntN(64, 3n ** 41n));
console.log("asIntN 5n << 62n", BigInt.asIntN(64, 5n << 62n));
// compared (a bigint side with no leading name was an i32 or f64 compare over an i64)
console.log("compare", BigInt.asIntN(64, MAX + 1n) === MIN, -MAX < 0n, -(MIN + 1n) > 0n);
function negIsBelow(v: bigint): boolean {
  return -v < 0n;
}
console.log("negIsBelow", negIsBelow(3n), negIsBelow(-3n));
console.log("asIntN 32",BigInt.asIntN(32, 4294967295n), BigInt.asIntN(32, 2147483648n));
console.log("asIntN 8", BigInt.asIntN(8, MAX * 3n));
console.log("asIntN 100", BigInt.asIntN(100, MAX));
console.log("asUintN 8", BigInt.asUintN(8, -1n), BigInt.asUintN(16, MAX * MAX));
let st: bigint = 1n;
for (let i: number = 0; i < 5; i++) {
  st = BigInt.asIntN(64, st * 6364136223846793005n + 1442695040888963407n);
}
console.log("lcg", st);
let h: bigint = 2166136261n;
for (let i: number = 0; i < 4; i++) {
  h = BigInt.asUintN(32, (h ^ BigInt(i + 97)) * 16777619n);
}
console.log("fnv-1a 32", h);

// the step of a closure's f32 cell takes the same path (it was `i32.add` of an f32, an invalid
// module)
function f32Counter(): () => number {
  let n: f32 = 1.5;
  return (): number => {
    n++;
    return n;
  };
}
const fc: () => number = f32Counter();
console.log("f32 cell ++", fc(), fc());
