// Whole ayahs (site/tools/listen.mjs), each heard in Hafs or Warsh before naming the rule in one
// place. Audio loads only when it is played.
import { LISTEN } from "../home-data.js";
import { getCurrentLang } from "./i18n.js";

const RULE = {
  "إظهار حلقي": "Izhar", "إظهار شفوي": "Izhar shafawi", "إدغام بغنة": "Idgham with ghunnah", "إدغام بغير غنة": "Idgham without ghunnah", "إدغام شفوي": "Idgham shafawi",
  "إقلاب": "Iqlab", "إخفاء حقيقي": "Ikhfa", "إخفاء شفوي": "Ikhfa shafawi", "غنة مشددة": "Ghunnah on a doubled letter", "قلقلة كبرى": "Major qalqalah", "قلقلة صغرى": "Minor qalqalah",
  "مد واجب متصل": "Madd wajib muttasil", "مد جائز منفصل": "Madd ja’iz munfasil", "مد لازم كلمي": "Madd lazim kalimi", "مد عارض للسكون": "Madd ‘arid lis-sukun",
};
export function initListen(root) {
  const $ = (s) => root.querySelector(s), ar = () => getCurrentLang() === "ar", t = (a, b) => (ar() ? a : b);
  const wave = $("[data-wave]"), play = $("[data-play]"), choices = $("[data-choices]"), audio = new Audio();
  audio.preload = "none";
  let stopAt = Infinity, k = 0, side = "hafs", picked = null, order = [], frame = 0;
  const item = () => LISTEN[k], clip = () => item()[side];
  const bars = () => [...wave.children];
  const progress = (p) => bars().forEach((b, i, all) => b.style.setProperty("--f", String(Math.max(0, Math.min(1, p * all.length - i)))));
  const state = () => { const on = !audio.paused; play.dataset.state = on ? "playing" : "paused"; play.setAttribute("aria-label", on ? t("إيقاف", "Pause") : t("تشغيل", "Play")); };
  const follow = () => { frame = 0; const [from, to] = clip().word, now = audio.currentTime; $("[data-text] mark")?.classList.toggle("sounding", !audio.paused && now >= from && now < to); if (now >= stopAt) { stopAt = Infinity; audio.pause(); } progress(audio.currentTime / (audio.duration || clip().seconds)); if (!audio.paused) frame = requestAnimationFrame(follow); };

  function load() {
    stopAt = Infinity; audio.pause(); audio.removeAttribute("src"); audio.dataset.src = `assets/audio/${clip().src}`;
    const { peaks } = clip();
    if (wave.children.length !== peaks.length) wave.innerHTML = peaks.map((_, i) => `<i style="--i:${i}"></i>`).join("");
    bars().forEach((b, i) => b.style.setProperty("--h", String(Math.max(7, peaks[i]))));
    progress(0); state(); words();
  }
  function words() {
    const it = item(), all = it.text.split(" "), [from, to] = it.at;
    $("[data-count]").textContent = t(`${k + 1} من ${LISTEN.length}`, `${k + 1} of ${LISTEN.length}`);
    $("[data-ref]").textContent = t(it.ref, it.refEn);
    $("[data-text]").replaceChildren(...[all.slice(0, from), all.slice(from, to), all.slice(to)].flatMap((w, i) => (w.length ? [i === 1 ? Object.assign(document.createElement("mark"), { textContent: w.join(" ") }) : w.join(" "), " "] : [])));
    $("[data-reciter]").textContent = t(clip().reciter, clip().reciterEn);
    choices.replaceChildren(...order.map((c) => {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = t(c, RULE[c]); b.disabled = picked != null;
      if (picked != null) b.className = c === it.rule ? "right" : c === picked ? "wrong" : "";
      b.addEventListener("click", () => { picked = c; words(); });
      return b;
    }));
    $("[data-why]").textContent = picked == null ? t("أي حكم تسمع في الموضع المخطوط تحته؟", "Which rule do you hear in the underlined word?") : `${picked === it.rule ? t("أصبت. ", "Correct. ") : t(`الصواب: ${it.rule}. `, `It’s ${RULE[it.rule]}. `)}${t(it.why, it.whyEn)}`;
    state();
  }
  function open(n) {
    k = (n + LISTEN.length) % LISTEN.length; picked = null;
    order = [...item().choices].sort(() => Math.random() - 0.5);
    load();
  }
  const start = () => { dispatchEvent(new CustomEvent("wikae-sound", { detail: audio })); if (!audio.getAttribute("src")) audio.src = audio.dataset.src; audio.play().catch(state); };
  play.addEventListener("click", () => { stopAt = Infinity; audio.paused ? start() : audio.pause(); });
  $("[data-word]").addEventListener("click", () => {
    const go = () => { [audio.currentTime, stopAt] = clip().word; start(); };
    if (!audio.getAttribute("src")) audio.src = audio.dataset.src;
    audio.readyState ? go() : (audio.addEventListener("loadedmetadata", go, { once: true }), audio.load());
  });
  addEventListener("wikae-sound", (e) => { if (e.detail !== audio) audio.pause(); });
  for (const e of ["play", "pause"]) audio.addEventListener(e, () => { state(); if (!frame) follow(); });
  audio.addEventListener("ended", () => { progress(1); state(); });
  wave.addEventListener("click", (e) => {
    const r = wave.getBoundingClientRect(), p = Math.max(0, Math.min(1, ar() ? (r.right - e.clientX) / r.width : (e.clientX - r.left) / r.width));
    stopAt = Infinity;
    const go = () => { audio.currentTime = p * audio.duration; };
    start(); audio.readyState ? go() : audio.addEventListener("loadedmetadata", go, { once: true });
  });
  root.addEventListener("change", (e) => { if (e.target.name === "riw") { const was = !audio.paused; side = e.target.value; load(); if (was) start(); } });
  $("[data-next]").addEventListener("click", () => open(k + 1));
  $("[data-prev]").addEventListener("click", () => open(k - 1));
  // Leaving the section stops the recitation.
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) audio.pause(); }).observe(root);
  addEventListener("wikae-lang-change", words);
  open(0);
}
