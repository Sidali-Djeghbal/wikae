const mode = fields.mode === "frequency" ? "frequency" : "distinctive_focus";
const s = typeof study !== "undefined" && study ? study : null;
const lastRating = s && s.lastRating ? Number(s.lastRating) : null;
const reps = s ? Number(s.reps || 0) : 0;

const TIER_MAP = {
  1: { key: "again", label: "مسار التثبيت المركّز · بناءً على تقييمك السابق «مجدداً»" },
  2: { key: "hard", label: "مسار تقوية التمييز · بناءً على تقييمك السابق «صعب»" },
  3: { key: "good", label: "مسار المقارنة التحليلية · بناءً على تقييمك السابق «جيد»" },
  4: { key: "easy", label: "تحدي الإتقان والدقة · بناءً على تقييمك السابق «سهل»" },
};

const tierInfo = lastRating && TIER_MAP[lastRating] ? TIER_MAP[lastRating] : { key: "initial", label: "العرض الأساسي · أول تقييم للبطاقة" };
const rawTiers = fields.tiers && typeof fields.tiers === "object" ? fields.tiers : null;

function pickTierVariant(tMap, tKey) {
  if (!tMap || tKey === "initial") return null;
  const fallbacks = {
    again: ["again", "hard"],
    hard: ["hard", "again"],
    good: ["good", "hard"],
    easy: ["easy", "good"],
  };
  for (const cand of fallbacks[tKey] || [tKey]) {
    const entry = tMap[cand];
    if (!entry) continue;
    if (Array.isArray(entry) && entry.length) {
      return entry[rng.int(0, entry.length - 1)];
    }
    if (typeof entry === "object" && entry.prompt && Array.isArray(entry.options)) {
      return entry;
    }
  }
  return null;
}

const activeTier = pickTierVariant(rawTiers, tierInfo.key);
const activePrompt = activeTier && activeTier.prompt ? String(activeTier.prompt) : String(fields.prompt || "");
const rawOpts = Array.isArray(activeTier?.options) ? activeTier.options : Array.isArray(fields.options) ? fields.options : [];
const opts = rng.shuffle(
  rawOpts
    .map((o, i) => typeof o === "string"
      ? { id: "s" + i, text: o, correct: i === 0, why: "" }
      : { id: String(o?.id || "s" + i), text: String(o?.text || ""), correct: !!o?.correct, why: String(o?.why || "") })
    .filter((o) => o.text),
);
const correctId = opts.find((o) => o.correct)?.id || opts[0]?.id || "";
const comparisons = Array.isArray(activeTier?.surahComparisons)
  ? activeTier.surahComparisons
  : Array.isArray(fields.surahComparisons)
    ? fields.surahComparisons
    : [];
const activeSummary = activeTier && activeTier.summary ? String(activeTier.summary) : String(fields.summary || "");

return {
  view: {
    mode,
    prophetAr: String(fields.prophetAr || "موسى عليه السلام"),
    surah: String(activeTier?.surah || fields.surah || ""),
    prompt: activePrompt,
    adaptiveTier: {
      code: tierInfo.key,
      label: tierInfo.label,
      lastRating,
      reps,
    },
    options: opts.map(({ id, text }) => ({ id, text })),
  },
  key: {
    correctId,
    whys: Object.fromEntries(opts.filter((o) => o.why).map((o) => [o.id, o.why])),
    totalMentions: String(fields.totalMentions || ""),
    surahComparisons: comparisons,
    summary: activeSummary,
  },
};
