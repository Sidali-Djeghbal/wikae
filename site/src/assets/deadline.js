// The deadline chart: ts-fsrs with Wikae's rule for cards that would come due after the date
// (src/core/scheduler.ts capToDeadline).
import { getCurrentLang } from "./i18n.js";
const DAY = 864e5, HOUR = 36e5, T0 = Date.UTC(2026, 10, 2, 17);
const $ = (s, el) => el.querySelector(s);

export async function initDeadline(root) {
  const { fsrs, generatorParameters, createEmptyCard, Rating } = await import("../vendor/ts-fsrs.js");
  const f = fsrs(generatorParameters({ enable_fuzz: false, learning_steps: ["1m", "10m"], relearning_steps: ["10m"], request_retention: 0.9 }));
  const cap = (due, now, deadline) => {
    const latest = new Date(deadline - 12 * HOUR);
    if (due <= latest) return due;
    const half = new Date(now.getTime() + (deadline - now.getTime()) / 2);
    return latest > now ? (half < latest ? half : latest) : half;
  };
  // One card, one session a day at 5 pm, always answered Good; the date is 9 am on day D.
  function study(D, dated) {
    const end = T0 + D * DAY - 8 * HOUR, reviews = [];
    let now = new Date(T0), card = createEmptyCard(now);
    for (let g = 0; g < 80; g++) {
      card = f.next(card, now, Rating.Good).card;
      reviews.push({ t: now.getTime(), card: { ...card } });
      if (dated) card.due = cap(card.due, now, end);
      let next = card.due.getTime();
      if (next - now.getTime() >= HOUR) next = T0 + Math.ceil((next - T0) / DAY - 1e-9) * DAY;
      if (next >= end) break;
      now = new Date(next);
    }
    return { reviews, end, recall: Number(f.get_retrievability(card, new Date(end), false)) };
  }
  const slider = $("input", root), chart = $("[data-chart]", root);
  const R = (run, t) => Number(f.get_retrievability(run.reviews.findLast((r) => r.t <= t).card, new Date(t), false));
  function draw() {
    const D = Number(slider.value), ar = getCurrentLang() === "ar", off = study(D, false), on = study(D, true);
    slider.style.setProperty("--p", `${((D - slider.min) / (slider.max - slider.min)) * 100}%`);
    slider.setAttribute("aria-valuetext", ar ? `${D} ${D <= 10 ? "أيام" : "يوماً"}` : `${D} days`);
    $("[data-days]", root).textContent = $("[data-days-en]", root).textContent = D;
    $("[data-unit]", root).textContent = D <= 10 ? "أيام" : "يوماً";
    const pct = (r) => `${Math.floor(Math.min(r, 0.999) * 1000) / 10}%`;
    $("[data-on]", root).textContent = pct(on.recall);
    $("[data-off]", root).textContent = pct(off.recall);
    const W = Math.max(280, Math.round(chart.clientWidth)), H = W < 560 ? 250 : 340, L = 44, Rt = 12, T = 16, B = 34;
    const line = (run) => Array.from({ length: 361 }, (_, i) => { const t = T0 + ((run.end - T0) * i) / 360; return [t, R(run, t)]; });
    const a = line(on), b = line(off), lo = Math.min(...a.map((p) => p[1]), ...b.map((p) => p[1]));
    const step = lo > 0.85 ? 0.05 : 0.1, min = Math.floor((lo - 0.01) / step) * step;
    const x = (t) => L + ((t - T0) / (D * DAY)) * (W - L - Rt), y = (r) => T + ((1 - r) / (1 - min)) * (H - T - B);
    const d = (pts) => pts.map(([t, r], i) => `${i ? "L" : "M"}${x(t).toFixed(1)},${y(r).toFixed(1)}`).join("");
    let g = "";
    for (let r = min; r < 1.001; r += step) g += `<line class="grid" x1="${L}" x2="${W - Rt}" y1="${y(r)}" y2="${y(r)}"/><text x="${L - 8}" y="${y(r) + 4}" text-anchor="end">${Math.round(r * 100)}%</text>`;
    const every = (D <= 14 ? 2 : D <= 30 ? 5 : 10) * (W < 560 && D > 7 ? 2 : 1), ex = x(on.end);
    for (let k = every; k < D; k += every) if (ex - x(T0 + k * DAY) > (W < 560 ? 78 : 60)) g += `<text x="${x(T0 + k * DAY)}" y="${H - 8}" text-anchor="middle">${ar ? "يوم" : "day"} ${k}</text>`;
    g += `<line class="end" x1="${ex}" x2="${ex}" y1="${T}" y2="${H - B}"/><text class="strong" x="${W - Rt}" y="${H - 8}" text-anchor="end">${ar ? "الموعد" : "the date"}</text>`;
    const dots = new Map(on.reviews.map((r) => [Math.round((r.t - T0) / DAY), r]));
    g += `<path class="off" d="${d(b)}"/><path class="on" d="${d(a)}"/>` + [...dots.values()].map((r) => `<circle cx="${x(r.t).toFixed(1)}" cy="${y(0.999).toFixed(1)}" r="4.5"/>`).join("");
    chart.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" direction="ltr" role="img" aria-label="${ar ? "قوة التذكر حتى الموعد، مع ضبط الموعد وبدونه" : "Recall up to the date, with and without a deadline"}">${g}</svg>`;
  }
  let frame = 0;
  const redraw = () => { frame ||= requestAnimationFrame(() => { frame = 0; draw(); }); };
  slider.addEventListener("input", redraw);
  addEventListener("wikae-lang-change", redraw);
  new ResizeObserver(redraw).observe(chart);
}
