import { SURAH_GROUPS } from "../../core/quran.ts";
import type { CreateKhatmaInput, KhatmaGoalKind, KhatmaPresetId, QiraatRiwayah, WarshBadalMode } from "../../core/khatma.ts";
import { command, group, CliError, YES_FLAG } from "../registry.ts";

group({
  name: "quran",
  summary: "Personal Khatma/revision plans, Juz completion exams, and Surah groups.",
  defaultVerb: "overview",
});

command({
  name: "quran overview",
  summary: "List Khatma plans, presets, exam history, Juz boundaries, and Surah groups.",
  examples: ["etude quran overview"],
  output: "{ presets, plans, exams, surahGroups, juzs }",
  run: (ctx) => ctx.e.quranOverview(),
});

command({
  name: "quran groups",
  summary: "List curated Quran Surah groups (Hawamim, Alif-Lam-Ra, Qul, Musabbihat, etc.).",
  examples: ["etude quran groups"],
  output: "{ groups }",
  run: () => ({ groups: SURAH_GROUPS }),
});

command({
  name: "quran plan",
  summary: "Create a personal Khatma or revision goal plan.",
  flags: [
    { name: "preset", type: "string", description: "Preset id (tathbeet_juz_amma, review_5_juz, exam_10_juz_month, full_quran_year, custom).", values: ["tathbeet_juz_amma", "review_5_juz", "exam_10_juz_month", "full_quran_year", "custom"], placeholder: "PRESET" },
    { name: "title", type: "string", description: "Plan title.", placeholder: "TEXT" },
    { name: "goal", type: "string", description: "Goal kind.", values: ["memorize", "consolidate", "review", "recite", "qiraat", "exam_prep"] },
    { name: "from-juz", type: "number", description: "Starting Juz (1-30)." },
    { name: "to-juz", type: "number", description: "Ending Juz (1-30)." },
    { name: "days", type: "number", description: "Duration in days." },
    { name: "riwayah", type: "string", description: "Riwayah.", values: ["hafs", "warsh", "both"], default: "hafs" },
    { name: "badal", type: "string", description: "Warsh Badal length policy.", values: ["qasr", "tawassut", "tul", "all"], default: "qasr" },
    { name: "deck", type: "string", multiple: true, description: "Linked deck name (repeatable).", placeholder: "DECK" },
    { name: "sync-deadlines", type: "boolean", description: "Apply the target date as an exam deadline on linked decks." },
  ],
  writes: true,
  dryRun: true,
  examples: [
    "etude quran plan --preset tathbeet_juz_amma",
    "etude quran plan --preset exam_10_juz_month --from-juz 21 --to-juz 30 --days 30",
    "etude quran plan --preset full_quran_year --riwayah warsh --badal tawassut",
  ],
  output: "{ id, title, dailyRubTarget, todayAssignment, ... }",
  run(ctx) {
    const input: CreateKhatmaInput = {
      presetId: (ctx.flags.preset as KhatmaPresetId | undefined) ?? "custom",
      title: ctx.flags.title,
      goalKind: ctx.flags.goal as KhatmaGoalKind | undefined,
      fromJuz: ctx.flags["from-juz"],
      toJuz: ctx.flags["to-juz"],
      durationDays: ctx.flags.days,
      riwayah: ctx.flags.riwayah as QiraatRiwayah | undefined,
      warshBadal: ctx.flags.badal as WarshBadalMode | undefined,
      linkedDecks: ctx.flags.deck,
      syncDeckDeadlines: !!ctx.flags["sync-deadlines"],
    };
    return ctx.e.createKhatmaPlan(input);
  },
});

command({
  name: "quran log",
  summary: "Log progress on a Khatma plan (in quarters/rub' or by finished Juz).",
  args: [{ name: "id", description: "Khatma plan id.", required: true }],
  flags: [
    { name: "rub", type: "number", description: "Number of quarters (rub') completed." },
    { name: "juz", type: "number", description: "Mark up through this Juz number completed." },
    { name: "note", type: "string", description: "Optional note.", placeholder: "TEXT" },
  ],
  writes: true,
  dryRun: true,
  examples: ["etude quran log plan-abc --rub 2"],
  output: "{ id, percent, status, pendingExamJuzs, todayAssignment }",
  run: (ctx) => ctx.e.logKhatmaProgress(String(ctx.args.id), { rub: ctx.flags.rub, juzCompleted: ctx.flags.juz, note: ctx.flags.note }),
});

command({
  name: "quran rebalance",
  summary: "Recalculate a Khatma plan pace from today forward.",
  args: [{ name: "id", description: "Khatma plan id.", required: true }],
  flags: [{ name: "target-date", type: "string", description: "New target YYYY-MM-DD date.", placeholder: "DATE" }],
  writes: true,
  dryRun: true,
  examples: ["etude quran rebalance plan-abc"],
  output: "{ id, dailyRubTarget, targetDate, status }",
  run: (ctx) => ctx.e.rebalanceKhatmaPlan(String(ctx.args.id), { targetDate: ctx.flags["target-date"] }),
});

command({
  name: "quran delete",
  summary: "Delete a Khatma plan.",
  args: [{ name: "id", description: "Khatma plan id.", required: true }],
  flags: [YES_FLAG],
  writes: true,
  confirm: true,
  dryRun: true,
  examples: ["etude quran delete plan-abc --yes"],
  output: "{ deleted: true }",
  run(ctx) {
    const ok = ctx.e.deleteKhatmaPlan(String(ctx.args.id));
    if (!ok) throw new CliError(`unknown khatma plan "${ctx.args.id}"`, "not_found");
    return { deleted: true };
  },
});

command({
  name: "quran exam",
  summary: "Generate a 3-pillar Juz completion card exam (memorization, tajweed, tadabbur).",
  args: [{ name: "juz", description: "Juz number (1-30).", required: true }],
  flags: [
    { name: "per-section", type: "number", description: "Cards per section (default 4).", default: 4 },
    { name: "deck", type: "string", description: "Restrict cards to this deck.", placeholder: "DECK" },
    { name: "no-fallback", type: "boolean", description: "Only include cards matched directly to the Juz." },
  ],
  examples: ["etude quran exam 30", "etude quran exam 30 --per-section 5"],
  output: "{ examId, juz, juzNameAr, sections, totalQuestions }",
  run(ctx) {
    const juz = Number(ctx.args.juz);
    if (!Number.isInteger(juz) || juz < 1 || juz > 30) throw new CliError("juz must be 1..30", "validation");
    return ctx.e.startJuzExam({
      juz,
      perSection: ctx.flags["per-section"],
      deck: ctx.flags.deck,
      includeFallback: !ctx.flags["no-fallback"],
    });
  },
});

