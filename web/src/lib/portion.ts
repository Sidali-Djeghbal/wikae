// A daily amount the way a hafiz counts it: whole pages and lines, 15 lines to a page.
const COUNT = ["", "", "", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثني عشر", "ثلاثة عشر", "أربعة عشر"];

/** `subject` picks the Arabic nominative (صفحتان); otherwise the form after a noun or preposition (صفحتين). */
export function formatPortion(pages: number, arabic: boolean, subject = false): string {
  const all = Math.max(1, Math.round(pages * 15)), p = Math.floor(all / 15), l = all % 15;
  if (!arabic) return [p && `${p} page${p > 1 ? "s" : ""}`, l && `${l} line${l > 1 ? "s" : ""}`].filter(Boolean).join(" and ");
  const pageText = p === 1 ? "صفحة" : p === 2 ? (subject ? "صفحتان" : "صفحتين") : `${p} ${p % 100 >= 3 && p % 100 <= 10 ? "صفحات" : "صفحة"}`;
  const lineText = l === 1 ? "سطر" : l === 2 ? (subject ? "سطران" : "سطرين") : `${subject && l === 12 ? "اثنا عشر" : COUNT[l]} ${l > 10 ? "سطراً" : "أسطر"}`;
  return [p && pageText, l && lineText].filter(Boolean).join(" و");
}
