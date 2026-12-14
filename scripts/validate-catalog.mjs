import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = path => readFileSync(resolve(root, path), "utf8");
const escapeHtml = value => value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const books = JSON.parse(read("data/books.json"));
const published = books.filter(book => book.status === "published");
const homepage = read("index.html");
const sitemap = read("sitemap.xml");
const freePages = read("free-coloring-pages/index.html");
const errors = [];

const baseUrl = "https://solidcoder-dev.github.io/mellow-poppy/";
const staticPages = ["index.html", "free-coloring-pages/index.html", "about/index.html"];

const articles = [...homepage.matchAll(/<article\b[^>]*\bclass="book"[^>]*>[\s\S]*?<\/article>/g)]
  .map(match => match[0]);

if (articles.length !== published.length) {
  errors.push("Homepage book count does not match the published catalog.");
}

const slugs = new Set();
const freeGroups = [...freePages.matchAll(/<section\b[^>]*\bclass="section free-book"[^>]*>[\s\S]*?<\/section>/g)].map(match => match[0]);

if (freeGroups.length !== published.filter(book => book.freePages?.length).length) {
  errors.push("Free page group count does not match the catalog.");
}

for (const book of published) {
  if (!book.slug || slugs.has(book.slug) || book.path !== `books/${book.slug}/`) {
    errors.push(`Invalid or duplicate book path: ${book.slug}`);
    continue;
  }

  slugs.add(book.slug);
  const title = escapeHtml(book.title);
  const collection = escapeHtml(book.collection);
  const article = articles.find(item => item.includes(`href="${book.path}"`));

  if (!article || !article.includes(`data-collection="${collection}"`) ||
      !article.includes(`<a href="${book.path}">${title}</a></h2>`) ||
      !article.includes(`class="book-link" href="${book.path}"`) || !article.includes(`src="${book.cover}"`) ||
      !article.includes(`href="${book.amazonUrl}"`)) {
    errors.push(`Homepage metadata mismatch: ${book.slug}`);
  }

  const pagePath = `${book.path}index.html`;

  if (!existsSync(resolve(root, pagePath))) {
    errors.push(`Missing book page: ${pagePath}`);
  } else {
    const page = read(pagePath);

    if (book.freePages?.length && !page.includes(`href="../../free-coloring-pages/#${book.slug}"`)) {
      errors.push(`Missing book-to-samples link: ${book.slug}`);
    }

    for (const sample of book.freePages || []) {
      if (!page.includes(`href="../../free-coloring-pages/#${book.slug}-${sample.slug}"`)) {
        errors.push(`Missing book-to-printable link: ${book.slug}/${sample.slug}`);
      }
    }

    if (!page.includes(`<h1>${title}<`) ||
        !page.includes(`>${collection}</p>`) ||
        !page.includes(`href="${book.amazonUrl}"`)) {
      errors.push(`Book page metadata mismatch: ${book.slug}`);
    }
  }

  if (!Array.isArray(book.freePages)) {
    errors.push(`Missing freePages array: ${book.slug}`);
  } else if (book.freePages.length) {
    const group = freeGroups.find(item => item.includes(`id="${book.slug}"`));

    if (!group || !group.includes(`href="../${book.path}"`) ||
        !group.includes(`href="${book.amazonUrl}"`)) {
      errors.push(`Missing sample group or book links: ${book.slug}`);
    } else {
      const sampleSlugs = new Set();
      const samples = [...group.matchAll(/<article\b[^>]*\bclass="free-page"[^>]*>[\s\S]*?<\/article>/g)].map(match => match[0]);

      if (samples.length !== book.freePages.length) {
        errors.push(`Sample count mismatch: ${book.slug}`);
      }

      for (const sample of book.freePages) {
        const item = samples.find(html => html.includes(`id="${book.slug}-${sample.slug}"`));
        if (!sample.slug || sampleSlugs.has(sample.slug) || !sample.file ||
            !sample.file.startsWith(`assets/images/${book.slug}/`) ||
            !existsSync(resolve(root, sample.file)) || !item ||
            !item.includes(`href="../${sample.file}" download=`) ||
            !item.includes(`src="../${sample.file}"`) ||
            !item.includes(`width="${sample.width}" height="${sample.height}"`) ||
            !item.includes(`>${escapeHtml(sample.title)}</h3>`)) {
          errors.push(`Invalid or missing sample: ${book.slug}/${sample.slug}`);
        }
        sampleSlugs.add(sample.slug);
      }
    }
  }

  if (!book.cover || !existsSync(resolve(root, book.cover))) {
    errors.push(`Missing cover: ${book.slug}`);
  }

  if (!sitemap.includes(`/${book.path}</loc>`)) {
    errors.push(`Missing sitemap entry: ${book.slug}`);
  }
}

for (const path of [...staticPages, ...published.map(book => `${book.path}index.html`)]) {
  const page = read(path);
  const url = baseUrl + path.replace(/index\.html$/, "");

  if ([...page.matchAll(/<h1(?:\s[^>]*)?>/g)].length !== 1 ||
      !page.includes(`rel="canonical" href="${url}"`) ||
      !sitemap.includes(`<loc>${url}</loc>`)) {
    errors.push(`Heading, canonical or sitemap mismatch: ${path}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Catalog validated: ${published.length} published book(s).`);
}
