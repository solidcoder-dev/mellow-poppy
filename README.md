# Mellow Poppy

Color your happy place.

Official editorial website for Mellow Poppy coloring books. Static HTML, CSS and vanilla JavaScript; Node.js is used only to generate and validate the localized pages. No application dependencies.

## Run locally

Use Node.js 24 LTS from the repository root:

```sh
node scripts/build.mjs
node --test scripts/*.test.mjs
python3 -m http.server 8000 --directory dist
```

Open <http://localhost:8000>. Each localized page works without JavaScript. Browser language negotiation is enabled at the production entry path `/mellow-poppy/`; to exercise that behavior locally, serve `dist` under that path.

## Architecture

Three functional contexts with one-way dependencies:

- **Catalog**: `catalog/catalog.mjs` exposes `loadCatalog()` and reads the single source of product data, `data/books.json`. Published books and approved samples retain their original slugs, titles, collection names, edition language and purchase links.
- **Localization**: `localization/languages.json` declares the supported and default languages; `localization/locales/<code>.json` contains all interface and product copy, including SEO and accessible labels. `loadLanguages()` rejects incomplete locales.
- **Website**: `website/templates/` contains shared page and fragment templates; `website/website.mjs` exposes `generateWebsite(catalog, localization, templates)`, producing static pages, canonical URLs, alternates, structured data and sitemap. It consumes data and messages without importing either context. `assets/` contains shared artwork, CSS and browser adapters.
- **Infrastructure**: `scripts/build.mjs` coordinates those operations, writes only to `dist/`, copies public assets and runs `validateWebsite()` from `scripts/validate.mjs`. GitHub Actions publishes only a successful build. Do not edit or commit `dist/`.

Dependency direction: Build → Catalog + Localization + Website → generated files → Validate → Deploy. No context depends on GitHub Actions.

Template syntax: `{{key}}` inserts escaped text; `{{{key}}}` is reserved for trusted HTML fragments and generated JSON-LD. Never insert unescaped locale or catalog values into raw fragments.

## Languages

English retains its existing public URLs. Spanish, Portuguese, French and German use `/es/`, `/pt/`, `/fr/`, `/de/`. The URL segments and anchors for each book stay stable across translations.

`assets/js/language.mjs` resolves the browser's ordered language preferences at the generic homepage only. Explicit `?lang=en` keeps English, and explicit supported query values take precedence. Regional variants use their primary language; unsupported languages fall back to English. Deep links and explicitly localized routes are not redirected. Campaign parameters and anchors are preserved. The language selector is the final navigation item on every page and uses native disclosure and links. Manual choices are saved in local storage when available and take precedence over browser preferences on the generic homepage. Language selection does not use cookies; optional analytics cookies are described in the Privacy and analytics section. The selector preserves the corresponding page, query parameters and anchors when JavaScript is available; without JavaScript its links still navigate to the corresponding translated page.

To add a language, register its code in `localization/languages.json`, add its native name and a complete locale with the same keys as English, and build. No page-template changes are required.

## Publish a book

1. Select approved covers, public samples and publication metadata from Studio in Google Drive.
2. Copy optimized assets into `assets/images/<slug>/`; never publish full book interiors or internal production files.
3. Add the published book to `data/books.json`, including its original title, collection, edition language, slug, path, cover and Amazon URL. Use `freePages: []` if there are no approved samples. Each sample has a stable slug, title, file, width and height.
4. Add the corresponding `products.<slug>.*` and `samples.<slug>.<sample-slug>.*` messages in every locale. Product titles and collection names in the catalog are not translated. Keep translated facts accurate to the actual edition.
5. Run the build and language tests; check local responsive layouts and commit using Angular Commit Convention. The generator creates each book detail and the catalog/free-page entries automatically.

## Deployment and migration

Target: <https://solidcoder-dev.github.io/mellow-poppy/>.

The original root HTML files, sitemap and legacy validator are retained as a fallback snapshot during migration. The existing branch-based site remains unchanged until the first validated GitHub Actions deployment. Do not edit legacy pages as the source of the generated site.

1. Check the **Build and deploy Pages** workflow in Actions. The workflow runs only on manual dispatch from main. Commits and pull requests do not start a build or deployment. Deployment is skipped if the repository is still configured for branch publishing.
2. After a successful build, set **Settings → Pages → Build and deployment → Source → GitHub Actions**.
3. Whenever a release is ready, run **Build and deploy Pages** manually from main (Actions → Run workflow). The workflow runs the language tests and build validation, uploads only `dist/` and deploys after validation.
4. Verify all five locales and existing English URLs on the public site before removing the legacy snapshot in a separate cleanup.

If necessary, rollback by restoring branch-based publication from main/root while the original snapshot is still present. No credentials or private Drive links belong in this repository.

## Design

Editorial layout, white background, restrained typography and a stable responsive grid. Artwork supplies the color. No decorative borders, cards or dividers. Essential content is present in HTML without JavaScript.

All artwork and brand assets are reserved by Mellow Poppy. Only designated samples may be printed for personal use.

## Search visibility

- Add the URL-prefix property `https://solidcoder-dev.github.io/mellow-poppy/` in [Google Search Console](https://search.google.com/search-console/). Verify ownership using Google's supplied HTML file or meta tag; do not use a fabricated verification token.
- Submit `https://solidcoder-dev.github.io/mellow-poppy/sitemap.xml` and inspect the homepage, book page, printable page and About page. Indexing and ranking are not guaranteed.
- GitHub project Pages serves this site under `/mellow-poppy/`. Search engines only consult robots.txt at the origin root, so the repository's robots.txt is not authoritative for this hosting layout. It becomes authoritative if a dedicated domain points to the site. Until then submit the sitemap directly in Search Console; do not alter another repository's root robots.txt without checking its owner and directives.
- Keep canonical URLs, sitemap and social metadata aligned if a dedicated domain is connected.
- Use original approved illustrations for Pinterest posts, linking to the relevant book or free printable page. Do not publish full book interiors.

## Privacy and analytics

The shared legal page and cookie notice use the existing locale files. Privacy preferences are independent of language. Analytics consumes the privacy gate, never the reverse. The notice stays hidden while analytics is disabled; the footer links remain available and the policy describes the disabled state. The consent record expires after 365 days or a policy version change. No Google script is embedded in generated HTML. When enabled, the local GA4 adapter requests the Google tag only after acceptance, scopes its cookies to the site, and uses the Google opt-out flag and removes accessible scoped cookies on withdrawal. Rejection never blocks content.

Analytics is enabled in `data/privacy.json` at the owner's request, with the supplied controller name and contact email. The address, legal review and GA4 property settings remain unverified; the build warns rather than inventing or requiring a private home address or a false review confirmation. It requires a named controller and a valid email before enabling measurement. The policy describes the actual configuration status and does not assert a specific retention period until settings are verified. Before publishing, complete the outstanding applicable legal identification requirements (including any LSSI address and tax identification obligations), verify hosting/logging, international transfer safeguards and processor terms, and check GA4 configuration. Disable enhanced measurement (to avoid duplicated/custom events and unwanted collection), Google Signals, advertising integrations, user-provided data and personalized ads. Set user/event retention to the configured value, disable reset-on-new-activity, verify data redaction, Google cookie settings and applicable contracts, and verify actual network behavior in a real browser. Set `reviewed` and `settingsVerified` only after review. No Google tag loads until affirmative consent. The configured consent period and cookie lifetime are 365 days. To suspend measurement, set `analytics.enabled` to false and deploy.

Explicit events: page_view (once after consent), view_book (stable book_id on detail pages), download_coloring_page (click, book_id and sample_id), click_amazon (click, book_id). All include site_language. Clicks do not establish a completed download or purchase. Configure GA4 event-scoped custom dimensions site_language, book_id and sample_id as needed. Verify Realtime and DebugView after activation. Consent and GA tests run in the manual deployment workflow. The local modules contain no runtime framework dependency.
