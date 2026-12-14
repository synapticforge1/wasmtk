// N3: exported functions taking `number | undefined` (WIT option<f64>), for the bindgen test.
// deno-lint-ignore-file

export function area(w: number, h?: number): number {
  return w * (h ?? w);
}

export function isMissing(x: number | undefined): boolean {
  return x === undefined;
}

export function plusOne(x?: number): number {
  return x! + 1;
}
