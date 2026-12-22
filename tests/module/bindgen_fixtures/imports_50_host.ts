// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0

import { loadModule } from "./imports_50.bindings.ts";
const wasmBytes = await Deno.readFile(new URL("./imports_50.wasm", import.meta.url));
const m = await loadModule(wasmBytes, {
  env: {
    envMul: (a, b) => a * b,
    envAdd: (a, b) => a + b,
  }
});
console.log(m.scale(3.0, 4.0));
console.log(m.combine(10, 7));
