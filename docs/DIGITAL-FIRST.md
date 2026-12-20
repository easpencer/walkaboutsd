# WalkaboutSD digital-first recovery

Base: main at 2632712836065471a7e8162d09e95bdce84b7a7b. Development branch only; existing Railway production must remain unchanged until release gates pass.

## First additive core
Run `node --test tests/walkabout.test.mjs`. No new dependencies or changes to existing routes. Tests use synthetic data, not live local itineraries.

## Owner content
Danielle can export only Instagram posts as JSON (not DMs, followers or account activity). Keep archives and drafts private and outside Git.
```
node scripts/import-walkabout-instagram.mjs /private/path/posts.json /private/path/drafts.json
```
The importer produces unpublished draft records with source media references, captions, stable IDs, and rights unconfirmed. Supported export shapes: array or ig_posts array with media entries, relative uri, optional title and creation_timestamp. The actual archive has not been inspected. No upload, external call or geolocation guess.

## Composer
composeWalkabout(request, discoveries, legs) works with date-specific local minutes, integer cents, verified directed walking legs, dated opening windows and approved published discoveries. Provenance must include HTTPS URL, checkedOn and validThrough; it validates structure and expiry, not truth of source. Prefilter to at most 12 nearby candidates. The engine returns no-feasible-plan if constraints cannot be met. Adapters must verify costs, route safety, accessibility, capacity, cancellations, weather and closures. No invented routes, prices or hours.

## Release gates
1. Validate isolated branch, full build and baseline behavior. Existing config suppresses type/lint failures. Repair dependency/security issues before public deployment.
2. Replace hardcoded login, username-only Instagram authentication and unsigned cookie; guard all mutations, rotate old credentials, eliminate fake booking/newsletter confirmations and unsupported ratings/partner claims. Do not expose the old prototype admin in a public preview.
3. Import owner-approved Instagram posts into a persistent review queue; geolocate, clear rights and approve 10–20 discoveries. Add authorized event sources, expiry/cancellation and real pedestrian routing.
4. Build mobile Today planner (30 minutes to a day, interests, budget, party), maps, opt-in location-triggered stories and audio. Demonstrate one real verified experience before adding native AR.
5. Test one approved premium self-guided experience (suggested $7.99), using hosted checkout with server-verified payment and fulfillment. Test paid hotel or relocation QR guides. No invented commission or fake purchases. Confirm policies, payment ownership, business setup and refund flow.
6. Verify Namecheap domain ownership and DNS/TLS, staging approval and rollback before changing production. Preserve original site and Railway URL.
