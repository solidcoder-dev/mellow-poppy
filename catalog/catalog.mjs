import { readFile } from "node:fs/promises";

export async function loadCatalog() {
  const books = JSON.parse(await readFile(new URL("../data/books.json", import.meta.url), "utf8"));
  return books.filter(book => book.status === "published");
}
