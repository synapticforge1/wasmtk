// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// @expect-fail: compile
// sw217 (2026-12-10): a bare statement block written on one line, at module level or in a function,
// compiled to nothing (exit 0): the statement fallback took `{ … }` for an object-literal fragment.
// Bare blocks are not supported; the multi-line form was already refused ("Unsupported statement:
// {"), and the one-line form is now refused the same way instead of vanishing.
// Native TS prints "one-line 5" between "before" and "after".
const a: number = 3;
console.log("before");
{ const e: number = a + 2; console.log("one-line " + e); }
console.log("after");
