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

  const titles = {
    ar: {
      index: "وِكَاء: تعاهَدْ حفظك قبل أن يتفلّت",
      download: "نزّل وِكَاء لويندوز وماك ولينكس",
      support: "المساعدة · وِكَاء",
      sync: "المزامنة · وِكَاء",
      developers: "للمطورين · وِكَاء"
    },
    en: {
      index: "Wikae: keep the Quran you’ve memorized",
      download: "Download Wikae for Windows, macOS and Linux",
      support: "Support · Wikae",
      sync: "Sync · Wikae",
      developers: "Developers · Wikae"
    }
  };

  const path = window.location.pathname.toLowerCase();
  let pageKey = "index";
  if (path.includes("download")) pageKey = "download";
  else if (path.includes("support")) pageKey = "support";
  else if (path.includes("sync")) pageKey = "sync";
  else if (path.includes("developers")) pageKey = "developers";
  else if (/terms|privacy|404/.test(path)) pageKey = "";

  if (titles[lang]?.[pageKey]) {
    document.title = titles[lang][pageKey];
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
