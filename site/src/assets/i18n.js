// Language and direction manager for Wikae (Arabic RTL / English LTR).
const LANG_KEY = "wikae-lang";

export function getCurrentLang() {
  return document.documentElement.getAttribute("lang") || "ar";
}

export function setLanguage(lang) {
  const isAr = lang === "ar";
  document.documentElement.setAttribute("lang", lang);
  document.documentElement.setAttribute("dir", isAr ? "rtl" : "ltr");
  try {
    localStorage.setItem(LANG_KEY, lang);
    localStorage.setItem("wikae.language", lang);
    localStorage.setItem("wikaa.language", lang);
  } catch (_) {}

  // Each language has its own address (seo.ts), so a link copied after switching keeps the language.
  const page = window.WIKAE_PAGE?.[lang];
  if (page) {
    document.title = page.title;
    document.querySelector('link[rel="canonical"]').href = page.url;
    history.replaceState(history.state, "", page.file + location.hash);
  }
  for (const a of document.querySelectorAll("a[href]")) {
    const legal = /^(terms|privacy)\.html/.exec(a.getAttribute("href"));
    if (legal) a.setAttribute("href", `${legal[1]}.html${isAr ? "" : "?lang=en"}`);
    const m = /^(\.\/|en\.html|(download|developers|sync|support)(?:\.en)?\.html)(#.*)?$/.exec(a.getAttribute("href"));
    if (m) a.setAttribute("href", (isAr ? (m[2] ? `${m[2]}.html` : "./") : m[2] ? `${m[2]}.en.html` : "en.html") + (m[3] ?? ""));
  }

  // Update dynamic elements
  window.dispatchEvent(new CustomEvent("wikae-lang-change", { detail: { lang, dir: isAr ? "rtl" : "ltr" } }));
}

export function initLanguageToggle() {
  try {
    const q = new URLSearchParams(window.location.search).get("lang");
    if (q === "ar" || q === "en") setLanguage(q);
  } catch (_) {}
  const btn = document.getElementById("lang-toggle");
  if (btn) {
    btn.addEventListener("click", () => {
      const current = getCurrentLang();
      const next = current === "ar" ? "en" : "ar";
      setLanguage(next);
    });
  }
}
