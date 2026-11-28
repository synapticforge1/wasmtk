# history-purge-2026-11-20.md — the third rewrite: a Linux login name and a volume serial, and its old→new map

**Every commit from 2026-06-02 to `main` changed its hash on 2026-11-20** — 545 commits. A wasmtk hash
quoted before 2026-11-20 (and after the second purge, [history-purge-2026-10-26.md](history-purge-2026-10-26.md))
may name a commit that no longer exists here: translate it with the map below. The 89 citations in this
repo's tracked Markdown were rewritten the same day (a token rewritten only where it prefixed exactly one
old commit; the two earlier purge records and the verbatim legacy archive were left as they are).

## Why and what (owner, 2026-11-20, review round 7, finding P1: "Purge history (3rd time)")

Review round 7's privacy reviewer found 4 `tests/bindgen_fixtures/*_50_host.ts` blobs (9 commits,
2026-06-02/03; the files left the tree long ago) with `file:///run/media/<login>/<volume serial>/…` URLs:
a Linux login name and a USB volume serial. Both earlier purges and `check-privacy.ts` missed the
`/run/media/` form; the gate now knows it (`/run/media/`, `/media/`, `/var/home/`) and scans every blob
on every ref (`--history`). The rewrite replaced each blob with the same text, the machine prefix
`file:///run/media/<login>/<serial>/…/wasmtk/` written as `file:///path/to/wasmtk/`, nothing else.

## How

Backups first, in the workspace's gitignored `cmem/local/backups/`: `wasmtk-pre-purge3-2026-11-20.bundle`
(GitHub's 156 refs) and `wasmtk-local-pre-purge3-2026-11-20.bundle` (this checkout's refs). They hold
the old blobs: never push from them. In a fresh `git clone --mirror` of GitHub on NTFS:
`git filter-branch --index-filter <swap the 4 blob ids, any path> --tag-name-filter cat -- --all`.

**Verified before pushing:** 772 old commits paired with their new ones by author, committer, dates and
full message; 9 trees differ ONLY by the 4 blob swaps, 763 are identical; the old blobs unreachable from
every new ref; `main`'s tree byte-identical (`c3523d8c`); `check-privacy --history` clean (13,838 blobs).

**Pushed** 71 refs with `--force-with-lease=<ref>:<old>` on each. The first push was refused for `main`
and 34 tags by the repository's rulesets (block force pushes on `main`; block force pushes and restrict
updates on tags); the owner lifted them for this action only and reset them after. GitHub's refs then
equal the rewritten mirror exactly (`ls-remote`); 85 refs never held the files and did not change.

**This checkout:** every local branch, tag and the stash rewritten with the same filter — deterministic:
`main`, `review/2026-11-20` and `refactor/host-ts-2026-11-20` came out equal to GitHub's, all 78 tags
equal to GitHub's; `refs/original` removed, reflogs expired, `gc --prune=now`; the 4 old blobs are no
longer in this object store; the stash (unchanged, `7aae9599`) re-registered; `--history` clean (13,842).
The uncommitted work of `feat/number-model-2026-11-20` was carried over as a patch.

**Not in our control:** GitHub serves old commits by hash until its own garbage collection (a full
purge is a GitHub Support request, the owner's); JSR's provenance for v3.0.0 and earlier names the
OLD commits (as after both earlier purges). Clones made before 2026-11-20 hold the old history: never
push from one; re-clone.

## The map

**Heads:** `main` `7d4ec4ca` → **`8827e43b08e`**; the review commit `2567844d` → `5f70aa5fbdf`.

**Cross-repo:** the loaders' fixtures stamp `4a5c3cf668d` → **`5ea819768c21304c114cb07276fb938081122caf`**
(loader-js re-stamps from THIS one; letter C49).

**Tags** (old, i.e. the second purge's value → new):

v1.10.0 `df0a8ab8cfb`→`25dbd5b7f3e` · v1.10.1 `dba0ee18219`→`e62008dd607` · v1.10.2 `15a08fc21c7`→`be02728e825` · v1.10.3 `89d963e0c62`→`d8336e97cc4` · v1.10.4 `14827b36289`→`316bbd7290e` · v1.10.5 `c101f74b796`→`5df27f6492c` · v1.10.6 `d2673765670`→`25fffa6d763` · v1.10.7 `4ee12d3569f`→`af402ee0a65` · v1.10.8 `45ec67ebb2b`→`51ef09e48d7` · v1.10.9 `6bca13d5720`→`ec6b7a6802e` · v1.11.0 `cb4aa4938b1`→`b81b881c640` · v1.11.1 `8ef36220988`→`50fb6582f02` · v1.11.10 `f700254fbc5`→`0fe4090b2f1` · v1.11.11 `bc9dc4e3d09`→`757ab790355` · v1.11.12 `bec0211526d`→`163eadddd1c` · v1.11.2 `1906fdb6268`→`6828b183d33` · v1.11.3 `200bc137934`→`2550fd827ce` · v1.11.4 `fe6a79d64cd`→`6b660b3e8b2` · v1.11.5 `f1b1fed3cad`→`fc78a4c85b4` · v1.11.6 `b86fdcca8de`→`2894a72efd2` · v1.11.7 `2410fef6e50`→`11f93a61f3a` · v1.11.8 `ba5de1a7f39`→`b7131ec27ef` · v1.11.9 `59027ff1467`→`ed9336e6530` · v1.6.3 `e36278fb45d`→`48a57cda71e` · v1.6.4 `69e834cff29`→`df29bc82bba` · v1.6.5 `e250cb215c4`→`8526a55e78d` · v1.7.0 `a8e9605b449`→`ca6f97925f8` · v1.8.0 `c693aa03646`→`2f4f980b33e` · v1.9.0 `511de872bc3`→`3d9ed732772` · v2.0.0 `e438ec89b43`→`6f9c19d6808` · v2.0.1 `ac668811b55`→`38e4f8659de` · v2.0.2 `276028af1ed`→`baefe272178` · v2.0.3 `9fae954972b`→`094e8dca79a` · v3.0.0 `4708daa4e93`→`b59aac02d0f`

**Every rewritten commit** (old → new, full ids): `git show <new>` here; the 545 pairs are in the
backup bundle's companion list kept beside it in the workspace's `cmem/local/backups/`.
