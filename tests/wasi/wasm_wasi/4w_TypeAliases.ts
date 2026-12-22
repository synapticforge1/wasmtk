// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// sw155/sw156 (f170, f172): an alias of a primitive array, and a union of string literals,
// with no other alias or Array<T> form in the file (the fast path checks for them).
type Dir = "up" | 'down';
function dirSign(d: Dir): string { return d === "up" ? "U" : "D"; }
let dv: Dir = "up";
console.log(dirSign("up"), dirSign(dv), dv, dv.length);
dv = "down";
const dirs: Dir[] = ["up"];
dirs.push(dv);
console.log(dirSign(dv), dirs.join("/"), `${dv}!`);
type Vec = f64[];
function firstOf(v: Vec): f64 { return v[0]; }
const vv: Vec = [2.5, 3];
vv.push(0.25);
console.log(firstOf(vv), vv.length, vv[2]);
type Grid = number[][];
const gr: Grid = [[1, 2], [3.5]];
console.log(gr[1][0], gr[0].length);
