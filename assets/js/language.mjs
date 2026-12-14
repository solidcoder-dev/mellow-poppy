// Pure language negotiation, shared with the browser entry point.
export function resolveLanguage(preferences, supported, fallback) {
  for (const preference of preferences || []) {
    const code = String(preference).trim().toLowerCase().split(/[-_]/)[0];
    if (supported.includes(code)) return code;
  }
  return fallback;
}

export function preferredDestination(url, preferences, config, savedPreference) {
  const current = new URL(url);
  const base = new URL(config.base, current);
  if (current.origin !== base.origin || current.pathname !== base.pathname) return null;
  const requested = current.searchParams.get("lang");
  // Explicit choice precedes saved preference and browser preferences.
  const explicit = requested && config.supported.includes(requested.toLowerCase()) ? requested.toLowerCase() : null;
  const saved = config.supported.includes(savedPreference) ? savedPreference : null;
  const language = explicit || saved || resolveLanguage(preferences, config.supported, config.default);
  if (language === config.default) return null;
  const destination = new URL(language + "/", base);
  destination.search = current.search;
  destination.searchParams.delete("lang");
  destination.hash = current.hash;
  return destination.href;
}

export const preferenceKey = "mellow-poppy.language";

export function switchingDestination(currentUrl, targetUrl) {
  const current = new URL(currentUrl);
  const target = new URL(targetUrl, current);
  for (const [key, value] of current.searchParams) {
    if (key !== "lang" && !target.searchParams.has(key)) target.searchParams.append(key, value);
  }
  target.hash = current.hash;
  return target.href;
}

function readPreference() {
  try { return localStorage.getItem(preferenceKey); } catch { return null; }
}

function savePreference(code) {
  try { localStorage.setItem(preferenceKey, code); } catch { /* Navigation still works. */ }
}

if (typeof document !== "undefined" && typeof navigator !== "undefined") {
  const root = document.documentElement;
  const selector = document.querySelector("[data-language-selector]");
  if (selector) {
    selector.addEventListener("click", event => {
      const link = event.target.closest("a[data-language-choice]");
      if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      savePreference(link.dataset.languageChoice);
      link.href = switchingDestination(location.href, link.href);
      selector.open = false;
    });
    selector.addEventListener("keydown", event => {
      if (event.key === "Escape" && selector.open) {
        selector.open = false;
        selector.querySelector("summary").focus();
      }
    });
    document.addEventListener("click", event => {
      if (!selector.contains(event.target)) selector.open = false;
    });
    selector.addEventListener("focusout", event => {
      if (event.relatedTarget && !selector.contains(event.relatedTarget)) selector.open = false;
    });
  }
  if (root.dataset.detectLanguage === "true") {
    const config = {base: root.dataset.languageBase, supported: root.dataset.languages.split(","), default: root.dataset.defaultLanguage};
    const destination = preferredDestination(location.href, navigator.languages?.length ? navigator.languages : [navigator.language], config, readPreference());
    if (destination) {
      root.dataset.languageRedirectPending = "true";
      location.replace(destination);
    }
  }
}
