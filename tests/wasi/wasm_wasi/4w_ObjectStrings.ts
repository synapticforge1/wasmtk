// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw157 (H12 audit round 3; fixed 2026-12-15). A struct or class instance where a string is wanted
// (`"q=" + q`, `${p}`, `String(p)`) printed its address (`q=260`): it is its class's own
// `toString()`, or `[object Object]`. Against Deno.

interface Pt {
  x: number;
  y: number;
}
class Plain {
  v: number = 1;
}
class Named {
  name: string;
  constructor(name: string) {
    this.name = name;
  }
  toString(): string {
    return "Named(" + this.name + ")";
  }
}
class Shape {
  sides: number = 0;
  toString(): string {
    return "shape/" + this.sides;
  }
}
class Square extends Shape {
  constructor() {
    super();
    this.sides = 4;
  }
}
class Tri extends Shape {
  constructor() {
    super();
    this.sides = 3;
  }
  toString(): string {
    return "tri";
  }
}

const pt: Pt = { x: 1, y: 2 };
const pl: Plain = new Plain();
const nm: Named = new Named("ann");
const sq: Square = new Square();
const tr: Tri = new Tri();

const s1: string = "pt=" + pt;
const s2: string = `pl=${pl}`;
const s3: string = String(nm);
const s4: string = "" + sq + "|" + tr;
console.log(s1, s2, s3, s4);
console.log("pt=" + pt, `pl=${pl}`, `${nm}!`, "sq:" + sq, `${tr}`);
console.log(nm.toString(), String(pl), String(sq), tr.toString().length);

function describe(p: Pt, n: Named): string {
  return "p=" + p + " n=" + n + ` t=${n}`;
}
function viaBase(s: Shape): string {
  return `[${s}]`;
}
console.log(describe(pt, nm), viaBase(sq), viaBase(tr));

function local(): void {
  const q: Plain = new Plain();
  const r: Named = new Named("loc");
  const t: string = "q=" + q + " r=" + r;
  console.log(t, `${q}/${r}`, "r:" + r);
}
local();

function explicit(s: Shape): string {
  const own: string = s.toString();
  return own + "/" + s.toString();
}
console.log(explicit(sq), explicit(tr));

const nt: string = nm.toString();
const qt: string = sq.toString();
console.log(nt, qt);
