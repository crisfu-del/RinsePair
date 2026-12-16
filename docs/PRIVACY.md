# Data handling

## Photos and reports

Matching and file generation run in the browser. A job can contain photos, team details and free text. Closing the tab loses unsaved work. An exported report or editable backup is a separate, unencrypted file under the operator’s control. Check each file before sharing it. Covering details in the app leaves originals and past exports unchanged.

The share-app action offers one of two fixed public links. Sharing an exported report is a separate choice. A hosted page may also be subject to ordinary hosting connection logs.

## Voluntary measurement

The standalone files contain no reporting hooks. The hosted client defaults to off. Opening the opt-in dialog does not enroll the visitor. A person can explicitly include a just-completed export when opting in from the export screen.

An enrollment issues a random credential to the browser. The service stores its one-way digest, two UTC day fields and four usage flags. Events have fixed names. The stats table has no fields for photo data, filenames, contact information, IP addresses or device fingerprints. Counts reflect browser reports and are not verified human identities.

| Metric | Qualifying action |
|---|---|
| Active | Open the demo workspace or use personal photos |
| Own photos | Import personal photos, open a non-demo job with photos, or export a non-demo report |
| Export | Generate a non-demo file and initiate its download |
| Multiple days | Use personal photos on different UTC days |
| Volunteer cleanup | Use personal photos in the cleanup mode |

A browser contributes at most once per metric while enrolled. Public views provide totals only. Enrollments stop contributing after a maximum of 365 days. A later enrollment removes expired rows in bounded batches. A participant can choose **Usage counting on** and **Stop and erase** in the same browser. Clear site data only after the removal completes, or the deletion credential may be lost. If disconnected, the client offers a retry.

Use the local preview for tests. Do not submit artificial events to the public application. Keep actual job files, field records, tracking exports and contact lists outside version control.
