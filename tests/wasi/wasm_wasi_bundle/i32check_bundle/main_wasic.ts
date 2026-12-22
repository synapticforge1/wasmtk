// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Self-checking driver for a merged library's RangeError (sw119, 2026-10-24): the library's checked
// operation throws wasic's exception, which wasmmerge maps onto THIS program's tag and kind, so the
// program catches it as a RangeError, with its message. Before the mapping the merged module
// referenced a tag it did not have (an invalid module). A failed check throws, uncaught: a
// non-zero exit.
import { divByYear, sq } from "./sq_lib_modc.wasm";

function check(cond: boolean, what: string): void {
  if (!cond) throw new Error("check failed: " + what);
}

check(sq(3n) === 9n, "sq(3n)");
check(divByYear(800) === 70, "divByYear(800)");
let caught: boolean = false;
let named: boolean = false;
try {
  sq(4294967296n);
} catch (e) {
  if (e instanceof RangeError) caught = true;
  const msg: string = e.message;
  if (msg.startsWith("the result of '*'")) named = true;
}
check(caught, "caught as a RangeError");
check(named, "its message");
console.log("library RangeError OK");
