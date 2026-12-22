// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * f64_fmod.ts — JavaScript's `%` on doubles, exactly (number model step E, sw145).
 *
 * ECMAScript's Number::remainder is C's `fmod`: the result is exact, takes the dividend's sign
 * (-0 included), `x % ±Infinity` is `x`, and `±Infinity % y`, `x % ±0` and any NaN give NaN.
 * `$__f64_fmod` is musl's bit-exact `fmod` (src/math/fmod.c, MIT), ported to WAT on the 64-bit
 * patterns: long division of the mantissas, one bit per exponent step, so it never rounds.
 *
 * wasic's `%` (console_log.ts `floatRemF64`) calls it only off its inline fast path: two integers
 * with |a| < 2^53 and a finite b, where `a - trunc(a / b) * b` is already exact (for integers below
 * 2^53 the quotient's rounding cannot reach the next integer: |a| / b = k - s / b with s ≥ 1 is
 * farther from k than half an ulp of k, so trunc gives the true quotient, and k * b and the
 * subtraction are exact).
 */

export const F64_FMOD_WAT = `  ;; JavaScript's \`%\` on doubles, exact (musl fmod; number model step E, sw145)
  (func $__f64_fmod (param $x f64) (param $y f64) (result f64)
    (local $ux i64) (local $uy i64) (local $i i64) (local $ex i32) (local $ey i32) (local $sx i64)
    (local.set $ux (i64.reinterpret_f64 (local.get $x)))
    (local.set $uy (i64.reinterpret_f64 (local.get $y)))
    (local.set $ex (i32.wrap_i64 (i64.and (i64.shr_u (local.get $ux) (i64.const 52)) (i64.const 0x7ff))))
    (local.set $ey (i32.wrap_i64 (i64.and (i64.shr_u (local.get $uy) (i64.const 52)) (i64.const 0x7ff))))
    (local.set $sx (i64.and (local.get $ux) (i64.const 0x8000000000000000)))
    ;; y = ±0, y NaN, x ±Infinity or NaN: NaN
    (if (i32.or
          (i32.or (i64.eqz (i64.shl (local.get $uy) (i64.const 1))) (f64.ne (local.get $y) (local.get $y)))
          (i32.eq (local.get $ex) (i32.const 0x7ff)))
      (then (return (f64.div (f64.mul (local.get $x) (local.get $y)) (f64.mul (local.get $x) (local.get $y))))))
    ;; |x| <= |y|: x itself (y = ±Infinity included), or a zero of x's sign when equal
    (if (i64.le_u (i64.shl (local.get $ux) (i64.const 1)) (i64.shl (local.get $uy) (i64.const 1)))
      (then
        (if (i64.eq (i64.shl (local.get $ux) (i64.const 1)) (i64.shl (local.get $uy) (i64.const 1)))
          (then (return (f64.mul (f64.const 0) (local.get $x)))))
        (return (local.get $x))))
    ;; normalise x: the implicit bit set, a subnormal shifted up
    (if (i32.eqz (local.get $ex))
      (then
        (local.set $i (i64.shl (local.get $ux) (i64.const 12)))
        (block $xd (loop $xl
          (br_if $xd (i64.ne (i64.shr_u (local.get $i) (i64.const 63)) (i64.const 0)))
          (local.set $ex (i32.sub (local.get $ex) (i32.const 1)))
          (local.set $i (i64.shl (local.get $i) (i64.const 1)))
          (br $xl)))
        (local.set $ux (i64.shl (local.get $ux) (i64.extend_i32_u (i32.sub (i32.const 1) (local.get $ex))))))
      (else
        (local.set $ux (i64.or (i64.and (local.get $ux) (i64.const 0x000fffffffffffff)) (i64.const 0x0010000000000000)))))
    ;; normalise y
    (if (i32.eqz (local.get $ey))
      (then
        (local.set $i (i64.shl (local.get $uy) (i64.const 12)))
        (block $yd (loop $yl
          (br_if $yd (i64.ne (i64.shr_u (local.get $i) (i64.const 63)) (i64.const 0)))
          (local.set $ey (i32.sub (local.get $ey) (i32.const 1)))
          (local.set $i (i64.shl (local.get $i) (i64.const 1)))
          (br $yl)))
        (local.set $uy (i64.shl (local.get $uy) (i64.extend_i32_u (i32.sub (i32.const 1) (local.get $ey))))))
      (else
        (local.set $uy (i64.or (i64.and (local.get $uy) (i64.const 0x000fffffffffffff)) (i64.const 0x0010000000000000)))))
    ;; x mod y, one exponent step at a time
    (block $md (loop $ml
      (br_if $md (i32.le_s (local.get $ex) (local.get $ey)))
      (local.set $i (i64.sub (local.get $ux) (local.get $uy)))
      (if (i64.eqz (i64.shr_u (local.get $i) (i64.const 63)))
        (then
          (if (i64.eqz (local.get $i)) (then (return (f64.mul (f64.const 0) (local.get $x)))))
          (local.set $ux (local.get $i))))
      (local.set $ux (i64.shl (local.get $ux) (i64.const 1)))
      (local.set $ex (i32.sub (local.get $ex) (i32.const 1)))
      (br $ml)))
    (local.set $i (i64.sub (local.get $ux) (local.get $uy)))
    (if (i64.eqz (i64.shr_u (local.get $i) (i64.const 63)))
      (then
        (if (i64.eqz (local.get $i)) (then (return (f64.mul (f64.const 0) (local.get $x)))))
        (local.set $ux (local.get $i))))
    (block $nd (loop $nl
      (br_if $nd (i64.ne (i64.shr_u (local.get $ux) (i64.const 52)) (i64.const 0)))
      (local.set $ux (i64.shl (local.get $ux) (i64.const 1)))
      (local.set $ex (i32.sub (local.get $ex) (i32.const 1)))
      (br $nl)))
    ;; scale the result back, with x's sign
    (if (i32.gt_s (local.get $ex) (i32.const 0))
      (then
        (local.set $ux (i64.or
          (i64.sub (local.get $ux) (i64.const 0x0010000000000000))
          (i64.shl (i64.extend_i32_u (local.get $ex)) (i64.const 52)))))
      (else
        (local.set $ux (i64.shr_u (local.get $ux) (i64.extend_i32_u (i32.sub (i32.const 1) (local.get $ex)))))))
    (f64.reinterpret_i64 (i64.or (local.get $ux) (local.get $sx)))
  )`;

/** Add `$__f64_fmod` to a module that calls it and does not define it (before the last `)`). */
export function addF64Fmod(wat: string): string {
  if (!wat.includes("call $__f64_fmod") || wat.includes("(func $__f64_fmod")) return wat;
  const end = wat.lastIndexOf(")");
  return `${wat.slice(0, end)}\n${F64_FMOD_WAT}\n${wat.slice(end)}`;
}
