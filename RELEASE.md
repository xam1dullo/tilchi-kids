# Tilchi Kids release

## Local

Run from the workspace directory.

```sh
pnpm db:migrate:local
pnpm dev
```

Open `http://localhost:5176`. Use the same hostname for the app and API in local development. The dev Worker uses a separate local D1 binding. Restarting the Worker preserves the same local database.

## Production configuration

1. Provision a D1 database named `tilchi-kids-progress` in the deployment account. Set its actual `database_id` in the production binding in `apps/api/wrangler.jsonc`. Leave the dev binding local.
2. Set up a Google OAuth **Web application** client. The exact production redirect URI is `https://api.kids.tilchi.uz/v1/auth/google/callback`. For a separate local test client use `http://localhost:8789/v1/auth/google/callback`. Configure consent and the intended publishing audience in Google Cloud.
3. Set the API Worker secrets `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` through Wrangler or the Cloudflare dashboard. For local integration testing configure those values for the dev environment. Auth credentials belong in secrets. Keep `APP_ORIGIN` and `API_ORIGIN` identical to the deployed origins in their corresponding environments.
4. Apply the additive migrations before releasing either app. Verify `/v1/health` against the target database. Run a Google sign-in with a release test account, finish a lesson, reload after the Worker restarts, then sign in on another browser and verify XP, album, and the latest practice report. Confirm parent settings and logout.
5. Release web and API together. The new web and API use authenticated cookies, while the previous pair used caller-provided profile IDs. A rollback requires both previous versions together. Preserve D1 data during rollback and retain the database binding when returning to this release.

## Behavior and boundaries

- A first Google sign-in on a guest profile attaches that profile to the Google subject. Returning accounts recover their own existing progress. An unrelated guest profile is kept separate on the device and is available after signing out. Existing pre-D1 progress stored only in old Worker memory cannot be recovered from D1. The old browser-local card list is not treated as authenticated progress.
- D1 commits XP, the daily quota, exercise evidence, report, and card award together. The Worker uses a revision check to avoid overwriting another request's updates. This implementation keeps up to 256 recent completion receipts and 64 active attempts per profile. Lessons in progress expire after one hour without new answers. The browser still starts a fresh lesson after a reload.
- The billing endpoint deliberately returns an unavailable response. Free play and the daily free allowance work. To sell Premium, configure a provider and verify paid entitlement from its server event with idempotent delivery before adding the checkout UI.
- The health route checks the progress, identity and session tables. It does not require or exercise Google on each health probe.

## Production deployment evidence

The `tilchi-kids-api` and `tilchi-kids-web` Workers are deployed with their configured custom domains. Production D1 has both `0001_init.sql` and `0002_accounts_progress.sql` recorded. HTTPS, the web build and image assets, API health, credentialed CORS and a synthetic guest lesson were verified through the Cloudflare edge. The guest received 60 XP and one card. Repeating the completion returned the same award.

During the original release, production returned `googleEnabled: false` and HTTP 503 while Google credentials were absent. On 2026-12-10, the live web and API health endpoints responded successfully and Google start returned HTTP 302. A real account still needs to complete the callback and verify progress on another device. See [the current launch audit](UI_AND_RELEASE_AUDIT.md).
