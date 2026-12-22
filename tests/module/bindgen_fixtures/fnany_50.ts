// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// bindgen fixture — functions-as-`any` (#14 final item). `getDoubler` returns a dynrt function value
// (built from strings via the `Function(params, body)` producer); bindgen wraps it as a callable JS
// proxy on the host (pinned, calls back via dynApply).
import { i32, f64 } from "../../../src/wasmath.ts";

export function getDoubler(): any {
  return Function("x", "return x * 2;");
}
