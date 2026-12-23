// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw256 (2026-12-23): a function whose name starts with a keyword. `returned();` was compiled as a
// `return`: the rest of the function was skipped, silently.
type i32 = number;

function returned(): void {
  console.log("returned");
}
function elsewhere(): void {
  console.log("elsewhere");
}
function iffy(): void {
  console.log("iffy");
}
function breaker(): void {
  console.log("breaker");
}
function continues(): void {
  console.log("continues");
}
function throwing(): void {
  console.log("throwing");
}
function doing(): void {
  console.log("doing");
}
function tryout(n: i32): i32 {
  returned();
  if (n > 1) {
    console.log("big");
  }
  elsewhere();
  if (n > 2) console.log("bigger");
  elsewhere();
  if (n > 3) {
    console.log("biggest");
  } else {
    iffy();
  }
  // one-line bodies are split into statements by another reader
  const xs: i32[] = [n];
  // deno-fmt-ignore
  xs.forEach((x: i32): void => { if (x > 1) { console.log("cb"); } elsewhere(); returned(); });
  // deno-fmt-ignore
  xs.forEach((x: i32): void => { if (x > 1) { console.log("cb"); } else { iffy(); } });
  // deno-fmt-ignore
  xs.forEach((x: i32): void => { console.log(x); if (x > 1) { console.log("cb"); } elsewhere(); });
  for (let i: i32 = 0; i < 2; i++) {
    breaker();
    continues();
  }
  throwing();
  doing();
  return n;
}

console.log(tryout(1));
console.log(tryout(3));
returned();
console.log("end");
