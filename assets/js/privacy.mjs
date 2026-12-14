export const consentKey = "mellow-poppy.consent";
export const day = 86400000;

export function parseConsent(raw, config, now = Date.now()) {
  try {
    const value = JSON.parse(raw);
    if (!value || value.version !== config.version ||
        !["accepted", "rejected"].includes(value.choice) ||
        !Number.isFinite(value.at) || value.at > now ||
        now - value.at >= config.days * day) return null;
    return value;
  } catch { return null; }
}

export function createConsentStore(storage, config, clock = Date.now) {
  let record = null;
  const read = () => {
    try { record = parseConsent(storage.getItem(consentKey), config, clock()); }
    catch { /* An unavailable store never implies consent. */ }
    return current();
  };
  const current = () => parseConsent(JSON.stringify(record), config, clock());
  const choose = choice => {
    if (!["accepted", "rejected"].includes(choice)) throw Error("Invalid consent choice");
    record = { version: config.version, choice, at: clock() };
    try { storage.setItem(consentKey, JSON.stringify(record)); }
    catch { /* Choice applies for this page only. */ }
    return current();
  };
  read();
  return { current, choose, read };
}

let browserStore = null;
let enabled = false;
export function analyticsAllowed() {
  return enabled && browserStore?.current()?.choice === "accepted";
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  const panel = document.querySelector("[data-cookie-notice]");
  enabled = panel?.dataset.enabled === "true";
  if (enabled) {
    const config = {version: Number(panel.dataset.version), days: Number(panel.dataset.days)};
    // Access to localStorage itself may throw.
    const storage = {
      getItem: key => window.localStorage.getItem(key),
      setItem: (key, value) => window.localStorage.setItem(key, value)
    };
    browserStore = createConsentStore(storage, config);
    let opener = null, expiryTimer;
    const publish = () => window.dispatchEvent(new Event("mellow-poppy:consent-change"));
    const scheduleExpiry = () => {
      clearTimeout(expiryTimer);
      const record = browserStore.current();
      if (record) expiryTimer = setTimeout(refresh, Math.min(2147483647, Math.max(1, record.at + config.days * day - Date.now())));
    };
    function refresh() {
      if (!browserStore.current()) panel.hidden = false;
      publish();
      scheduleExpiry();
    }
    function open(link) {
      opener = link;
      const choice = browserStore.current()?.choice || "unset";
      const status = panel.querySelector("[data-cookie-status]");
      status.textContent = status.dataset[choice];
      panel.querySelector("[data-cookie-current]").hidden = false;
      panel.hidden = false;
      panel.querySelector("button").focus();
    }
    panel.hidden = Boolean(browserStore.current());
    for (const link of document.querySelectorAll("[data-cookie-preferences]")) {
      link.addEventListener("click", event => {
        if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(link);
      });
    }
    panel.addEventListener("click", event => {
      const button = event.target.closest("[data-consent-choice]");
      if (!button) return;
      browserStore.choose(button.dataset.consentChoice);
      panel.hidden = true;
      panel.querySelector("[data-cookie-current]").hidden = true;
      if (opener) { opener.focus(); opener = null; }
      publish();
      scheduleExpiry();
    });
    window.addEventListener("storage", event => {
      if (event.key !== consentKey && event.key !== null) return;
      browserStore.read();
      panel.hidden = Boolean(browserStore.current());
      publish();
      scheduleExpiry();
    });
    window.addEventListener("pageshow", event => {
      if (event.persisted) {
        browserStore.read();
        panel.hidden = Boolean(browserStore.current());
        publish();
        scheduleExpiry();
      }
    });
    document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(); });
    scheduleExpiry();
  }
}
