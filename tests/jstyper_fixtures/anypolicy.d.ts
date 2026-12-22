// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
// anypolicy.d.ts — mix of well-typed and `any`-typed declarations
export declare function safe(a: i32, b: i32): i32;
export declare function hasAnyParam(x: i32, data: any): i32;
export declare function hasAnyReturn(x: i32): any;
