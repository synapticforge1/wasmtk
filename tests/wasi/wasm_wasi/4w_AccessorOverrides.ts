// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw143 (H12 audit round 3; fixed 2026-12-15) and the string-method dispatch found with sw157.
// An overridden getter or setter reached through a base-typed parameter or `this` in a base method
// ran the BASE accessor (`20` -> `10`, `300` -> `3`); a string method (`toString`, `label()`)
// called the same way did too. Accessors are now dispatched by the instance's class tag, as
// methods were (sw126). Against Deno.

class Base {
  n: number = 10;
  stored: number = 0;
  get value(): number {
    return this.n;
  }
  get tag(): string {
    return "base";
  }
  get on(): boolean {
    return false;
  }
  set amount(v: number) {
    this.stored = v;
  }
  label(): string {
    return "B";
  }
  twice(): number {
    return this.value * 2;
  }
  setVia(v: number): void {
    this.amount = v;
  }
  describe(): string {
    return this.tag + ":" + this.label();
  }
}
class Doubler extends Base {
  get value(): number {
    return this.n * 2;
  }
  get tag(): string {
    return "dbl";
  }
  get on(): boolean {
    return true;
  }
  set amount(v: number) {
    this.stored = v * 100;
  }
  label(): string {
    return "D";
  }
}
class Plain extends Base {
  bump(): void {
    this.amount = 9;
  }
}

function read(b: Base): number {
  return b.value;
}
function write(b: Base, v: number): number {
  b.amount = v;
  return b.stored;
}
function tagOf(b: Base): string {
  const t: string = b.tag;
  return t + "/" + b.label();
}
function flags(b: Base): boolean {
  return b.on;
}

const base: Base = new Base();
const dbl: Doubler = new Doubler();
const plain: Plain = new Plain();

console.log(read(base), read(dbl), read(plain));
console.log(write(base, 3), write(dbl, 3), write(plain, 4));
console.log(tagOf(base), tagOf(dbl), tagOf(plain));
console.log(flags(base), flags(dbl), flags(plain));
console.log(base.twice(), dbl.twice(), plain.twice());
dbl.setVia(5);
plain.setVia(6);
console.log(dbl.stored, plain.stored, base.describe(), dbl.describe(), plain.describe());

function show(b: Base): void {
  console.log(b.value, b.tag, b.on, `${b.tag}!`, b.value + 1);
}
show(base);
show(dbl);

dbl.amount = 7;
plain.amount = 8;
console.log(dbl.stored, plain.stored, dbl.value, plain.value);

plain.bump();
function tagLen(b: Base): number {
  const k: number = b.tag.length;
  return b.tag === "dbl" ? k * 10 : k;
}
console.log(plain.stored, tagLen(base), tagLen(dbl), dbl.tag.length);
