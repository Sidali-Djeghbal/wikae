// The shelf of Market packs. Lines come from the packs themselves (site/tools/packs.mjs); the second
// half of each is covered until the reader recalls it.
import { PACKS } from "../home-data.js";
import { getCurrentLang } from "./i18n.js";

export function initShelf(root) {
  const t = (ar, en) => (getCurrentLang() === "ar" ? ar : en), spines = [...root.querySelectorAll("[data-pack]")];
  for (const spread of root.querySelectorAll("[data-spread]")) {
    const id = spread.dataset.spread, verse = id === "quran-mutashabihat-baqarah" || id === "quran-tajweed-audio", list = spread.querySelector("[data-lines]"), all = spread.querySelector("[data-show]");
    list.replaceChildren(...PACKS[id].map(([cue, answer, ref]) => {
      const li = document.createElement("li"), q = document.createElement("span"), a = document.createElement("button");
      q.className = verse ? "q" : ""; q.textContent = cue;
      if (ref) q.prepend(Object.assign(document.createElement("small"), { textContent: ref }));
      a.type = "button"; a.className = id === "quran-mutashabihat-baqarah" ? "q" : id === "quran-tajweed-audio" ? "rule" : ""; a.textContent = answer;
      a.addEventListener("click", () => { a.classList.toggle("open"); label(); });
      li.append(q, a);
      return li;
    }));
    const answers = [...list.querySelectorAll("button")], every = () => answers.every((a) => a.classList.contains("open"));
    const label = () => {
      for (const a of answers) a.classList.contains("open") ? a.removeAttribute("aria-label") : a.setAttribute("aria-label", t("أظهر التتمة", "Show the rest"));
      all.querySelector("[data-lang=ar]").textContent = every() ? "أخفِ التتمة" : "أظهر الكل"; all.querySelector("[data-lang=en]").textContent = every() ? "Cover them" : "Show all";
    };
    all.addEventListener("click", () => { const open = !every(); answers.forEach((a, i) => setTimeout(() => { a.classList.toggle("open", open); label(); }, i * 90)); });
    addEventListener("wikae-lang-change", label); label();
  }
  const open = (id) => {
    for (const s of spines) { const on = s.dataset.pack === id; s.setAttribute("aria-selected", String(on)); s.tabIndex = on ? 0 : -1; }
    for (const s of root.querySelectorAll("[data-spread]")) { s.hidden = s.dataset.spread !== id; s.classList.toggle("turn", !s.hidden); }
  };
  spines.forEach((s, i) => {
    s.tabIndex = i ? -1 : 0;
    s.addEventListener("click", () => open(s.dataset.pack));
    s.addEventListener("keydown", (e) => {
      const step = { ArrowLeft: t(1, -1), ArrowRight: t(-1, 1) }[e.key];
      if (step) { const next = spines[(i + step + spines.length) % spines.length]; e.preventDefault(); next.focus(); open(next.dataset.pack); }
    });
  });
  // The first line answers itself, to show what the covered halves are for.
  const first = root.querySelector("[data-lines] button");
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => first.classList.contains("open") || first.click(), 900); } }, { threshold: 0.6 }).observe(root.querySelector("[data-book]"));
}
