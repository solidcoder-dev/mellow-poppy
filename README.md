# Mellow Poppy

Color your happy place.

Official editorial website for Mellow Poppy coloring books. A lightweight, accessible, search-friendly static site built with HTML, CSS and vanilla JavaScript.

## Run locally

No build or dependencies required. From the repository root:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>.

## Structure

- `index.html` — homepage and catalog.
- `books/<slug>/index.html` — individual book pages.
- `free-coloring-pages/` — public printable samples.
- `assets/` — shared CSS, optional JavaScript and optimized images.
- `data/books.json` — catalog metadata.
- `sitemap.xml`, `robots.txt` — search engine discovery.

## Publish a book

1. Select approved covers, public samples and publication metadata from Studio in Google Drive.
2. Copy optimized assets into `assets/images/<slug>/`; never publish full book interiors or internal production files.
3. Add the book to `data/books.json`, the homepage catalog and its own static HTML page. Keep visible content, metadata and sitemap consistent.
4. Check local links, mobile layout and image accessibility. Run the catalog validation below. Commit changes using Angular Commit Convention.

## Validate the catalog

Run `node scripts/validate-catalog.mjs` before publishing a new book (Node.js is optional for local validation; the website itself needs no dependencies or build).

The check compares published catalog entries against the homepage, individual pages, cover files and sitemap. Collection filters appear only when at least five books and two collections are available.

## Deployment

Target: `https://solidcoder-dev.github.io/mellow-poppy/`.

For GitHub Pages, configure the `main` branch and `/ (root)` as the publishing source after confirming the site is eligible under the hosting terms. Change canonical URLs and the sitemap together if the public URL changes. No credentials or private Drive links belong in this repository.

## Design

Editorial layout, generous whitespace, warm neutral typography, and pastel accents per collection. No decorative borders, cards or dividers. Essential content is present in HTML without JavaScript.

All artwork and brand assets are reserved by Mellow Poppy. Only designated samples may be printed for personal use.
