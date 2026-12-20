# Import Danielle's original media privately

Owner-approved post archive and original media are needed. Do not commit them to this public repository. Instagram-exported versions may have stripped GPS; originals may retain it. Google Photos Takeout metadata and GPX are not supported by this first adapter. EXIF/GPS is evidence of where media was captured, not where a pictured object stands or the actual route taken.

1. Export only posts in JSON with associated media. Keep the archive in a private directory outside the clone.
2. Run `node scripts/import-walkabout-instagram.mjs /private/posts.json /private/drafts.json` from the checkout. Check supported export schema first.
3. Install ExifTool locally. From the private media root, run `exiftool -json -n -r -GPSLatitude -GPSLongitude -GPSCoordinates . > /private/exif.json`. Relative SourceFile paths must match the post archive media paths exactly. If original files have been renamed or moved, match them explicitly rather than guessing from filenames.
4. Run `node scripts/review-walkabout-media.mjs /private/drafts.json /private/exif.json /private/review.json`.
5. Review each photo or clip, confirm public-safe anchors and rights, resolve conflicting positions, group by walk. No automatic publication or guessed track. The CLI does not yet transcribe video, geocode text, or provide a persistent owner studio.
6. Validate pedestrian route legs and access separately before constructing sellable experiences.

Access audit: Google Drive's Walkabout Productions folder contains two shortcuts to the same Logan Heights QuickTime file. The current authorized account receives 404 for the target, so original media is not available through that link. The owner needs to share the actual file or supply an export. This is not evidence that the file was deleted.
