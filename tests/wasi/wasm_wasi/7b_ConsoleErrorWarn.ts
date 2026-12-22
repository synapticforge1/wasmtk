// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
import { i32 } from "../../../src/wasmath.ts";

export function _start(): void {
  console.log("stdout line");
  console.error("error: something went wrong");
  console.warn("warn: check this value:", 42);
  console.log("done");
}

_start();
