// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// ld115 / ld116 (H12 audit round 3; fixed 2026-12-15): console.log forms that built an invalid
// module or failed in the assembler: `!s` / `p.s < s` of strings, `Boolean(a)`, `s.length * 0.5`
// in a function, `c.tag() + a` (a string method plus a number), `Number(a * 5n)`; and string
// getters, which were refused. Against Deno.

interface P {
  s: string;
}
const p: P = { s: "pq" };
const s: string = "ab";
const e: string = "";
const x: number = 0.5;
const z: number = 0;
console.log(!s, !!e, !x, p.s < s, !z, s === "ab", s.length > 1 && !e, p.s !== s);
function nots(t: string, w: number): void {
  console.log(!t, !w, t < "b", !!t);
}
nots("", 0);
nots("a", NaN);

const a: number = 7;
const nan: number = NaN;
const f: number = -0.5;
const b1: boolean = Boolean(a);
const b2: boolean = Boolean(e);
console.log(Boolean(a), Boolean(z), Boolean(s), Boolean(e), Boolean(nan), Boolean(f), b1, b2);
console.log(Boolean(a > 3), Boolean());
function pos(v: number): boolean {
  return Boolean(v) && v > 1;
}
console.log(pos(0), pos(2), `${Boolean(s)}`);

let g: string = "xyz";
function lengths(): void {
  const t: string = "ab";
  const y: number = 0.25;
  console.log(t.length * 0.5, t.length + y, t.length, t.length + 1, t.length > 1, -t.length);
  console.log(g.length * 0.5);
}
lengths();
g = "q";
console.log(g.length + 0.5, g.length);

class C {
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  tag(): string {
    return "<" + this.name + ">";
  }
  n(): number {
    return 2.5;
  }
  get label(): string {
    return "C:" + this.name;
  }
  shout(): string {
    return this.label + "!";
  }
}
const c: C = new C("cc");
console.log(c.tag() + a, a + c.tag(), c.n() + a, c.tag() + c.n());
const lbl: string = c.label;
console.log(lbl, c.label, c.shout(), `${c.label}`, c.label.length);

const big: bigint = 12n;
const ys: bigint[] = [3n, 4n];
const n1: number = Number(big * 5n);
const n2: number = Number(ys[1] - big) / 2;
function half(v: bigint): number {
  return Number(v + 1n) * 1.5;
}
console.log(n1, n2, half(big), Number(big * 2n), Number(ys[0]));
const st: string = " 42 ";
console.log(Number(st), Number("x"), Number(x), Number(true), -Number(st));
interface PS { s: string; }
const ps1: PS = { s: "pq" };
console.log(ps1.s < "z", !ps1.s, ps1.s === "pq");
function hn(s?: string): string {
  return s ?? "none";
}
console.log(hn(), hn("x"));
