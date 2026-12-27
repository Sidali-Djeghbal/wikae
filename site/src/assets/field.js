// The hero's 604 lines, one for each page of the mushaf. A page sinks as time passes since its last
// review and every review slows the next fall, the way the scheduler treats a card.
import { getCurrentLang } from "./i18n.js";

export function initField(box, juzPages) {
  const canvas = box.querySelector("canvas"), g = canvas.getContext("2d"), label = box.querySelector("[data-field-at]");
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAGES = 604, strength = new Float32Array(PAGES), firm = new Float32Array(PAGES), rough = new Float32Array(PAGES);
  let seed = 11;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  for (let i = 0; i < PAGES; i++) { strength[i] = 0.12 + 0.6 * Math.abs(Math.sin(i * 0.021 + 1)) * (0.6 + 0.4 * rand()); firm[i] = 0.5 + rand(); rough[i] = 0.82 + 0.18 * rand(); }
  const juz = new Uint8Array(PAGES);
  juzPages.forEach(([from, to], j) => { for (let p = from; p <= to; p++) juz[p - 1] = j; });

  let W = 0, H = 0, ratio = 1, step = 1, ink = "#fff", rtl = true, reader = 0, at = null, last = 0, seen = false, frame = 0;
  // A narrow screen draws every third page, so each line stays thick enough to see.
  const measure = () => {
    ratio = Math.min(2, devicePixelRatio || 1); W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    step = W < 700 ? 4 : W < 1100 ? 2 : 1; rtl = document.documentElement.dir === "rtl"; ink = getComputedStyle(box).color;
  };
  const xOf = (i) => { const u = (i + 0.5 + juz[i] * 1.6) / (PAGES + 29 * 1.6); return (rtl ? 1 - u : u) * W; };
  const pageAt = (px) => { const u = (rtl ? 1 - px / W : px / W); let lo = 0, hi = PAGES - 1; while (lo < hi) { const m = (lo + hi) >> 1; (m + 0.5 + juz[m] * 1.6) / (PAGES + 29 * 1.6) < u ? (lo = m + 1) : (hi = m); } return lo; };
  function review(i, reach, dt) {
    for (let k = Math.max(0, Math.floor(i - reach)); k <= Math.min(PAGES - 1, i + reach); k++) {
      const pull = (1 - Math.abs(k - i) / (reach + 1)) * dt;
      strength[k] += (1 - strength[k]) * Math.min(1, pull * 9); firm[k] = Math.min(9, firm[k] + pull * 2.5);
    }
  }
  const say = (i) => { label.textContent = getCurrentLang() === "ar" ? `صفحة ${i + 1} · الجزء ${juz[i] + 1}` : `Page ${i + 1} · Juz ${juz[i] + 1}`; };
  function draw() {
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, W, H); g.fillStyle = ink;
    const pitch = (W / (PAGES + 46)) * step, w = Math.max(1, pitch * 0.56);
    for (let i = 0; i < PAGES; i += step) {
      const s = strength[i], h = Math.max(3, s * rough[i] * (H - 6));
      g.globalAlpha = 0.16 + 0.84 * s * s; g.fillRect(xOf(i) - w / 2, H - h, w, h);
    }
    g.globalAlpha = 1;
  }
  function tick(now) {
    frame = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    for (let i = 0; i < PAGES; i++) strength[i] += (0.1 - strength[i]) * dt * 0.34 / firm[i];
    if (at == null) { reader = (reader + dt * 46) % PAGES; review(reader, 5, dt * 1.7); say(Math.floor(reader)); }
    else { review(at, W < 700 ? 34 : 20, dt); say(at); }
    draw();
    if (seen) frame = requestAnimationFrame(tick);
  }
  const wake = () => { if (still) { measure(); draw(); } else if (seen && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); } };
  canvas.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); at = pageAt(e.clientX - r.left); if (still) { review(at, 20, 0.1); say(at); draw(); } });
  for (const t of ["pointerleave", "pointercancel", "pointerup"]) canvas.addEventListener(t, (e) => { if (t !== "pointerup" || e.pointerType !== "mouse") { if (at != null) reader = at; at = null; } });
  new ResizeObserver(() => { measure(); draw(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; wake(); }).observe(canvas);
  for (const t of ["wikae-theme-change", "wikae-lang-change"]) addEventListener(t, () => { measure(); draw(); });
  measure(); say(0); draw();
}
