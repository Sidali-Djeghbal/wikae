import { before, test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { JSDOM } from "jsdom";
import { Etude } from "../src/core/engine.ts";
import { initSandbox } from "../src/core/sandbox.ts";
import { installEntry } from "../src/core/market.ts";
import {
  JUZS,
  RUB_STARTS,
  SURAHS,
  SURAH_GROUPS,
  buildTafsirLinks,
  classifyQuranTrack,
  extractSurahAndJuz,
  findSurah,
  juzForAyah,
  pageForAyah,
  safeHttpsUrl,
} from "../src/core/quran.ts";
import { createApp } from "../src/server/app.ts";
import { run } from "../src/cli/run.ts";

before(async () => {
  await initSandbox();
});

const tempDir = () => mkdtempSync(join(process.env.TMPDIR ?? tmpdir(), "wikae-quran-"));

test("quran catalog covers 114 surahs, 30 juzs, 240 rub boundaries, and curates surah groups cleanly", () => {
  assert.equal(SURAHS.length, 114);
  assert.equal(JUZS.length, 30);
  assert.equal(RUB_STARTS.length, 240);
  assert.equal(JUZS[0].startPage, 1);
  assert.equal(JUZS[29].endPage, 604);
  assert.equal(juzForAyah(1, 1), 1);
  assert.equal(juzForAyah(2, 142), 2);
  assert.equal(juzForAyah(78, 1), 30);
  assert.equal(pageForAyah(112, 1), 604);

  assert.equal(findSurah("الشورى")?.number, 42);
  assert.equal(findSurah("سورة ق")?.number, 50);

  // Guard against false single-letter Surah substring matches ("ق" inside "القارعة")
  const qaria = extractSurahAndJuz({ type: "quran-tadabbur", fields: { surah: "سورة القارعة", ayah: 1 } });
  assert.equal(qaria.surah, 101);
  assert.deepEqual(qaria.juzs, [30]);

  const byId = Object.fromEntries(SURAH_GROUPS.map((g) => [g.id, g]));
  assert.deepEqual(byId["hawamim"].surahs, [40, 41, 42, 43, 44, 45, 46]);
  assert.deepEqual(byId["alif-lam-ra"].surahs, [10, 11, 12, 14, 15]);
  assert.deepEqual(byId["qul"].surahs, [72, 109, 112, 113, 114]);
  assert.deepEqual(byId["musabbihat"].surahs, [17, 57, 59, 61, 62, 64, 87]);
  assert.equal(byId["juz-amma"].surahs.length, 37);

  assert.ok(safeHttpsUrl("https://quran.com/2/255"));
  assert.equal(safeHttpsUrl("http://quran.com/2/255"), null);
  assert.equal(safeHttpsUrl("javascript:alert(1)"), null);
  assert.equal(buildTafsirLinks(2, 255).every((l) => safeHttpsUrl(l.url) !== null), true);
  assert.equal(classifyQuranTrack({ type: "quran-qiraat" }), "tajweed");
  assert.equal(classifyQuranTrack({ type: "quran-tadabbur" }), "tadabbur");
  assert.equal(classifyQuranTrack({ type: "quran-context" }), "memorization");
});

test("all five Islamic card types prepare privately, auto-grade accurately, and install cleanly from wikae-market", async (t) => {
  const dir = tempDir();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const e = await Etude.open(join(dir, "etude.db"), { home: dir });

  for (const id of ["quran-tadabbur", "quran-qiraat", "quran-context", "quran-stories", "quran-surah-groups"]) {
    const info = e.listTypes().find((x) => x.id === id);
    assert.ok(info, `${id} exists`);
    assert.equal(info.folder, "Islamic", `${id} sits in Islamic folder`);
  }

  const marketDir = new URL("../../wikae-market", import.meta.url).pathname;
  if (existsSync(join(marketDir, "index.json"))) {
    for (const entryId of [
      "quran-tadabbur-asbab",
      "quran-context-linking",
      "quran-qiraat-warsh-hafs",
      "quran-surah-groups",
      "quran-prophet-stories",
    ]) {
      const res = await installEntry(e, entryId, { url: marketDir });
      assert.equal(res.result, "created", `${entryId} installs cleanly`);
    }
  } else {
    // Self-contained fallback fixtures if repo runs standalone.
    e.upsertItem({
      id: "t.1",
      type: "quran-tadabbur",
      deck: "التدبر",
      tags: ["جزء-٣٠", "تدبر"],
      fields: {
        titleAr: "النبأ",
        surah: "النبأ",
        ayah: 2,
        ayahText: "عَنِ ٱلنَّبَإِ ٱلْعَظِيمِ",
        prompt: "ما النبأ العظيم؟",
        options: [{ id: "a", text: "البعث والقيامة", correct: true }, { id: "b", text: "تجارة قريش", correct: false }],
      },
    });
  }

  // Test Warsh/Azraq tahrirat card scoring (permissible subset vs forbidden awjuh)
  if (e.db.get("SELECT 1 FROM items WHERE id = 'qiraat.01'")) {
    const row = e.db.get<{ id: number }>("SELECT id FROM cards WHERE item_id = 'qiraat.01'")!;
    const card = e.present(row.id, 123);
    assert.equal("awjuhOptions" in card.view, false, "private options do not leak");
    assert.equal("comparisonMatrix" in card.view, false);

    // Exact match: all 4 permissible awjuh, 0 forbidden -> score 1
    const full = await e.submit(row.id, card.seed, { chosen: ["a1", "a2", "a3", "a4"], badal: "all" }, { practice: true });
    assert.equal(full.grade.score, 1);
    assert.equal(full.grade.verdict, "correct");
    assert.ok(Array.isArray((full.key as any).comparisonMatrix));

    // Partial permissible only (qasr + tawassut) -> partial credit (0.5)
    const partial = await e.submit(row.id, card.seed, { chosen: ["a1", "a2"], badal: "qasr" }, { practice: true });
    assert.equal(partial.grade.score, 0.5);
    assert.equal(partial.grade.verdict, "partial");

    // Picking a forbidden face reduces score
    const forbidden = await e.submit(row.id, card.seed, { chosen: ["a1", "x1"], badal: "qasr" }, { practice: true });
    assert.equal(forbidden.grade.score, 0);
  }

  // Test Surah groups ordering partial vs exact
  if (e.db.get("SELECT 1 FROM items WHERE id = 'groups.01'")) {
    const row = e.db.get<{ id: number }>("SELECT id FROM cards WHERE item_id = 'groups.01'")!;
    const card = e.present(row.id, 77);
    const { demo } = e.watchCard(row.id, 77);
    const exact = await e.submit(row.id, card.seed, demo.answer, { practice: true });
    assert.equal(exact.grade.score, 1);
    const reversed = [...(demo.answer as string[])].reverse();
    const wrong = await e.submit(row.id, card.seed, reversed, { practice: true });
    assert.ok((wrong.grade.score ?? 0) < 0.5);
  }

  e.close();
});

test("khatma planner goals, deadline sync, progress check-ins, and 3-pillar Juz exams work across Engine, HTTP API, and CLI", async (t) => {
  const dir = tempDir();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const e = await Etude.open(join(dir, "etude.db"), { home: dir });
  e.ensureDeck("القرآن الكريم::الحفظ");

  // Seed cards across all 3 tracks in Juz 30 + one gated media item to verify offline filtering
  e.upsertItem({
    id: "j30.ctx",
    type: "quran-context",
    deck: "القرآن الكريم::الحفظ",
    tags: ["جزء-٣٠", "ربط"],
    fields: {
      titleAr: "الضحى",
      mode: "next_ayah",
      surah: "الضحى",
      ayah: 4,
      anchorText: "وَلَلْءَاخِرَةُ خَيْرٌۭ لَّكَ مِنَ ٱلْأُولَىٰ",
      options: [{ id: "a", text: "وَلَسَوْفَ يُعْطِيكَ رَبُّكَ فَتَرْضَىٰٓ", correct: true }, { id: "b", text: "غلط", correct: false }],
    },
  });
  e.upsertItem({
    id: "j30.qir",
    type: "quran-qiraat",
    deck: "القرآن الكريم::الحفظ",
    tags: ["جزء-٣٠", "قراءات", "ورش"],
    fields: {
      titleAr: "تحرير الضحى",
      mode: "tahrirat",
      riwayah: "ورش عن نافع (الأزرق)",
      surah: "الضحى",
      ayah: 4,
      ayahText: "وَلَلْءَاخِرَةُ خَيْرٌۭ لَّكَ مِنَ ٱلْأُولَىٰ",
      prompt: "اختر الأوجه الجائزة:",
      awjuhOptions: [{ id: "w1", label: "قصر + فتح", permissible: true }, { id: "w2", label: "قصر + تقليل", permissible: false }],
    },
  });
  e.upsertItem({
    id: "j30.tad",
    type: "quran-tadabbur",
    deck: "القرآن الكريم::الحفظ",
    tags: ["جزء-٣٠", "تدبر"],
    fields: {
      titleAr: "العصر",
      mode: "tadabbur_reflection",
      surah: "العصر",
      ayah: 1,
      ayahText: "وَٱلْعَصْرِ",
      prompt: "بم أقسم الله؟",
      options: [{ id: "a", text: "بالزمن والدهر", correct: true }, { id: "b", text: "بالمال", correct: false }],
    },
  });

  // 1. Khatma preset creation (all 4 user goal examples + deadline sync)
  const pAmma = e.createKhatmaPlan({ presetId: "tathbeet_juz_amma" });
  assert.equal(pAmma.fromJuz, 30);
  assert.equal(pAmma.totalRub, 8);
  assert.ok(pAmma.todayAssignment?.labelAr.includes("النبأ"));

  const pTen = e.createKhatmaPlan({
    presetId: "exam_10_juz_month",
    linkedDecks: ["القرآن الكريم::الحفظ"],
    syncDeckDeadlines: true,
  });
  assert.equal(pTen.fromJuz, 21);
  assert.equal(pTen.toJuz, 30);
  assert.equal(pTen.totalRub, 80);
  assert.ok(e.deck("القرآن الكريم::الحفظ").config.deadline, "deadline synced onto linked deck");

  const pYear = e.createKhatmaPlan({ presetId: "full_quran_year", riwayah: "warsh", warshBadal: "tawassut" });
  assert.equal(pYear.totalJuz, 30);
  assert.equal(pYear.totalRub, 240);
  assert.equal(pYear.totalPages, 604);
  assert.equal(pYear.riwayah, "warsh");
  assert.equal(pYear.warshBadal, "tawassut");

  // 2. Completing all 8 quarters of Juz 30 triggers pending Juz 30 exam prompt
  const logged = e.logKhatmaProgress(pAmma.id, { rub: 8 });
  assert.equal(logged.percent, 100);
  assert.deepEqual(logged.pendingExamJuzs, [30]);

  // 3. Rebalancing works cleanly
  const rebalanced = e.rebalanceKhatmaPlan(pYear.id);
  assert.ok(rebalanced.dailyRubTarget > 0);

  // 4. 3-Pillar Juz Completion Exam via HTTP routes (createApp)
  const app = createApp(e, { webDist: null });
  const ovRes = await app.request("/api/quran/overview");
  assert.equal(ovRes.status, 200);
  const ov = await ovRes.json();
  assert.equal(ov.presets.length, 4);
  assert.equal(ov.plans.length, 3);

  const startRes = await app.request("/api/quran/exam/start", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ juz: 30, perSection: 2 }),
  });
  assert.equal(startRes.status, 200);
  const sess = await startRes.json();
  assert.equal(sess.sections.length, 3);
  assert.equal(sess.totalQuestions, 3);

  // Practice submission does not rate/schedule any FSRS card
  const answersToSubmit: { track: "memorization" | "tajweed" | "tadabbur"; cardId: number; score: number }[] = [];
  for (const sec of sess.sections) {
    const q = sec.questions[0];
    const demo = e.watchCard(q.card.cardId, q.card.seed).demo;
    const sub = await e.submit(q.card.cardId, q.card.seed, demo.answer, { practice: true });
    assert.equal(sub.grade.score, 1);
    answersToSubmit.push({ track: sec.track, cardId: q.card.cardId, score: sub.grade.score! });
  }
  assert.equal(e.stats({}).today.reviews, 0, "exam practice does not mutate rated FSRS reviews");

  const doneRes = await app.request("/api/quran/exam/complete", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ juz: 30, planId: pAmma.id, answers: answersToSubmit }),
  });
  assert.equal(doneRes.status, 200);
  const record = await doneRes.json();
  assert.equal(record.overallPercent, 100);
  assert.equal(record.passed, true);

  // Passed Juz 30 exam clears pendingExamJuzs on the plan
  const ovAfter = await (await app.request("/api/quran/overview")).json();
  const updatedAmma = ovAfter.plans.find((p: any) => p.id === pAmma.id);
  assert.deepEqual(updatedAmma.pendingExamJuzs, []);

  // 5. CLI integration test
  const cli = async (...args: string[]) => {
    let out = "";
    const code = await run(["--db", e.path, ...args], {
      stdout: (s) => (out += s),
      stderr: () => {},
      stdin: () => "",
      isTTY: false,
      env: { ETUDE_HOME: dir },
    });
    return { code, json: out ? JSON.parse(out) : null };
  };
  const cliPlan = await cli("quran", "plan", "--preset", "review_5_juz", "--from-juz", "1", "--to-juz", "5", "--days", "20");
  assert.equal(cliPlan.code, 0);
  assert.equal(cliPlan.json.fromJuz, 1);
  assert.equal(cliPlan.json.toJuz, 5);
  assert.equal((await cli("quran", "exam", "30")).code, 0);
  assert.equal((await cli("quran", "delete", cliPlan.json.id, "--yes")).code, 0);
  assert.equal((await app.request("/api/quran/plans/nonexistent", { method: "DELETE", headers: { "content-type": "application/json" }, body: "{}" })).status, 404);

  e.close();
});

test("rebalancing a Khatma plan measures expected progress from the completed baseline", async (t) => {
  const dir = tempDir();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const e = await Etude.open(join(dir, "etude.db"), { home: dir });
  try {
    const plan = e.createKhatmaPlan({
      presetId: "full_quran_year",
      title: "Baseline plan",
      startDate: "2026-01-01",
      targetDate: "2026-12-31",
    });
    assert.equal(plan.baselineRub, 0);
    const logged = e.logKhatmaProgress(plan.id, { rub: 40, date: "2026-01-10" });
    assert.equal(logged.completedRub, 40);
    const rebalanced = e.rebalanceKhatmaPlan(plan.id, { today: "2026-06-01" });
    assert.equal(rebalanced.startDate, "2026-06-01");
    assert.equal(rebalanced.targetDate, "2026-12-31");
    assert.equal(rebalanced.baselineRub, 40);
    assert.equal(rebalanced.expectedRubByToday, 40.93);
    assert.equal(rebalanced.varianceRub, -0.93);
    assert.equal(rebalanced.status, "on_track");

    const again = e.rebalanceKhatmaPlan(plan.id, { today: "2026-06-02" });
    assert.equal(again.baselineRub, 40);
    assert.equal(again.expectedRubByToday, 40.94);
  } finally {
    e.close();
  }
});

test("khatma dates follow the engine study day in the user's local timezone, not UTC", async (t) => {
  const dir = tempDir();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const e = await Etude.open(join(dir, "etude.db"), { home: dir });
  const RealDate = globalThis.Date;
  const prevTz = process.env.TZ;
  const now = new RealDate("2026-01-01T02:30:00+01:00");
  process.env.TZ = "Africa/Algiers";
  globalThis.Date = class extends RealDate {
    constructor(...args: any[]) {
      if (args.length === 0) super(now.getTime());
      else if (args.length === 1) super(args[0]);
      else super(args[0], args[1], args[2], args[3], args[4], args[5], args[6]);
    }
    static now() {
      return now.getTime();
    }
  } as unknown as DateConstructor;
  try {
    e.updateSettings({ dayStartHour: 4 });
    const plan = e.createKhatmaPlan({ presetId: "tathbeet_juz_amma" });
    assert.equal(plan.startDate, "2025-12-31");
    const logged = e.logKhatmaProgress(plan.id, { rub: 1 });
    assert.equal(logged.logs.at(-1)?.date, "2025-12-31");
    assert.equal(e.quranOverview().plans.find((p) => p.id === plan.id)?.streakDays, 1);
  } finally {
    globalThis.Date = RealDate;
    if (prevTz === undefined) delete process.env.TZ;
    else process.env.TZ = prevTz;
    e.close();
  }
});

function mountTypeDom(typeId: string, view: Record<string, unknown>, key: Record<string, unknown>) {
  const html = readFileSync(new URL(`../types/${typeId}/template.html`, import.meta.url), "utf8");
  const js = readFileSync(new URL(`../types/${typeId}/card.js`, import.meta.url), "utf8");
  const dom = new JSDOM(`<!doctype html><html><body>${html}</body></html>`, { runScripts: "outside-only", url: "http://localhost/" });
  const { window } = dom;
  let getter: (() => unknown) | null = null;
  let resultCb: ((r: any) => void) | null = null;
  const submitted: unknown[] = [];
  const readyStates: boolean[] = [];
  const openedUrls: string[] = [];
  const prefs: Record<string, unknown> = {};
  const escape = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

  const etude = {
    view,
    key,
    mode: "answer",
    answer: null,
    result: null,
    prefs,
    setPref: (k: string, v: unknown) => (prefs[k] = v),
    openUrl: (u: string) => openedUrls.push(u),
    $: (sel: string) => window.document.querySelector(sel),
    $$: (sel: string) => [...window.document.querySelectorAll(sel)],
    escape,
    md: (s: unknown) => `<p>${escape(s)}</p>`,
    submit: (ans: unknown) => submitted.push(ans),
    setReady: (v: boolean) => readyStates.push(v),
    getAnswer: (fn: () => unknown) => (getter = fn),
    onResult: (fn: (r: any) => void) => (resultCb = fn),
  };
  (window as any).etude = etude;
  window.eval(js);
  return {
    doc: window.document,
    submitted,
    readyStates,
    openedUrls,
    prefs,
    getAnswer: () => getter?.(),
    triggerResult: (r: any) => resultCb?.(r),
  };
}

test("DOM interaction and reveal flows work cleanly for all 5 Islamic card types plus server frames and market assets", async (t) => {
  const dir = tempDir();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const e = await Etude.open(join(dir, "etude.db"), { home: dir });
  const app = createApp(e, { webDist: null });

  const showcase = JSON.parse(readFileSync(new URL("../examples/showcase.pack.json", import.meta.url), "utf8"));
  e.importPack(showcase);

  // Check served frames for all 5 new types.
  for (const id of ["quran-tadabbur", "quran-qiraat", "quran-context", "quran-stories", "quran-surah-groups"]) {
    const res = await app.request(`/frame/${id}`);
    assert.equal(res.status, 200);
    const body = await res.text();
    assert.ok(body.includes("sandbox allow-scripts") || res.headers.get("content-security-policy")?.includes("sandbox allow-scripts"));
  }

  // 1. quran-tadabbur DOM + clickable Tafsir links
  const tadPrep = e.prepare("showcase.quran.tadabbur", "main", 1);
  const tad = mountTypeDom("quran-tadabbur", tadPrep.view, tadPrep.key);
  assert.ok(tad.doc.querySelector("#verse-box .focus-span")?.textContent?.includes("ٱلتَّهْلُكَةِ"));
  const tadOpts = tad.doc.querySelectorAll<HTMLButtonElement>("#options-list .qopt");
  assert.equal(tadOpts.length, 3);
  tadOpts[0].click();
  assert.equal(tad.submitted.length, 1);
  tad.triggerResult({ answer: tadPrep.key.correct, key: tadPrep.key, grade: { verdict: "correct", score: 1 } });
  assert.equal(tad.doc.querySelector("#reveal-box")?.classList.contains("hidden"), false);
  const extBtns = tad.doc.querySelectorAll<HTMLButtonElement>("#links-bar .ext-link-btn");
  assert.ok(extBtns.length >= 3);
  extBtns[0].click();
  assert.ok(tad.openedUrls[0].startsWith("https://"));

  // 2. quran-qiraat DOM: Badal length switcher + multi-select Awjuh + Riwayah comparison table
  const qirPrep = e.prepare("showcase.quran.qiraat", "main", 2);
  const qir = mountTypeDom("quran-qiraat", qirPrep.view, qirPrep.key);
  const badalBtns = qir.doc.querySelectorAll<HTMLButtonElement>("#badal-pills .bpill");
  assert.equal(badalBtns.length, 4);
  badalBtns[1].click();
  assert.equal(qir.prefs.badal, "tawassut");
  assert.ok(qir.doc.querySelector("#badal-note")?.textContent?.includes("توسط"));
  const wajhBtns = qir.doc.querySelectorAll<HTMLButtonElement>("#options-list .wajh-btn");
  wajhBtns[0].click();
  assert.equal(qir.readyStates.at(-1), true);
  assert.equal((qir.getAnswer() as any).chosen.length, 1);
  qir.triggerResult({ answer: { chosen: qirPrep.key.correct, badal: "all" }, key: qirPrep.key, grade: { verdict: "correct", score: 1 } });
  assert.ok(qir.doc.querySelectorAll("#matrix-body tr").length >= 3);

  // 3. quran-context DOM: anchor + reveal prev/next + Tafsir links
  const ctxPrep = e.prepare("showcase.quran.context", "main", 3);
  const ctx = mountTypeDom("quran-context", ctxPrep.view, ctxPrep.key);
  ctx.doc.querySelector<HTMLButtonElement>("#options-list .qopt")?.click();
  assert.equal(ctx.submitted.length, 1);
  ctx.triggerResult({ answer: ctxPrep.key.correctId, key: ctxPrep.key, grade: { verdict: "correct", score: 1 } });
  assert.equal(ctx.doc.querySelector("#prev-slot")?.classList.contains("hidden"), false);
  assert.equal(ctx.doc.querySelector("#next-slot")?.classList.contains("hidden"), false);

  // 4. quran-stories DOM: Musa comparisons rendered on reveal
  const stPrep = e.prepare("showcase.quran.stories", "main", 4);
  const st = mountTypeDom("quran-stories", stPrep.view, stPrep.key);
  assert.ok(st.doc.querySelector("#prophet-badge")?.textContent?.includes("موسى"));
  st.doc.querySelector<HTMLButtonElement>("#options-list .qopt")?.click();
  st.triggerResult({ answer: stPrep.key.correctId, key: stPrep.key, grade: { verdict: "correct", score: 1 } });
  assert.ok(st.doc.querySelectorAll("#cmp-grid .cmp-item").length >= 3);

  // 5. quran-surah-groups DOM: interactive arrow reorder
  const grpPrep = e.prepare("showcase.quran.groups", "main", 5);
  const grp = mountTypeDom("quran-surah-groups", grpPrep.view, grpPrep.key);
  const beforeSeq = grp.getAnswer() as string[];
  grp.doc.querySelectorAll<HTMLButtonElement>("#order-list .mv-btn")[1].click(); // move first item down
  const afterSeq = grp.getAnswer() as string[];
  assert.notDeepEqual(afterSeq, beforeSeq);
  grp.triggerResult({ answer: grpPrep.key.orderIds, key: grpPrep.key, grade: { verdict: "correct", score: 1 } });
  assert.ok(grp.doc.querySelector("#ordered-strip")?.textContent?.includes("غافر"));

  // Verify Market covers & media for all 13 wikae-market entries when present
  const marketDir = new URL("../../wikae-market", import.meta.url).pathname;
  if (existsSync(join(marketDir, "index.json"))) {
    e.updateSettings({ market: { url: marketDir, repo: "" } });
    const mRes = await app.request("/api/market");
    assert.equal(mRes.status, 200);
    const { entries } = await mRes.json();
    assert.equal(entries.length, 13);
    for (const entry of entries) {
      if (entry.cover) {
        const cr = await app.request(`/api/market/cover/${entry.kind}/${entry.id}`);
        assert.equal(cr.status, 200, `cover for ${entry.id}`);
      }
      for (let i = 0; i < (entry.media?.length ?? 0); i++) {
        const mr = await app.request(`/api/market/media/${entry.kind}/${entry.id}/${i}`);
        assert.equal(mr.status, 200, `media[${i}] for ${entry.id}`);
      }
    }
  }

  e.close();
});

test("riwayah and tariq session selection scopes Qiraat and adapts Tajweed cards per launch", async (t) => {
  const dir = tempDir();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const e = await Etude.open(join(dir, "etude.db"), { home: dir });
  const app = createApp(e, { webDist: null });

  e.upsertItem({
    id: "plain.bio",
    type: "basic",
    deck: "Science",
    fields: { front: "Cell", back: "Unit of life" },
  });
  assert.equal(e.studyProfile({ deck: "Science" }).riwayahSensitive, false);

  const marketDir = new URL("../../wikae-market", import.meta.url).pathname;
  if (existsSync(join(marketDir, "index.json"))) {
    const rq = await installEntry(e, "quran-qiraat-warsh-hafs", { url: marketDir });
    assert.equal(rq.result, "created");
    const rt = await installEntry(e, "quran-tajweed-audio", { url: marketDir });
    assert.equal(rt.result, "created");

    const qiraatDeck = "القراءات والتحريرات::ورش عن نافع وحفص عن عاصم";
    const profRes = await app.request(`/api/study/profile?deck=${encodeURIComponent(qiraatDeck)}`);
    assert.equal(profRes.status, 200);
    const prof = await profRes.json();
    assert.equal(prof.riwayahSensitive, true);
    assert.equal(prof.hasQiraat, true);
    for (const k of ["all", "warsh:azraq", "warsh:asbahani", "hafs:shatibiyyah", "hafs:tayyibah"]) {
      assert.ok(prof.byOption[k] >= 3, `expected >= 3 cards for ${k}, got ${prof.byOption[k]}`);
    }

    // Verify queue filtering + submit/grade with Badal preference under warsh:azraq:qasr
    const azRes = await app.request(`/api/study/next?deck=${encodeURIComponent(qiraatDeck)}&ahead=1&riwayah=warsh&tariq=azraq&badal=qasr`);
    assert.equal(azRes.status, 200);
    const { card: azCard } = await azRes.json();
    assert.ok(azCard);
    assert.equal(azCard.study?.riwayah, "warsh");
    assert.equal(azCard.study?.tariq, "azraq");
    assert.equal(azCard.study?.badal, "qasr");
    assert.ok(String(azCard.view.riwayah).includes("الأزرق"));
    assert.ok(String(azCard.view.sessionLabel).includes("قصر البدل"));

    const tayRes = await app.request(`/api/study/next?deck=${encodeURIComponent(qiraatDeck)}&ahead=1&riwayah=hafs&tariq=tayyibah`);
    const { card: tayCard } = await tayRes.json();
    assert.ok(tayCard);
    assert.ok(String(tayCard.view.riwayah).includes("الطيبة") || String(tayCard.view.titleAr ?? tayCard.title).includes("الطيبة"));

    // Verify Tajweed audio card (taj-37 Munfasil) adapts question & grading rule dynamically by Riwayah/Tariq!
    const tajDeck = "التجويد::التجويد السمعي التطبيقي";
    const tjProfRes = await app.request(`/api/study/profile?deck=${encodeURIComponent(tajDeck)}`);
    const tjProf = await tjProfRes.json();
    assert.equal(tjProf.riwayahSensitive, true);
    assert.equal(tjProf.hasTajweed, true);

    const tjRow = e.db.get<{ id: number }>("SELECT id FROM cards WHERE item_id = 'taj-37'");
    assert.ok(tjRow, "taj-37 exists in Tajweed deck");

    const asWarshAzraq = await (await app.request(`/api/study/card/${tjRow.id}?seed=5&riwayah=warsh&tariq=azraq`)).json();
    assert.ok(String(asWarshAzraq.view.riwayahLabel).includes("الأزرق"));
    assert.ok(String(asWarshAzraq.view.prompt).includes("الأزرق"));
    assert.ok(String(asWarshAzraq.view.reciter).includes("ورش"), `expected Warsh reciter, got ${asWarshAzraq.view.reciter}`);
    const asHafsShat = await (await app.request(`/api/study/card/${tjRow.id}?seed=5&riwayah=hafs&tariq=shatibiyyah`)).json();
    assert.notEqual(asWarshAzraq.view.audio, asHafsShat.view.audio, "Warsh and Hafs serve distinct MP3 tracks");
    const asCombined = await (await app.request(`/api/study/card/${tjRow.id}?seed=5&riwayah=all`)).json();
    assert.ok(asCombined.view.altAudio, "Combined mode includes Warsh altAudio track for side-by-side listening");
    assert.ok(String(asCombined.view.altReciter).includes("ورش"));

    // Confirm real offline audio files for Batch 1 (both Hafs & Warsh) exist in mediaDir
    const tjItem = e.item("taj-01");
    assert.ok(String(tjItem.fields.warshAudio).startsWith("/media/files/"));
    assert.ok(existsSync(join(e.mediaDir, String(tjItem.fields.audio).slice("/media/".length))));
    assert.ok(existsSync(join(e.mediaDir, String(tjItem.fields.warshAudio).slice("/media/".length))));

    const sixOption = (asWarshAzraq.view.options as { id: string; text: string }[]).find((o) => o.text.includes("٦ حركات"));
    assert.ok(sixOption, "Azraq adapts munfasil choice to 6 harakat");
    const subAz = await (await app.request("/api/study/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cardId: asWarshAzraq.cardId, seed: asWarshAzraq.seed, answer: { chosenOptionId: sixOption.id }, practice: true, study: asWarshAzraq.study }),
    })).json();
    assert.equal(subAz.grade.verdict, "correct", "Azraq 6-count grades correct when study context matches");

    const asHafsTay = await (await app.request(`/api/study/card/${tjRow.id}?seed=5&riwayah=hafs&tariq=tayyibah`)).json();
    assert.ok(String(asHafsTay.view.riwayahLabel).includes("طيبة النشر"));
    const twoOption = (asHafsTay.view.options as { id: string; text: string }[]).find((o) => o.text.includes("حركتان"));
    assert.ok(twoOption, "Tayyibah adapts munfasil choice to 2 harakat (Qasr)");
    const subTay = await (await app.request("/api/study/submit", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ cardId: asHafsTay.cardId, seed: asHafsTay.seed, answer: { chosenOptionId: twoOption.id }, practice: true, study: asHafsTay.study }),
    })).json();
    assert.equal(subTay.grade.verdict, "correct", "Tayyibah 2-count grades correct");

    // Verify JSDOM card templates render Riwayah badges & notes cleanly for both Qiraat and Tajweed
    const runDom = (typeObj: ReturnType<typeof e.type>, view: any) => {
      const dom = new JSDOM(`<!doctype html><html><body>${typeObj.template.html}</body></html>`, { runScripts: "outside-only" });
      const win = dom.window as any;
      win.MutationObserver = class { observe() {} disconnect() {} };
      win.Audio = class {
        paused = true; ended = false; currentTime = 0; duration = 1;
        addEventListener() {}
        play() { return Promise.resolve(); }
        pause() {}
      };
      win.etude = {
        mode: "answer",
        view,
        answer: null,
        prefs: {},
        $: (s: string) => dom.window.document.querySelector(s),
        $$: (s: string) => [...dom.window.document.querySelectorAll(s)],
        md: (s: string) => String(s ?? ""),
        escape: (s: string) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
        setReady: () => {},
        submit: () => {},
        getAnswer: () => {},
        onResult: () => {},
        setPref: () => {},
        openUrl: () => {},
        mediaUrl: (p: string) => p,
      };
      win.eval(typeObj.template.js ?? "");
      return dom.window.document;
    };
    const azDoc = runDom(e.type("quran-qiraat"), azCard.view);
    assert.ok(azDoc.querySelector("#session-badge")?.textContent?.includes("الأزرق"));
    const tjDoc = runDom(e.type("quran-tajweed"), { ...asCombined.view, audio: "", altAudio: "/media/dummy-warsh.mp3" });
    assert.equal(tjDoc.querySelector("#tj-track-switch")?.classList.contains("hidden"), false);
    const beforeRec = tjDoc.querySelector("#tj-reciter")?.textContent;
    tjDoc.querySelector<HTMLButtonElement>("#tj-track-warsh")?.click();
    const afterRec = tjDoc.querySelector("#tj-reciter")?.textContent;
    assert.notEqual(afterRec, beforeRec, "switching track updates reciter live");
    assert.ok(String(afterRec).includes("ورش"));
    assert.ok(tjDoc.querySelector("#tj-riwayah")?.textContent?.includes("الأزرق"));
    assert.equal(tjDoc.querySelector("#tj-riwayah-note")?.classList.contains("hidden"), false);
  }

  e.close();
});

test("prophet stories have unbiased balanced options and adapt dynamically after 1-4 FSRS ratings", async (t) => {
  const dir = tempDir();
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const e = await Etude.open(join(dir, "etude.db"), { home: dir });
  const app = createApp(e, { webDist: null });

  const marketDir = new URL("../../wikae-market", import.meta.url).pathname;
  if (existsSync(join(marketDir, "index.json"))) {
    const stRes = await installEntry(e, "quran-prophet-stories", { url: marketDir });
    assert.equal(stRes.result, "created");

    // 1. Assert strict length fairness across all Market items & tiers (no longest-option giveaway)
    const entry = JSON.parse(readFileSync(join(marketDir, "entries/decks/quran-prophet-stories.json"), "utf8"));
    let totalQuestions = 0;
    let longestIsCorrect = 0;
    for (const it of entry.content.items) {
      const banks = [it.fields.options, ...Object.values(it.fields.tiers || {}).map((x: any) => x.options)];
      for (const bank of banks) {
        totalQuestions++;
        assert.equal(bank.length, 4, `${it.id} should have 4 tough choices`);
        const lens = bank.map((o: any) => [...o.text].length);
        const minLen = Math.min(...lens);
        const maxLen = Math.max(...lens);
        assert.ok(maxLen / minLen <= 1.38, `${it.id} length imbalance ${minLen}..${maxLen}`);
        const corr = bank.find((o: any) => o.correct);
        assert.ok(corr);
        if ([...corr.text].length === maxLen) longestIsCorrect++;
      }
    }
    assert.ok(totalQuestions >= 50);
    assert.ok(longestIsCorrect / totalQuestions < 0.4, `longestIsCorrect ratio too high: ${longestIsCorrect}/${totalQuestions}`);

    // 2. Drive one story card through initial -> 1 (مجدداً) -> 2 (صعب) -> 3 (جيد) -> 4 (سهل)
    const cardRow = e.db.get<{ id: number }>("SELECT id FROM cards WHERE item_id = 'stories.01'");
    assert.ok(cardRow);

    const seenPrompts = new Set<string>();
    const expectedTiers: { ratingToApply: 1 | 2 | 3 | 4; nextTier: string }[] = [
      { ratingToApply: 1, nextTier: "again" },
      { ratingToApply: 2, nextTier: "hard" },
      { ratingToApply: 3, nextTier: "good" },
      { ratingToApply: 4, nextTier: "easy" },
    ];

    const c0 = await (await app.request(`/api/study/card/${cardRow.id}?seed=10`)).json();
    assert.equal(c0.view.adaptiveTier.code, "initial");
    assert.equal(c0.study?.lastRating, null);
    seenPrompts.add(c0.view.prompt);

    for (const step of expectedTiers) {
      e.rate(cardRow.id, step.ratingToApply, { durationMs: 2500 });
      const shown = await (await app.request(`/api/study/card/${cardRow.id}?seed=11`)).json();
      assert.equal(shown.study?.lastRating, step.ratingToApply);
      assert.equal(shown.view.adaptiveTier.code, step.nextTier);
      seenPrompts.add(shown.view.prompt);

      // Verify grading matches the exact shown tier (even if another rating happens before submit!)
      const winningAnswer = e.watchCard(cardRow.id, 11).demo.answer;
      // Wait: watchCard runs without study context; compute expected answer using prepare with shown.study!
      const tierKey = e.prepare("stories.01", "main", 11, null, shown.study).key.correctId;
      e.rate(cardRow.id, step.ratingToApply === 4 ? 1 : 4, { durationMs: 1000 });
      const subRes = await (await app.request("/api/study/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ cardId: shown.cardId, seed: shown.seed, answer: tierKey, study: shown.study }),
      })).json();
      assert.equal(subRes.grade.verdict, "correct", `rating tier ${step.nextTier} must grade strictly against shown variant`);
      assert.notEqual(winningAnswer, undefined);
      // Restore the loop's intended rating state cleanly before next step
      e.rate(cardRow.id, step.ratingToApply, { durationMs: 1000 });
    }
    assert.equal(seenPrompts.size, 5, "all 5 states (initial + 1/2/3/4 FSRS ratings) produce distinct dynamic questions");

    // 3. JSDOM check executes card.js for upgraded quran-stories
    const stEasy = e.present(cardRow.id, 12);
    assert.equal((stEasy.view.adaptiveTier as any).code, "easy");
    const dom = new JSDOM(`<!doctype html><html><body>${e.type("quran-stories").template.html}</body></html>`, { runScripts: "outside-only" });
    const win = dom.window as any;
    win.etude = {
      mode: "answer",
      view: stEasy.view,
      answer: null,
      prefs: {},
      $: (s: string) => dom.window.document.querySelector(s),
      $$: (s: string) => [...dom.window.document.querySelectorAll(s)],
      md: (s: string) => String(s ?? ""),
      setReady: () => {},
      submit: () => {},
      getAnswer: () => {},
      onResult: () => {},
      setPref: () => {},
      openUrl: () => {},
      mediaUrl: (p: string) => p,
    };
    win.eval(e.type("quran-stories").template.js ?? "");
    assert.ok(dom.window.document.querySelector("#tier-pill")?.textContent?.includes("سهل"));
    assert.equal(dom.window.document.querySelector("#tier-pill")?.classList.contains("tier-easy"), true);
  }

  e.close();
});

