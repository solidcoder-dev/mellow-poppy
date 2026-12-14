import { readFile } from "node:fs/promises";
const read = async path => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));

export async function loadLanguages() {
  const config = await read("./languages.json");
  if (!config.supported.includes(config.default) || new Set(config.supported).size !== config.supported.length) throw Error("Invalid language configuration");
  if (config.supported.some(code => typeof config.names?.[code] !== "string" || !config.names[code].trim())) throw Error("Missing native language name");
  const languages = await Promise.all(config.supported.map(async code => ({ code, name: config.names[code], messages: await read("./locales/" + code + ".json") })));
  const reference = languages.find(l => l.code === config.default).messages;
  for (const { code, messages } of languages) {
    if (Object.keys(messages).length !== Object.keys(reference).length || Object.keys(reference).some(key => typeof messages[key] !== "string" || !messages[key].trim())) throw Error("Incomplete locale: " + code);
  }
  return { ...config, languages };
}
