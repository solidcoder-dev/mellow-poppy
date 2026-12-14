import {analyticsAllowed} from "./privacy.mjs?v=1";

// Small provider-independent gate. A page is counted at most once.
export function createTracker({allowed, start, stop, send, page, bookId}) {
  let running = false, counted = false;
  function sync() {
    if (!allowed()) {
      if (running) { running = false; stop(); }
      return false;
    }
    if (!running) { start(); running = true; }
    if (!counted) {
      counted = true;
      send("page_view",page);
      if (bookId) send("view_book",{book_id:bookId});
    }
    return true;
  }
  function track(name, params) {
    if (!sync()) return false;
    if (name !== "click_amazon" && name !== "download_coloring_page") return false;
    if (!params?.book_id || (name==="download_coloring_page" && !params.sample_id)) return false;
    send(name,params);
    return true;
  }
  return {sync,track};
}

export function analyticsCookieNames(cookieHeader) {
  return cookieHeader.split(";").map(item=>item.trim().split("=")[0])
    .filter(name=>/^mp_ga(?:_[A-Za-z0-9_]+)?$/.test(name));
}

function browserAdapter({id, cookieDays, cookiePath, page}) {
  const disableKey = "ga-disable-"+id;
  let initialized = false;
  let script;
  function start() {
    window[disableKey] = false;
    if (initialized) return;
    initialized = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ window.dataLayer.push(arguments); };
    window.gtag("consent","default",{
      analytics_storage:"denied",ad_storage:"denied",
      ad_user_data:"denied",ad_personalization:"denied"
    });
    window.gtag("consent","update",{
      analytics_storage:"granted",ad_storage:"denied",
      ad_user_data:"denied",ad_personalization:"denied"
    });
    window.gtag("js",new Date());
    window.gtag("config",id,{
      ...page,send_page_view:false,allow_google_signals:false,
      allow_ad_personalization_signals:false,
      cookie_prefix:"mp",cookie_domain:"none",cookie_path:cookiePath,
      cookie_expires:cookieDays*86400,cookie_update:false
    });
    script=document.createElement("script");
    script.async=true;
    script.src="https://www.googletagmanager.com/gtag/js?id="+encodeURIComponent(id);
    document.head.append(script);
  }
  function stop() {
    // Official opt-out flag stops an already loaded GA tag from sending data.
    window[disableKey] = true;
    try {
      for (const name of analyticsCookieNames(document.cookie)) {
        for (const path of new Set([cookiePath,"/"])) {
          document.cookie=name+"=; Max-Age=0; path="+path+"; SameSite=Lax";
          document.cookie=name+"=; Max-Age=0; path="+path+"; domain="+location.hostname+"; SameSite=Lax";
        }
      }
    } catch { /* Storage restrictions cannot authorize analytics. */ }
  }
  window[disableKey]=true;
  // Clean up any remaining scoped analytics cookies for unknown/rejected consent.
  if (!analyticsAllowed()) stop();
  return {start,stop,send:(name,params)=>window.gtag("event",name,{...params,send_to:id,site_language:document.documentElement.lang})};
}

if (typeof document !== "undefined" && typeof window !== "undefined") {
  const tag=document.querySelector("script[data-ga-id]");
  if (tag && document.documentElement.dataset.languageRedirectPending !== "true") {
    const id=tag.dataset.gaId;
    const canonical=document.querySelector('link[rel="canonical"]').href;
    // Keep arbitrary query strings and fragments out of explicit event parameters.
    let referrer="";
    try { if(document.referrer) referrer=new URL(document.referrer).origin+"/"; } catch {}
    const page={page_location:canonical,page_title:document.title,page_referrer:referrer};
    const tracker=createTracker({
      allowed:analyticsAllowed,
      ...browserAdapter({id,cookieDays:Number(tag.dataset.cookieDays),cookiePath:tag.dataset.cookiePath,page}),
      page,
      bookId:tag.dataset.bookId
    });
    window.addEventListener("mellow-poppy:consent-change",tracker.sync);
    window.addEventListener("pageshow",tracker.sync);
    document.addEventListener("click",event=>{
      const link=event.target.closest?.("a[data-analytics-event]");
      if (!link || event.defaultPrevented) return;
      const params={book_id:link.dataset.bookId};
      if(link.dataset.sampleId) params.sample_id=link.dataset.sampleId;
      tracker.track(link.dataset.analyticsEvent,params);
    });
    tracker.sync();
  }
}
