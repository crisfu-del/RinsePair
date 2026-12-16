# RinsePair

A free English and Chinese web app for turning cleanup photos into a reviewed before-and-after report. Volunteers can work in a browser without creating an account.

[Try a volunteer cleanup](https://rinsepair.flllllllly.chatgpt.site/#cleanup) · [Cleaning crew mode](https://rinsepair.flllllllly.chatgpt.site/) · [Usage and methodology](https://rinsepair.flllllllly.chatgpt.site/impact?lang=en) · [中文说明](docs/README.zh.md)

![Volunteer cleanup mode, showing an AI-generated before-and-after example](docs/cleanup.png)

## Why this tool exists

A team might photograph the same walkway at the beginning and end of an event, then find the two sets in a different order. Similar paving, changes in lighting and a missed angle can all make a convincing match wrong. RinsePair proposes pairs locally and gives the person who took the photos the final decision.

1. Choose a fixed landmark. Photograph only places you have permission to document.
2. Import the before and after sets separately, up to 30 per side. Reorder or split pairs if needed.
3. Review the place and sequence. Cover private details, inspect the result and download a PDF or one JPG.

The examples in the demo are AI-generated. Field reports need original photographs and human review. A visual match cannot verify when or where a picture was taken.

## Run a local copy

Use Node.js 22.13 or newer. The build, preview and tests use Node built-ins. They require no package installation, production credentials or hosted database.

```sh
npm test
npm run check:release
npm start
```

Open the loopback address printed by the preview server. The optional counts use an in-memory SQLite database. Closing the server discards its contents. The public share links and QR codes still point to the live website.

For a completely offline session, run `npm run build` and open `dist/RinsePair.html` or `dist/RinsePair-zh.html` locally. The standalone copies have all network connections disabled by their content security policy.

## How it works

| Area | Source | What to look for |
|---|---|---|
| Pairing | [Vision](src/app/core.js) · [Grouping](src/app/regroup.js) | Small RGB samples, minimum-cost assignment, missing views, duplicate warnings and locked manual pairs |
| Review | [Checks](src/app/review.js) · [Privacy cover](src/app/mask.js) | Review before export, checks for reused pictures and manual masking |
| Output | [Reports](src/app/report.js) · [Backups](src/app/backup.js) | PDF and JPG rendering, unencrypted editable job backup, separate brand template |
| Web app | [Entry](src/web/entry.js) · [Manifest](src/web/manifest.webmanifest) | Volunteer mode, install help, two fixed public share links |
| Usage | [Consent](src/usage/consent.js) · [Worker](src/usage/server.mjs) | Optional counting, withdrawal, aggregation and CSV snapshots |

## What the numbers mean

The public totals count participating browsers. A page view or an opt-in alone contributes nothing. A browser can use both the demo and its own photos, so the categories overlap. Switching devices or clearing site data can cause overcounting. Shared devices and visitors who decline can cause undercounting.

See [data handling](docs/PRIVACY.md) and [the reproducible release](docs/RELEASE.md). The code and tests were developed with AI assistance. The repository omits production records, deployment identity and account credentials.
