// Copyright (c) 2024 Jon Marcum
// SPDX-License-Identifier: MIT OR Apache-2.0
/**
 * @module utils
 * @description Core toolchain logic including the WASI shim environment,
 * binary inspection via Binaryen, and multi-runtime execution logic.
 */

import { basename, dirname, host } from "./host.ts";
import { assertNotInput, defaultOutPath, samePath } from "./outpath.ts";
import wasm2js_compiler from "wasm2js";
import binaryen from "./binaryen.ts";
import wabt from "wabt";
import { bundleImports } from "./tsbundler.ts";
import { emitWitBeside } from "./witgen.ts";
import { explainEngineRejection } from "./engine.ts";
import { EXN_KINDS } from "./exn_kinds.ts";

/**
 * An exception a wasic module threw and nothing caught, as JavaScript would print it
 * (`RangeError: the result of '+' does not fit an i32 …`), read through the module's exported
 * `__exn_tag` (its payload: the message's pointer and length) and `__exn_kind`. Undefined for
 * anything else, which is then printed as it is. Review B4 (2026-11-20): `wasmtk mod` printed
 * `[object WebAssembly.Exception]` where the README promises the RangeError's message.
 */
function describeWasmException(
  err: unknown,
  inst: WebAssembly.Instance | undefined,
): string | undefined {
  // The runtime has the exception-handling API; Deno's type library does not declare it.
  type Exn = { is(t: unknown): boolean; getArg(t: unknown, i: number): unknown };
  const W = WebAssembly as unknown as {
    Exception?: new (...a: never[]) => Exn;
    Tag?: new (...a: never[]) => object;
  };
  if (!inst || !W.Exception || !W.Tag || !(err instanceof W.Exception)) return undefined;
  const e = err as Exn;
  const tag = inst.exports.__exn_tag;
  const mem = inst.exports.memory;
  if (!(tag instanceof W.Tag) || !(mem instanceof WebAssembly.Memory) || !e.is(tag)) {
    return undefined;
  }
  const ptr = Number(e.getArg(tag, 0)) >>> 0, len = Number(e.getArg(tag, 1)) >>> 0;
  if (ptr + len > mem.buffer.byteLength) return undefined;
  const msg = new TextDecoder().decode(new Uint8Array(mem.buffer, ptr, len));
  const kg = inst.exports.__exn_kind;
  const kind = kg instanceof WebAssembly.Global ? EXN_KINDS[Number(kg.value)] ?? "" : "";
  return kind ? `${kind}: ${msg}` : `Uncaught ${JSON.stringify(msg)}`;
}

// NOTE: `compileWasi` and `compileModule` are deliberately NOT re-exported here. They live in
// `wasic.ts` / `modc.ts`, which are the public homes the README's Programmatic API table documents,
// and `main.ts` imports them from there directly. This module is the CLI's helper barrel; when it
// also re-exported those two, the SAME declaration was published from two JSR entrypoints
// (`./utils` and `./wasic`/`./modc`), and `deno doc` can only ever document a declaration once —
// the second export became an undocumented `kind: "reference"` node. Do not re-add the re-export
// to save an import in `main.ts`. See design-decisions.md § JSR doc coverage.

// Minimal type stubs for the wabt npm package API
interface WasmFeatures {
  enable_all?: boolean;
  [key: string]: boolean | undefined;
}
interface WabtWasmModule {
  toBinary(opts: object): { buffer: ArrayBuffer };
  toText(opts?: { inlineExport?: boolean }): string;
  destroy(): void;
  applyNames(): void;
}
interface WabtModule {
  parseWat(filename: string, source: string, features?: WasmFeatures): WabtWasmModule;
  readWasm(buffer: Uint8Array, opts: { readDebugNames: boolean }): WabtWasmModule;
}

/** The current version of the wasmtk toolkit. */
export const VERSION = "3.0.0";

let wasiInstance: WebAssembly.Instance | undefined;
/** The running WASI program's argv (its name, then its arguments), set by `runWasi` (sw115). */
let wasiArgv: string[] = [];

type WasmCallable = (...args: (number | bigint)[]) => number | bigint | void;
type WasiImports = Record<string, Record<string, WasmCallable | WebAssembly.Memory>>;

interface BinaryenLibExt {
  getImportInfo(importRef: number): { module: string; name: string; kind: number };
  i32: number;
  i64: number;
  f32: number;
  f64: number;
  v128: number;
  funcref: number;
  externref: number;
  none: number;
}

function getTypeName(typeId: number): string {
  const b = binaryen as unknown as BinaryenLibExt;
  if (typeId === b.i32) return "i32";
  if (typeId === b.i64) return "i64";
  if (typeId === b.f32) return "f32";
  if (typeId === b.f64) return "f64";
  if (typeId === b.none) return "void";
  return "unknown";
}

/**
 * Comprehensive WASI Shims for the wasmtk runtime.
 * Includes extended support for Zig-compiled binaries (fd_pwrite, fd_filestat_get, etc).
 */
const wasiImports: WasiImports = {
  wasi_snapshot_preview1: {
    proc_exit: (code: number | bigint): void => {
      if (Number(code) === 0) host.exit(0);
      throw new WebAssembly.RuntimeError(`exit:${code}`);
    },
    fd_write: (
      fd: number | bigint,
      iovs: number | bigint,
      iovsLen: number | bigint,
      nwrittenPtr: number | bigint,
    ): number => {
      // Only stdout (1) and stderr (2) exist here: any other descriptor is EBADF, and a pointer
      // outside memory EFAULT. Every fd but 1 went to stderr as a success, and a bad iovec threw
      // a raw RangeError (review H12, 2026-11-20).
      if (Number(fd) !== 1 && Number(fd) !== 2) return 8; // EBADF
      const memory = wasiInstance?.exports.memory as WebAssembly.Memory;
      const size = memory.buffer.byteLength;
      const view = new DataView(memory.buffer);
      let nwritten = 0;
      // a pointer arrives as a SIGNED i32: read it unsigned (a negative nwritten pointer passed the
      // size check and threw a raw RangeError — security re-review, 2026-11-20)
      const iovBase = Number(iovs) >>> 0, nwAt = Number(nwrittenPtr) >>> 0;
      for (let i = 0; i < Number(iovsLen) >>> 0; i++) {
        const at = iovBase + i * 8;
        if (at + 8 > size) return 21; // EFAULT
        const ptr = view.getUint32(at, true);
        const len = view.getUint32(at + 4, true);
        if (ptr + len > size) return 21; // EFAULT
        const buf = new Uint8Array(memory.buffer, ptr, len);
        if (Number(fd) === 1) host.stdout.writeSync(buf);
        else host.stderr.writeSync(buf);
        nwritten += len;
      }
      if (nwAt + 4 > size) return 21; // EFAULT
      view.setUint32(nwAt, nwritten, true);
      return 0;
    },
    fd_pwrite: (): number => 52, // ENOSYS: no file is open here (it reported success, H12)
    fd_read: (
      fd: number | bigint,
      iovs: number | bigint,
      iovsLen: number | bigint,
      nreadPtr: number | bigint,
    ): number => {
      if (Number(fd) !== 0) return 28;
      const memory = wasiInstance?.exports.memory as WebAssembly.Memory;
      const view = new DataView(memory.buffer);
      let totalRead = 0;
      for (let i = 0; i < Number(iovsLen); i++) {
        const ptr = view.getUint32(Number(iovs) + i * 8, true);
        const len = view.getUint32(Number(iovs) + i * 8 + 4, true);
        const buf = new Uint8Array(len);
        const n = host.stdin.readSync(buf);
        if (n === null || n === 0) break;
        new Uint8Array(memory.buffer, ptr, n).set(buf.subarray(0, n));
        totalRead += n;
      }
      view.setUint32(Number(nreadPtr), totalRead, true);
      return 0;
    },
    clock_time_get: (
      _id: number | bigint,
      _prec: bigint | number,
      resPtr: number | bigint,
    ): number => {
      const view = new DataView((wasiInstance?.exports.memory as WebAssembly.Memory).buffer);
      view.setBigUint64(Number(resPtr), BigInt(Date.now()) * 1000000n, true);
      return 0;
    },
    random_get: (bufPtr: number | bigint, bufLen: number | bigint): number => {
      const memory = wasiInstance?.exports.memory as WebAssembly.Memory;
      const buf = new Uint8Array(memory.buffer, Number(bufPtr), Number(bufLen));
      crypto.getRandomValues(buf);
      return 0;
    },
    environ_get: (): number => 0,
    environ_sizes_get: (countPtr: number | bigint, bufSizePtr: number | bigint): number => {
      const view = new DataView((wasiInstance?.exports.memory as WebAssembly.Memory).buffer);
      view.setUint32(Number(countPtr), 0, true);
      view.setUint32(Number(bufSizePtr), 0, true);
      return 0;
    },
    // argv: the program name, then `wasmtk run x.wasm <args…>` (both reported 0 arguments, so a
    // WASI program never saw its argv: sw115, 2026-10-19). Each argument is UTF-8, NUL-terminated.
    args_get: (argvPtr: number | bigint, bufPtr: number | bigint): number => {
      const memory = wasiInstance?.exports.memory as WebAssembly.Memory;
      const view = new DataView(memory.buffer);
      let p = Number(bufPtr);
      for (const [i, a] of wasiArgv.entries()) {
        view.setUint32(Number(argvPtr) + i * 4, p, true);
        const bytes = new TextEncoder().encode(a);
        new Uint8Array(memory.buffer, p, bytes.length + 1).set([...bytes, 0]);
        p += bytes.length + 1;
      }
      return 0;
    },
    args_sizes_get: (countPtr: number | bigint, bufSizePtr: number | bigint): number => {
      const view = new DataView((wasiInstance?.exports.memory as WebAssembly.Memory).buffer);
      view.setUint32(Number(countPtr), wasiArgv.length, true);
      view.setUint32(
        Number(bufSizePtr),
        wasiArgv.reduce((n, a) => n + new TextEncoder().encode(a).length + 1, 0),
        true,
      );
      return 0;
    },
    fd_fdstat_get: (fd: number | bigint, ptr: number | bigint): number => {
      const view = new DataView((wasiInstance?.exports.memory as WebAssembly.Memory).buffer);
      view.setUint8(Number(ptr), Number(fd) <= 2 ? 2 : 3);
      view.setUint16(Number(ptr) + 2, 0, true);
      view.setBigUint64(Number(ptr) + 8, 0n, true);
      view.setBigUint64(Number(ptr) + 16, 0n, true);
      return 0;
    },
    fd_close: (): number => 0,
    fd_seek: (): number => 0,
    fd_prestat_get: (): number => 8,
    fd_prestat_dir_name: (): number => 8,
    fd_advise: (): number => 0,
    fd_allocate: (): number => 0,
    fd_datasync: (): number => 0,
    fd_sync: (): number => 0,
    fd_stat_put: (): number => 0,
    fd_filestat_get: (): number => 0,
    poll_oneoff: (): number => 28,
    sched_yield: (): number => 0,
    fd_fdstat_set_flags: (_fd: number | bigint, _flags: number | bigint): number => 0,
  },
};

/**
 * Builds the `wasi_snapshot_preview1` import object as a Proxy: any WASI function we don't
 * explicitly implement above resolves to a no-op stub returning 0, so a module that imports a
 * *fuller* WASI surface than our shims (e.g. Zig std / Rust std pull in `clock_res_get`, `path_*`,
 * `fd_pread`, `fd_readdir`, …) still INSTANTIATES rather than failing with a LinkError. Implemented
 * shims (`fd_write`, `random_get`, `clock_time_get`, …) are returned as-is. The stub is only a
 * fallback for functions a program imports but typically doesn't call on the common path. It
 * returns ENOSYS (52), "not implemented" — it returned 0, success, so a `path_open` "opened" a file
 * with its output pointer never written (review H12, 2026-11-20).
 */
function makeWasiImport(): Record<string, unknown> {
  const shims = wasiImports.wasi_snapshot_preview1 as unknown as Record<string, unknown>;
  return new Proxy(shims, {
    get(target, prop) {
      const key = typeof prop === "string" ? prop : String(prop);
      if (key in target) return target[key];
      return (..._args: unknown[]) => 52; // ENOSYS
    },
  });
}

async function getWasmBytes(path: string): Promise<Uint8Array> {
  if (path.endsWith(".wat")) {
    try {
      const watSource = await host.readTextFile(path);
      const wabtModule = await (wabt as unknown as () => Promise<WabtModule>)();
      const parsed = wabtModule.parseWat(path, watSource, { enable_all: true } as WasmFeatures);
      const { buffer } = parsed.toBinary({});
      parsed.destroy();
      return new Uint8Array(buffer);
    } catch (err) {
      throw new Error(
        `[WAT Compilation Error] ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }
  return await host.readFile(path);
}

/**
 * Polyfilled runner for multiple file types (.wasm, .wat, .js, .ts).
 * @param path - File path to execute.
 * @param args - Positional arguments for library function calls.
 */
export async function runWasi(path: string, args: string[]): Promise<void> {
  if (path.endsWith(".ts") || path.endsWith(".js")) {
    const command = new host.Command(host.execPath(), {
      args: ["run", "-A", path, ...args],
    });
    const child = command.spawn();
    // Propagate the child's exit code. It was awaited and DISCARDED until 2026-09-28, so a
    // TypeScript program that crashed (uncaught error → the runtime exits 1) read as success through
    // `wasmtk run x.ts` — the other half of the uncaught-exception exit-code bug.
    const { code } = await child.status;
    if (code !== 0) host.exit(code);
    return;
  }

  // Intercept Javy dynamic WAT files before attempting instantiation
  if (path.endsWith(".wat")) {
    try {
      const watSource = await host.readTextFile(path);
      if (
        watSource.includes("javy_quickjs_provider") || watSource.includes("javy-default-plugin")
      ) {
        const inferredTs = path.replace(/\.wat$/, ".ts");
        console.error(`❌ Cannot run Javy WAT: "${path}"`);
        console.error(`   This WAT is the app layer only — the QuickJS engine is not embedded.`);
        console.error(
          `   To run, use the original WASM: wasmtk run ${path.replace(/\.wat$/, ".wasm")}`,
        );
        console.error(`   To rebuild after edits: wasmtk wasic ${inferredTs}`);
        host.exit(1);
      }
    } catch { /* not readable as text - fall through to normal handling */ }
  }

  try {
    const wasmBytes = await getWasmBytes(path);
    // Phase 40: use a Proxy so any external interface method not explicitly listed
    // receives a no-op stub (returns 0) rather than causing an instantiation LinkError.
    const envBase: Record<string, (...args: unknown[]) => unknown> = {
      "console.log": (...args: unknown[]) => {
        const ptr = args[0] as number;
        if (!wasiInstance) return;
        const memory = wasiInstance.exports.memory as WebAssembly.Memory;
        const view = new Uint32Array(memory.buffer, ptr - 4, 1);
        const len = view[0];
        const strBuf = new Uint16Array(memory.buffer, ptr, len / 2);
        console.log(String.fromCharCode(...strBuf));
      },
      abort: (): void => {
        throw new WebAssembly.RuntimeError("abort");
      },
      // #14 2h: the own dynamic runtime's `console.log`/`error`/`warn` route here. Writes `len`
      // raw UTF-8 bytes at `ptr` (the interpreter already appended the trailing newline) to stdout.
      __host_print: (...args: unknown[]): void => {
        if (!wasiInstance) return;
        const ptr = args[0] as number;
        const len = args[1] as number;
        const memory = wasiInstance.exports.memory as WebAssembly.Memory;
        host.stdout.writeSync(new Uint8Array(memory.buffer, ptr, len).slice());
      },
    };
    const envProxy = new Proxy(envBase, {
      get(target, prop) {
        const key = typeof prop === "string" ? prop : String(prop);
        if (key in target) return target[key];
        return (..._args: unknown[]) => 0;
      },
    });
    const extendedImports = { wasi_snapshot_preview1: makeWasiImport(), env: envProxy };
    wasiArgv = [basename(path), ...args];
    const result = await WebAssembly.instantiate(
      wasmBytes as BufferSource,
      extendedImports as unknown as WebAssembly.Imports,
    );
    wasiInstance = result.instance;

    if (args.length > 0 && !wasiInstance.exports._start) {
      const [name, ...params] = args;
      const fn = wasiInstance.exports[name];
      if (typeof fn === "function") {
        // Reactor libraries need _initialize before any export is called (else they trap).
        const initFn = wasiInstance.exports._initialize;
        if (typeof initFn === "function") (initFn as WasmCallable)();
        // A non-numeric argument is refused; it became 0 (sw116, 2026-10-19). An i64 parameter
        // takes a BigInt (ld87).
        const conv = exportCallArgs(wasmBytes, name, params);
        if ("error" in conv) {
          console.error(`❌ wasmtk run: ${conv.error} (arguments to ${name} are numbers)`);
          host.exit(1);
          return;
        }
        const parsedArgs = conv.args;
        const res = (fn as WasmCallable)(...parsedArgs);
        if (res !== undefined) console.log(`${res}`);
        return;
      }
      // a library with no such export: say so, as `mod` does (sw171: `run lib.wasm addd 1 2`, a
      // typo, ran nothing and exited 0)
      console.error(`❌ wasmtk run: no exported function named "${name}" in ${path}`);
      console.error(`   Use "wasmtk info ${path}" to list available functions.`);
      host.exit(1);
      return;
    }

    const init = wasiInstance.exports._initialize || wasiInstance.exports._start;
    if (typeof init === "function") {
      try {
        (init as WasmCallable)();
      } catch (err) {
        // `proc_exit(N)` unwinds as RuntimeError("exit:N"). Exit with N, silently, as wasmtime
        // does. Only `exit:0` was recognised until 2026-09-28, so `proc_exit(3)` exited 1 with a
        // bogus "❌ Run error: RuntimeError: exit:3".
        const exitM = err instanceof WebAssembly.RuntimeError
          ? /^exit:(\d+)$/.exec(err.message)
          : null;
        if (exitM) {
          const code = Number(exitM[1]);
          if (code === 0) return;
          host.exit(code);
          return;
        }
        if (
          err instanceof
            ((WebAssembly as Record<string, unknown>)["Exception"] as new (
              ...args: unknown[]
            ) => unknown)
        ) {
          // Unhandled WASM throw — print the message to stderr, then EXIT 1, at parity with wasmtime
          // (owner decision 2026-09-28). This used to exit 0 "cleanly", so a crashed program read as
          // success to any script or CI. Deno and Node exit 1 on an uncaught error too.
          // A foreign exception (not wasmtk's `__exn_tag`) used to print nothing at all.
          let printed = false;
          try {
            const tag = wasiInstance?.exports.__exn_tag as unknown as
              | Record<string, unknown>
              | undefined;
            if (
              tag && (err as Record<string, unknown>)["is"] &&
              (err as Record<string, (...a: unknown[]) => unknown>)["is"](tag)
            ) {
              const ptr = (err as Record<string, (...a: unknown[]) => unknown>)["getArg"](
                tag,
                0,
              ) as number;
              const len = (err as Record<string, (...a: unknown[]) => unknown>)["getArg"](
                tag,
                1,
              ) as number;
              const memory = wasiInstance?.exports.memory as WebAssembly.Memory;
              const msg = new TextDecoder().decode(new Uint8Array(memory.buffer, ptr, len));
              host.stderr.writeSync(
                new TextEncoder().encode(`error: Uncaught (in Wasm) Error: ${msg}\n`),
              );
              printed = true;
            }
          } catch { /* ignore tag extraction errors */ }
          if (!printed) {
            host.stderr.writeSync(
              new TextEncoder().encode("error: Uncaught (in Wasm) exception\n"),
            );
          }
          host.exit(1);
          return;
        }
        throw err;
      }
    }
  } catch (err) {
    console.error(`❌ Run error: ${err}`);
    explainIfEngine(err);
    host.exit(1);
  }
}

/**
 * Under a compile error that is the ENGINE's limitation (an unimplemented proposal, a flag-gated
 * feature, a size cap), say so in plain words, naming the engine and version. V8's own text for
 * these is terse (`invalid memory limits flags 0x8`) and reads as if the module were broken.
 */
function explainIfEngine(err: unknown): void {
  if (!(err instanceof WebAssembly.CompileError)) return;
  const lim = explainEngineRejection(err);
  if (lim) console.error(`   ℹ️  Not supported by the engine: ${lim.statement}`);
}

/**
 * Directly calls a named exported function from a WASM module regardless of
 * whether the module also exports _start. This is the backend for the `mod`
 * command and deliberately skips the library/_start gate used by runWasi.
 *
 * @param path   - Path to the .wasm or .wat file.
 * @param fnName - Name of the exported function to call.
 * @param params - String-encoded numeric arguments to pass.
 */
export async function callExport(path: string, fnName: string, params: string[]): Promise<void> {
  try {
    const wasmBytes = await getWasmBytes(path);
    // Phase 40-style env proxy: any unlisted env import becomes a no-op stub (returns 0) so
    // modules with extra env imports still instantiate. (A browser/syscall-js module imports the
    // separate `gojs` namespace, which this does NOT provide — those are browser-only by design.)
    const envProxy = new Proxy(
      {
        abort: (): void => {
          throw new WebAssembly.RuntimeError("abort");
        },
      } as Record<string, (...args: unknown[]) => unknown>,
      {
        get(target, prop) {
          const key = typeof prop === "string" ? prop : String(prop);
          if (key in target) return target[key];
          return (..._args: unknown[]) => 0;
        },
      },
    );
    const extendedImports = { wasi_snapshot_preview1: makeWasiImport(), env: envProxy };
    const result = await WebAssembly.instantiate(
      wasmBytes as BufferSource,
      extendedImports as unknown as WebAssembly.Imports,
    );
    wasiInstance = result.instance;

    // Reactor modules (e.g. TinyGo c-shared Go libraries) must run `_initialize` to set up the
    // runtime (heap/stack/globals) before any export is called, or exports trap (`unreachable`).
    // No-op for non-reactor modules with no `_initialize` export (e.g. wasic/modc TS libraries).
    const initFn = wasiInstance.exports._initialize;
    if (typeof initFn === "function") (initFn as WasmCallable)();

    const fn = wasiInstance.exports[fnName];
    if (typeof fn !== "function") {
      console.error(`❌ mod: no exported function named "${fnName}" in ${path}`);
      console.error(`   Use "wasmtk info ${path}" to list available functions.`);
      host.exit(1);
    }

    // A non-numeric argument is refused; it became 0, so `mod lib.wasm add abc 5` printed 5
    // (sw116, 2026-10-19). An i64 parameter takes a BigInt (ld87).
    const conv = exportCallArgs(wasmBytes, fnName, params);
    if ("error" in conv) {
      console.error(`❌ mod: ${conv.error} (the arguments to ${fnName} are numbers)`);
      host.exit(1);
      return;
    }
    const parsedArgs = conv.args;

    const res = (fn as WasmCallable)(...parsedArgs);
    if (res !== undefined) console.log(`${res}`);
  } catch (err) {
    console.error(`❌ mod error: ${describeWasmException(err, wasiInstance) ?? err}`);
    explainIfEngine(err);
    host.exit(1);
  }
}

/**
 * Displays metadata and callable exported functions for a WASM module.
 * @param path - Path to the module.
 */
/** The command-line arguments of a call to export `name`, by its parameter types: an i64
 *  parameter takes a BigInt (a Number was "Cannot convert 2 to a BigInt", ld87, 2026-10-22),
 *  the others a Number. A non-numeric argument (sw116), or a non-integer for an i64, is an error
 *  message instead. */
function exportCallArgs(
  wasmBytes: Uint8Array,
  name: string,
  params: string[],
): { args: (number | bigint)[] } | { error: string } {
  let types: string[] = [];
  try {
    const module = binaryen.readBinary(wasmBytes);
    for (let i = 0; i < module.getNumExports(); i++) {
      const exp = binaryen.getExportInfo(module.getExportByIndex(i));
      if (exp.kind !== 0 || exp.name !== name) continue;
      const info = binaryen.getFunctionInfo(module.getFunction(exp.value));
      types = binaryen.expandType(info.params).map(getTypeName);
    }
    module.dispose();
  } catch { /* unreadable here: every argument is a Number, as before */ }
  // The signature is known: the count must match (review H10, 2026-11-20 — a missing argument was
  // `undefined`, so `addf 1` printed NaN, and an extra one was ignored)
  const known = types.length > 0 || sigKnown(wasmBytes, name);
  if (known && params.length !== types.length) {
    return { error: `${name} takes ${types.length} argument(s), got ${params.length}` };
  }
  const args: (number | bigint)[] = [];
  for (let i = 0; i < params.length; i++) {
    const p = params[i].trim();
    if (p === "" || isNaN(Number(p))) return { error: `'${params[i]}' is not a number` };
    if (types[i] === "i64") {
      if (!/^[+-]?\d+$/.test(p)) {
        return { error: `'${params[i]}' is not an integer (parameter ${i + 1} is i64)` };
      }
      args.push(BigInt(p));
    } else if (types[i] === "i32") {
      // an i32 takes an integer that fits (the owner's boundary rule, 2026-10-19): `1.5` became 1
      // and `1e10` 1410065409 silently (H10)
      const n = Number(p);
      if (!Number.isInteger(n) || n < -2147483648 || n > 2147483647) {
        return {
          error: `'${params[i]}' is not an i32 (parameter ${i + 1}: an integer in -2147483648…2147483647)`,
        };
      }
      args.push(n);
    } else {
      args.push(Number(p));
    }
  }
  return { args };
}

/** Whether export `name` is a function whose signature could be read (a zero-parameter function
 *  has an empty type list, which alone cannot tell "none" from "unreadable"). */
function sigKnown(wasmBytes: Uint8Array, name: string): boolean {
  try {
    const module = binaryen.readBinary(wasmBytes);
    let found = false;
    for (let i = 0; i < module.getNumExports(); i++) {
      const exp = binaryen.getExportInfo(module.getExportByIndex(i));
      if (exp.kind === 0 && exp.name === name) found = true;
    }
    module.dispose();
    return found;
  } catch {
    return false;
  }
}

/** `wasmtk info`: prints a module's callable exported functions with their signatures. */
export async function showInfo(path: string): Promise<void> {
  try {
    const bytes = await getWasmBytes(path);
    const module = binaryen.readBinary(bytes);
    console.log(`\n✅ Module Info: ${basename(path)}`);
    console.log("─".repeat(40));
    console.log(`📁 User Callable Functions:`);
    const numExports = module.getNumExports();
    let found = 0;
    for (let i = 0; i < numExports; i++) {
      const exp = binaryen.getExportInfo(module.getExportByIndex(i));
      if (exp.kind !== 0) continue;
      const name = exp.name;
      const isInternal = name === "_initialize" || name === "abort" || name.startsWith("__") ||
        name.startsWith("cabi_") || name.includes("config-schema");
      if (!isInternal) {
        const func = module.getFunction(exp.value);
        const info = binaryen.getFunctionInfo(func);
        const params = binaryen.expandType(info.params).map(getTypeName).join(", ") || "";
        const results = binaryen.expandType(info.results).map(getTypeName).join(", ") || "void";
        console.log(`  - ${name}(${params}) -> ${results}`);
        found++;
      }
    }
    if (found === 0) console.log("  (None found)");
    let isWasi = false;
    try {
      const compiledMod = await WebAssembly.compile(bytes as BufferSource);
      isWasi = WebAssembly.Module.imports(compiledMod).some(
        (imp) => imp.module === "wasi_snapshot_preview1",
      );
    } catch { /* fall through — isWasi stays false */ }
    console.log(`\n🛠️  WASI Support: ${isWasi ? "Yes" : "No"}`);
    console.log("─".repeat(40));
    module.dispose();
  } catch (err) {
    console.error("❌ Info error: " + err);
    // Exit 1 like `callExport` does. It returned, so `wasmtk info` and `wasmtk mod <file>` exited
    // 0 on a missing or unreadable module (found by the 2026-09-30 exit sweep).
    host.exit(1);
  }
}

/**
 * Converts a WASM/WAT module into a standalone JS-based script.
 * @param path - Path to the module.
 */
export async function wasm2js(path: string, outPath?: string): Promise<boolean> {
  const out = outPath ?? defaultOutPath(path, [".wasm", ".wat"], ".js");
  try {
    assertNotInput(path, out, "wasm2js"); // sw113: `lib2.bin` was replaced by JS
    if (outPath) await host.mkdir(dirname(outPath), { recursive: true });
    const wasmBuffer = await getWasmBytes(path);
    const result = wasm2js_compiler(wasmBuffer as BufferSource);
    await host.writeTextFile(
      out,
      typeof result === "string" ? result : new TextDecoder().decode(result),
    );
    console.log(`✅ Success: ${out}`);
    return true;
  } catch (err) {
    // RETURN the failure; do not merely print it. See convertFile below for the full note.
    console.error(`❌ Conversion failed: ${err}`);
    return false;
  }
}

/**
 * Toggles format between .wasm and .wat (plain wabt round-trip in both directions).
 * @param p - Path to the input file.
 */
export async function convertFile(p: string, outPath?: string): Promise<boolean> {
  const isWat = p.toLowerCase().endsWith(".wat");
  // ANCHORED. `String.replace` with a string pattern hits the FIRST occurrence, so a path whose
  // DIRECTORY carries the extension rewrote the wrong segment: `build.wat/out.wat` became
  // `build.wasm/out.wat`. (2026-08-24 audit — `utils.ts` has no direct test suite.) And never the
  // input: `lib.bin` / `libcopy.WASM` matched no replace, so the WAT was written over the input
  // (sw113); an unknown extension now gets the new one appended.
  const out = outPath ??
    (isWat ? defaultOutPath(p, [".wat"], ".wasm") : defaultOutPath(p, [".wasm"], ".wat"));
  if (samePath(p, out)) {
    console.error(`❌ convert: the output '${out}' is the input file; pass -o <path>.`);
    return false;
  }
  if (outPath) await host.mkdir(dirname(outPath), { recursive: true });

  try {
    if (isWat) {
      // --- WAT → WASM ---
      const watSource = await host.readTextFile(p);

      // Normal WAT → WASM round-trip
      const wabtModule = await (wabt as unknown as () => Promise<WabtModule>)();
      const parsed = wabtModule.parseWat(p, watSource, { enable_all: true } as WasmFeatures);
      const { buffer } = parsed.toBinary({});
      parsed.destroy();
      await host.writeFile(out, new Uint8Array(buffer));
      console.log(`✅ Converted to ${out}`);
      // .wit auto-emission for every WAT → WASM artifact (owner, 2026-09-28).
      await emitWitBeside(out, "wat2wasm");
    } else {
      // --- WASM → WAT ---
      const wasmBytes = await host.readFile(p);
      // Normal WASM → WAT round-trip
      const wabtModule = await (wabt as unknown as () => Promise<WabtModule>)();
      const mod = wabtModule.readWasm(wasmBytes, { readDebugNames: true });
      const wat = mod.toText({ inlineExport: false });
      mod.destroy();
      await host.writeTextFile(out, wat);
      console.log(`✅ Converted to ${out}`);
    }
    return true;
  } catch (err) {
    // RETURN the failure, do not just print it. Both of these were `Promise<void>`: the error was
    // logged and the CLI fell straight through to `break`, so `wasmtk convert broken.wat` printed
    // ❌ and still EXITED 0 — any script or CI checking $? read it as success. The sibling verbs
    // (`wasic`, `build`, …) already exit 1, so this was an isolated hole, not a CLI-wide one.
    // (2026-08-24 audit.)
    console.error(`❌ Conversion failed: ${err}`);
    return false;
  }
}

/**
 * Bundles a TypeScript project into a single TypeScript file by inlining all imports.
 * @param p - Path to the source file.
 * @param outPath - The output destination.
 */
export async function bundleTs(p: string, outPath?: string): Promise<void> {
  // sw113: an `.mts` entry matched no replace and the bundle was written over it
  const out = outPath || defaultOutPath(p, [".ts", ".mts", ".cts"], ".bundled.ts");
  assertNotInput(p, out, "tsbundle");
  const bundled = await bundleImports(p);
  await host.writeTextFile(out, bundled);
  console.log(`✅ Bundled: ${out}`);
}
