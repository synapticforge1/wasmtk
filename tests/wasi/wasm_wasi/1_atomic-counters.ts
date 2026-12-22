// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
let ops: number = 0;

for (let i: number = 0; i < 50; i++) {
    for (let j: number = 0; j < 1000; j++) {
        ops++;
    }
}

console.log("ops:", ops);
