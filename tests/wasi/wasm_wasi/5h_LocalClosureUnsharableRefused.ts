// @expect-fail: compile
// sw218 (2026-12-10): a closure held in a local shares its captures with the function around it.
// An i32, boolean or f64 lives in a heap cell for that (5h_LocalClosureSharesVariable); an f32 has
// no cell yet, so a capture written at or after the closure's declaration is refused at compile
// time ("cannot be shared with a closure yet") instead of the closure reading a stale copy.
// Native TS prints 2.5; the compiler used to print 1.5.
type f32 = number;

function f32Read(): f32 {
  let v: f32 = 1.5;
  const read = (): f32 => v;
  v += 1;
  return read();
}

console.log(f32Read());
