// The landing page. Every demo runs Wikae's own code: card types, planner arithmetic, scheduler.
import { PLAN, READINGS, RIWAYAT } from "../home-data.js";
import { initField } from "./field.js";
import { initHeader } from "./header.js";
import { getCurrentLang } from "./i18n.js";
import { examVerdict, pagesAr, planProgress, portion, portionAr, portionEn } from "./plan.js";
import { detectOs, latestRelease } from "./release.js";
import { initTour } from "./tour.js";

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const t = (ar, en) => (getCurrentLang() === "ar" ? ar : en);
const onLang = (fn) => { addEventListener("wikae-lang-change", fn); fn(); };
/** Arabic counts days four ways; `after` is the form after a noun or preposition (ورد يومين). */
const daysAr = (n, after) => (n === 1 ? "يوم واحد" : n === 2 ? (after ? "يومين" : "يومان") : n <= 10 ? `${n} أيام` : `${n} يوماً`);
const daysEn = (n) => `${n} ${n === 1 ? "day" : "days"}`;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const near = (el, fn, margin = "500px") => { const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && (io.disconnect(), fn()), { rootMargin: margin }); io.observe(el); };
const fill = (el) => el.style.setProperty("--p", `${((el.value - el.min) / (el.max - el.min || 1)) * 100}%`);
document.documentElement.classList.add("js");
initHeader();

initField($("[data-field]"), PLAN.pages);

// ---- the film: plays by itself, with its sound, when scrolled to, and stops whenever it is out of sight
{
  const box = $("[data-film]"), v = $("video", box), btn = $("[data-film-toggle]", box), parts = $$("[data-at]", box), sound = $("[data-film-sound]", box), END = 89.6;
  const tall = matchMedia("(max-width: 640px)"), starts = parts.map((p) => Number(p.dataset.at));
  let wanted = !reduced, inView = false, on = false, held = false, yielded = false;
  const source = () => {
    const name = `assets/film/wikae-film-${getCurrentLang()}${tall.matches ? "-tall" : ""}`;
    if (v.poster.endsWith(`${name}.webp`) && (!on || v.src.endsWith(`${name}.mp4`))) return;
    const at = v.currentTime || 0;
    v.poster = `${name}.webp`;
    if (on) { v.src = `${name}.mp4`; v.addEventListener("loadedmetadata", () => { v.currentTime = at; }, { once: true }); }
  };
  const label = () => {
    btn.dataset.state = wanted ? "playing" : "paused";
    btn.setAttribute("aria-label", wanted ? t("إيقاف العرض", "Pause the film") : t("تشغيل العرض", "Play the film"));
    sound.setAttribute("aria-pressed", String(!v.muted));
  };
  const sync = () => {
    source();
    if (wanted && inView && !yielded && !document.hidden) {
      on = true; source();
      v.play().then(() => { if (!v.muted) dispatchEvent(new CustomEvent("wikae-sound", { detail: v })); }, (e) => {
        // Browsers refuse sound until the visitor has clicked or pressed a key somewhere on the page:
        // the film plays all the same, and its sound comes in with the first such gesture.
        if (e.name === "NotAllowedError" && !v.muted) { held = v.muted = true; sync(); }
      });
    } else v.pause();
    label();
  };
  tall.addEventListener("change", sync);
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (!inView) yielded = false; sync(); }, { threshold: 0.4 }).observe($(".film-screen", box));
  document.addEventListener("visibilitychange", sync);
  sound.addEventListener("click", () => { held = false; v.muted = !v.muted; sync(); });
  for (const type of ["click", "keydown", "pointerup", "touchend"]) addEventListener(type, (e) => {
    if (!held || navigator.userActivation?.hasBeenActive === false || sound.contains(e.target)) return;
    held = v.muted = false; sync();
  }, { passive: true });
  // Another recitation on the page takes over, until the film is next scrolled to.
  addEventListener("wikae-sound", (e) => { if (e.detail !== v && !v.paused) { yielded = true; sync(); } });
  btn.addEventListener("click", () => { wanted = yielded || !wanted; yielded = false; sync(); });
  onLang(sync);
  let shown = -1;
  const mark = () => {
    const now = v.currentTime || 0;
    parts.forEach((p, i) => {
      const k = (now - starts[i]) / ((starts[i + 1] ?? END) - starts[i]), here = k >= 0 && k < 1;
      p.toggleAttribute("aria-current", here); p.style.setProperty("--p", String(Math.max(0, Math.min(1, k))));
      // on a phone the strip follows the film, without moving the page
      if (here && shown !== i) { shown = i; const li = p.parentElement, strip = li.parentElement; if (strip.scrollWidth > strip.clientWidth) strip.scrollBy({ left: li.getBoundingClientRect()[t("right", "left")] - strip.getBoundingClientRect()[t("right", "left")] - t(-18, 18), behavior: "smooth" }); }
    });
    if (!v.paused) requestAnimationFrame(mark);
  };
  v.addEventListener("play", mark); v.addEventListener("seeked", mark); mark();
  parts.forEach((p, i) => p.addEventListener("click", () => {
    const go = () => { v.currentTime = starts[i] + 0.1; };
    on = true; wanted = true; yielded = false; sync();
    v.readyState ? go() : v.addEventListener("loadedmetadata", go, { once: true });
  }));
}

// ---- the hadith lights up at reading pace as it passes
{
  const box = $("[data-lit]"), sets = $$("blockquote p", box).map((p) => $$("i", p));
  const light = () => {
    const r = $("blockquote", box).getBoundingClientRect(), p = reduced ? 1 : (innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.3);
    for (const words of sets) words.forEach((w, i) => w.classList.toggle("lit", p * words.length > i));
  };
  addEventListener("scroll", light, { passive: true }); addEventListener("resize", light); onLang(light);
}

// ---- sections settle in as they arrive
{
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }, { rootMargin: "0px 0px -12% 0px" });
  for (const el of $$(".sec-head > p, .plan > *, .cards, .player, .pair > *, .deadline, .facts > div, .faq details, .shelf, .book, .get .shell > .acts")) {
    const i = [...el.parentElement.children].indexOf(el);
    el.classList.add("rise"); el.style.setProperty("--d", `${Math.min(i, 5) * 0.08}s`); io.observe(el);
  }
}

// ---- headings arrive word by word
if (!reduced) {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }, { rootMargin: "0px 0px -10% 0px" });
  for (const h of $$(".sec-head h2, .faq-in h2, .get h2")) {
    for (const side of $$("[data-lang]", h)) side.replaceChildren(...side.textContent.split(" ").flatMap((w, i) => { const s = document.createElement("span"); s.className = "word"; s.style.setProperty("--i", i); s.append(Object.assign(document.createElement("span"), { textContent: w })); return [s, " "]; }));
    h.classList.add("words"); io.observe(h);
  }
}
initTour($("[data-tour]"), reduced);
near($("[data-library]"), () => import("./shelf.js").then((m) => m.initShelf($("[data-library]"))));

// ---- the khatma planner
{
  const box = $("[data-plan]"), days = $("[data-plan-days]", box), missed = $("[data-plan-missed]", box), map = $("[data-map]", box), leaves = $("[data-leaves]", box);
  map.innerHTML = PLAN.pages.map((_, i) => `<li><i></i><span>${i + 1}</span></li>`).join("");
  const cells = $$("li", map);
  let goal = PLAN.presets[0];
  const STATUS = { on_track: ["في الموعد", "On time"], behind: ["متأخر", "Behind"], ahead: ["متقدم", "Ahead"], completed: ["تمّت", "Completed"] };
  // today's portion as mushaf pages of fifteen lines; lines added by missed days stand out
  const drawLeaves = (own, all) => {
    const need = Math.ceil(all / 15);
    while (leaves.children.length < need) { const p = document.createElement("div"); p.className = "leaf-page"; p.innerHTML = "<i></i>".repeat(15); leaves.append(p); }
    while (leaves.children.length > need) leaves.lastChild.remove();
    leaves.classList.toggle("few", need <= 4);
    $$("i", leaves).forEach((l, i) => { l.className = i >= all ? "" : i >= own ? "more" : "own"; l.style.setProperty("--i", i % 15); });
  };
  function paint() {
    const D = Number(days.value), day = Math.max(1, Math.round(D / 2));
    missed.max = String(Math.max(1, Math.min(day - 1, Math.round(D * 0.35))));
    const M = Number(missed.value), total = (goal.toJuz - goal.fromJuz + 1) * 8;
    const range = { fromJuz: goal.fromJuz, toJuz: goal.toJuz, days: D };
    const start = planProgress({ ...range, day: 1, completedRub: 0 }, PLAN.pages);
    const completedRub = (total / D) * (day - 1 - M);
    const now = planProgress({ ...range, day, completedRub }, PLAN.pages);
    fill(days); fill(missed);
    $("[data-out-days]", box).textContent = t(daysAr(D), daysEn(D));
    $("[data-out-missed]", box).textContent = M ? t(daysAr(M), daysEn(M)) : t("لا يوجد", "none");
    const own = portion(start.dailyRub, start.totalRub, start.totalPages), today = portion(now.dailyRub, now.totalRub, now.totalPages);
    $("[data-pages]", box).textContent = t(portionAr(own, true), portionEn(own));
    drawLeaves(own.all, today.all);
    $("[data-rub]", box).textContent = t(`${pagesAr(start.totalPages)} موزّعة على ${daysAr(D, true)}، والصفحة خمسة عشر سطراً`, `${start.totalPages} pages over ${daysEn(D)}, at fifteen lines to a page`);
    const st = $("[data-status]", box);
    st.textContent = t(...STATUS[now.status]); st.dataset.status = now.status;
    $("[data-now]", box).textContent = M
      ? t(`بلغتَ نصف المدة وفاتك ورد ${daysAr(M, true)}، فصار وردك ${portionAr(today)} كل يوم لتتم في موعدك.`, `Halfway through, with ${daysEn(M)} missed, your portion becomes ${portionEn(today)} a day to still finish on time.`)
      : t(`بلغتَ نصف المدة ولم يفتك ورد، فوردك على حاله: ${portionAr(today, true)} كل يوم.`, `Halfway through, your portion holds at ${portionEn(today)} a day.`);
    cells.forEach((c, i) => {
      const inPlan = i + 1 >= goal.fromJuz && i + 1 <= goal.toJuz;
      c.classList.toggle("in", inPlan);
      c.style.setProperty("--f", inPlan ? String(Math.max(0, Math.min(1, (completedRub - (i + 1 - goal.fromJuz) * 8) / 8))) : "0");
    });
    map.setAttribute("aria-label", t(`خريطة الأجزاء: أُنجز ${now.percent}٪ من الخطة`, `Juz map: ${now.percent}% of the plan done`));
  }
  $$("input[name=goal]", box).forEach((r) => r.addEventListener("change", () => {
    goal = PLAN.presets.find((p) => p.id === r.value);
    days.min = String(Math.max(7, Math.round(goal.durationDays / 2))); days.max = String(goal.durationDays * 2); days.value = String(goal.durationDays);
    missed.value = "0"; paint();
  }));
  days.min = "7"; days.max = "28"; days.value = "14";
  days.addEventListener("input", paint); missed.addEventListener("input", paint);
  onLang(paint);
}

// ---- Quran cards, loaded when they come near
near($("[data-cards]"), () => import("./cards.js").then((m) => m.initCards($("[data-cards]"))));

// ---- the juz exam's own rule
{
  const box = $("[data-exam]"), inputs = $$("input", box);
  const paint = () => {
    const v = inputs.map((i) => Number(i.value)), r = examVerdict(v);
    inputs.forEach((el, i) => { fill(el); el.dataset.low = String(v[i] < 60); $("output", el.closest("label")).textContent = `${v[i]}%`; });
    $("[data-overall]", box).textContent = `${r.overall}%`;
    $(".dial", box).style.setProperty("--v", String(r.overall));
    const out = $("[data-exam-verdict]", box); $(".dial", box).dataset.pass = String(r.passed);
    out.dataset.pass = String(r.passed);
    out.textContent = r.mastered ? t("متقن. انتقل إلى الجزء التالي", "Mastered. Move on to the next juz") : r.passed ? t("ناجح. راجع أضعف المحاور", "Passed. Go over the weakest pillar") : t("لم تجتزه بعد. ثبّت المحور الأضعف وأعد الامتحان", "Not yet. Firm up the weakest pillar and retake it");
  };
  inputs.forEach((i) => i.addEventListener("input", paint));
  onLang(paint);
}

// ---- one ayah in Hafs and in Warsh, recited
{
  const box = $("[data-riwayat]"), hear = $("[data-hear]", box), audio = new Audio();
  audio.preload = "none";
  const NOTES = ["Short badal and fath, without naql", "Naql with taqlil; the badal may be short, medium or long"];
  const which = () => Number($("input:checked", box).value), clip = () => [READINGS.hafs, READINGS.azraq][which()];
  const paint = () => {
    const r = RIWAYAT[which()], c = clip();
    $("[data-reading]", box).textContent = r.reading;
    $("[data-note]", box).textContent = t(r.note, NOTES[which()]);
    $("[data-hear-by]", box).textContent = t(c.reciter, c.reciterEn);
  };
  const state = () => {
    hear.dataset.state = audio.paused ? "paused" : "playing";
    $("[data-lang=ar]", hear).textContent = audio.paused ? "استمع إلى الآية كاملة" : "أوقف التلاوة";
    $("[data-lang=en]", hear).textContent = audio.paused ? "Hear the whole ayah" : "Stop";
  };
  hear.addEventListener("click", () => {
    if (!audio.paused) { audio.pause(); return; }
    audio.src = `assets/audio/${clip().src}`;
    dispatchEvent(new CustomEvent("wikae-sound", { detail: audio }));
    audio.play().catch(state);
  });
  for (const e of ["play", "pause", "ended"]) audio.addEventListener(e, state);
  addEventListener("wikae-sound", (e) => { if (e.detail !== audio) audio.pause(); });
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) audio.pause(); }).observe(box);
  box.addEventListener("change", () => { audio.pause(); paint(); $(".reading", box).animate?.([{ opacity: 0.2, translate: "0 0.5rem" }, { opacity: 1, translate: "0" }], { duration: reduced ? 0 : 420, easing: "cubic-bezier(.22,1,.36,1)" }); });
  onLang(paint);
}

near($("[data-listen]"), () => import("./listen.js").then((m) => m.initListen($("[data-listen]"))));
near($("[data-deadline]"), () => import("./deadline.js").then((m) => m.initDeadline($("[data-deadline]"))));

// ---- downloads: point straight at an installer once the latest release has one
latestRelease().then((r) => {
  const os = detectOs(), url = os && r?.[os]?.[0];
  if (!url) return;
  const name = { mac: ["ماك", "Mac"], windows: ["ويندوز", "Windows"], linux: ["لينكس", "Linux"] }[os];
  for (const a of $$("[data-get]")) {
    $("[data-lang=ar]", a).textContent = `نزّل وِكَاء لنظام ${name[0]}`;
    $("[data-lang=en]", a).textContent = `Download for ${name[1]}`;
    // Macs and Linux have more than one build, so the download page asks which.
    a.href = os === "windows" ? url : `${a.getAttribute("href")}#${os}`;
  }
  $("[data-get-note]").hidden = true;
});
