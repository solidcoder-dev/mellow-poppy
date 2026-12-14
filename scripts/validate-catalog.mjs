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
const errors = [];

const articles = [...homepage.matchAll(/<article\b[^>]*\bclass="book"[^>]*>[\s\S]*?<\/article>/g)]
  .map(match => match[0]);

if (articles.length !== published.length) {
  errors.push("Homepage book count does not match the published catalog.");
}

const slugs = new Set();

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
      !article.includes(`>${title}</h3>`) || !article.includes(`src="${book.cover}"`)) {
    errors.push(`Homepage metadata mismatch: ${book.slug}`);
  }

  const pagePath = `${book.path}index.html`;

  if (!existsSync(resolve(root, pagePath))) {
    errors.push(`Missing book page: ${pagePath}`);
  } else {
    const page = read(pagePath);

    if (!page.includes(`<h1>${title}</h1>`) ||
        !page.includes(`>${collection}</p>`) ||
        !page.includes(`href="${book.amazonUrl}"`)) {
      errors.push(`Book page metadata mismatch: ${book.slug}`);
    }
  }

  if (!book.cover || !existsSync(resolve(root, book.cover))) {
    errors.push(`Missing cover: ${book.slug}`);
  }

  if (!sitemap.includes(`/${book.path}</loc>`)) {
    errors.push(`Missing sitemap entry: ${book.slug}`);
  }
}

if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
} else {
  console.log(`Catalog validated: ${published.length} published book(s).`);
}
