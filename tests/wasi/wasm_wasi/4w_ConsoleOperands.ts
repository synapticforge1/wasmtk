// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw161, sw164, sw165, sw166, sw168, sw169 (H12 audit round 3; fixed 2026-12-15). console.log:
// `p.s + 1` of a string field added 1 to its pointer (`277`); a method result plus a float was
// truncated (`99.5` -> `99`); `ss[1].length + 1` concatenated (`21`); `e || s` of strings printed
// `1` (and a declaration of it was refused); format specifiers (`%d items`) were not substituted;
// a struct array's element printed its address. Against Deno.

interface P {
  n: number;
  s: string;
}
class C {
  v: number = 3;
}
const p: P = { n: 5, s: "pq" };
const ps: P[] = [{ n: 1, s: "a" }, { n: 2, s: "bc" }];
const cs: C[] = [new C(), new C()];
const ss: string[] = ["u", "vw"];
let i: number = 1;

// string fields and string-array elements in a sum
console.log(p.s + 1, ps[0].s + 1, ps[i].s + ps[0].s, 1 + p.s);
console.log(ss[1].length + 1, ss[i].length * 2, ss[0] + 1);

// a struct (or class) array's element
console.log(ps[1], ps[i], cs[0]);

// a method result with a float
const s: string = "ab";
const x: number = 2.5;
console.log(s.charCodeAt(0) + x, s.indexOf("b") * x, s.length - 0.5, s.indexOf("b") + i);
console.log(s.charCodeAt(0) % 7, s.charAt(0) + x, s.indexOf("b") + "!", s.slice(1) + s.length);
function inFn(): void {
  const t: string = "abc";
  const y: number = 0.25;
  console.log(t.charCodeAt(2) + y, t.lastIndexOf("c") - y, t.indexOf("z") + 1);
}
inFn();

// `||` / `&&` of strings: an operand
const e: string = "";
const r: string = e || s;
const q: string = s && e;
const w: string = s || "z";
function pick(a: string, b: string): string {
  return a || b;
}
let tt: string = "";
tt = e || "dflt";
console.log("[" + r + "]", "[" + q + "]", w, pick("", "y"), pick("x", "y"), tt);
console.log(e || s, s && "both", e && s, `${e || "t"}`);

// format specifiers
const a: number = 7.5;
const b: boolean = true;
const neg: number = -2.5;
console.log("%d items", 7);
console.log("%d|%i|%f|%s", a, a, a, a);
console.log("%d|%i|%f|%s", -0, neg, 3, -0);
console.log("%s=%s", s, b, "extra", 4);
console.log("%d %s %%", 1);
console.log("100%", a);
console.log("100%%");
console.log("a%%b", 1);
console.log("%d", s, "%s");
console.log(s, "%d", 5);
console.log("%c styled", "color: red");
console.log('%s `q` ${s}', s);
console.log("%d|%f|%i", b, "2.5x", "7");
console.log("%s \${s} \\%d", "ab");
