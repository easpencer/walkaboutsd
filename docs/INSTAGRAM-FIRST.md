# Instagram-first content intake

Use only Danielle's owner-authorized @walkaboutsd media for the first authentic Instagram collection. Direct public profile retrieval is blocked in the available browser; no posts have been recovered from it. Existing article-derived drafts are separate provenance and must not be labeled Instagram content.

Fastest path: owner exports posts (JSON and associated media) via Accounts Center. Place the archive in the private Drive folder 01 Instagram export and use the existing import and EXIF tools. The official Instagram API with Instagram Login supports professional Creator/Business accounts; use instagram_business_basic for read-only profile and media. See Meta's official Instagram API collection: https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api. Account type and live API access are not yet confirmed.

For authorized ongoing sync, set WALKABOUT_INSTAGRAM_TOKEN and WALKABOUT_INSTAGRAM_GRAPH_VERSION to the token and supported version supplied through the Meta app setup, in a local private environment (never Git, client JS, chat or logs). Run:
```
node scripts/sync-walkabout-instagram.mjs /private/instagram-snapshot.json
node --test tests/walkabout-instagram-sync.test.mjs
```
Only the expected account is accepted. Stable post/media IDs, captions, timestamps, permalinks and carousel relationships are preserved; media URLs are temporary references, not downloaded assets or permanent links. The importer reads metadata only and fails rather than silently truncating. Caption mentions against an editable vocabulary are location candidates, never verified coordinates. No DMs, followers, publishing, automatic map pins or made-up posts. A live token and a current API version must be supplied before integration testing. Original video transcription, durable media downloading, reconciliation of archive IDs, owner review UI and verified route creation remain open.

High-resolution original media can arrive independently of the first Instagram collection. The newly created private Drive media library has four folders: Instagram export, high-resolution originals, GPS tracks/location notes, and approved media for publication. Keep originals and drafts private, link published derivatives to their source IDs, and only migrate high-resolution assets after owner approval. Do not add the private Drive URL, raw captions, GPS, or media to the public repository.
