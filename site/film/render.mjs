// Renders the hero film (film.html) with its sound (sound.mjs) into site/src/assets/film/.
// Needs Chrome, ffmpeg, and a connection the first time, for the recitations.
//   node site/film/render.mjs              every cut (Arabic and English, wide and tall) and its poster
//   node site/film/render.mjs --still DIR  a few frames of each scene to look at, or those in AT="12.5 13"
import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { KHATMA_PRESETS } from "../../src/core/khatma.ts";
import { mix } from "./sound.mjs";
import { JUZS } from "../../src/core/quran.ts";

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, "../src/assets/film");
const CUTS = ["ar", "en"].flatMap((lang) => [{ name: `wikae-film-${lang}`, lang, w: 1920, h: 1080 }, { name: `wikae-film-${lang}-tall`, lang, w: 1080, h: 1350 }]);
// The app's own plans, juz pages and readings, for the scenes to use.
const root = join(here, "../..");
const showcase = JSON.parse(readFileSync(join(root, "examples/showcase.pack.json"), "utf8")).items;
const data = JSON.stringify({
  presets: KHATMA_PRESETS.map(({ id, fromJuz, toJuz, durationDays }) => ({ id, fromJuz, toJuz, durationDays })),
  pages: JUZS.map((j) => [j.startPage, j.endPage]),
  riwayat: showcase.find((i) => i.id === "showcase.quran.qiraat").fields.comparisonMatrix.filter((r) => r.tariq !== "الأصبهاني"),
});
const MIME = { html: "text/html", js: "text/javascript", json: "application/json", woff2: "font/woff2" };
const server = createServer((req, res) => {
  const path = join(root, new URL(req.url, "http://x").pathname);
  if (path === join(here, "data.json")) return res.setHeader("content-type", MIME.json).end(data);
  try { const body = readFileSync(path); res.setHeader("content-type", MIME[path.split(".").pop()] ?? "application/octet-stream").end(body); } catch { res.statusCode = 404; res.end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const FPS = 30, still = process.argv.indexOf("--still") > 0 ? process.argv[process.argv.indexOf("--still") + 1] : null;
const WORKERS = Math.max(2, Math.min(6, Math.floor(cpus().length / 2)));
const chromeBin = [process.env.CHROME, "/usr/bin/google-chrome-stable", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && existsSync(p)) ?? "chromium";
const tmp = mkdtempSync(join(tmpdir(), "wikae-film-"));
const chrome = spawn(chromeBin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${tmp}/chrome`, "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const port = await new Promise((resolve, reject) => {
  let log = "";
  chrome.stderr.on("data", (d) => { log += d; const m = /127\.0\.0\.1:(\d+)/.exec(log); if (m) resolve(m[1]); });
  chrome.on("exit", () => reject(new Error(`chrome exited: ${log}`)));
});
async function page(cut) {
  const url = `http://127.0.0.1:${server.address().port}/site/film/film.html?still=1&lang=${cut.lang}&w=${cut.w}&h=${cut.h}`;
  const t = await (await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: "PUT" })).json();
  const ws = new WebSocket(t.webSocketDebuggerUrl), waiting = new Map();
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d); waiting.delete(d.id); };
  let id = 0;
  const run = (expression) => new Promise((r, j) => {
    waiting.set(++id, (d) => (d.result?.exceptionDetails ? j(new Error(d.result.exceptionDetails.exception?.description ?? "page error")) : r(d.result.result.value)));
    ws.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } }));
  });
  for (let i = 0; !(await run("!!window.ready")); i++) {
    if (i > 100) throw new Error(`the film page did not start`);
    await new Promise((r) => setTimeout(r, 100));
  }
  const { duration, sound, starts } = await run("window.ready");
  return { duration, sound, starts, frame: async (time) => Buffer.from((await run(`draw(${time}), c.toDataURL("image/jpeg", 0.96)`)).split(",")[1], "base64"), close: () => ws.close() };
}
try {
  const make = async (cut) => {
    const pages = await Promise.all(Array.from({ length: still ? 1 : Math.ceil(WORKERS / 2) }, () => page(cut)));
    if (still) {
      mkdirSync(still, { recursive: true });
      for (const t of process.env.AT ? process.env.AT.split(" ").map(Number) : [1, 5.2, 9, 15.5, 17.2, 27, 34, 43.2, 50, 60, 67, 72, 78, 81.8, 85, 91]) writeFileSync(join(still, `${cut.name}-${t.toFixed(2).padStart(5, "0")}.jpg`), await pages[0].frame(t));
      return pages.forEach((p) => p.close());
    }
    const dir = join(tmp, cut.name), total = Math.round(pages[0].duration * FPS);
    mkdirSync(dir);
    let next = 0;
    await Promise.all(pages.map(async (p) => { for (let i; (i = next++) < total; ) writeFileSync(join(dir, `${String(i).padStart(4, "0")}.jpg`), await p.frame(i / FPS)); p.close(); }));
    const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%04d.jpg"), "-i", wavOf(cut), "-c:a", "aac", "-b:a", "128k", "-shortest", "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-pix_fmt", "yuv420p", "-movflags", "+faststart", join(out, `${cut.name}.mp4`)], { stdio: "inherit" });
    if (r.status) throw new Error("ffmpeg failed");
    spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", join(dir, "0030.jpg"), "-quality", "82", join(out, `${cut.name}.webp`)], { stdio: "inherit" });
    rmSync(dir, { recursive: true });
    console.log(`${cut.name}: ${total} frames`);
  };
  const wavs = {}, wavOf = (cut) => wavs[cut.h > cut.w];
  if (!still) for (const cut of CUTS.slice(0, 2)) { // wide and tall differ in what they show, so in what is heard
    const p = await page(cut), wav = join(tmp, `${cut.name}.wav`);
    await mix(p.sound, wav); wavs[cut.h > cut.w] = wav; console.log(`chapters start at ${p.starts.join(", ")}`);
    if (process.env.CUES) writeFileSync(join(process.env.CUES, `${cut.name}.json`), JSON.stringify(p.sound)), copyFileSync(wav, join(process.env.CUES, `${cut.name}.wav`));
    p.close();
  }
  // --sound: only the sound changed, so keep the pictures.
  if (process.argv.includes("--sound")) for (const cut of CUTS) {
    const { name } = cut, file = join(out, `${name}.mp4`), next = join(tmp, `${name}.mp4`);
    if (spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-i", wavOf(cut), "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", next], { stdio: "inherit" }).status) throw new Error("ffmpeg failed");
    copyFileSync(next, file);
  }
  // Two cuts at a time: the frames of all four at once would fill a small /tmp.
  else for (let i = 0; i < CUTS.length; i += 2) await Promise.all(CUTS.slice(i, i + 2).map(make));
} finally {
  const gone = new Promise((r) => { chrome.removeAllListeners("exit"); chrome.once("exit", r); });
  chrome.kill(); await gone;
  server.close();
  rmSync(tmp, { recursive: true, force: true });
}
