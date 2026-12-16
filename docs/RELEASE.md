# Rebuilding the December 16, 2026 release

This repository starts with a clean source snapshot of Sites release 6. Earlier work remains in the original hosting history. Commit dates in this repository describe this source archive.

- Release 5 introduced volunteer cleanup mode, browser-language selection and sharing via a public link or QR code.
- Release 6 added voluntary browser counts, a bilingual totals page, CSV downloads and removal of a browser’s record. The downloadable standalone versions kept their original functionality.

Run `npm run check:release` to rebuild and compare the four SHA-256 digests in [the reference file](../test/sites-v6.json). A deliberate code change may differ from this baseline. Review the differences before recording a new release.

## Outputs

| Path | Purpose |
|---|---|
| `dist/RinsePair.html` | Offline English entry |
| `dist/RinsePair-zh.html` | Offline Chinese entry |
| `dist/hosted/index.html` | Hosted HTML for inspection |
| `dist/server/index.js` | Self-contained Worker with HTML, manifest, icons and screenshots |

The online client embeds code that reconstructs the offline download and verifies its digest. The hosted Worker expects a D1 binding named `DB`. The local preview uses [an in-memory adapter](../scripts/memory-db.mjs) with the checked-in SQLite migration. Migration authoring uses Drizzle separately from the app build. Keep applied migrations intact and append future schema changes. The hosting project configuration and production database remain outside this archive.

## Verification

The tests check grouping against exhaustive small examples, seeded irregular layouts, manual corrections, missing views, backup integrity and the report review gate. The usage tests call the Worker directly with an in-memory database. No production user activity is generated. The source tree has no automatic deployment step.

The public brand graphics and AI-generated demonstration photos are included to reproduce the app. The checked-in screenshot shows the volunteer landing page. This private snapshot makes no grant of an open-source license.
