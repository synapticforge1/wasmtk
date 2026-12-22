# Provenance

- Source: <https://github.com/WebAssembly/testsuite>, the mirror of the WebAssembly spec's core tests
  and of the proposals' tests
- Commit: `65a43d2e9464b6967c98b23c8493765c4d124f4e` (copied 2026-08-20)
- Licence: Apache License 2.0, in `LICENSE` beside this file (upstream's own copy)
- Used by: `tests/wast_tests.ts`, `tests/engine_tests.ts` and `tests/wast_cli_tests.ts`, as input

Checked 2026-12-22, file by file against that commit: 294 of the 296 files are identical. The other
two are changed by this repository, and each says so where it is changed (`VENDORED PATCH`):

- `proposals/threads/imports.wast`: three `assert_invalid` cases ("multiple tables") removed
- `proposals/threads/memory.wast`: three `assert_malformed` cases ("i32 constant out of range") removed

This file is the only one added. A new copy from upstream updates the commit, the date and the list
of changed files here. No file here carries wasmtk's header (`scripts/check-headers.ts` exempts them).
