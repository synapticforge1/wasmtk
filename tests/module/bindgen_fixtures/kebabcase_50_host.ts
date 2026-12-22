// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0

import { loadModule } from "./kebabcase_50.bindings.ts";
const wasmBytes = await Deno.readFile(new URL("./kebabcase_50.wasm", import.meta.url));
const m = await loadModule(wasmBytes);
// Binding methods use the WIT-derived camelCase (readId/toHtml); _ex() bridges
// them to the original-cased wasm exports readID/toHTML at call time.
console.log(m.readId(41));
console.log(m.toHtml(21));
