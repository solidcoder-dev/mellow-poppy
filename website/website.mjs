export const baseUrl = "https://solidcoder-dev.github.io/mellow-poppy/";
const escape = value => String(value).replaceAll("&","&amp;").replaceAll('"',"&quot;").replaceAll("<","&lt;").replaceAll(">","&gt;");
function render(template, values) {
  const read = key => {
    if (!Object.hasOwn(values, key) || values[key] == null) throw Error("Missing template value: " + key);
    return String(values[key]);
  };
  return template.replace(/\{\{\{([\w.-]+)\}\}\}|\{\{([\w.-]+)\}\}/g, (_, raw, key) => raw ? read(raw) : escape(read(key)));
}

export function generateWebsite(catalog, localization, templates, privacy) {
  const { default: fallback, languages } = localization;
  const output = new Map();
  const prefix = code => code === fallback ? "" : code + "/";
  const url = (code, route) => baseUrl + prefix(code) + route;
  const routes = ["", "free-coloring-pages/", "about/", "privacy/", ...catalog.map(b => b.path)];
  const organization = {"@type":"Organization","@id":baseUrl+"#publisher",name:"Mellow Poppy",url:baseUrl,logo:baseUrl+"assets/images/wordmark.svg"};
  const website = {"@type":"WebSite","@id":baseUrl+"#website",name:"Mellow Poppy",url:baseUrl,publisher:{"@id":organization["@id"]}};
  const bookId = b => url(fallback,b.path)+"#book";
  const alternatives = route => [...languages.map(l=>[l.code,url(l.code,route)]),["x-default",url(fallback,route)]];
  const allSamples = catalog.flatMap(b=>(b.freePages||[]).map(s=>({book:b,sample:s})));
  const featured = allSamples[0];
  const first = catalog[0];
  function put(path, content) {
    if (output.has(path)) throw Error("Duplicate output: " + path);
    output.set(path,content);
  }
  for (const {code,messages} of languages) {
    const t = key => {
      const value = messages[key];
      if (typeof value !== "string" || !value.trim()) throw Error("Missing " + code + " translation: " + key);
      return value;
    };
    for (const route of routes) {
      const book = catalog.find(b=>b.path===route);
      const root = "../".repeat((prefix(code)+route).split("/").filter(Boolean).length);
      const relative = r => root+prefix(code)+r || "./";
      const rHome = relative("") + (code === fallback ? "?lang=" + fallback : ""), rFree = relative("free-coloring-pages/"), rAbout = relative("about/");
      const common = {...messages,language:code,root,assets:root+"assets/","routes.home":rHome,"routes.free":rFree,"routes.about":rAbout,"routes.privacy":relative("privacy/"),"active.books":route===""?' aria-current="page"':book?' aria-current="true"':"","active.free":route==="free-coloring-pages/"?' aria-current="page"':"","active.about":route==="about/"?' aria-current="page"':""};
      const make = (name,values={}) => render(templates[name],{...common,...values});
      const canonical = url(code,route);
      const product = (b,key) => t("products."+b.slug+"."+key);
      const sampleText = (b,s,key) => t("samples."+b.slug+"."+s.slug+"."+key);
      const bookValues = b => ({"book.slug":b.slug,"book.title":b.title,"book.collection":b.collection,"book.route":relative(b.path),"book.amazonUrl":b.amazonUrl,"book.cover":root+b.cover,...Object.fromEntries(["short","coverAlt","subtitle","story","facts","features"].map(key=>["book."+key,product(b,key)]))});
      const sampleValues = (b,s) => ({"sample.id":b.slug+"-"+s.slug,"sample.bookId":b.slug,"sample.slug":s.slug,"sample.title":sampleText(b,s,"title"),"sample.alt":sampleText(b,s,"alt"),"sample.file":root+s.file,"sample.route":rFree+"#"+b.slug+"-"+s.slug,"sample.filename":"mellow-poppy-"+b.slug+"-"+s.slug+".png","sample.width":s.width,"sample.height":s.height});
      let content,title,description,image=first?baseUrl+first.cover:organization.logo,imageAlt=first?product(first,"coverAlt"):"Mellow Poppy",schema;
      const page = {"@type":"WebPage","@id":canonical+"#page",url:canonical,inLanguage:code,isPartOf:{"@id":website["@id"]},publisher:{"@id":organization["@id"]}};
      if (route==="") {
        title=t("catalog.title"); description=t("catalog.description");
        content=make("books",{cards:catalog.map(b=>make("book-card",bookValues(b))).join("\n")});
        schema={"@context":"https://schema.org","@graph":[website,organization,{...page,"@type":"CollectionPage","@id":canonical+"#catalog",name:t("catalog.heading"),description}]};
      } else if (book) {
        const bv=bookValues(book),samples=book.freePages||[];
        title=product(book,"title"); description=product(book,"description"); image=baseUrl+book.cover; imageAlt=product(book,"coverAlt");
        content=make("book",{...bv,freeLink:samples.length?'<a class="text-link" href="'+escape(rFree+"#"+book.slug)+'">'+escape(t("actions.free"))+'</a>':"",gallerySection:samples.length?make("gallery-section",{...bv,gallery:samples.map(s=>make("gallery-item",sampleValues(book,s))).join("\n")}):"",dialog:samples.length?make("preview-dialog"):""});
        const entity={"@type":"Book","@id":bookId(book),name:book.title,url:url(fallback,book.path),image,author:{"@id":organization["@id"]},publisher:{"@id":organization["@id"]},inLanguage:book.language,numberOfPages:book.pages,bookFormat:"https://schema.org/Paperback",sameAs:book.amazonUrl};
        const breadcrumbs={"@type":"BreadcrumbList","@id":canonical+"#breadcrumbs",itemListElement:[{"@type":"ListItem",position:1,name:t("nav.books"),item:url(code,"")},{"@type":"ListItem",position:2,name:book.title,item:canonical}]};
        schema={"@context":"https://schema.org","@graph":[entity,{...page,name:book.title,description,mainEntity:{"@id":entity["@id"]},breadcrumb:{"@id":breadcrumbs["@id"]}},breadcrumbs]};
      } else if (route==="free-coloring-pages/") {
        title=t("free.title"); description=t("free.description");
        if(featured){image=baseUrl+featured.sample.file;imageAlt=sampleText(featured.book,featured.sample,"alt");}
        content=make("free-pages",{groups:catalog.filter(b=>b.freePages?.length).map(b=>make("free-group",{...bookValues(b),samples:b.freePages.map(s=>make("free-sample",sampleValues(b,s))).join("\n")})).join("\n")});
        schema={"@context":"https://schema.org",...page,"@type":"CollectionPage","@id":canonical+"#collection",name:t("free.heading"),description,mainEntity:{"@type":"ItemList",numberOfItems:allSamples.length,itemListElement:allSamples.map(({book:b,sample:s},i)=>({"@type":"ListItem",position:i+1,item:{"@type":"ImageObject",name:sampleText(b,s,"title"),url:canonical+"#"+b.slug+"-"+s.slug,contentUrl:baseUrl+s.file,caption:t("free.caption")+" "+b.title,isPartOf:{"@id":bookId(b)},width:s.width,height:s.height}}))}};
      } else if (route==="privacy/") {
        title=t("privacy.heading")+" | Mellow Poppy"; description=t("privacy.description");
        const controller=privacy?.controller;
        const details=controller?.name && controller?.contactEmail
          ? '<p>'+escape(controller.name)+'</p><p><a href="mailto:'+escape(controller.contactEmail)+'">'+escape(controller.contactEmail)+'</a></p>'+(controller.address?'<p>'+escape(controller.address)+'</p>':"")
          : '<p>'+escape(t("privacy.controllerPending"))+'</p>';
        const enabled=privacy?.analytics?.enabled===true;
        const retentionDetails=privacy?.analytics?.settingsVerified
          ? '<p>'+escape(t("privacy.retention"))+' '+escape(privacy.analytics.retentionMonths)+'</p>'
          : '<p>'+escape(t("privacy.retentionPending"))+'</p><p><a href="https://support.google.com/analytics/answer/7667196">'+escape(t("privacy.retentionLink"))+'</a></p>';
        const analyticsDetails=enabled
          ? '<p>'+escape(t("privacy.analyticsActive"))+'</p><p>'+escape(t("privacy.analyticsCookies"))+'</p>'+retentionDetails+'<p>'+escape(t("privacy.analyticsTransfers"))+'</p><p><a href="https://privacy.google.com/businesses/processorterms/">'+escape(t("privacy.googleTerms"))+'</a> · <a href="https://policies.google.com/privacy">'+escape(t("privacy.googleLink"))+'</a></p>'
          : '<p>'+escape(t("privacy.analyticsDisabled"))+'</p>';
        content=make("privacy",{"privacy.controllerDetails":details,"privacy.analyticsDetails":analyticsDetails,"privacy.hostingBasisDetails":controller?.name?'<p>'+escape(t("privacy.hostingBasis"))+'</p>':""});
        schema={"@context":"https://schema.org",...page,name:t("privacy.heading"),description};
      } else {
        title=t("about.title"); description=t("about.description");
        const featuredArtwork=featured?make("about-artwork",{"featured.sampleRoute":rFree+"#"+featured.book.slug+"-"+featured.sample.slug,"featured.file":root+featured.sample.file,"featured.alt":sampleText(featured.book,featured.sample,"alt"),"featured.title":sampleText(featured.book,featured.sample,"title"),"featured.width":featured.sample.width,"featured.height":featured.sample.height,"featured.bookRoute":relative(featured.book.path),"featured.bookTitle":featured.book.title}):"";
        content=make("about",{featuredArtwork});
        schema={"@context":"https://schema.org",...page,"@type":"AboutPage",name:t("about.heading"),description,mainEntity:{"@id":organization["@id"]}};
      }
      const alternates=alternatives(route).map(([lang,href])=>'  <link rel="alternate" hreflang="'+escape(lang)+'" href="'+escape(href)+'">').join("\n");
      const detect=code===fallback && route==="";
      const languageAttributes=detect?' data-detect-language="true" data-language-base="'+escape(new URL(baseUrl).pathname)+'" data-languages="'+escape(languages.map(l=>l.code).join(","))+'" data-default-language="'+escape(fallback)+'"':"";
      const languageScript='  <script type="module" src="'+escape(root+'assets/js/language.mjs?v=3')+'"></script>';
      const languageSelector=make("language-selector",{
        "language.code":code.toUpperCase(),
        "language.name":languages.find(l=>l.code===code).name,
        choices:languages.map(l=>make("language-option",{
          "choice.code":l.code,"choice.name":l.name,
          "choice.href":root+prefix(l.code)+route+(l.code===fallback&&route===""?"?lang="+fallback:"") || "./",
          "choice.current":l.code===code?' aria-current="true"':""
        })).join("\n")
      });
      const consentNotice=make("consent",{"consent.enabled":String(Boolean(privacy?.analytics?.enabled)),"consent.version":privacy?.consent?.version??1,"consent.days":privacy?.consent?.days??365});
      const analyticsScript=privacy?.analytics?.enabled===true
        ? '  <script type="module" src="'+escape(root+'assets/js/analytics.mjs?v=2')+'" data-ga-id="'+escape(privacy.analytics.measurementId)+'" data-cookie-days="'+escape(privacy.analytics.cookieDays)+'" data-cookie-path="'+escape(new URL(baseUrl).pathname)+'" data-book-id="'+escape(book?.slug||"")+'"></script>'
        : "";
      const html=make("layout",{content,consentNotice,analyticsScript,languageAttributes,languageScript,languageSelector,schema:JSON.stringify(schema).replaceAll("<","\\u003c"),alternates,"meta.title":title,"meta.description":description,"meta.image":image,"meta.imageAlt":imageAlt,"meta.canonical":canonical});
      if (/\{\{\{?[\w.-]+\}\}\}?/.test(html)) throw Error("Unresolved template: "+canonical);
      put(prefix(code)+route+"index.html",html);
    }
  }
  put("sitemap.xml",'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+languages.flatMap(({code})=>routes.map(route=>'  <url><loc>'+escape(url(code,route))+'</loc>'+alternatives(route).map(([lang,href])=>'<xhtml:link rel="alternate" hreflang="'+escape(lang)+'" href="'+escape(href)+'"/>').join("")+'</url>')).join("\n")+'\n</urlset>\n');
  return output;
}
