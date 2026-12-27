// The pinned look inside the app: scrolling walks one window through its screens, easing in on the
// part each caption is about.
import { getCurrentLang } from "./i18n.js";
// Where to look on each screen, as fractions from the reading side, and how close to go.
const FOCUS = { quran: [0.98, 0.95, 1.24], exam: [0.98, 0.3, 1.24], stats: [0.98, 0.2, 1.24], market: [0.98, 0.4, 1.24] };
const smooth = (p) => { p = Math.max(0, Math.min(1, p)); return p * p * (3 - 2 * p); };

export function initTour(root, reduced) {
  const win = root.querySelector(".tour-win"), shots = [...root.querySelectorAll("[data-shot]")], steps = [...root.querySelectorAll("[data-step]")], N = steps.length;
  let now = -1, frame = 0, shown = -1;
  const target = () => { const r = root.getBoundingClientRect(); return Math.max(-0.25, Math.min(1, -r.top / (r.height - innerHeight))) * N; };
  function paint(at) {
    const f = Math.max(0, Math.min(N - 1e-4, at)), k = Math.floor(f), rtl = getCurrentLang() === "ar", slim = innerWidth <= 900;
    win.style.setProperty("--in", String(reduced ? 1 : smooth(1 + at / (N * 0.25))));
    shots.forEach((s, i) => {
      const u = f - i, [x, y, z] = FOCUS[s.dataset.shot];
      // each screen covers the one before it, so nothing shows through
      s.style.setProperty("--o", String(i === 0 ? 1 : smooth((u + 0.14) / 0.24)));
      s.style.visibility = u > -0.2 && u < 1.2 ? "visible" : "hidden";
      s.style.setProperty("--x", `${(rtl ? 1 - x : x) * 100}%`); s.style.setProperty("--y", `${y * 100}%`);
      s.style.setProperty("--z", String(reduced || slim ? 1 : 1 + (z - 1) * smooth((u - 0.12) / 0.5)));
    });
    steps.forEach((b, i) => b.style.setProperty("--p", String(Math.max(0, Math.min(1, f - i)))));
    if (k !== shown) { shown = k; steps.forEach((b, i) => (i === k ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"))); }
  }
  // The picture trails the scroll a little, which takes the notches out of a mouse wheel.
  function tick() {
    const to = target();
    now = reduced || Math.abs(to - now) < 0.002 ? to : now + (to - now) * 0.16;
    paint(now);
    frame = now === to ? 0 : requestAnimationFrame(tick);
  }
  const wake = () => { frame ||= requestAnimationFrame(tick); };
  addEventListener("scroll", wake, { passive: true }); addEventListener("resize", wake); addEventListener("wikae-lang-change", () => paint(now));
  steps.forEach((b, i) => b.addEventListener("click", () => {
    const r = root.getBoundingClientRect();
    scrollTo({ top: scrollY + r.top + ((i + 0.55) / N) * (r.height - innerHeight), behavior: reduced ? "auto" : "smooth" });
  }));
  now = target(); paint(now);
}
