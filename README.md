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

- `index.html` — book catalog only.
- `books/<slug>/index.html` — individual book pages.
- `free-coloring-pages/` — printable samples grouped by book slug.
- `about/` — brand information and tagline.
- `assets/` — shared CSS, optional JavaScript and optimized images.
- `data/books.json` — catalog metadata.
- `sitemap.xml`, `robots.txt` — search engine discovery.

## Publish a book

1. Select approved covers, public samples and publication metadata from Studio in Google Drive.
2. Copy optimized assets into `assets/images/<slug>/`; never publish full book interiors or internal production files.
3. Add the published book to `data/books.json`, the homepage catalog and its own static HTML page. Use `freePages: []` for books without public printables. For each approved sample, add its slug, title, repository-relative file path, width and height; create the matching group and entries in `free-coloring-pages/index.html`. Each group links to its book and the same Amazon URL as the book detail. Each book with samples links to `free-coloring-pages/#<book-slug>`. Keep visible content, metadata and sitemap consistent.
4. Check local links, mobile layout and image accessibility. Run the catalog validation below. Commit changes using Angular Commit Convention.

## Validate the catalog

Run `node scripts/validate-catalog.mjs` before publishing a new book (Node.js is optional for local validation; the website itself needs no dependencies or build).

The check compares published catalog entries against the homepage, individual pages, cover files, sample groups, downloads, reciprocal links, Amazon destinations and sitemap. Collection filters appear only when at least five books and two collections are available.

## Deployment

Target: `https://solidcoder-dev.github.io/mellow-poppy/`.

For GitHub Pages, configure the `main` branch and `/ (root)` as the publishing source after confirming the site is eligible under the hosting terms. Change canonical URLs and the sitemap together if the public URL changes. No credentials or private Drive links belong in this repository.

## Design

Editorial layout, white background, restrained typography and a stable responsive grid. Artwork supplies the color. No decorative borders, cards or dividers. Essential content is present in HTML without JavaScript.

All artwork and brand assets are reserved by Mellow Poppy. Only designated samples may be printed for personal use.

## Search visibility

- Add the URL-prefix property `https://solidcoder-dev.github.io/mellow-poppy/` in [Google Search Console](https://search.google.com/search-console/). Verify ownership using Google's supplied HTML file or meta tag; do not use a fabricated verification token.
- Submit `https://solidcoder-dev.github.io/mellow-poppy/sitemap.xml` and inspect the homepage, book page, printable page and About page. Indexing and ranking are not guaranteed.
- GitHub project Pages serves this site under `/mellow-poppy/`. Search engines only consult robots.txt at the origin root, so the repository's robots.txt is not authoritative for this hosting layout. It becomes authoritative if a dedicated domain points to the site. Until then submit the sitemap directly in Search Console; do not alter another repository's root robots.txt without checking its owner and directives.
- Keep canonical URLs, sitemap and social metadata aligned if a dedicated domain is connected.
- Use original approved illustrations for Pinterest posts, linking to the relevant book or free printable page. Do not publish full book interiors.

