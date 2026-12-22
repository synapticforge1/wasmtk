// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw224 (2026-12-11): a float `%` evaluates each side ONCE. It was emitted as
// `a - trunc(a / b) * b` with `a` written out twice, so a dividend with a side effect ran twice:
// `f() % 2` called `f` twice, `j++ % 2` incremented twice (and gave -0.5). Silent wrong, on 3.0.0
// too. Now one `$__f64_rem` call, on wasic's path and the console printer's.
type f32 = number;

let calls: number = 0;
function seven(): number {
  calls = calls + 1;
  return 7.5;
}
function three(): number {
  calls = calls + 1;
  return 3;
}

// a declaration
const r: number = seven() % 2;
console.log("decl", r, calls);

// straight into console.log (the printer's path)
calls = 0;
console.log("print", seven() % 2, calls);

// in a template and a concatenation
calls = 0;
console.log(`tmpl ${seven() % 2} ${calls}`);
calls = 0;
const s: string = "cat " + (seven() % three());
console.log(s, calls);

// a post-increment dividend
let j: number = 5.5;
const q: number = j++ % 2;
console.log("inc", q, j);

// in a loop condition, called once per test
calls = 0;
let n: number = 0;
while (n < 3 && seven() % 2 > 1) n = n + 1;
console.log("loop", n, calls);

// an f32 remainder, computed in f64 and rounded once
const a: f32 = 8589934080;
calls = 0;
const fr: f32 = a % three();
console.log("f32", fr, calls);

// compound `%=`
let m: number = 17.25;
m %= seven();
console.log("compound", m, calls);

// nested on both sides (each nesting depth has its own temporaries)
calls = 0;
const nest: number = (seven() % 4.25) % (three() % 2.5);
console.log("nest", nest, calls);
const deep: number = 100.25 % (17.25 % (5.5 % 2));
console.log("deep", deep);

// the result has the dividend's sign, -0 included, also when the divisor holds a `%` of its own
// (the sign is read after the divisor runs: a shared temporary would have been overwritten)
let neg6: number = -6;
let pos7: number = 7;
const signs: number = neg6 % (pos7 % 4);
console.log("sign", signs, 1 / signs, -4 % 4, 1 / (-4 % 4), 4 % -4, 1 / (4 % -4), -7.5 % 2);

// inside a class method, a closure and an async function (each body declares the temporaries)
class Wheel {
  size: number = 12.5;
  turn(by: number): number {
    return (this.size + by) % seven();
  }
}
const w: Wheel = new Wheel();
calls = 0;
console.log("method", w.turn(3), calls);

function maker(k: number): (v: number) => number {
  return (v: number): number => (v * k) % three();
}
const mod3: (v: number) => number = maker(2.5);
calls = 0;
console.log("closure", mod3(7), calls);

async function later(x: number): Promise<number> {
  return x % seven();
}
calls = 0;
const lv: number = await later(40.25);
console.log("async", lv, calls);
