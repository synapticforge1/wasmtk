;; Copyright (c) 2024 Jon Marcum
;; SPDX-License-Identifier: MIT OR Apache-2.0
 (module
    (func $mult (param $a i32) (param $b i32) (result i32)
        local.get $a
        local.get $b
        i32.mul
    )
    (export "mult" (func $mult))
 )