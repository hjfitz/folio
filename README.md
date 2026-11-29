# Folio

A private RSS/Atom reader with an explicitly opted-in public seven-day digest at `/digest` (HTML) and `/digest.xml` (RSS 2.0). Both endpoints use the same cached feed snapshots, opt-ins, and rolling window.

## Local setup

Use Node 24 (`.nvmrc`; Netlify also uses it for the build and Functions runtime). Run `npm install`, copy `.env.example` to `.env`, and set a long random `READER_USERNAME` and `READER_PASSWORD`. Link a Netlify site with `netlify link`, then use `netlify dev` so Netlify Blobs receives local context. Alternatively, run `npm run dev` with `NETLIFY_SITE_ID` and `NETLIFY_AUTH_TOKEN` exported in your shell. Blob data belongs to the linked site; use a test site for local experimentation.

Run `npm run check`, `npm test`, and `npm run build` before deployment. The app is configured for Netlify Functions through `@sveltejs/adapter-netlify` and `netlify.toml`.

## Netlify setup

Set `READER_USERNAME` and `READER_PASSWORD` as secret environment variables for Functions. Build command: `npm run build`; publish directory: `build`. Do not put feed credentials in URLs. Add feeds through `/feeds` after deployment. New feeds appear in Reader and are excluded from the public digest until you check **Include in Monday Digest**. For a test deployment, add a public feed and opt it in, then review `/digest` before making any production opt-in choices.

Blob keys in the `folio` store: `config/feeds.json`, `cache/<feed-id>.json`, `content/<article-id>.json`, and `read/<ISO-week-year>-W<week>/<article-id>.json`. Reading copies are private and refreshed after 24 hours; if a publisher is unavailable, the last saved copy is shown. Read markers use strong consistency and store `readAt` separately. Settings writes use ETags to reject stale edits.

## Deployment smoke checks

1. Open `/` and `/feeds` without credentials: both should challenge with HTTP 401. Authenticate and add a public RSS and Atom feed.
2. Confirm entries appear newest first, publication filtering works, and a read toggle carries across filters and survives reload. Toggle unread again. Check that each publication has a consistent accent and that **Read here** opens a private reading view with text, images, and an original-publisher link.
3. Check a failed feed displays saved entries and a failure status; a new failed feed says it has no saved entries.
4. Opt a public test feed into the digest, open `/digest` in a private browser window with JavaScript disabled and `/digest.xml` in an RSS reader, and inspect both responses for original links, dates, and matching entries. It should not contain credentials, feed URLs, or reading history.
5. Inspect `/`, `/read/<article-id>`, `/feeds`, and `/digest` at 360 px and 1440 px, including keyboard focus, image layout, and touch targets. Some publishers block extraction or image loading; the reading view should offer the original link when this happens.
6. Test the deployed `/digest` URL from ChatGPT before adding a single “Browse this week’s feed” link to the Monday automation.

No live site has been deployed by this repository work. Netlify currently lists Blobs on Free, Personal, and Pro credit-based plans; the Free plan has 300 credits per month and a hard limit. Function usage consumes compute credits. The exact allowance for your account, especially a legacy plan, and deployed Blob behavior still need checking in the Netlify dashboard and on a test site.

Platform notes: [Netlify Blobs consistency and conditional writes](https://docs.netlify.com/build/data-and-storage/netlify-blobs/), [Netlify credit-based plan limits](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/), [Functions usage](https://docs.netlify.com/build/functions/usage-and-billing/), and [Node build version](https://docs.netlify.com/build/configure-builds/manage-dependencies/).
