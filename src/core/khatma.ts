// Personal Khatma & revision planner plus 3-track Juz completion assessments.
import {
  JUZS,
  RUB_STARTS,
  SURAHS,
  SURAH_GROUPS,
  classifyQuranTrack,
  extractSurahAndJuz,
  type QuranTrack,
} from "./quran.ts";
import type { Etude } from "./engine.ts";
import type { CardRow } from "./model.ts";

export type KhatmaPresetId = "tathbeet_juz_amma" | "review_5_juz" | "exam_10_juz_month" | "full_quran_year" | "custom";
export type KhatmaGoalKind = "memorize" | "consolidate" | "review" | "recite" | "qiraat" | "exam_prep";
export type QiraatRiwayah = "hafs" | "warsh" | "both";
export type WarshBadalMode = "qasr" | "tawassut" | "tul" | "all";

export interface KhatmaLog {
  date: string;
  rub: number;
  note?: string;
}

export interface KhatmaPlan {
  id: string;
  title: string;
  presetId: KhatmaPresetId;
  goalKind: KhatmaGoalKind;
  fromJuz: number;
  toJuz: number;
  riwayah: QiraatRiwayah;
  warshBadal: WarshBadalMode;
  startDate: string;
  targetDate: string;
  linkedDecks: string[];
  completedRub: number;
  baselineRub: number;
  logs: KhatmaLog[];
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TodayAssignment {
  fromJuz: number;
  toJuz: number;
  fromSurah: number;
  fromSurahAr: string;
  fromAyah: number;
  toSurah: number;
  toSurahAr: string;
  toAyah: number;
  rubCount: number;
  pagesApprox: number;
  labelAr: string;
}

export interface KhatmaPlanProgress extends KhatmaPlan {
  totalJuz: number;
  totalRub: number;
  totalPages: number;
  remainingRub: number;
  percent: number;
  daysTotal: number;
  daysElapsed: number;
  daysRemaining: number;
  dailyRubTarget: number;
  dailyPagesTarget: number;
  expectedRubByToday: number;
  varianceRub: number;
  status: "completed" | "ahead" | "on_track" | "behind";
  streakDays: number;
  completedJuzs: number[];
  pendingExamJuzs: number[];
  todayAssignment: TodayAssignment | null;
}

export interface KhatmaPresetSpec {
  id: Exclude<KhatmaPresetId, "custom">;
  titleAr: string;
  titleEn: string;
  subtitleAr: string;
  goalKind: KhatmaGoalKind;
  fromJuz: number;
  toJuz: number;
  durationDays: number;
}

export interface JuzExamQuestion {
  track: QuranTrack;
  trackLabelAr: string;
  exactJuzMatch: boolean;
  surah: number | null;
  card: ReturnType<Etude["present"]>;
}

export interface JuzExamSection {
  track: QuranTrack;
  titleAr: string;
  titleEn: string;
  exactCount: number;
  questions: JuzExamQuestion[];
}

export interface JuzExamSession {
  examId: string;
  juz: number;
  juzNameAr: string;
  createdAt: string;
  sections: JuzExamSection[];
  totalQuestions: number;
}

export interface JuzExamSectionScore {
  track: QuranTrack;
  titleAr: string;
  total: number;
  answered: number;
  score: number;
  percent: number;
  passed: boolean;
}

export interface JuzExamRecord {
  id: string;
  juz: number;
  juzNameAr: string;
  planId?: string;
  completedAt: string;
  totalQuestions: number;
  overallPercent: number;
  verdictAr: string;
  passed: boolean;
  sections: JuzExamSectionScore[];
  weakestTrack: QuranTrack | null;
}

export interface CreateKhatmaInput {
  presetId?: KhatmaPresetId;
  title?: string;
  goalKind?: KhatmaGoalKind;
  fromJuz?: number;
  toJuz?: number;
  riwayah?: QiraatRiwayah;
  warshBadal?: WarshBadalMode;
  durationDays?: number;
  startDate?: string;
  targetDate?: string;
  linkedDecks?: string[];
  syncDeckDeadlines?: boolean;
}

interface KhatmaStore {
  plans: KhatmaPlan[];
  exams: JuzExamRecord[];
}

const TRACK_TITLES: Record<QuranTrack, { ar: string; en: string }> = {
  memorization: { ar: "امتحان الحفظ والربط", en: "Memorization & Context" },
  tajweed: { ar: "امتحان أحكام التجويد والقراءات", en: "Tajweed & Qira'at" },
  tadabbur: { ar: "امتحان التدبر والتفسير", en: "Tadabbur & Tafsir" },
};
const TRACKS: readonly QuranTrack[] = ["memorization", "tajweed", "tadabbur"];
const GOAL_KINDS: readonly KhatmaGoalKind[] = ["memorize", "consolidate", "review", "recite", "qiraat", "exam_prep"];
const PRESET_IDS: readonly KhatmaPresetId[] = ["tathbeet_juz_amma", "review_5_juz", "exam_10_juz_month", "full_quran_year", "custom"];
const RIWAYAHS: readonly QiraatRiwayah[] = ["hafs", "warsh", "both"];
const BADAL_MODES: readonly WarshBadalMode[] = ["qasr", "tawassut", "tul", "all"];

export const KHATMA_PRESETS: readonly KhatmaPresetSpec[] = [
  {
    id: "tathbeet_juz_amma",
    titleAr: "تثبيت جزء عمّ",
    titleEn: "Consolidate Juz Amma",
    subtitleAr: "خطة مركزة لترسيخ الجزء ٣٠ مع التدرج إلى امتحان الحفظ والتجويد والتدبر",
    goalKind: "consolidate",
    fromJuz: 30,
    toJuz: 30,
    durationDays: 14,
  },
  {
    id: "review_5_juz",
    titleAr: "مراجعة خمسة أجزاء",
    titleEn: "Review 5 Juz",
    subtitleAr: "برنامج مراجعة مضبوط لخمسة أجزاء متتالية بتوزيع يومي متوازن",
    goalKind: "review",
    fromJuz: 26,
    toJuz: 30,
    durationDays: 15,
  },
  {
    id: "exam_10_juz_month",
    titleAr: "اختبار في عشرة أجزاء بعد شهر",
    titleEn: "10-Juz Exam in 30 Days",
    subtitleAr: "إعداد مكثف لاختبار ١٠ أجزاء بموعد محدد بعد ٣٠ يوماً وتفعيل وضع الامتحان",
    goalKind: "exam_prep",
    fromJuz: 21,
    toJuz: 30,
    durationDays: 30,
  },
  {
    id: "full_quran_year",
    titleAr: "مراجعة القرآن كاملًا خلال سنة",
    titleEn: "Full Quran Revision in a Year",
    subtitleAr: "خطة ٣٠ جزءاً (٢٤٠ ربعاً / ٦٠٤ صفحات) موزعة على ٣٦٥ يوماً بثبات واستدامة",
    goalKind: "review",
    fromJuz: 1,
    toJuz: 30,
    durationDays: 365,
  },
];

const MS_DAY = 86_400_000;
const dateString = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const todayFor = (e: Etude) => dateString(e.dayStart());
const parseDate = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00.000Z`);
const addDays = (start: string, days: number) => new Date(parseDate(start).getTime() + days * MS_DAY).toISOString().slice(0, 10);
const diffDays = (a: string, b: string) => Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / MS_DAY);

function clampJuz(v: unknown, fallback: number): number {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n >= 1 && n <= 30 ? n : fallback;
}

function rubRangeAssignment(startRub1: number, count: number): TodayAssignment | null {
  if (count <= 0) return null;
  const fromIdx = Math.max(0, Math.min(239, startRub1 - 1));
  const endIdx = Math.max(fromIdx, Math.min(239, fromIdx + Math.max(1, Math.round(count)) - 1));
  const [fromSurah, fromAyah] = RUB_STARTS[fromIdx];
  let toSurah = 114;
  let toAyah = SURAHS[113].ayahCount;
  if (endIdx < 239) {
    const [ns, na] = RUB_STARTS[endIdx + 1];
    if (na > 1) {
      toSurah = ns;
      toAyah = na - 1;
    } else {
      toSurah = Math.max(1, ns - 1);
      toAyah = SURAHS[toSurah - 1].ayahCount;
    }
  }
  const fromJuz = Math.floor(fromIdx / 8) + 1;
  const toJuz = Math.floor(endIdx / 8) + 1;
  const fromSurahAr = SURAHS[fromSurah - 1].nameAr;
  const toSurahAr = SURAHS[toSurah - 1].nameAr;
  const rubCount = endIdx - fromIdx + 1;
  const pagesApprox = Math.max(1, Math.round(rubCount * 2.5 * 10) / 10);
  const labelAr =
    fromSurah === toSurah
      ? `الجزء ${fromJuz} · سورة ${fromSurahAr} (${fromAyah}–${toAyah})`
      : `الجزء ${fromJuz}${toJuz !== fromJuz ? `–${toJuz}` : ""} · من سورة ${fromSurahAr} (${fromAyah}) إلى ${toSurahAr} (${toAyah})`;
  return { fromJuz, toJuz, fromSurah, fromSurahAr, fromAyah, toSurah, toSurahAr, toAyah, rubCount, pagesApprox, labelAr };
}

const isRecord = (v: unknown): v is Record<string, any> => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown, max = 1000) => (typeof v === "string" ? v.slice(0, max) : "");
const intIn = (v: unknown, min: number, max: number) => {
  const n = Number(v);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
};
const numIn = (v: unknown, min: number, max: number, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n * 100) / 100)) : fallback;
};
const oneOf = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);
const validDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));

function safePlan(raw: unknown): KhatmaPlan | null {
  if (!isRecord(raw)) return null;
  const id = text(raw.id, 200);
  const title = text(raw.title, 500);
  const fromJuz = intIn(raw.fromJuz, 1, 30);
  const toJuz = intIn(raw.toJuz, 1, 30);
  if (!id || !title || fromJuz === null || toJuz === null || toJuz < fromJuz) return null;
  if (!validDate(raw.startDate) || !validDate(raw.targetDate) || raw.targetDate < raw.startDate) return null;
  const logs = (Array.isArray(raw.logs) ? raw.logs : []).flatMap((x): KhatmaLog[] => {
    if (!isRecord(x) || !validDate(x.date)) return [];
    const note = typeof x.note === "string" && x.note.trim() ? x.note.slice(0, 2000) : undefined;
    return [{ date: x.date, rub: numIn(x.rub, 0, 10_000, 0), ...(note ? { note } : {}) }];
  });
  return {
    id,
    title,
    presetId: oneOf(raw.presetId, PRESET_IDS, "custom"),
    goalKind: oneOf(raw.goalKind, GOAL_KINDS, "review"),
    fromJuz,
    toJuz,
    riwayah: oneOf(raw.riwayah, RIWAYAHS, "hafs"),
    warshBadal: oneOf(raw.warshBadal, BADAL_MODES, "qasr"),
    startDate: raw.startDate,
    targetDate: raw.targetDate,
    linkedDecks: (Array.isArray(raw.linkedDecks) ? raw.linkedDecks : [])
      .filter((x: unknown): x is string => typeof x === "string")
      .map((x) => x.slice(0, 500))
      .slice(0, 500),
    completedRub: numIn(raw.completedRub, 0, (toJuz - fromJuz + 1) * 8, 0),
    baselineRub: numIn(raw.baselineRub, 0, (toJuz - fromJuz + 1) * 8, 0),
    logs: logs.slice(-5000),
    active: raw.active !== false,
    createdAt: text(raw.createdAt, 64),
    updatedAt: text(raw.updatedAt, 64),
  };
}

function safeExam(raw: unknown): JuzExamRecord | null {
  if (!isRecord(raw)) return null;
  const id = text(raw.id, 200);
  const juz = intIn(raw.juz, 1, 30);
  if (!id || juz === null) return null;
  const sections = (Array.isArray(raw.sections) ? raw.sections : []).flatMap((x): JuzExamSectionScore[] => {
    if (!isRecord(x) || !TRACKS.includes(x.track)) return [];
    const track = x.track as QuranTrack;
    return [
      {
        track,
        titleAr: text(x.titleAr) || TRACK_TITLES[track].ar,
        total: numIn(x.total, 0, 10_000, 0),
        answered: numIn(x.answered, 0, 10_000, 0),
        score: numIn(x.score, 0, 1, 0),
        percent: numIn(x.percent, 0, 100, 0),
        passed: x.passed === true,
      },
    ];
  });
  const planId = text(raw.planId, 200);
  return {
    id,
    juz,
    juzNameAr: text(raw.juzNameAr) || JUZS[juz - 1].nameAr,
    ...(planId ? { planId } : {}),
    completedAt: text(raw.completedAt, 64),
    totalQuestions: numIn(raw.totalQuestions, 0, 10_000, sections.reduce((n, s) => n + s.total, 0)),
    overallPercent: numIn(raw.overallPercent, 0, 100, 0),
    verdictAr: text(raw.verdictAr),
    passed: raw.passed === true,
    sections,
    weakestTrack: TRACKS.includes(raw.weakestTrack) ? raw.weakestTrack : null,
  };
}

/** Keeps synced or stored Khatma data in the shape the planner expects. */
export function sanitizeKhatmaStore(raw: unknown): KhatmaStore {
  const store = isRecord(raw) ? raw : {};
  const plans = (Array.isArray(store.plans) ? store.plans : []).flatMap((p: unknown): KhatmaPlan[] => {
    const safe = safePlan(p);
    return safe ? [safe] : [];
  });
  const exams = (Array.isArray(store.exams) ? store.exams : []).flatMap((x: unknown): JuzExamRecord[] => {
    const safe = safeExam(x);
    return safe ? [safe] : [];
  });
  return { plans: plans.slice(0, 500), exams: exams.slice(0, 200) };
}

function readStore(e: Etude): KhatmaStore {
  return sanitizeKhatmaStore(e.db.setting("khatma", {}));
}

function writeStore(e: Etude, store: KhatmaStore) {
  e.db.setSetting("khatma", { plans: store.plans, exams: store.exams.slice(0, 200) });
}

export function computePlanProgress(plan: KhatmaPlan, exams: JuzExamRecord[], today = dateString(new Date())): KhatmaPlanProgress {
  const totalJuz = Math.max(1, plan.toJuz - plan.fromJuz + 1);
  const totalRub = totalJuz * 8;
  const totalPages = Math.max(1, JUZS[plan.toJuz - 1].endPage - JUZS[plan.fromJuz - 1].startPage + 1);
  const completedRub = Math.max(0, Math.min(totalRub, Number(plan.completedRub) || 0));
  const baselineRub = Math.min(completedRub, Math.max(0, Number(plan.baselineRub) || 0));
  const remainingRub = Math.max(0, Math.round((totalRub - completedRub) * 100) / 100);
  const percent = Math.round((completedRub / totalRub) * 1000) / 10;

  const daysTotal = Math.max(1, diffDays(plan.startDate, plan.targetDate) + 1);
  const rawElapsed = diffDays(plan.startDate, today) + 1;
  const daysElapsed = Math.max(0, Math.min(daysTotal, rawElapsed));
  const daysRemaining = Math.max(1, diffDays(today, plan.targetDate) + 1);

  const dailyRubTarget = Math.round((remainingRub > 0 ? remainingRub / daysRemaining : totalRub / daysTotal) * 100) / 100;
  const dailyPagesTarget = Math.round(((dailyRubTarget / totalRub) * totalPages) * 10) / 10;
  const expectedRubByToday = Math.round(Math.min(totalRub, baselineRub + ((totalRub - baselineRub) / daysTotal) * daysElapsed) * 100) / 100;
  const varianceRub = Math.round((completedRub - expectedRubByToday) * 100) / 100;

  let status: KhatmaPlanProgress["status"] = "on_track";
  if (remainingRub <= 0) status = "completed";
  else if (varianceRub >= Math.max(0.5, dailyRubTarget * 0.5)) status = "ahead";
  else if (varianceRub <= -Math.max(1, dailyRubTarget)) status = "behind";

  const completedJuzs: number[] = [];
  const fullJuzDone = Math.floor(completedRub / 8);
  for (let i = 0; i < fullJuzDone && plan.fromJuz + i <= plan.toJuz; i++) {
    completedJuzs.push(plan.fromJuz + i);
  }
  const passedJuzSet = new Set(exams.filter((x) => x.passed && (!x.planId || x.planId === plan.id)).map((x) => x.juz));
  const pendingExamJuzs = completedJuzs.filter((j) => !passedJuzSet.has(j));

  const logDates = new Set(plan.logs.map((l) => l.date));
  let streakDays = 0;
  let cursor = logDates.has(today) ? today : addDays(today, -1);
  while (logDates.has(cursor)) {
    streakDays++;
    cursor = addDays(cursor, -1);
  }

  const nextRubInPlan = (plan.fromJuz - 1) * 8 + 1 + Math.floor(completedRub);
  const todayAssignment = remainingRub > 0 ? rubRangeAssignment(nextRubInPlan, Math.max(1, Math.ceil(dailyRubTarget))) : null;

  return {
    ...plan,
    baselineRub,
    completedRub,
    totalJuz,
    totalRub,
    totalPages,
    remainingRub,
    percent,
    daysTotal,
    daysElapsed,
    daysRemaining,
    dailyRubTarget,
    dailyPagesTarget,
    expectedRubByToday,
    varianceRub,
    status,
    streakDays,
    completedJuzs,
    pendingExamJuzs,
    todayAssignment,
  };
}

export function listKhatmaOverview(e: Etude, today = todayFor(e)) {
  const store = readStore(e);
  const plans = store.plans.map((p) => computePlanProgress(p, store.exams, today));
  return {
    presets: KHATMA_PRESETS,
    plans,
    exams: store.exams,
    surahGroups: SURAH_GROUPS,
    juzs: JUZS,
  };
}

export function createKhatmaPlan(e: Etude, input: CreateKhatmaInput): KhatmaPlanProgress {
  const preset = input.presetId && input.presetId !== "custom" ? KHATMA_PRESETS.find((p) => p.id === input.presetId) : undefined;
  const fromJuz = clampJuz(input.fromJuz, preset?.fromJuz ?? 30);
  const toJuzRaw = clampJuz(input.toJuz, preset?.toJuz ?? fromJuz);
  const toJuz = Math.max(fromJuz, toJuzRaw);
  const goalKind: KhatmaGoalKind = input.goalKind ?? preset?.goalKind ?? "review";
  const durationDays = Math.max(1, Math.min(1825, Math.trunc(Number(input.durationDays ?? preset?.durationDays ?? 30))));
  const today = todayFor(e);
  const startDate = input.startDate && /^\d{4}-\d{2}-\d{2}$/.test(input.startDate) ? input.startDate : today;
  const targetDate =
    input.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(input.targetDate)
      ? input.targetDate
      : addDays(startDate, durationDays - 1);
  if (parseDate(targetDate) < parseDate(startDate)) throw new Error("targetDate must be on or after startDate");

  const defaultTitle =
    preset && fromJuz === preset.fromJuz && toJuz === preset.toJuz
      ? preset.titleAr
      : fromJuz === toJuz
        ? `${goalKind === "consolidate" ? "تثبيت" : goalKind === "memorize" ? "حفظ" : "مراجعة"} الجزء ${fromJuz}`
        : `${goalKind === "exam_prep" ? "اختبار" : "مراجعة"} الأجزاء ${fromJuz}–${toJuz}`;

  const nowIso = new Date().toISOString();
  const plan: KhatmaPlan = {
    id: `plan-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title: String(input.title || "").trim() || defaultTitle,
    presetId: preset?.id ?? "custom",
    goalKind,
    fromJuz,
    toJuz,
    riwayah: input.riwayah ?? "hafs",
    warshBadal: input.warshBadal ?? "qasr",
    startDate,
    targetDate,
    linkedDecks: Array.isArray(input.linkedDecks) ? input.linkedDecks.map((d) => String(d).trim()).filter(Boolean) : [],
    completedRub: 0,
    baselineRub: 0,
    logs: [],
    active: true,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const store = readStore(e);
  store.plans.unshift(plan);
  writeStore(e, store);

  if (input.syncDeckDeadlines && plan.linkedDecks.length) {
    const deadlineIso = new Date(`${plan.targetDate}T20:00:00.000Z`).toISOString();
    const desiredRetention = goalKind === "consolidate" || goalKind === "exam_prep" ? 0.93 : 0.9;
    for (const d of plan.linkedDecks) {
      try {
        e.updateDeck(d, { config: { deadline: deadlineIso, desiredRetention } });
      } catch {
        // Skip uncreated decks cleanly.
      }
    }
  }
  return computePlanProgress(plan, store.exams, today);
}

export function logKhatmaProgress(e: Etude, planId: string, opts: { rub?: number; juzCompleted?: number; date?: string; note?: string }): KhatmaPlanProgress {
  const store = readStore(e);
  const plan = store.plans.find((p) => p.id === planId);
  if (!plan) throw new Error(`unknown khatma plan "${planId}"`);
  const totalRub = (plan.toJuz - plan.fromJuz + 1) * 8;
  const date = opts.date && /^\d{4}-\d{2}-\d{2}$/.test(opts.date) ? opts.date : todayFor(e);
  let addedRub = Number(opts.rub ?? 0);
  if (opts.juzCompleted && opts.juzCompleted >= plan.fromJuz && opts.juzCompleted <= plan.toJuz) {
    const targetCompleted = (opts.juzCompleted - plan.fromJuz + 1) * 8;
    addedRub = Math.max(0, targetCompleted - plan.completedRub);
  }
  if (!(addedRub > 0)) addedRub = 1;
  plan.completedRub = Math.min(totalRub, Math.round((plan.completedRub + addedRub) * 100) / 100);
  plan.logs.push({ date, rub: addedRub, ...(opts.note ? { note: String(opts.note).trim() } : {}) });
  plan.updatedAt = new Date().toISOString();
  writeStore(e, store);
  return computePlanProgress(plan, store.exams, date);
}

export function rebalanceKhatmaPlan(e: Etude, planId: string, opts: { targetDate?: string; today?: string } = {}): KhatmaPlanProgress {
  const store = readStore(e);
  const plan = store.plans.find((p) => p.id === planId);
  if (!plan) throw new Error(`unknown khatma plan "${planId}"`);
  const today = opts.today && /^\d{4}-\d{2}-\d{2}$/.test(opts.today) ? opts.today : todayFor(e);
  if (opts.targetDate && /^\d{4}-\d{2}-\d{2}$/.test(opts.targetDate)) {
    plan.targetDate = opts.targetDate;
  } else if (parseDate(plan.targetDate) < parseDate(today)) {
    plan.targetDate = addDays(today, Math.max(1, Math.ceil(((plan.toJuz - plan.fromJuz + 1) * 8 - plan.completedRub) / 2)));
  }
  plan.startDate = today;
  plan.baselineRub = plan.completedRub;
  // Measure expected progress from what was already done when the new window starts.
  const prog = computePlanProgress(plan, store.exams, today);
  if (prog.remainingRub > 0 && plan.linkedDecks.length) {
    const deadlineIso = new Date(`${plan.targetDate}T20:00:00.000Z`).toISOString();
    for (const d of plan.linkedDecks) {
      try {
        e.updateDeck(d, { config: { deadline: deadlineIso } });
      } catch {}
    }
  }
  plan.updatedAt = new Date().toISOString();
  writeStore(e, store);
  return computePlanProgress(plan, store.exams, today);
}

export function deleteKhatmaPlan(e: Etude, planId: string): boolean {
  const store = readStore(e);
  const before = store.plans.length;
  store.plans = store.plans.filter((p) => p.id !== planId);
  if (store.plans.length === before) return false;
  writeStore(e, store);
  return true;
}

export function buildJuzExam(
  e: Etude,
  opts: { juz: number; perSection?: number; deck?: string; sections?: QuranTrack[]; includeFallback?: boolean },
): JuzExamSession {
  const juz = clampJuz(opts.juz, 30);
  const juzMeta = JUZS[juz - 1];
  const perSection = Math.max(1, Math.min(20, Math.trunc(Number(opts.perSection ?? 4))));
  const wantedSections: QuranTrack[] = opts.sections?.length ? opts.sections : ["memorization", "tajweed", "tadabbur"];
  const includeFallback = opts.includeFallback !== false;

  const pendingMedia = e.pendingMediaItemIds();
  const rows = e.db.all<CardRow & { type: string; tags: string; fields: string; deck: string }>(
    `SELECT c.*, i.type, i.tags, i.fields, d.name AS deck
     FROM cards c
     JOIN items i ON i.id = c.item_id
     JOIN decks d ON d.id = i.deck_id
     WHERE i.archived = 0 AND c.suspended = 0 AND d.archived = 0`,
  );

  const watchDecks = new Map<string, boolean>();
  const isWatch = (deck: string) => {
    if (!watchDecks.has(deck)) watchDecks.set(deck, e.configFor(deck).mode === "watch");
    return watchDecks.get(deck)!;
  };

  const exactPools: Record<QuranTrack, { row: (typeof rows)[number]; surah: number | null; exactJuzMatch: boolean }[]> = {
    memorization: [],
    tajweed: [],
    tadabbur: [],
  };
  const fallbackPools: Record<QuranTrack, { row: (typeof rows)[number]; surah: number | null; exactJuzMatch: boolean }[]> = {
    memorization: [],
    tajweed: [],
    tadabbur: [],
  };

  for (const row of rows) {
    if (isWatch(row.deck) || pendingMedia.has(row.item_id)) continue;
    if (opts.deck && row.deck !== opts.deck && !row.deck.startsWith(opts.deck + "::")) continue;
    const tags = JSON.parse(row.tags || "[]") as string[];
    const fields = JSON.parse(row.fields || "{}") as Record<string, unknown>;
    const track = classifyQuranTrack({ type: row.type, tags, deck: row.deck });
    if (!track) continue;
    const meta = extractSurahAndJuz({ type: row.type, tags, fields, deck: row.deck });
    const exact = meta.juzs.includes(juz);
    if (exact) exactPools[track].push({ row, surah: meta.surah, exactJuzMatch: true });
    else if (includeFallback) fallbackPools[track].push({ row, surah: meta.surah, exactJuzMatch: false });
  }

  const shuffle = <T>(arr: T[]): T[] => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const sections: JuzExamSection[] = wantedSections.map((track) => {
    const exact = shuffle(exactPools[track]);
    const extra = includeFallback ? shuffle(fallbackPools[track]) : [];
    const chosen = [...exact, ...extra].slice(0, perSection);
    return {
      track,
      titleAr: TRACK_TITLES[track].ar,
      titleEn: TRACK_TITLES[track].en,
      exactCount: Math.min(exact.length, chosen.length),
      questions: chosen.map((c) => ({
        track,
        trackLabelAr: TRACK_TITLES[track].ar,
        exactJuzMatch: c.exactJuzMatch,
        surah: c.surah,
        card: e.present(c.row.id),
      })),
    };
  });

  return {
    examId: `exam-${juz}-${Date.now().toString(36)}`,
    juz,
    juzNameAr: juzMeta.nameAr,
    createdAt: new Date().toISOString(),
    sections,
    totalQuestions: sections.reduce((sum, s) => sum + s.questions.length, 0),
  };
}

export function completeJuzExam(
  e: Etude,
  input: { juz: number; planId?: string; answers: { track: QuranTrack; cardId?: number; score: number }[] },
): JuzExamRecord {
  const juz = clampJuz(input.juz, 30);
  const juzMeta = JUZS[juz - 1];
  const answers = Array.isArray(input.answers) ? input.answers : [];
  const tracks: QuranTrack[] = ["memorization", "tajweed", "tadabbur"];

  const sections: JuzExamSectionScore[] = tracks
    .map((track) => {
      const list = answers.filter((a) => a.track === track);
      if (!list.length) return null;
      const avg = list.reduce((s, a) => s + Math.max(0, Math.min(1, Number(a.score) || 0)), 0) / list.length;
      const percent = Math.round(avg * 100);
      return {
        track,
        titleAr: TRACK_TITLES[track].ar,
        total: list.length,
        answered: list.length,
        score: Math.round(avg * 1000) / 1000,
        percent,
        passed: percent >= 70,
      };
    })
    .filter((s): s is JuzExamSectionScore => !!s);

  const totalQuestions = sections.reduce((sum, s) => sum + s.total, 0);
  const weightedSum = sections.reduce((sum, s) => sum + s.score * s.total, 0);
  const overallPercent = totalQuestions ? Math.round((weightedSum / totalQuestions) * 100) : 0;
  const passed = totalQuestions > 0 && overallPercent >= 75 && sections.every((s) => s.percent >= 60);
  const weakest = sections.length ? [...sections].sort((a, b) => a.percent - b.percent)[0] : null;
  const verdictAr =
    overallPercent >= 85 && passed
      ? "متقن ومؤهل للانتقال إلى الجزء التالي"
      : passed
        ? "ناجح — يُنصح بمراجعة المسار الأقل درجة لتثبيته"
        : "يحتاج إلى مزيد من التثبيت والمراجعة قبل الانتقال";

  const record: JuzExamRecord = {
    id: `exrec-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    juz,
    juzNameAr: juzMeta.nameAr,
    ...(input.planId ? { planId: input.planId } : {}),
    completedAt: new Date().toISOString(),
    totalQuestions,
    overallPercent,
    verdictAr,
    passed,
    sections,
    weakestTrack: weakest && weakest.percent < 85 ? weakest.track : null,
  };

  const store = readStore(e);
  store.exams.unshift(record);
  writeStore(e, store);
  return record;
}
