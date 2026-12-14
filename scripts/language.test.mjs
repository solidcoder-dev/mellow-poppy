import test from "node:test";
import assert from "node:assert/strict";
import { resolveLanguage, preferredDestination, switchingDestination } from "../assets/js/language.mjs";
const supported=["en","es","pt","fr","de"];
const config={base:"/mellow-poppy/",supported,default:"en"};
const home="https://solidcoder-dev.github.io/mellow-poppy/";
test("regional language variants and ordered preferences",()=>{
  assert.equal(resolveLanguage(["ja-JP","pt-BR","en"],supported,"en"),"pt");
  assert.equal(resolveLanguage(["ES-mx","en"],supported,"en"),"es");
  assert.equal(resolveLanguage(["de-DE"],supported,"en"),"de");
  assert.equal(resolveLanguage(["fr-CA"],supported,"en"),"fr");
});
test("unsupported or absent language falls back to English",()=>{
  assert.equal(resolveLanguage(["ja-JP"],supported,"en"),"en");
  assert.equal(resolveLanguage([],supported,"en"),"en");
});
test("generic entry redirects and preserves campaign and anchor",()=>{
  assert.equal(preferredDestination(home+"?utm_source=pinterest#books",["es-ES"],config),home+"es/?utm_source=pinterest#books");
});
test("explicit English and localized URLs are respected",()=>{
  assert.equal(preferredDestination(home+"?lang=en",["es"],config),null);
  assert.equal(preferredDestination(home+"fr/",["es"],config),null);
  assert.equal(preferredDestination(home+"books/better-together/",["es"],config),null);
});
test("explicit choice takes precedence over browser language",()=>{
  assert.equal(preferredDestination(home+"?lang=de",["es"],config),home+"de/");
  assert.equal(preferredDestination(home+"?lang=xx",["ja"],config),null);
});

test("saved preference overrides the browser but not an explicit choice",()=>{
  assert.equal(preferredDestination(home,["es"],config,"fr"),home+"fr/");
  assert.equal(preferredDestination(home,["es"],config,"en"),null);
  assert.equal(preferredDestination(home+"?lang=de",["es"],config,"fr"),home+"de/");
  assert.equal(preferredDestination(home,["es"],config,"xx"),home+"es/");
  assert.equal(preferredDestination(home+"pt/about/",["es"],config,"fr"),null);
});
test("switches the corresponding page and preserves campaign and anchor",()=>{
  assert.equal(switchingDestination(home+"es/free-coloring-pages/?utm_source=pinterest#better-together-reading-a-story","../../de/free-coloring-pages/"),home+"de/free-coloring-pages/?utm_source=pinterest#better-together-reading-a-story");
  assert.equal(switchingDestination(home+"es/?lang=es&utm_source=pinterest","../?lang=en"),home+"?lang=en&utm_source=pinterest");
  assert.equal(switchingDestination(home+"?lang=en","fr/"),home+"fr/");
});
