// Plays the homepage with real clicks: the hero field, the film chapters, all six card types,
// a recitation clip and the khatma planner, then the developers page's card gallery. Exits 1 on an exception or a dead control.
//   node site/tools/interact.mjs <base-url> <outdir> [width]
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";

const [BASE, OUT, WIDTH = "1440"] = process.argv.slice(2);
const width = Number(WIDTH), mobile = width < 700;
mkdirSync(OUT, { recursive: true });
const profile = `${process.env.TMPDIR ?? "/tmp"}/wikae-site-int-${process.pid}`;
const port = 9500 + (process.pid % 40);
const findChrome = () => {
  if (process.env.CHROME) return process.env.CHROME;
  for (const bin of ["chromium", "chromium-browser", "google-chrome-stable", "google-chrome"]) {
    try { return execFileSync("which", [bin], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch {}
  }
  return "chromium";
};
const chrome = spawn(findChrome(), ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
for (let i = 0; i < 80; i++) {
  try {
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
    ws = new WebSocket(list.find((t) => t.type === "page").webSocketDebuggerUrl);
    await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
    break;
  } catch { await sleep(200); }
}
let id = 0;
const pending = new Map(), errors = [];
ws.onmessage = (m) => {
  const d = JSON.parse(m.data);
  if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); }
  if (d.method === "Runtime.exceptionThrown") errors.push(d.params.exceptionDetails?.exception?.description?.split("\n")[0] ?? d.params.exceptionDetails?.text);
};
const send = (method, params = {}, sessionId) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const evaluate = async (expr) => (await send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true })).result?.result?.value;
const shot = async (name) => { const r = await send("Page.captureScreenshot", { format: "png" }); writeFileSync(`${OUT}/${name}.png`, Buffer.from(r.result.data, "base64")); };

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width, height: mobile ? 844 : 900, deviceScaleFactor: 2, mobile });
await send("Emulation.setTouchEmulationEnabled", { enabled: mobile, maxTouchPoints: mobile ? 5 : 0 });
await send("Page.navigate", { url: BASE + "index.html" });
await sleep(2500);

const report = {};

const text = (sel) => evaluate(`document.querySelector(${JSON.stringify(sel)})?.textContent.trim() ?? ""`);
const need = (ok, what) => { if (!ok) errors.push(what); };

const spot = await text("[data-field-at]");
await sleep(600);
need(spot && spot !== await text("[data-field-at]"), "the hero field is not moving");
await shot("hero");

const film = () => evaluate(`(() => { const v = document.querySelector("[data-film] video"); return { muted: v.muted, paused: v.paused, at: v.currentTime }; })()`);
const click = async (sel) => {
  const { x, y } = await evaluate(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  for (const type of ["mousePressed", "mouseReleased"]) await send("Input.dispatchMouseEvent", { type, x, y, button: "left", clickCount: 1 });
};
await evaluate(`document.documentElement.style.scrollBehavior = "auto"; document.querySelector(".film-screen").scrollIntoView({ block: "center" })`);
await sleep(1200);
report.filmFirst = await film();
need(!report.filmFirst.paused, "the film did not play when scrolled to");
await shot("film-start");
await click("[data-film] .film-screen");
await sleep(1200);
report.sound = await film();
need(!report.sound.muted && !report.sound.paused, "the film's sound did not come in with the first click");
await click("[data-film-sound]"); need((await film()).muted, "the film was not muted on request");
await click("[data-film-sound]"); need(!(await film()).muted, "the film stayed muted");
await evaluate(`document.querySelectorAll("[data-at]")[4].click()`);
await sleep(1500);
report.film = (await film()).at;
need(report.film > 65, "film chapter did not play");
await evaluate(`document.querySelector("#exam").scrollIntoView({ behavior: "instant" })`);
await sleep(700);
need((await film()).paused, "the film plays on when it is out of sight");
await evaluate(`document.querySelector("[data-film]").scrollIntoView({ behavior: "instant" })`);
await sleep(700);
need(!(await film()).paused, "the film did not resume");

await evaluate(`document.querySelector("[data-cards]").scrollIntoView({ behavior: "instant" })`);
await sleep(1500);
report.cards = {};
for (const type of await evaluate(`[...document.querySelectorAll("[data-type]")].map((b) => b.dataset.type)`) ?? []) {
  await evaluate(`document.querySelector('[data-type="${type}"]').click()`);
  await sleep(900);
  await evaluate(`document.querySelector("[data-stage] iframe").contentDocument.querySelector("button.wajh-btn, .qopt, .mutashabih-option")?.click()`);
  await sleep(200);
  await evaluate(`document.querySelector("[data-check]").click()`);
  await sleep(500);
  report.cards[type] = await text("[data-verdict]");
  need(report.cards[type], `${type}: no verdict`);
}
need(Object.keys(report.cards).length === 6, "expected six card types");
await shot("card-graded");

await evaluate(`document.querySelector("[data-listen]").scrollIntoView({ behavior: "instant", block: "center" })`);
await sleep(1500);
await send("Runtime.evaluate", { expression: `document.querySelector("[data-play]").click()`, userGesture: true });
await sleep(900);
report.listen = await evaluate(`document.querySelector("[data-play]").dataset.state`);
need(report.listen === "playing", "recitation did not play");
await evaluate(`document.querySelector("[data-word]").click()`);
await sleep(2600);
need(await evaluate(`document.querySelector("[data-play]").dataset.state`) === "paused", "the word alone did not stop at its end");
report.clips = [];
for (let i = 0, n = Number((await text("[data-count]")).match(/\d+$/)[0]); i < n; i++) {
  report.clips.push(await evaluate(`document.querySelector("[data-ref]").textContent + " · " + document.querySelector("[data-text] mark").textContent`));
  await evaluate(`document.querySelector("[data-next]").click()`);
}
need(new Set(report.clips).size === 13, "expected thirteen different clips");
await evaluate(`document.querySelector("[data-choices] button").click()`);
report.rule = await text("[data-why]");
need(/أصبت|الصواب|Correct|It’s/.test(report.rule), "no answer after naming a rule");
await shot("listen");

await evaluate(`(() => { document.querySelector("[value=full_quran_year]").click(); const m = document.querySelector("[data-plan-missed]"); m.value = 60; m.dispatchEvent(new Event("input", { bubbles: true })); })()`);
report.planner = await text("[data-now]");
need(/صفح.*(سطر|أسطر|سطراً)|pages?.*lines?/.test(report.planner) && !/\d\.\d/.test(report.planner), "planner did not answer in pages and lines");

report.tour = [];
for (let i = 0; i < 4; i++) {
  await evaluate(`document.documentElement.style.scrollBehavior = "auto"; document.querySelectorAll("[data-step]")[${i}].click()`);
  await sleep(1600);
  report.tour.push(await evaluate(`[...document.querySelectorAll("[data-step]")].findIndex((b) => b.hasAttribute("aria-current"))`));
}
need(report.tour.join() === "0,1,2,3", "the tour did not follow its steps");
await shot("tour");
await evaluate(`document.querySelector("[data-library]").scrollIntoView({ behavior: "instant", block: "center" })`);
await sleep(1200);
report.shelf = await evaluate(`[...document.querySelectorAll("[data-pack]")].map((b) => { b.click(); const s = document.querySelector("[data-spread]:not([hidden])"); s.querySelector("[data-lines] button:not(.open)").click(); return s.dataset.spread === b.dataset.pack && s.querySelectorAll(".open").length; })`);
need(report.shelf.length === 6 && report.shelf.every(Boolean), "a book did not open");

await send("Page.navigate", { url: BASE + "developers.html" });
await sleep(2500);
await evaluate(`document.querySelector("#repertoire").scrollIntoView({ behavior: "instant" })`);
await sleep(2200);
report.gallery = await evaluate(`window.__rep?.()?.type ?? null`);
need(report.gallery, "developers gallery did not mount");
await shot("developers-gallery");

report.errors = errors;
console.log(JSON.stringify(report, null, 2));
ws.close(); chrome.kill(); await sleep(300);
rmSync(profile, { recursive: true, force: true });
if (errors.length) process.exit(1);
