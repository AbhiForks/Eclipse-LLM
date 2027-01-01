# Upstream import record — Eclipse 2.0

Eclipse 2.0 is a full mirror of the open-source
[Onyx](https://github.com/onyx-dot-app/onyx) repository, imported file-for-file
with only the product name changed to Eclipse (see "Branding" below). The
previous Eclipse 1.x frontend (Vite/React) and Rust gateway were removed in
the final cleanup commit; nothing from them was adapted into the imported code.

## Source

- Repository: https://github.com/onyx-dot-app/onyx
- Imported commit: `6828a2c` — "fix(tests): filter to seeded connector rows in
  test_list_for_source_returns_visible_rows_newest_first (#20725)"
- Method: tracked files at that commit, copied verbatim (including .github
  workflows, security/contribution docs, deployment, desktop/mobile/widget/cli,
  documentation, and all lockfiles).

## Excluded (legal requirement, not an adaptation)

Onyx licenses its enterprise directories under the Onyx Enterprise License
(see its `LICENSE`). Those directories are **not** copied into this MIT repo:

- `backend/ee/`
- `backend/tests/external_dependency_unit/ee/`
- `backend/tests/unit/ee/`
- `web/src/app/ee/`
- `web/src/ee/`

Everything else, including `SECURITY.md`, is imported unchanged. Onyx's own
`LICENSE` is preserved at the repository root.

## Branding (the only intended change)

- Product/display name: **Eclipse**, marketed as **Eclipse 2.0** (revamped
  release) — README heading, root package name/version, web app default
  title/wordmark, and the sidebar logo mark/wordmark (Eclipse eclipse mark
  instead of the Onyx mark).
- Identifiers are intentionally **not** renamed: the Python package `onyx`,
  npm scopes `@onyx-ai/*`, environment variables, URLs and upstream contact
  addresses stay as imported, because renaming them would break imports and
  misdirect upstream links. They are internal/upstream identifiers, not the
  product name shown to users.

## Fonts and dependencies

Imported as-is: the web app loads its fonts through upstream `next/font`
configuration, and all dependency versions/lockfiles (`bun.lock`, `uv.lock`,
`Cargo`-free) are the upstream ones. No version changes were made during the
import.

## Verification

After the import, the tree was compared against the upstream clone
(`git ls-files`): every upstream tracked file outside the excluded `ee/`
directories is present, with differences limited to the branding commit and
this record. The legacy Eclipse 1.x tree (old `src/`, `server/`, Vite/Tailwind
configs) is removed by the final cleanup commit.
