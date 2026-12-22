;; Copyright (c) 2024 Jon Marcum
;; SPDX-License-Identifier: MIT OR Apache-2.0
;;
;; A small class in plain WAT: a 2D vector whose instances live in linear memory.
;;
;; An instance is a pointer to 8 bytes: x (f32) at offset 0, y (f32) at offset 4. Instances come from
;; a bump allocator and are never freed. Methods are exported as "Class#method" and take the pointer
;; first; the constructor allocates when that pointer is 0, and otherwise sets the instance it is given.
(module
  (memory (export "memory") 1)

  ;; The next free address. It starts at 8, so no instance has the address 0 (which means "none").
  (global $next (mut i32) (i32.const 8))

  ;; Reserve $size bytes and return their address; the memory grows when they do not fit.
  (func $alloc (param $size i32) (result i32)
    (local $ptr i32)
    (local $end i32)
    (local.set $ptr (global.get $next))
    (local.set $end (i32.add (local.get $ptr) (local.get $size)))
    (if (i32.gt_u (local.get $end) (i32.mul (memory.size) (i32.const 65536)))
      (then
        (if (i32.eq (memory.grow (i32.const 1)) (i32.const -1))
          (then (unreachable)))))
    (global.set $next (local.get $end))
    (local.get $ptr))

  (func (export "Vector2D#constructor") (param $this i32) (param $x f32) (param $y f32) (result i32)
    (if (i32.eqz (local.get $this))
      (then (local.set $this (call $alloc (i32.const 8)))))
    (f32.store (local.get $this) (local.get $x))
    (f32.store offset=4 (local.get $this) (local.get $y))
    (local.get $this))

  (func (export "Vector2D#get:x") (param $this i32) (result f32)
    (f32.load (local.get $this)))

  (func (export "Vector2D#get:y") (param $this i32) (result f32)
    (f32.load offset=4 (local.get $this)))

  ;; Add $other to $this in place, and return $this.
  (func (export "Vector2D#add") (param $this i32) (param $other i32) (result i32)
    (f32.store (local.get $this)
      (f32.add (f32.load (local.get $this)) (f32.load (local.get $other))))
    (f32.store offset=4 (local.get $this)
      (f32.add (f32.load offset=4 (local.get $this)) (f32.load offset=4 (local.get $other))))
    (local.get $this))

  (func (export "Vector2D#Magnitude") (param $this i32) (result f32)
    (f32.sqrt
      (f32.add
        (f32.mul (f32.load (local.get $this)) (f32.load (local.get $this)))
        (f32.mul (f32.load offset=4 (local.get $this)) (f32.load offset=4 (local.get $this)))))))
