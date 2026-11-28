# STATE: wasmtk

Updated: 2026-11-20, at the end of the session

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Working branch: `feat/number-model-2026-11-20` (from `main` `8827e43b`, after the third purge)
- Licence: MIT OR Apache-2.0 (owner, 2026-11-20); `NOTICE.md`; `deno task check-licences`
- Backend: `@jrmarcum/binaryang@4.2.0`, pinned 2026-11-27 (carries C48: RH2 closed)

## Now
- Review round 7 (the first under the final standard, H37): every class fixed and re-reviewed twice
- History rewritten a third time (P1), DONE and pushed: `archive/history-purge-2026-11-20.md`
- The number model (owner: build, 4.0.0): step A done, step B in progress (committed `803e7a9a`)

## Review
- Run for: the next release ("review", five classes)
- Position: COMPLETE (round 7, the first under the final standard); full gate green on 4.2.0
- Open issues: none — RH2 closed on binaryang 4.2.0 (full gate green, 2026-11-27); C48 closed
- `Review complete` written in `cmem/review-issues.md` (2026-11-27)
- Platforms passed: win-x64 (full gate 2026-11-27, binaryang 4.2.0)

## Next
1. The platform checks: the drive goes to the test machines (workspace `machine-setup.md`)
2. Resume step B: `next-work.md` § "the number model" (its "Next" list), then C–F
3. A finer H38 pass: separate open and closed rows in the audit-round tables and "Open now"
4. H12 audit round 3: open silent rows (23 compiler + 20 tool, counted 2026-10-26)
5. `--self-check` on linux-x64 (WSL Ubuntu); a dependency vulnerability check

## Waiting on owner
- N3 (`undefined` in a number): the suggestion is in the plan's § "N3"; owner's answer pending
- Round 6's remaining groups (H37 (d) / (e) replaced the record parser L3 / L4 concerned)
- H6.5b, the consumer suites; JSR provenance names pre-rewrite commits (all three purges)

## Waiting on others
- loaders: re-stamp the fixtures (C49)

## Read next
- `next-work.md`: the open items with their records
- `working-rules.md`: the rules and the owner's words
