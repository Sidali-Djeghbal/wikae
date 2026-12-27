// The Khatma planner's arithmetic, as in src/core/khatma.ts (computePlanProgress), counted in days
// from the plan's start instead of dates. site/build.ts compares the two and fails if they differ.
const r2 = (n) => Math.round(n * 100) / 100;

/** `day` is the plan's current day, from 1. `pages` is [startPage, endPage] for each juz. */
export function planProgress({ fromJuz, toJuz, days, day, completedRub }, pages) {
  const totalRub = (toJuz - fromJuz + 1) * 8;
  const totalPages = pages[toJuz - 1][1] - pages[fromJuz - 1][0] + 1;
  const done = Math.max(0, Math.min(totalRub, completedRub));
  const remainingRub = Math.max(0, r2(totalRub - done));
  const daysRemaining = Math.max(1, days - day + 1);
  const dailyRub = r2(remainingRub > 0 ? remainingRub / daysRemaining : totalRub / days);
  const dailyPages = Math.round((dailyRub / totalRub) * totalPages * 10) / 10;
  const expected = r2(Math.min(totalRub, (totalRub / days) * Math.min(days, day)));
  const variance = r2(done - expected);
  let status = "on_track";
  if (remainingRub <= 0) status = "completed";
  else if (variance >= Math.max(0.5, dailyRub * 0.5)) status = "ahead";
  else if (variance <= -Math.max(1, dailyRub)) status = "behind";
  return { totalRub, totalPages, remainingRub, daysRemaining, dailyRub, dailyPages, status, percent: Math.round((done / totalRub) * 1000) / 10 };
}

/** A daily amount the way a hafiz counts it: whole pages and lines, 15 lines to a page. */
export function portion(dailyRub, totalRub, totalPages) {
  const all = Math.max(1, Math.round((dailyRub / totalRub) * totalPages * 15));
  return { all, pages: Math.floor(all / 15), lines: all % 15 };
}
const COUNT = ["", "", "", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثني عشر", "ثلاثة عشر", "أربعة عشر"];
export const linesAr = (n, subject) => (n === 1 ? (subject ? "سطر" : "سطراً") : n === 2 ? (subject ? "سطران" : "سطرين") : `${subject && n === 12 ? "اثنا عشر" : COUNT[n]} ${n > 10 ? "سطراً" : "أسطر"}`);
export const pagesAr = (n, subject) => (n === 1 ? "صفحة" : n === 2 ? (subject ? "صفحتان" : "صفحتين") : `${n} ${n % 100 >= 3 && n % 100 <= 10 ? "صفحات" : "صفحة"}`);
/** «8 صفحات وتسعة أسطر». `subject` picks the nominative dual. */
export const portionAr = ({ pages, lines }, subject) => [pages && pagesAr(pages, subject), lines && linesAr(lines, subject)].filter(Boolean).join(" و");
export const portionEn = ({ pages, lines }) => [pages && `${pages} page${pages > 1 ? "s" : ""}`, lines && `${lines} line${lines > 1 ? "s" : ""}`].filter(Boolean).join(" and ");

/** The Juz exam's pass rule (completeJuzExam): 75% overall and no pillar under 60%. */
export function examVerdict(percents) {
  const overall = Math.round(percents.reduce((a, b) => a + b, 0) / percents.length);
  const passed = overall >= 75 && percents.every((p) => p >= 60);
  return { overall, passed, mastered: passed && overall >= 85 };
}
