// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * int_infer.ts — integer inference over wasic's WAT, before binaryen (number model step D,
 * work item 4; design in cmem/number-model-and-runtime-plan.md § "Step D's inference design").
 *
 * A `number` local is an f64. Here, per function, an interval analysis PROVES which f64 locals only
 * ever hold an integer in the i32 range that is never -0 and never NaN; each such local is stored
 * as an i32 instead. Every READ of it becomes `(f64.convert_i32_s (local.get $x))`, the exact same
 * f64 value, so the rest of the function keeps JavaScript's semantics untouched; every WRITE stores
 * `I(E)`, the i32 of the f64 expression E, built from i32 operations where the analysis proves no
 * intermediate leaves the i32 range (else `i32.trunc_f64_s E`, exact because E is proven). A local
 * the analysis does not understand stays f64, as it was. Never visible in a program's output: a
 * wrong proof is a silent-wrong bug, so each rule has a corpus test driving the value out of range.
 *
 * The analysis is flow-insensitive (a local's interval covers every value it is ever assigned,
 * from its zero initial value on), iterated to a fixpoint with threshold widening (2^31 - 1, then
 * 2^53, then unbounded) and then narrowed, with two sound refinements:
 *  - a counting loop: an assignment to `v` at the top level of a `loop` whose first instruction is
 *    `(br_if $out (i32.eqz (f64.lt (local.get $v) B)))` (or `le` / `gt` / `ge`, either side), with
 *    `v` assigned nowhere between the guard and the assignment, sees `v` bounded by `B`;
 *  - parameters: a function referenced ONLY by direct folded `call`s (not exported, not in a
 *    table, not `ref.func`'d) gets each f64 parameter's interval from the arguments at every call.
 * Parameters stay f64 (the signature does not change); only declared f64 locals are retyped.
 */

// ── S-expressions ──────────────────────────────────────────────────────────────────────────────

type Node = string | Node[];

/** The spans of the top-level forms inside `(module …)` that start with `(func`. */
function funcSpans(wat: string): [number, number][] {
  const spans: [number, number][] = [];
  let depth = 0;
  let start = -1;
  for (let i = 0; i < wat.length; i++) {
    const c = wat[i];
    if (c === '"') {
      for (i++; i < wat.length && wat[i] !== '"'; i++) if (wat[i] === "\\") i++;
      continue;
    }
    if (c === ";" && wat[i + 1] === ";") {
      while (i < wat.length && wat[i] !== "\n") i++;
      continue;
    }
    if (c === "(" && wat[i + 1] === ";") {
      const e = wat.indexOf(";)", i + 2);
      i = e < 0 ? wat.length : e + 1;
      continue;
    }
    if (c === "(") {
      depth++;
      if (depth === 2 && /^\(func[\s)]/.test(wat.slice(i, i + 6))) start = i;
    } else if (c === ")") {
      if (depth === 2 && start >= 0) {
        spans.push([start, i + 1]);
        start = -1;
      }
      depth--;
    }
  }
  return spans;
}

function parse(src: string): Node | null {
  const stack: Node[][] = [[]];
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === " " || c === "\n" || c === "\t" || c === "\r") continue;
    if (c === ";" && src[i + 1] === ";") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (c === "(" && src[i + 1] === ";") {
      const e = src.indexOf(";)", i + 2);
      if (e < 0) return null;
      i = e + 1;
      continue;
    }
    if (c === "(") {
      stack.push([]);
      continue;
    }
    if (c === ")") {
      const top = stack.pop();
      if (!top || stack.length === 0) return null;
      stack[stack.length - 1].push(top);
      continue;
    }
    let j = i;
    if (c === '"') {
      for (j++; j < src.length && src[j] !== '"'; j++) if (src[j] === "\\") j++;
      j++;
    } else {
      while (j < src.length && !/[\s()]/.test(src[j])) j++;
    }
    stack[stack.length - 1].push(src.slice(i, j));
    i = j - 1;
  }
  if (stack.length !== 1 || stack[0].length !== 1) return null;
  return stack[0][0];
}

const MULTI = new Set(["func", "block", "loop", "if", "then", "else", "try", "try_table", "catch", "catch_all"]);

function print(n: Node, indent: string): string {
  if (typeof n === "string") return indent + n;
  const head = n[0];
  if (typeof head === "string" && MULTI.has(head)) {
    const inline: string[] = [];
    let k = 0;
    // the head and its immediate attributes (a label, a type use, params, result) stay on one line
    while (k < n.length) {
      const x = n[k];
      if (k === 0 || typeof x === "string" ||
        (Array.isArray(x) && ["param", "result", "type", "export", "local"].includes(x[0] as string) &&
          head !== "func")) {
        inline.push(typeof x === "string" ? x : flat(x));
        k++;
      } else if (head === "func" && Array.isArray(x) && ["param", "result", "type", "export"].includes(x[0] as string)) {
        inline.push(flat(x));
        k++;
      } else break;
    }
    if (k === n.length) return `${indent}(${inline.join(" ")})`;
    const body = n.slice(k).map((c) => print(c, indent + "  ")).join("\n");
    return `${indent}(${inline.join(" ")}\n${body}\n${indent})`;
  }
  return indent + flat(n);
}

function flat(n: Node): string {
  return typeof n === "string" ? n : `(${n.map(flat).join(" ")})`;
}

// ── the abstract domain ────────────────────────────────────────────────────────────────────────

/** Values ⊆ integers in [lo, hi] when `int` (then |v| ≤ 2^53, finite), any double in [lo, hi]
 *  otherwise; plus -0 when `nz`, NaN when `nan`. */
interface AV {
  lo: number;
  hi: number;
  int: boolean;
  nz: boolean;
  nan: boolean;
}

const P53 = 2 ** 53;
const I32_MIN = -(2 ** 31);
const I32_MAX = 2 ** 31 - 1;
const TOP: AV = { lo: -Infinity, hi: Infinity, int: false, nz: true, nan: true };

function iv(lo: number, hi: number, nz = false, nan = false): AV {
  if (!(Math.abs(lo) <= P53 && Math.abs(hi) <= P53)) return TOP;
  return { lo, hi, int: true, nz, nan };
}

function join(a: AV | null, b: AV | null): AV | null {
  if (!a) return b;
  if (!b) return a;
  return {
    lo: Math.min(a.lo, b.lo),
    hi: Math.max(a.hi, b.hi),
    int: a.int && b.int,
    nz: a.nz || b.nz,
    nan: a.nan || b.nan,
  };
}

function same(a: AV | null, b: AV | null): boolean {
  if (!a || !b) return a === b;
  return a.lo === b.lo && a.hi === b.hi && a.int === b.int && a.nz === b.nz && a.nan === b.nan;
}

function within(a: AV, b: AV): boolean {
  return a.lo >= b.lo && a.hi <= b.hi && (!a.nz || b.nz) && (!a.nan || b.nan) && (a.int || !b.int);
}

const HI_STEPS = [I32_MAX, P53, Infinity];
const LO_STEPS = [I32_MIN, -P53, -Infinity];

function widen(old: AV, now: AV): AV {
  let { lo, hi } = now;
  if (hi > old.hi) hi = HI_STEPS.find((t) => t >= hi)!;
  if (lo < old.lo) lo = LO_STEPS.find((t) => t <= lo)!;
  if (!now.int || !Number.isFinite(lo) || !Number.isFinite(hi)) return { ...TOP };
  return { lo, hi, int: true, nz: now.nz, nan: now.nan };
}

/** An integer value in the i32 range that is never -0 or NaN: the local can be an i32. */
function provenI32(a: AV | null): boolean {
  return !!a && a.int && !a.nz && !a.nan && a.lo >= I32_MIN && a.hi <= I32_MAX;
}

const canZero = (a: AV) => a.lo <= 0 && a.hi >= 0;

function add(a: AV, b: AV): AV {
  if (!a.int || !b.int) return TOP;
  return iv(a.lo + b.lo, a.hi + b.hi, a.nz && b.nz, a.nan || b.nan);
}
function sub(a: AV, b: AV): AV {
  if (!a.int || !b.int) return TOP;
  return iv(a.lo - b.hi, a.hi - b.lo, a.nz && canZero(b), a.nan || b.nan);
}
function mul(a: AV, b: AV): AV {
  if (!a.int || !b.int) return TOP;
  const p = [a.lo * b.lo, a.lo * b.hi, a.hi * b.lo, a.hi * b.hi];
  const nz = a.nz || b.nz || (canZero(a) && b.lo < 0) || (canZero(b) && a.lo < 0);
  return iv(Math.min(...p), Math.max(...p), nz, a.nan || b.nan);
}
function rem(a: AV, b: AV): AV {
  if (!a.int || !b.int || b.nz || canZero(b)) return TOP;
  const m = Math.max(Math.abs(b.lo), Math.abs(b.hi)) - 1;
  const nan = a.nan || b.nan;
  if (a.lo >= 0 && !a.nz) return iv(0, Math.min(a.hi, m), false, nan);
  if (a.hi <= 0) return iv(-Math.min(-a.lo, m), 0, true, nan);
  return iv(-Math.min(-a.lo, m), Math.min(a.hi, m), true, nan);
}
function neg(a: AV): AV {
  if (!a.int) return TOP;
  return iv(-a.hi, -a.lo, canZero(a), a.nan);
}

function constAV(text: string): AV {
  const v = parseNum(text);
  if (v === null || Number.isNaN(v)) return TOP;
  if (Object.is(v, -0)) return iv(0, 0, true);
  if (!Number.isInteger(v)) return { lo: v, hi: v, int: false, nz: false, nan: false };
  return iv(v, v);
}

function parseNum(t: string): number | null {
  const s = t.replace(/_/g, "");
  if (/^[+-]?inf$/.test(s)) return s.startsWith("-") ? -Infinity : Infinity;
  if (/^[+-]?nan/.test(s)) return NaN;
  if (/^[+-]?0x/i.test(s)) {
    const m = s.match(/^([+-]?)0x([0-9a-f]*)(?:\.([0-9a-f]*))?(?:p([+-]?\d+))?$/i);
    if (!m) return null;
    const sign = m[1] === "-" ? -1 : 1;
    const int = m[2] ? parseInt(m[2], 16) : 0;
    const frac = m[3] ? parseInt(m[3], 16) / 16 ** m[3].length : 0;
    const exp = m[4] ? parseInt(m[4], 10) : 0;
    const v = (int + frac) * 2 ** exp;
    return sign < 0 ? -v : v;
  }
  const v = Number(s);
  return Number.isNaN(v) ? null : v;
}

// ── a function ─────────────────────────────────────────────────────────────────────────────────

interface Site {
  v: string;
  expr: Node | null;
  refine?: { op: string; bound: Node; varLeft: boolean };
}

interface Fn {
  name: string;
  tree: Node[];
  bodyStart: number;
  params: { name: string; type: string }[];
  f64Locals: string[];
  sites: Site[];
  calls: { callee: string; args: Node[] }[];
  ok: boolean;
}

const isList = (n: Node): n is Node[] => Array.isArray(n);

function readFn(tree: Node[]): Fn {
  const fn: Fn = { name: "", tree, bodyStart: 1, params: [], f64Locals: [], sites: [], calls: [], ok: true };
  let k = 1;
  if (typeof tree[1] === "string" && tree[1].startsWith("$")) {
    fn.name = tree[1];
    k = 2;
  }
  for (; k < tree.length; k++) {
    const x = tree[k];
    if (!isList(x)) break;
    const h = x[0];
    if (h === "export" || h === "type" || h === "result" || h === "import") continue;
    if (h === "param") {
      if (typeof x[1] === "string" && x[1].startsWith("$") && x.length === 3) {
        fn.params.push({ name: x[1], type: x[2] as string });
      } else fn.ok = false; // unnamed parameters: local indices are positional
      continue;
    }
    if (h === "local") {
      if (typeof x[1] === "string" && x[1].startsWith("$") && x.length === 3) {
        if (x[2] === "f64") fn.f64Locals.push(x[1]);
      } else fn.ok = false;
      continue;
    }
    break;
  }
  fn.bodyStart = k;
  const f64 = new Set(fn.f64Locals);
  const walk = (n: Node, inLoop: Node[] | null) => {
    if (!isList(n)) {
      // a bare instruction outside a folded form (`local.get $x` flat): not understood
      if (/^(local|global)\.|^call/.test(n)) fn.ok = false;
      return;
    }
    const h = n[0];
    if ((h === "local.get" || h === "local.set" || h === "local.tee") && typeof n[1] === "string" && !n[1].startsWith("$")) {
      fn.ok = false; // a local by index
    }
    if ((h === "local.set" || h === "local.tee") && typeof n[1] === "string" && f64.has(n[1])) {
      fn.sites.push({ v: n[1], expr: n.length === 3 ? n[2] : null });
    }
    if (h === "call" && typeof n[1] === "string") fn.calls.push({ callee: n[1], args: n.slice(2) });
    if (h === "loop") loopRefine(n, f64, fn);
    for (let i = 1; i < n.length; i++) walk(n[i], inLoop);
  };
  for (let i = k; i < tree.length; i++) walk(tree[i], null);
  return fn;
}

/** Mark the counter updates of a guarded loop (see the file comment). Sites are matched by node
 *  identity after the walk records them, so this only stores the refinement on the node. */
const REFINE = new WeakMap<Node[], { op: string; bound: Node; varLeft: boolean; v: string }>();

function loopRefine(loop: Node[], f64: Set<string>, _fn: Fn): void {
  let k = 1;
  if (typeof loop[1] === "string" && loop[1].startsWith("$")) k = 2;
  while (k < loop.length && isList(loop[k]) && ["type", "result", "param"].includes((loop[k] as Node[])[0] as string)) k++;
  const label = typeof loop[1] === "string" ? loop[1] : "";
  const guard = loop[k];
  if (!isList(guard) || guard[0] !== "br_if" || guard[1] === label || guard.length !== 3) return;
  const eqz = guard[2];
  if (!isList(eqz) || eqz[0] !== "i32.eqz" || eqz.length !== 2) return;
  const cmp = eqz[1];
  if (!isList(cmp) || !/^f64\.(lt|le|gt|ge)$/.test(cmp[0] as string) || cmp.length !== 3) return;
  const op = (cmp[0] as string).slice(4);
  const getName = (n: Node) => isList(n) && n[0] === "local.get" && typeof n[1] === "string" ? n[1] : null;
  const l = getName(cmp[1]), r = getName(cmp[2]);
  const cands: { v: string; varLeft: boolean; bound: Node }[] = [];
  if (l && f64.has(l)) cands.push({ v: l, varLeft: true, bound: cmp[2] });
  if (r && f64.has(r)) cands.push({ v: r, varLeft: false, bound: cmp[1] });
  for (const c of cands) {
    for (let i = k + 1; i < loop.length; i++) {
      const s = loop[i];
      if (isList(s) && s[0] === "local.set" && s[1] === c.v && s.length === 3) {
        REFINE.set(s, { op, bound: c.bound, varLeft: c.varLeft, v: c.v });
        break; // the first assignment after the guard only
      }
      if (assigns(s, c.v)) break;
    }
  }
}

function assigns(n: Node, v: string): boolean {
  if (!isList(n)) return false;
  if ((n[0] === "local.set" || n[0] === "local.tee") && n[1] === v) return true;
  return n.some((c) => assigns(c, v));
}

// ── evaluation ─────────────────────────────────────────────────────────────────────────────────

type Env = Map<string, AV>;

function remParts(n: Node[]): { a: Node; b: Node } | null {
  // floatRemF64's form (console_log.ts), matched exactly as it is written there:
  // (if (result f64)
  //   (i32.and (i32.and (f64.eq (f64.trunc (local.tee $T A)) (local.get $T))
  //                     (f64.eq (f64.trunc (local.tee $U B)) (local.get $U)))
  //            (i32.and (f64.lt (f64.abs (local.get $T)) 2^53) (f64.lt (f64.abs (local.get $U)) inf)))
  //   (then …exact on that path…) (else (call $__f64_fmod (local.get $T) (local.get $U))))
  // Both branches are JavaScript's `A % B` exactly, so the node is `rem(A, B)`.
  if (n[0] !== "if" || n.length !== 5 || flat(n[1]) !== "(result f64)") return null;
  const c = n[2], th = n[3], el = n[4];
  if (!isList(c) || c[0] !== "i32.and" || c.length !== 3 || !isList(c[1]) || c[1][0] !== "i32.and") return null;
  const side = (e: Node): { v: string; x: Node } | null => {
    // (f64.eq (f64.trunc (local.tee $T X)) (local.get $T))
    if (!isList(e) || e[0] !== "f64.eq" || e.length !== 3) return null;
    const tr = e[1], g = e[2];
    if (!isList(tr) || tr[0] !== "f64.trunc" || !isList(tr[1])) return null;
    const tee = tr[1] as Node[];
    if (tee[0] !== "local.tee" || tee.length !== 3 || !isList(g) || g[0] !== "local.get" || g[1] !== tee[1]) return null;
    return { v: tee[1] as string, x: tee[2] };
  };
  const sa = side((c[1] as Node[])[1]), sb = side((c[1] as Node[])[2]);
  if (!sa || !sb || !/^\$__clt_f64_rem\d+a$/.test(sa.v) || sb.v !== sa.v.replace(/a$/, "b")) return null;
  const ta = sa.v, tb = sb.v;
  const want = (x: Node, s: string) => flat(x) === s;
  if (!want(c[2], `(i32.and (f64.lt (f64.abs (local.get ${ta})) (f64.const 9007199254740992)) (f64.lt (f64.abs (local.get ${tb})) (f64.const inf)))`)) return null;
  if (!want(th, `(then (f64.copysign (f64.sub (local.get ${ta}) (f64.mul (f64.trunc (f64.div (local.get ${ta}) (local.get ${tb}))) (local.get ${tb}))) (local.get ${ta})))`)) return null;
  if (!want(el, `(else (call $__f64_fmod (local.get ${ta}) (local.get ${tb})))`)) return null;
  return { a: sa.x, b: sb.x };
}

function evalI32(n: Node): AV {
  if (isList(n) && n[0] === "i32.const" && typeof n[1] === "string") {
    const v = parseNum(n[1]);
    if (v !== null && Number.isInteger(v)) return iv(v | 0, v | 0);
  }
  return iv(I32_MIN, I32_MAX);
}

function evalF64(n: Node, env: Env): AV {
  if (!isList(n)) return TOP;
  const h = n[0];
  switch (h) {
    case "f64.const":
      return typeof n[1] === "string" ? constAV(n[1]) : TOP;
    case "local.get":
      return env.get(n[1] as string) ?? TOP;
    case "local.tee":
      return n.length === 3 ? evalF64(n[2], env) : TOP;
    case "f64.convert_i32_s":
      return evalI32(n[1]);
    case "f64.convert_i32_u": {
      const a = evalI32(n[1]);
      return a.lo >= 0 ? a : iv(0, 2 ** 32 - 1);
    }
    case "f64.add":
      return add(evalF64(n[1], env), evalF64(n[2], env));
    case "if": {
      const r = remParts(n);
      return r ? rem(evalF64(r.a, env), evalF64(r.b, env)) : TOP;
    }
    case "f64.sub":
      return sub(evalF64(n[1], env), evalF64(n[2], env));
    case "f64.mul":
      return mul(evalF64(n[1], env), evalF64(n[2], env));
    case "f64.neg":
      return neg(evalF64(n[1], env));
    case "f64.abs": {
      const a = evalF64(n[1], env);
      if (!a.int) return TOP;
      const lo = a.lo >= 0 ? a.lo : a.hi <= 0 ? -a.hi : 0;
      return iv(lo, Math.max(Math.abs(a.lo), Math.abs(a.hi)), false, a.nan);
    }
    default:
      return TOP;
  }
}

function refined(env: Env, r: { op: string; bound: Node; varLeft: boolean; v: string }): Env {
  const cur = env.get(r.v);
  if (!cur) return env;
  const b = evalF64(r.bound, env);
  const out = new Map(env);
  const x = { ...cur, nan: false };
  // normalise to `v OP bound`
  const op = r.varLeft ? r.op : ({ lt: "gt", le: "ge", gt: "lt", ge: "le" } as Record<string, string>)[r.op];
  if (op === "lt" && b.hi < Infinity) x.hi = Math.min(x.hi, x.int ? Math.ceil(b.hi) - 1 : b.hi);
  if (op === "le" && b.hi < Infinity) x.hi = Math.min(x.hi, x.int ? Math.floor(b.hi) : b.hi);
  if (op === "gt" && b.lo > -Infinity) x.lo = Math.max(x.lo, x.int ? Math.floor(b.lo) + 1 : b.lo);
  if (op === "ge" && b.lo > -Infinity) x.lo = Math.max(x.lo, x.int ? Math.ceil(b.lo) : b.lo);
  if (x.lo > x.hi) return env; // the loop body never runs: keep the unrefined value (sound)
  out.set(r.v, x);
  return out;
}

function siteValue(s: Site, node: Node[] | undefined, env: Env): AV {
  if (!s.expr) return TOP;
  const r = node ? REFINE.get(node) : undefined;
  return evalF64(s.expr, r ? refined(env, r) : env);
}

/** The fixpoint for one function, given its f64 parameters' intervals. */
function analyse(fn: Fn, paramAV: (AV | null)[] | null, siteNodes: Node[][]): Env {
  const env: Env = new Map();
  fn.params.forEach((p, i) => {
    if (p.type === "f64") env.set(p.name, paramAV?.[i] ?? TOP);
  });
  const zero = iv(0, 0);
  for (const l of fn.f64Locals) env.set(l, zero);
  if (!fn.ok) {
    for (const l of fn.f64Locals) env.set(l, TOP);
    return env;
  }
  const grow = new Map<string, number>();
  let converged = false;
  for (let round = 0; round < 60; round++) {
    let changed = false;
    fn.sites.forEach((s, i) => {
      const val = siteValue(s, siteNodes[i], env);
      const old = env.get(s.v)!;
      let nv = join(old, val)!;
      if (!same(old, nv)) {
        const g = (grow.get(s.v) ?? 0) + 1;
        grow.set(s.v, g);
        if (g > 3) nv = widen(old, nv);
        env.set(s.v, nv);
        changed = true;
      }
    });
    if (!changed) {
      converged = true;
      break;
    }
  }
  if (!converged) {
    for (const l of fn.f64Locals) env.set(l, TOP);
    return env;
  }
  // narrowing: recompute from the initial values; each step is still a post-fixpoint
  for (let round = 0; round < 3; round++) {
    const next: Env = new Map(env);
    for (const l of fn.f64Locals) next.set(l, zero);
    fn.sites.forEach((s, i) => next.set(s.v, join(next.get(s.v)!, siteValue(s, siteNodes[i], env))!));
    let ok = true;
    for (const l of fn.f64Locals) if (!within(next.get(l)!, env.get(l)!)) ok = false;
    if (!ok) break;
    for (const l of fn.f64Locals) env.set(l, next.get(l)!);
  }
  return env;
}

// ── rewriting ──────────────────────────────────────────────────────────────────────────────────

const I32_CMP: Record<string, string> = {
  "f64.eq": "i32.eq",
  "f64.ne": "i32.ne",
  "f64.lt": "i32.lt_s",
  "f64.le": "i32.le_s",
  "f64.gt": "i32.gt_s",
  "f64.ge": "i32.ge_s",
};

/** The i32 operand an f64 node stands for, when it is exactly one: a converted i32, or an integer
 *  constant in the i32 range. */
function asI32(n: Node, shadow?: Map<string, string>): Node | null {
  if (!isList(n)) return null;
  if (n[0] === "f64.convert_i32_s" && n.length === 2) return n[1];
  if (n[0] === "local.get" && shadow?.has(n[1] as string)) return ["local.get", shadow.get(n[1] as string)!];
  if (n[0] === "f64.const" && typeof n[1] === "string") {
    const v = parseNum(n[1]);
    if (v !== null && Number.isInteger(v) && !Object.is(v, -0) && v >= I32_MIN && v <= I32_MAX) return ["i32.const", String(v)];
  }
  return null;
}

class Rewriter {
  constructor(private proven: Set<string>, private env: Env, private shadow: Map<string, string>) {}

  /** An f64-valued node, with proven locals read through a conversion. */
  f64(n: Node, env: Env = this.env): Node {
    if (!isList(n)) return n;
    const h = n[0];
    if (h === "local.get" && this.proven.has(n[1] as string)) return ["f64.convert_i32_s", n];
    if ((h === "local.set" || h === "local.tee") && this.proven.has(n[1] as string) && n.length === 3) {
      const r = REFINE.get(n);
      const e = r ? refined(env, r) : env;
      const set: Node[] = [h, n[1], this.i32(n[2], e)];
      return h === "local.tee" ? ["f64.convert_i32_s", set] : set;
    }
    // a truncation or ToInt32 of a value proven to be an integer in the i32 range is that value:
    // build it in i32 (an index `a[i * n + k]`, a typed-array store)
    const inner = (h === "i32.trunc_f64_s" || h === "i32.trunc_sat_f64_s") && n.length === 2
      ? n[1]
      : h === "call" && n[1] === "$__i32_toint32" && n.length === 3
      ? n[2]
      : null;
    if (inner && fits(evalF64(inner, env))) return this.i32(inner, env);
    const out: Node[] = [h, ...n.slice(1).map((c) => this.f64(c, env))];
    return peephole(out, this.shadow);
  }

  /** The i32 of an f64 node proven to be an integer in the i32 range (never -0 or NaN). */
  i32(n: Node, env: Env): Node {
    const a = evalF64(n, env);
    if (isList(n) && fits(a)) {
      const h = n[0];
      if (h === "local.get" && this.proven.has(n[1] as string)) return n;
      const direct = asI32(n, this.shadow);
      if (direct) return this.f64(direct, env);
      const bin = (op: string, x: Node, y: Node): Node | null => {
        const ax = evalF64(x, env), ay = evalF64(y, env);
        if (!fits(ax) || !fits(ay)) return null;
        return [op, this.i32(x, env), this.i32(y, env)];
      };
      if (h === "f64.add") {
        const r = bin("i32.add", n[1], n[2]);
        if (r) return r;
      }
      if (h === "if") {
        const p = remParts(n);
        if (p) {
          const r = bin("i32.rem_s", p.a, p.b);
          if (r) return r;
        }
      }
      if (h === "f64.sub") {
        const r = bin("i32.sub", n[1], n[2]);
        if (r) return r;
      }
      if (h === "f64.mul") {
        const r = bin("i32.mul", n[1], n[2]);
        if (r) return r;
      }
      if (h === "local.tee" && n.length === 3 && this.proven.has(n[1] as string)) {
        return ["local.tee", n[1], this.i32(n[2], env)];
      }
    }
    return ["i32.trunc_f64_s", this.f64(n, env)];
  }
}

/** An integer in the i32 range (a -0 operand is fine: only the RESULT's sign matters, and that is
 *  proven; NaN is not). */
function fits(a: AV): boolean {
  return a.int && !a.nan && a.lo >= I32_MIN && a.hi <= I32_MAX;
}

function peephole(n: Node[], shadow: Map<string, string>): Node {
  const h = n[0] as string;
  // ToInt32 / truncation of a converted i32 is the i32 itself
  if ((h === "i32.trunc_f64_s" || h === "i32.trunc_sat_f64_s") && n.length === 2) {
    const x = n[1];
    if (isList(x) && x[0] === "f64.convert_i32_s") return x[1];
  }
  if (h === "call" && n[1] === "$__i32_toint32" && n.length === 3) {
    const x = n[2];
    if (isList(x) && x[0] === "f64.convert_i32_s") return x[1];
  }
  // a comparison of two i32 values (at least one converted, the other one too or a constant)
  if (I32_CMP[h] && n.length === 3) {
    const a = asI32(n[1], shadow), b = asI32(n[2], shadow);
    const conv = (x: Node) =>
      isList(x) && (x[0] === "f64.convert_i32_s" || (x[0] === "local.get" && shadow.has(x[1] as string)));
    if (a && b && (conv(n[1]) || conv(n[2]))) return [I32_CMP[h], a, b];
  }
  return n;
}

// ── the module ─────────────────────────────────────────────────────────────────────────────────

/** Retype the provably-i32 `number` locals of every function in a WAT module (see above). */
export function inferIntegerLocals(wat: string): string {
  const spans = funcSpans(wat);
  if (spans.length === 0) return wat;
  const fns: (Fn | null)[] = [];
  const siteNodes: Node[][][] = [];
  for (const [s, e] of spans) {
    // every function is read: a caller with no f64 of its own still supplies arguments
    const tree = parse(wat.slice(s, e));
    if (!tree || !isList(tree)) {
      fns.push(null);
      siteNodes.push([]);
      continue;
    }
    const fn = readFn(tree);
    // the site nodes, in the same order as fn.sites (identity for the loop refinements)
    const nodes: Node[][] = [];
    const f64 = new Set(fn.f64Locals);
    const collect = (n: Node) => {
      if (!isList(n)) return;
      if ((n[0] === "local.set" || n[0] === "local.tee") && typeof n[1] === "string" && f64.has(n[1])) nodes.push(n);
      for (let i = 1; i < n.length; i++) collect(n[i]);
    };
    for (let i = fn.bodyStart; i < tree.length; i++) collect(tree[i]);
    fns.push(fn);
    siteNodes.push(nodes);
  }

  // which functions are only ever called directly: their parameters come from the call sites
  const byName = new Map<string, number>();
  fns.forEach((f, i) => {
    if (f?.name) byName.set(f.name, i);
  });
  const directCalls = new Map<string, number>();
  for (const f of fns) for (const c of f?.calls ?? []) directCalls.set(c.callee, (directCalls.get(c.callee) ?? 0) + 1);
  const eligible = new Set<string>();
  for (const [name, i] of byName) {
    const f = fns[i]!;
    if (!f.params.some((p) => p.type === "f64")) continue;
    const esc = name.replace(/[$.*+?^{}()|[\]\\]/g, "\\$&");
    const total = (wat.match(new RegExp(`${esc}(?![\\w.$\\-])`, "g")) ?? []).length;
    // its definition, plus every reference a direct call from a parsed function
    if (total === 1 + (directCalls.get(name) ?? 0)) eligible.add(name);
  }
  // a function this pass could not parse may call it in a way not counted above
  for (let i = 0; i < spans.length; i++) {
    if (fns[i]) continue;
    const text = wat.slice(spans[i][0], spans[i][1]);
    for (const name of [...eligible]) if (text.includes(name)) eligible.delete(name);
  }

  const params = new Map<string, (AV | null)[]>();
  for (const name of eligible) params.set(name, fns[byName.get(name)!]!.params.map(() => null));
  let envs: Env[] = [];
  const grow = new Map<string, number>();
  for (let round = 0; round < 40; round++) {
    envs = fns.map((f, i) => f ? analyse(f, f.name && eligible.has(f.name) ? params.get(f.name)! : null, siteNodes[i]) : new Map());
    let changed = false;
    const next = new Map<string, (AV | null)[]>();
    for (const name of eligible) next.set(name, params.get(name)!.map(() => null));
    fns.forEach((f, i) => {
      for (const c of f?.calls ?? []) {
        if (!eligible.has(c.callee)) continue;
        const g = fns[byName.get(c.callee)!]!;
        if (c.args.length !== g.params.length) {
          eligible.delete(c.callee);
          changed = true;
          continue;
        }
        const slot = next.get(c.callee)!;
        c.args.forEach((a, k) => {
          if (g.params[k].type === "f64") slot[k] = join(slot[k], evalF64(a, envs[i]));
        });
      }
    });
    for (const name of eligible) {
      const old = params.get(name)!, now = next.get(name)!;
      const merged = old.map((o, k) => {
        const j = join(o, now[k]);
        if (same(o, j)) return o;
        changed = true;
        const key = `${name}#${k}`;
        const g = (grow.get(key) ?? 0) + 1;
        grow.set(key, g);
        return g > 3 && o && j ? widen(o, j) : j;
      });
      params.set(name, merged);
    }
    if (!changed) break;
    if (round === 39) for (const name of [...eligible]) params.set(name, params.get(name)!.map(() => TOP));
  }

  // rewrite the functions with proven locals
  let out = "";
  let last = 0;
  fns.forEach((f, i) => {
    if (!f || !f.ok) return;
    const env = envs[i];
    const proven = new Set(f.f64Locals.filter((l) => provenI32(env.get(l) ?? null)));
    // every mention of a proven local must be one this pass rewrites (declaration, get, set, tee)
    const text = wat.slice(spans[i][0], spans[i][1]);
    const mentions = (l: string, forms: string) => {
      const esc = l.replace(/[$.*+?^{}()|[\]\\]/g, "\\$&");
      const all = (text.match(new RegExp(`${esc}(?![\\w.$\\-])`, "g")) ?? []).length;
      const known = (text.match(new RegExp(`\\((?:${forms}) ${esc}(?![\\w.$\\-])`, "g")) ?? []).length;
      return all === known;
    };
    for (const l of [...proven]) if (!mentions(l, "local\\.(?:get|set|tee)|local")) proven.delete(l);
    // a parameter proven to fit and never assigned: an i32 copy made once, at entry, for the
    // i32 expressions that read it (its f64 reads are unchanged)
    const shadow = new Map<string, string>();
    for (const p of f.params) {
      if (p.type !== "f64" || !fits(env.get(p.name) ?? TOP)) continue;
      if (!mentions(p.name, "local\\.get|param")) continue;
      const name = `${p.name}__int`;
      if (text.includes(name)) continue;
      shadow.set(p.name, name);
    }
    if (proven.size === 0 && shadow.size === 0) return;
    const rw = new Rewriter(proven, env, shadow);
    const tree = f.tree;
    const head = tree.slice(0, f.bodyStart).map((x) =>
      isList(x) && x[0] === "local" && proven.has(x[1] as string) ? ["local", x[1], "i32"] as Node : x
    );
    for (const s of shadow.values()) head.push(["local", s, "i32"]);
    const entry: Node[] = [...shadow].map(([p, s]) => ["local.set", s, ["i32.trunc_f64_s", ["local.get", p]]]);
    const body = [...entry, ...tree.slice(f.bodyStart).map((x) => rw.f64(x))];
    // nothing changed after all (no proven local, and no shadow read): keep the original text
    if (proven.size === 0 && !body.slice(entry.length).some((x) => flat(x).includes("__int)"))) return;
    const indent = wat.slice(wat.lastIndexOf("\n", spans[i][0]) + 1, spans[i][0]);
    const printed = print([...head, ...body], indent).slice(indent.length);
    out += wat.slice(last, spans[i][0]) + printed;
    last = spans[i][1];
  });
  return last === 0 ? wat : out + wat.slice(last);
}
