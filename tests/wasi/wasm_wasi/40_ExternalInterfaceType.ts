// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// Phase 40: declare interface + declare const → named external interface binding.
// deno-lint-ignore-file
import { i32 } from "../../../src/wasmath.ts";

declare interface Logger {
  log(ptr: i32): void;
  getLevel(): i32;
}

declare const logger: Logger;

export function writeLog(msg: i32): void {
  logger.log(msg);
}

export function getLogLevel(): i32 {
  return logger.getLevel();
}

console.log(6);
