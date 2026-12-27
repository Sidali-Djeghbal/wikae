// Titles, descriptions, share cards and structured data for every page, in both languages.
// Each bilingual page is built twice (download.html and download.en.html): search engines and
// link previews read the file as it is served, so the language has to be in it.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export type Lang = "ar" | "en";
export const BASE_URL = "https://sidali-djeghbal.github.io/wikae/";
const here = dirname(fileURLToPath(import.meta.url));

type Text = { title: string; description: string };
export const PAGES: Record<string, Record<Lang, Text>> = {
  index: {
    ar: { title: "وِكَاء: تطبيق مجاني لمراجعة القرآن الكريم وتثبيت الحفظ", description: "خطة للختمة بالصفحات والأسطر، وتدريب على المتشابهات والتجويد بالسماع، وامتحان لكل جزء، برواية حفص وبرواية ورش. مجاني، ويعمل على حاسوبك دون إنترنت." },
    en: { title: "Wikae: a free app for reviewing the Quran you’ve memorized", description: "Plan your khatma in pages and lines, practise look-alike verses, learn tajweed by ear and sit an exam for each juz, in Hafs or Warsh. Free, and works offline." },
  },
  download: {
    ar: { title: "نزّل وِكَاء لويندوز وماك ولينكس", description: "ثبّت وِكَاء مجاناً على ويندوز أو ماك أو لينكس، وراجع محفوظك من القرآن الكريم دون إنترنت. هنا خطوات التثبيت لكل نظام." },
    en: { title: "Get Wikae for Windows, macOS and Linux", description: "Install Wikae free on Windows, macOS or Linux and review the Quran you’ve memorized, offline. Steps for each system are here." },
  },
  developers: {
    ar: { title: "وِكَاء للمطورين: الأوامر وأنواع البطاقات والحزم", description: "اكتب حزماً، وابنِ أنواعاً من البطاقات، وأدِر مجموعتك من الطرفية. جرّب كل أنواع البطاقات هنا، والشيفرة كلها منشورة." },
    en: { title: "Wikae for developers: command line, card types, packs", description: "Write packs, build card types and run your collection from the terminal. Try every built-in card here; all the code is public." },
  },
  sync: {
    ar: { title: "المزامنة المشفّرة بين حواسيبك · وِكَاء", description: "راجع على أكثر من حاسوب، وتبقى بطاقاتك وسجل مراجعتك متطابقة ومشفّرة، عبر مجلد مشترك أو خادم مزامنة." },
    en: { title: "Encrypted sync between your computers · Wikae", description: "Review on more than one computer and keep your cards and review history the same on each, encrypted, through a shared folder or a sync server." },
  },
  support: {
    ar: { title: "المساعدة والتواصل · وِكَاء", description: "أجوبة عن حفظ البيانات والنسخ الاحتياطي والنقل من Anki، وطريقة التواصل معنا." },
    en: { title: "Help and contact · Wikae", description: "Answers about where your data is kept, backups and moving from Anki, and how to reach us." },
  },
};

const NAME = { ar: "وِكَاء", en: "Wikae" }, LOCALE = { ar: "ar_AR", en: "en_US" };
const ALT = { ar: "وِكَاء: تعاهَدْ حفظك قبل أن يتفلّت. حلقة الأجزاء الثلاثين، وفي وسطها ورد اليوم: 6 صفحات وثلاثة عشر سطراً.", en: "Wikae: keep what you’ve memorized. A ring of the thirty juz with today’s portion in the middle: 6 pages and 13 lines." };
const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** The served file for a page: "" for the Arabic home page. */
export const fileOf = (slug: string, lang: Lang) => (lang === "ar" ? (slug === "index" ? "" : `${slug}.html`) : slug === "index" ? "en.html" : `${slug}.en.html`);
const urlOf = (slug: string, lang: Lang) => BASE_URL + fileOf(slug, lang);
// Previews are cached by address, so a changed picture gets a new one.
const image = (lang: Lang) => {
  const file = lang === "ar" ? "og.png" : "og-en.png";
  return `${BASE_URL}assets/${file}?v=${createHash("sha256").update(readFileSync(join(here, "src/assets", file))).digest("hex").slice(0, 8)}`;
};

/** Everything a page says about itself in its head. `legal` is the one text of a page kept in English only. */
export function meta(slug: string, lang: Lang, { version = "", faq = [] as unknown[], legal = undefined as Text | undefined } = {}) {
  const { title, description } = legal ?? PAGES[slug]![lang], url = urlOf(slug, legal ? "ar" : lang), other: Lang = lang === "ar" ? "en" : "ar";
  const t = attr(title), d = attr(description);
  const lines = [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}">`,
    `<meta name="robots" content="index, follow, max-image-preview:large">`,
    `<link rel="canonical" href="${url}">`,
    ...(legal ? [] : [["ar", "ar"], ["en", "en"], ["x-default", "ar"]].map(([h, l]) => `<link rel="alternate" hreflang="${h}" href="${urlOf(slug, l as Lang)}">`)),
    `<meta property="og:site_name" content="${NAME[lang]}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:locale" content="${LOCALE[lang]}">`,
    ...(legal ? [] : [`<meta property="og:locale:alternate" content="${LOCALE[other]}">`]),
    `<meta property="og:image" content="${image(lang)}">`,
    `<meta property="og:image:type" content="image/png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${attr(ALT[lang])}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    `<meta name="twitter:image" content="${image(lang)}">`,
    `<meta name="twitter:image:alt" content="${attr(ALT[lang])}">`,
    `<link rel="icon" type="image/svg+xml" href="favicon.svg">`,
    `<link rel="icon" type="image/png" sizes="96x96" href="assets/icon-96.png">`,
    `<link rel="apple-touch-icon" href="assets/icon-180.png">`,
  ];
  if (slug === "index") lines.push(`<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": graph(lang, version, faq) }).replace(/</g, "\\u003c")}</script>`);
  if (!legal) {
    // A visitor's saved language can differ from the file's: say so in the title and the canonical address.
    const page = Object.fromEntries((["ar", "en"] as Lang[]).map((l) => [l, { title: PAGES[slug]![l].title, file: fileOf(slug, l) || "./", url: urlOf(slug, l) }]));
    lines.push(`<script>window.WIKAE_PAGE=${JSON.stringify(page).replace(/</g, "\\u003c")};(function(p){if(p&&document.documentElement.lang!=="${lang}"){document.title=p.title;document.querySelector('link[rel="canonical"]').href=p.url}})(WIKAE_PAGE[document.documentElement.lang])</script>`);
  }
  return lines.join("\n");
}

function graph(lang: Lang, version: string, faq: unknown[]) {
  const { description } = PAGES.index![lang], home = urlOf("index", lang), site = `${BASE_URL}#site`, app = `${BASE_URL}#app`;
  return [
    { "@type": "WebSite", "@id": site, name: NAME[lang], alternateName: ["وكاء", "وِكَاء", "Wikae"].filter((n) => n !== NAME[lang]), url: BASE_URL, inLanguage: ["ar", "en"] },
    {
      "@type": "SoftwareApplication", "@id": app, name: NAME[lang], alternateName: lang === "ar" ? "Wikae" : "وِكَاء", description, url: home, inLanguage: ["ar", "en"],
      applicationCategory: "EducationalApplication", operatingSystem: "Windows, macOS, Linux", softwareVersion: version, isAccessibleForFree: true,
      license: "https://www.gnu.org/licenses/agpl-3.0.html", sameAs: "https://github.com/Sidali-Djeghbal/wikae", downloadUrl: urlOf("download", lang), image: image(lang),
      screenshot: ["quran", "exam", "stats"].map((s) => `${BASE_URL}assets/shots/${s}-${lang}-light.webp`), offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    },
    {
      "@type": "VideoObject", name: lang === "ar" ? "وِكَاء في دقيقة ونصف" : "Wikae in a minute and a half",
      description: lang === "ar" ? "خطة الختمة، والمتشابهات، والتجويد بالسماع، وحفص وورش، وامتحان الجزء، ومواعيد المراجعة، والمتون." : "The khatma plan, look-alike verses, tajweed by ear, Hafs and Warsh, the juz exam, review timing and classical texts.",
      thumbnailUrl: `${BASE_URL}assets/film/wikae-film-${lang}.webp`, contentUrl: `${BASE_URL}assets/film/wikae-film-${lang}.mp4`, uploadDate: "2026-12-27T00:00:00Z", duration: "PT1M34S", inLanguage: lang, about: { "@id": app },
    },
    { "@type": "FAQPage", inLanguage: lang, mainEntity: faq },
  ];
}

const LINKS = Object.keys(PAGES).map((slug) => [fileOf(slug, "ar") || "./", fileOf(slug, "en")] as const);
/** The English file of a built Arabic page: its own head, language, and links to the English pages. */
export function english(html: string, slug: string, ar: Parameters<typeof meta>[2] = {}, en = ar) {
  const swap = (from: string, to: string) => { if (!html.includes(from)) throw new Error(`${slug}: no ${from.slice(0, 60)} to translate`); html = html.replace(from, () => to); };
  swap(meta(slug, "ar", ar), meta(slug, "en", en));
  swap('<html lang="ar" dir="rtl">', '<html lang="en" dir="ltr">');
  swap("(localStorage.getItem('wikae-lang') || 'ar')", "'en'");
  for (const [from, to] of LINKS) html = html.replaceAll(`href="${from}"`, `href="${to}"`).replaceAll(`href="${from}#`, `href="${to}#`);
  return html.replace(/href="(terms|privacy)\.html"/g, 'href="$1.html?lang=en"');
}

export function sitemap(legal: string[]) {
  const alternates = (slug: string) => [["ar", "ar"], ["en", "en"], ["x-default", "ar"]].map(([h, l]) => `\n    <xhtml:link rel="alternate" hreflang="${h}" href="${urlOf(slug, l as Lang)}"/>`).join("");
  const urls = [...Object.keys(PAGES).flatMap((s) => (["ar", "en"] as Lang[]).map((l) => `  <url>\n    <loc>${urlOf(s, l)}</loc>${alternates(s)}\n  </url>`)), ...legal.map((s) => `  <url>\n    <loc>${urlOf(s, "ar")}</loc>\n  </url>`)];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}
