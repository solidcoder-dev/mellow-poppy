import { readFile, readdir, stat } from "node:fs/promises";
import { resolve, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadCatalog } from "../catalog/catalog.mjs";
import { loadLanguages } from "../localization/localization.mjs";
import { baseUrl } from "../website/website.mjs";

const root = fileURLToPath(new URL("../dist/", import.meta.url));
const decode = s => s.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&lt;", "<").replaceAll("&gt;", ">");
const exists = async path => { try { return (await stat(path)).isFile(); } catch { return false; } };
const ensure = (condition, message) => { if (!condition) throw Error(message); };
async function htmlFiles(dir) {
  const files = [];
  for (const entry of await readdir(dir, {withFileTypes:true})) {
    const path = join(dir,entry.name);
    if(entry.isDirectory()) files.push(...await htmlFiles(path));
    else if(entry.name.endsWith(".html")) files.push(relative(root,path).split(sep).join("/"));
  }
  return files;
}

export async function validateWebsite(catalog = null, localization = null) {
  catalog ??= await loadCatalog();
  localization ??= await loadLanguages();
  const privacy=JSON.parse(await readFile(fileURLToPath(new URL("../data/privacy.json",import.meta.url)),"utf8"));
  const {default:fallback,languages} = localization;
  const prefix = code => code === fallback ? "" : code + "/";
  const routes = ["", "free-coloring-pages/", "about/", "privacy/", ...catalog.map(b=>b.path)];
  const url = (code,route) => baseUrl + prefix(code) + route;
  const expected = new Map(languages.flatMap(({code})=>routes.map(route=>[prefix(code)+route+"index.html",{code,route}])));
  const paths = await htmlFiles(root);
  ensure(paths.length === expected.size && paths.every(p=>expected.has(p)), "Unexpected generated HTML pages");
  const pages = new Map(await Promise.all(paths.map(async path=>[path,await readFile(resolve(root,path),"utf8")])));
  const sitemap = await readFile(resolve(root,"sitemap.xml"),"utf8");
  const origin = new URL(baseUrl);
  const localTarget = (value, pageUrl) => {
    const target = new URL(decode(value), pageUrl);
    if(target.origin !== origin.origin || !target.pathname.startsWith(origin.pathname)) return null;
    const name = decodeURIComponent(target.pathname.slice(origin.pathname.length));
    return {path:name.endsWith("/")||name===""?name+"index.html":name, anchor:decodeURIComponent(target.hash.slice(1))};
  };
  let links=0;
  for (const [path,{code,route}] of expected) {
    const html = pages.get(path), canonical=url(code,route);
    ensure(html.includes('<html lang="'+code+'"'), "Wrong language: "+path);
    ensure([...html.matchAll(/<h1(?:\s[^>]*)?>/g)].length===1, "Invalid H1: "+path);
    ensure(html.includes('rel="canonical" href="'+canonical+'"'), "Wrong canonical: "+path);
    ensure(sitemap.includes("<loc>"+canonical+"</loc>"), "Missing sitemap entry: "+path);
    ensure(!/\{\{\{?[\w.-]+\}\}\}?/.test(html), "Unresolved template: "+path);
    const alternatives=[...languages.map(l=>[l.code,url(l.code,route)]),["x-default",url(fallback,route)]];
    ensure([...html.matchAll(/hreflang=/g)].length===alternatives.length, "Wrong alternates count: "+path);
    for(const [lang,href] of alternatives) {
      ensure(html.includes('hreflang="'+lang+'" href="'+href+'"'), "Missing alternate: "+path+" "+lang);
      ensure(sitemap.includes('hreflang="'+lang+'" href="'+href+'"'), "Missing sitemap alternate: "+href);
    }
    const footer = html.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)?.[0] || "";
    const privacyLink = footer.match(/href="([^"]*privacy\/)"/)?.[1];
    ensure(privacyLink && new URL(privacyLink,canonical).href===url(code,"privacy/"),"Missing localized privacy link: "+path);
    ensure(footer.includes('data-cookie-preferences')&&footer.includes('privacy/#cookie-preferences"'),"Missing cookie preferences: "+path);
    ensure(html.includes('data-cookie-notice')&&html.includes('data-consent-choice="accepted"')&&html.includes('data-consent-choice="rejected"'),"Missing consent notice: "+path);
    ensure(html.includes('js/privacy.mjs?v=1'),"Missing shared consent module: "+path);
    ensure(html.includes('data-enabled="'+String(privacy.analytics.enabled)+'"'),"Wrong analytics consent config: "+path);
    ensure(!html.includes("googletagmanager.com/gtag/js"),"External analytics must not load from HTML: "+path);
    ensure(html.includes('data-ga-id="'+privacy.analytics.measurementId+'"')===privacy.analytics.enabled,"Wrong analytics activation: "+path);
    const nav = html.match(/<nav\b[^>]*>[\s\S]*?<\/nav>/)?.[0] || "";
    const selector = nav.match(/<details class="language-selector"[\s\S]*?<\/details>/)?.[0] || "";
    const choices = [...selector.matchAll(/<a href="([^"]+)" lang="([^"]+)" data-language-choice="([^"]+)"([^>]*)>/g)];
    ensure(choices.length===languages.length,"Wrong language option count: "+path);
    ensure(/<\/details>\s*<\/nav>$/.test(nav.trimEnd()),"Selector must be last in navbar: "+path);
    for(const l of languages) {
      const choice=choices.find(m=>m[2]===l.code&&m[3]===l.code);
      ensure(choice,"Missing language option: "+path+" "+l.code);
      const target=new URL(decode(choice[1]),canonical);
      ensure(target.origin+target.pathname===url(l.code,route),"Language switch loses page: "+path+" "+l.code);
      ensure((choice[4].includes('aria-current="true"'))===(l.code===code),"Wrong selected language: "+path);
      ensure(l.code!==fallback||route!==""||target.searchParams.get("lang")===fallback,"English entry must be explicit");
    }
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    const book = catalog.find(b=>b.path===route);
    if(book) {
      const entity=schema["@graph"].find(item=>item["@type"]==="Book");
      ensure(entity.inLanguage===book.language&&entity.numberOfPages===book.pages, "Book metadata changed: "+path);
      ensure(html.includes('href="'+book.amazonUrl+'" data-analytics-event="click_amazon" data-book-id="'+book.slug+'"'), "Missing tracked purchase link: "+path);
      for(const sample of book.freePages||[]) ensure(html.includes("#"+book.slug+"-"+sample.slug+'"'), "Missing printable link: "+path);
    }
    if(route==="") {
      const cards=[...html.matchAll(/<article class="book"[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]);
      ensure(cards.length===catalog.length,"Wrong catalog count: "+path);
      for(const b of catalog) ensure(cards.some(c=>c.includes(b.slug+'-title')&&c.includes(b.amazonUrl)&&c.includes(b.cover)), "Missing catalog book: "+b.slug);
    }
    if(route==="free-coloring-pages/") {
      const samples=catalog.flatMap(b=>(b.freePages||[]).map(s=>({book:b,sample:s})));
      ensure([...html.matchAll(/<article class="free-page"/g)].length===samples.length&&schema.mainEntity.numberOfItems===samples.length,"Wrong printable count: "+path);
      for(const {book:b,sample:s} of samples) {
        const article=[...html.matchAll(/<article class="free-page"[^>]*>[\s\S]*?<\/article>/g)].map(m=>m[0]).find(a=>a.includes('id="'+b.slug+"-"+s.slug+'"'));
        ensure(article&&article.includes(s.file+'" download=')&&article.includes('width="'+s.width+'" height="'+s.height+'"'), "Missing download: "+path+" "+s.slug);
        ensure(article.includes('data-analytics-event="download_coloring_page" data-book-id="'+b.slug+'" data-sample-id="'+s.slug+'"'),"Missing tracked download: "+path);
        const png=await readFile(resolve(root,s.file));
        ensure(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&png.readUInt32BE(16)===s.width&&png.readUInt32BE(20)===s.height,"Wrong PNG dimensions: "+s.file);
      }
    }
    for (const [,value] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      const target=localTarget(value,canonical);
      if(!target) continue;
      ensure(pages.has(target.path)||await exists(resolve(root,target.path)),"Broken link: "+path+" → "+value);
      if(target.anchor && pages.has(target.path)) ensure(pages.get(target.path).includes('id="'+target.anchor+'"'),"Broken anchor: "+path+" → "+value);
      links++;
    }
  }
  ensure([...sitemap.matchAll(/<loc>/g)].length===expected.size,"Wrong sitemap count");
  console.log("Validated "+expected.size+" localized pages and "+links+" internal references");
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) await validateWebsite();
