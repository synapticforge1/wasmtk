// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { readFileSync } from "node:fs";
import { loadModule } from "./optnum_50.node.bindings.ts";
const m = await loadModule(readFileSync(new URL("./optnum_50.wasm", import.meta.url)));
console.log(m.area(3));
console.log(m.area(3, 2));
console.log(m.area(3, 0));
console.log(m.isMissing(undefined));
console.log(m.isMissing(NaN));
console.log(m.isMissing(0));
console.log(m.plusOne());
console.log(m.plusOne(2));
console.log(m.half(5));
console.log(m.half(-1));
console.log(m.half(0));
console.log(m.pick());
console.log(m.pick(NaN));
console.log(m.pick(0));
console.log(m.pick(-1.5));
