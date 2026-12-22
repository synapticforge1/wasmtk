# run-times.md: how long each run usually takes, so a hang is seen

Owner, 2026-12-15: "we need a time log for each run to compare against so we can know when
something is hung". The numbers live in [`tests/run_times.json`](../tests/run_times.json) (seconds,
win-x64); this file is the rule.

- **Suspect after** `max(2 × usual, usual + 120 s)`. Past it, look at the process (is it alive, is
  its log growing) before waiting longer. Never assume a run is still going, or has finished,
  from a log's contents alone: a stale log from an earlier run reads like a result (2026-12-15,
  pncheck's `pn5.txt`).
- **The gate runs through `bun scripts/gate.ts`** (after `deno task install`): wasi first, every
  `tests/*_tests.ts` (`deno test` for a `Deno.test` file), then the host gate. It stamps each start,
  warns every minute past "suspect after", and ends with a table of time vs usual.
  `--only <regex>` runs a subset; `--logs <dir>` keeps the logs.
- **Re-record** with `bun scripts/gate.ts --update-times`, only after a full green gate (it refuses
  otherwise), and when a run's time has moved by more than about 25 %. Runs outside the gate
  (pncheck plain / `--n5`, golden `--record`, the cross-check `--update-baseline`) are written in
  the JSON by hand, with the session's measurement.
- **What corrupts a run:** `scripts/check_prev_tests.ts` installs a temp clone as the global
  `wasmtk` and reinstalls only at its end; it ignores unknown flags (`--help` starts it). Never run
  it beside a gate; if one is stopped, check `~/.deno/bin/wasmtk.cmd` names this repo's `main.ts`,
  `deno task install`, delete its `wasmtk_prevtests_*` clone, and rerun the gate (2026-12-15).
- **The gate is serial; most of it can run in lanes** (2026-12-22, 32 cores, 7 % busy when serial).
  Suites that write only to temp folders run beside anything (`gate.ts --only`, one `--logs` folder
  each). wasi in 8 shards by its regex argument: 7 min against 20.6; programs sharing a `@step` folder
  stay in one shard. Golden by regex (the counts must add up to 604), the cross-check by `--filter`
  (497 modules), both only after wasi. Never two Go suites at once.
- **What slows a run legitimately:** another heavy run at the same time (CPU), a cold Deno cache
  after a lock change, a first `wasmtk` run after install. Say which, when a time is recorded high.

Usual times (2026-12-15, the first `bun scripts/gate.ts` run, green): the whole gate 26 min;
wasi 10.1 min; cross-check 162 s; golden 105 s (`--record` 127 s); wasmath_lower 59 s; tool_rows
24 s; typed_decl 23 s; every other run under 15 s. pncheck plain 355 s, `--n5` 344 s (by hand).
