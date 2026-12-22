// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// HTTP context and request cancellation are not available in WASI.
// Demonstrates the expected output for a request that completes normally.

console.log("server: hello handler started");
console.log("server: hello handler ended");
