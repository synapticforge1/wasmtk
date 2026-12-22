// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
function worker(id: number): void {
    console.log(`Worker ${id} starting`);
    console.log(`Worker ${id} done`);
}

for (let i: number = 1; i <= 5; i++) {
    worker(i);
}
