// Pure language negotiation, shared with the browser entry point.
export function resolveLanguage(preferences, supported, fallback) {
  for (const preference of preferences || []) {
    const code = String(preference).trim().toLowerCase().split(/[-_]/)[0];
    if (supported.includes(code)) return code;
  }
  return fallback;
}

export function preferredDestination(url, preferences, config) {
  const current = new URL(url);
  const base = new URL(config.base, current);
  if (current.origin !== base.origin || current.pathname !== base.pathname) return null;
  const requested = current.searchParams.get("lang");
  // An explicit choice, including English, takes precedence. No storage is required.
  const explicit = requested && config.supported.includes(requested.toLowerCase()) ? requested.toLowerCase() : null;
  const language = explicit || resolveLanguage(preferences, config.supported, config.default);
  if (language === config.default) return null;
  const destination = new URL(language + "/", base);
  destination.search = current.search;
  destination.searchParams.delete("lang");
  destination.hash = current.hash;
  return destination.href;
}

if (typeof document !== "undefined" && typeof navigator !== "undefined") {
  const root = document.documentElement;
  if (root.dataset.detectLanguage === "true") {
    const config = {base: root.dataset.languageBase, supported: root.dataset.languages.split(","), default: root.dataset.defaultLanguage};
    const destination = preferredDestination(location.href, navigator.languages?.length ? navigator.languages : [navigator.language], config);
    if (destination) location.replace(destination);
  }
}
