import { readFile, readdir, mkdir, writeFile, rm, cp } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "../catalog/catalog.mjs";
import { loadLanguages } from "../localization/localization.mjs";
import { generateWebsite } from "../website/website.mjs";
import { validateWebsite } from "./validate.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = resolve(root, "dist");
const dir = resolve(root, "website/templates");
const templates = Object.fromEntries(await Promise.all((await readdir(dir)).filter(name => name.endsWith(".html")).map(async name => [name.slice(0, -5), await readFile(resolve(dir, name), "utf8")])));
const catalog = await loadCatalog();
const localization = await loadLanguages();
const privacy = JSON.parse(await readFile(resolve(root, "data/privacy.json"), "utf8"));
if (privacy.analytics.enabled && (!privacy.controller.name?.trim() ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(privacy.controller.contactEmail || ""))) {
  throw Error("Analytics requires a named controller and valid contact email");
}
if (privacy.analytics.enabled && (!privacy.reviewed || !privacy.analytics.settingsVerified || !privacy.controller.address?.trim())) {
  console.warn("Privacy review, legal address and/or GA4 property settings remain unverified. Complete the documented pre-publication checks.");
}
if (!/^G-[A-Z0-9]+$/.test(privacy.analytics.measurementId) ||
    privacy.analytics.cookieDays !== 365 || ![2,14].includes(privacy.analytics.retentionMonths) ||
    !Number.isInteger(privacy.consent.version) || privacy.consent.version < 1 ||
    privacy.consent.days !== 365) throw Error("Invalid privacy configuration");
const output = generateWebsite(catalog, localization, templates, privacy);
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });
for (const [path, content] of output) {
  const file = resolve(dist, path);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, content);
}
for (const asset of ["assets", "favicon.svg", "robots.txt", ".nojekyll"]) await cp(resolve(root, asset), resolve(dist, asset), { recursive: true });
console.log("Generated " + [...output.keys()].filter(path => path.endsWith(".html")).length + " HTML pages in dist/");

await validateWebsite(catalog, localization);
