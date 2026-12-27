// Wikae's own Quran card types, playable in the page: the app's card frames, each type's own
// prepare and grade scripts, and the same helpers and seeding as the engine.
import math from "../runtime/mathexpr.js";
import { PRELUDE, CARDS } from "../home-data.js";
import { getThemeVars, getCurrentTheme } from "./theme.js";
import { getCurrentLang } from "./i18n.js";

const $ = (s, el = document) => el.querySelector(s);
const t = (ar, en) => (getCurrentLang() === "ar" ? ar : en);

function runScript(body, params, args, seed) {
  const bindings = params.map((p) => (p === "rng" ? `__makeRng(${seed >>> 0})` : `__args[${JSON.stringify(p)}]`)).join(", ");
  const src = `${PRELUDE}\nstd.math = __math;\nconst __fn = function (${params.join(", ")}) {\n${body}\n};\nreturn JSON.stringify(__fn(${bindings}) ?? null);`;
  return JSON.parse(new Function("__args", "__math", src)(args, math));
}
function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
const verdictOf = (s) => (s == null ? "ungraded" : s >= 0.999 ? "correct" : s <= 0.001 ? "incorrect" : "partial");
const theme = () => ({ scheme: getCurrentTheme(), vars: getThemeVars(), lang: "ar", dir: "rtl" });

export function initCards(root) {
  const tabs = [...root.querySelectorAll("[data-type]")], stage = $("[data-stage]", root), loader = $("[data-loader]", root);
  const check = $("[data-check]", root), again = $("[data-again]", root), verdict = $("[data-verdict]", root);
  const shown = new Map();
  let cur = null, result = null;
  const post = (msg) => cur?.frame.contentWindow?.postMessage({ etude: 1, ...msg }, "*");

  function paintVerdict() {
    verdict.className = `verdict ${result?.kind ?? ""}`;
    if (!result) { verdict.textContent = ""; return; }
    const pct = Math.round((result.score ?? 0) * 100);
    verdict.textContent = { correct: t("أحسنت، إجابة صحيحة", "Correct"), partial: t(`أصبت بعضها: ${pct}%`, `Partly right: ${pct}%`), incorrect: t("راجع هذا الموضع", "Review this one"), error: t("لم تعمل البطاقة. جرّب بطاقة أخرى.", "The card couldn’t run. Try again.") }[result.kind] ?? "";
  }

  function open(type, next = false) {
    const entry = CARDS.find((c) => c.type === type);
    let k = shown.get(type) ?? 0;
    if (next) k = (k + 1) % entry.items.length;
    shown.set(type, k);
    const item = entry.items[k], seed = (Math.random() * 2 ** 32) >>> 0;
    for (const b of tabs) { const on = b.dataset.type === type; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; }
    result = null; paintVerdict();
    check.hidden = false; check.disabled = true; again.hidden = true;
    const out = runScript(entry.prepare, ["fields", "face", "rng"], { fields: item.fields, face: "main" }, hashString(`${seed}:${item.id}:main`));
    const old = cur?.frame, frame = document.createElement("iframe");
    frame.title = entry.name;
    frame.setAttribute("sandbox", "allow-scripts allow-same-origin");
    frame.style.height = old?.style.height || "440px";
    frame.className = "is-loading";
    frame.src = `frames/gallery/${type}.html`;
    old?.remove();
    loader.hidden = false;
    cur = { entry, item, frame, view: out?.view ?? {}, key: out?.key ?? {}, phase: "loading", ready: true };
    stage.append(frame);
  }

  addEventListener("message", (e) => {
    const m = e.data;
    if (!cur || e.source !== cur.frame.contentWindow || m?.etude !== 1) return;
    if (m.type === "loaded") post({ type: "init", view: cur.view, mode: "answer", answer: null, result: null, theme: theme() });
    else if (m.type === "mounted") { cur.phase = "answer"; cur.frame.className = "is-in"; loader.hidden = true; check.disabled = !cur.ready; }
    else if (m.type === "size" && typeof m.height === "number") cur.frame.style.height = `${Math.max(140, Math.min(m.height + 4, 2400))}px`;
    else if (m.type === "ready-state") { cur.ready = !!m.ready; if (cur.phase === "answer") check.disabled = !cur.ready; }
    else if (m.type === "key" && m.key === "Mod+Enter") cur.phase === "answer" ? post({ type: "collect" }) : cur.phase === "result" && open(cur.entry.type, true);
    else if (m.type === "submit" && cur.phase === "answer") submit(m.answer);
    else if (m.type === "error") { result = { kind: "error" }; paintVerdict(); }
  });

  function submit(answer) {
    let grade;
    try {
      const o = runScript(cur.entry.grade, ["answer", "view", "key", "fields"], { answer, view: cur.view, key: cur.key, fields: cur.item.fields }) ?? {};
      const score = o.score == null ? null : Math.max(0, Math.min(1, Number(o.score)));
      grade = { score, verdict: verdictOf(score), feedback: o.feedback, details: o.details, grader: { kind: "script", ms: 1 } };
    } catch { result = { kind: "error" }; paintVerdict(); return; }
    cur.phase = "result";
    post({ type: "result", result: { grade, key: cur.key, answer } });
    result = { kind: grade.verdict, score: grade.score }; paintVerdict();
    check.hidden = true; again.hidden = false;
  }

  check.addEventListener("click", () => cur?.phase === "answer" && post({ type: "collect" }));
  again.addEventListener("click", () => { open(cur.entry.type, true); });
  for (const b of tabs) b.addEventListener("click", () => { if (b.getAttribute("aria-selected") !== "true" || !cur) open(b.dataset.type); b.scrollIntoView({ block: "nearest", inline: "center" }); });
  $("[role=tablist]", root).addEventListener("keydown", (e) => {
    const rtl = getCurrentLang() === "ar", i = tabs.indexOf(document.activeElement);
    const step = { ArrowDown: 1, ArrowUp: -1, ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 }[e.key];
    const to = step ? (i + step + tabs.length) % tabs.length : e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : -1;
    if (i < 0 || to < 0) return;
    e.preventDefault(); tabs[to].focus(); tabs[to].click();
  });
  addEventListener("wikae-lang-change", paintVerdict);
  addEventListener("wikae-theme-change", () => post({ type: "theme", theme: theme() }));
  open(tabs[0].dataset.type);
}
