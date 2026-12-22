// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// deno-fmt-ignore-file
// sw239, sw240 (2026-12-15) and the multi-line console call: many statement paths read one line
// as one statement. A statement after another on the same line was lost when it went on past the
// line (`…; zs.forEach((n) => {` printed nothing) or refused (`let q = 0; for (…) {`); a one-line
// control block that declared something trapped ("memory access out of bounds"), printed `[]` or
// was refused; a block whose `{` had a statement after it and closed on a later line was refused;
// a `console.log(` whose arguments went over several lines was refused; a one-line `if … else …`
// and a `case` line of several statements were refused; a declaration after a one-line block,
// `if (c) { n++; } const z = …`, was an invalid module. And the block scoping found with them (at
// the end). Against Deno.

const zs: number[] = [6, 7]; zs.forEach((n: number): void => {
  console.log("each", n);
});

let q: number = 0; for (let k = 0; k < 2; k++) {
  q += k;
}
let r: number = 5; if (r > 1) {
  console.log("if", q, r);
}

for (let i = 0; i < 2; i++) { const d: number[] = [i, 9]; console.log(d, d.length); }
for (let i = 0; i < 2; i++) { const e: number[] = [i, 9]; console.log(e.map((x: number): number => x * 2)); }
for (let i = 0; i < 2; i++) { const f: number[] = [i, 9];
  console.log("open", f); }

let w: number = 0;
while (w < 2) { const s: string = "w" + w; console.log(s); w++; }
if (w === 2) { const t: string = "two"; console.log(t); } else { const t: string = "other"; console.log(t); }
do { w--; console.log("do", w); } while (w > 0);

function inner(): void {
  for (let i = 0; i < 2; i++) { const d: number[] = [i, 7]; console.log("fn", d); }
  let a: number = 1; a = a + 1; console.log("fn a", a);
}
inner();

const label: string = "x";
console.log(
  "multi",
  q + 1,
  label,
);
console.log("multi2",
  label + "!", q * 3);
function multiInFn(): void {
  console.log(
    label, r
  );
}
multiInFn();

// a one-statement block, a for header and a one-line type literal stay whole
if (r > 0) { console.log("one"); }
for (let j = 0; j < 1; j++) console.log("bare", j);
interface P { x: number; y: number }
const p: P = { x: 1, y: 2 }; console.log(p.x + p.y);

// a one-line if / else, a case line of several statements, a statement after a one-line block,
// a one-line block that only declares, a trailing comma in a multi-line call
function bump(): number {
  console.log("bump");
  return 1;
}
let flag: boolean = true;
if (flag) { const t: number = bump(); }
let x: number = 0;
if (!flag) x = 1; else x = 2;
console.log(x);
function side(on: boolean): string {
  if (on) return "yes"; else return "no";
}
console.log(side(true), side(false));
let ws: string = "u";
if (!flag) ws = "x"; else if (flag) ws = "y"; else ws = "z";
console.log(ws);
let cnt: number = 0;
if (flag) { cnt++; } const z: number = cnt * 2;
console.log(z);
let acc: string = "";
for (let k: number = 0; k < 4; k++) {
  switch (k) {
    case 0: cnt += 1; cnt += 10; break;
    case 1: acc = acc + "a"; acc = acc + "b"; break;
    default: cnt += 100; acc += "!";
  }
}
console.log(cnt, acc);
console.log(
  "one",
  2,
);

// block scoping found with them: two loop counters of one name and two types (one local of the
// first's type, an invalid module), a loop without braces too; a block's name declared again
// later at the top level (one local: the block printed the later value)
let hits: number = 0;
for (let m = 0; m < 2; m++) {
  hits += m;
}
for (let m: number = 0.5; m < 2; m++) {
  hits += m;
}
console.log(hits);
function loopsTwice(): number {
  let s3: number = 0;
  for (let k = 0; k < 2; k++) s3 += k;
  for (let k: number = 0.5; k < 2; k++) s3 += k;
  return s3;
}
console.log(loopsTwice());
if (flag) {
  const lab: string = "two";
  console.log(lab);
}
let lab: number = 2.5;
function show(): void {
  console.log(lab);
}
show();
