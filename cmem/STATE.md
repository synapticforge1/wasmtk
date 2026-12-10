# STATE: wasmtk

Updated: 2026-12-10, at the owner's "commit"

## Version
- Released: 3.0.0 on 2026-10-24 (JSR `@jrmarcum/wasmtk`, provenance)
- Working branch: `review/2026-12-10` (from `main` `a9578a4a`; renamed from `chore/letters-2026-12-10`)
- `wip/feat/number-model-2026-11-20` on GitHub: the number model's branch, = `main` in content
- Licence: MIT OR Apache-2.0; notices name "Jon Marcum" (letter C59, 2026-12-10)
- Backend: `@jrmarcum/binaryang@4.2.0`; runtimes here: Deno 2.9.8, Bun 1.4.5 (Node through fnm)

## Now
- Review round 7: re-review 3 done (hardening empty; basic: 1 new, RB4, fixed with a test)
- Owner's order (2026-12-10): finish the work not waiting on other projects, INCLUDING the whole
  number model (B–F, 4.0.0), then the Deno exit's P1 → P4; P6 after the number build
- New this session: the vulnerability gate (`deno task check-vulns`), the H48 design draft
- Letters C59, H44, H46 done in this commit; H48 drafted; answers written after the commit

## Review
- Run for: the next release ("review", five classes)
- Position: RB4 fixed; golden 572 / 1 diverged (45, its own new lines: re-record); wasi suite was
  running at the commit (result in the next session's first step)
- `Review complete: none` until re-review 4 (basic only, RB4's fix) is empty and the full suite
  passes on every platform
- Platforms passed: win-x64 (full gate 2026-11-27, binaryang 4.2.0)

## Next
1. The wasi run's result; re-record golden for 45; then re-review 4 (basic, RB4 only)
2. Empty re-review → the full suite; the Bun pins in `publish.yml` 1.4.4 → 1.4.5 (rule 4) after it
3. Number model step B (`next-work.md` § "the number model": its list + 2026-12-10 finds, sw217)
4. H48: the ceiling run (allocate until the module traps), then the answer (memory-model-design.md)
5. Steps C–F of the number model; then P1 (deno-exit-plan.md, -2.md § "Ordering")
6. The H38 pass; H12 audit round 3 (43 open silent rows); `--self-check` on linux-x64 (WSL)

## Waiting on owner
- N3 (`undefined` in a number): the suggestion is in the plan's § "N3"
- H48's two questions once drafted: the dynrt collector as the one heap; I17 (one definition)
- Round 6's remaining groups; H6.5b; JSR provenance names pre-rewrite commits

## Waiting on others
- loaders: re-stamp the fixtures (C49); platform checks: the drive at the test machines (H46)

## Read next
- `next-work.md`: the open items; `memory-model-design.md` for H48
- `working-rules.md`: the rules and the owner's words (H44's four words since 2026-12-10)
