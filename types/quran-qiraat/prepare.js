const SURAH_NAMES = [
  "الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس",
  "هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه",
  "الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم",
  "لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر",
  "فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق",
  "الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة",
  "الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج",
  "نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس",
  "التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد",
  "الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات",
  "القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر",
  "المسد","الإخلاص","الفلق","الناس"
];
const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
function toAsciiDigits(s) { return String(s || "").replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))); }
function surahName(val) {
  const s = toAsciiDigits(val).trim();
  const n = Number(s);
  if (Number.isInteger(n) && n >= 1 && n <= 114) return SURAH_NAMES[n - 1];
  const norm = std.normalize(s).replace(/^سوره\s+/, "");
  const idx = SURAH_NAMES.findIndex((x) => std.normalize(x) === norm);
  return idx >= 0 ? SURAH_NAMES[idx] : String(val || "");
}

const RIWAYAH_NAMES = { hafs: "حفص عن عاصم", warsh: "ورش عن نافع", all: "الجمع بين الروايات" };
const TARIQ_NAMES = { shatibiyyah: "طريق الشاطبية", tayyibah: "طريق طيبة النشر", azraq: "طريق الأزرق", asbahani: "طريق الأصبهاني", all: "جميع الطرق" };
const BADAL_NAMES = { qasr: "قصر البدل (٢)", tawassut: "توسط البدل (٤)", tul: "طول البدل (٦)", all: "جميع الأوجه" };

const s = typeof study !== "undefined" && study ? study : null;
const mode = fields.mode === "riwayah_compare" ? "riwayah_compare" : "tahrirat";
const baseBadalTarget = ["qasr", "tawassut", "tul", "all"].includes(fields.badalTarget) ? fields.badalTarget : "all";
const badalTarget = s && ["qasr", "tawassut", "tul"].includes(s.badal) && baseBadalTarget === "all" ? s.badal : baseBadalTarget;
const sessionLabel = s && s.riwayah
  ? [RIWAYAH_NAMES[s.riwayah] || s.riwayah, s.tariq && s.tariq !== "all" ? TARIQ_NAMES[s.tariq] : "", s.tariq === "azraq" && s.badal && s.badal !== "all" ? BADAL_NAMES[s.badal] : ""].filter(Boolean).join(" · ")
  : "";
const rawOpts = Array.isArray(fields.awjuhOptions) ? fields.awjuhOptions : [];
const opts = rawOpts.map((o, i) => ({
  id: String(o?.id || "w" + i),
  label: String(o?.label || o?.text || ""),
  detail: String(o?.detail || ""),
  badal: String(o?.badal || ""),
  permissible: typeof o?.permissible === "boolean" ? o.permissible : !!o?.correct,
  reason: String(o?.reason || o?.why || ""),
})).filter((o) => o.label);
const shuffled = rng.shuffle(opts);
const correct = shuffled.filter((o) => o.permissible).map((o) => o.id);
if (!correct.length && shuffled.length) {
  shuffled[0].permissible = true;
  correct.push(shuffled[0].id);
}

const badalRules = Array.isArray(fields.badalRules) ? fields.badalRules : [];
const khilafWords = Array.isArray(fields.khilafWords) ? fields.khilafWords.map((w) => String(w || "").trim()).filter(Boolean) : [];
const matrix = Array.isArray(fields.comparisonMatrix) ? fields.comparisonMatrix : [];

return {
  view: {
    mode,
    riwayah: String(fields.riwayah || "ورش عن نافع (الأزرق)"),
    sessionRiwayah: s?.riwayah || "",
    sessionTariq: s?.tariq || "",
    sessionBadal: s?.badal || "",
    sessionLabel,
    surahNameAr: surahName(fields.surah),
    ayah: Number(toAsciiDigits(fields.ayah)) || 1,
    ayahText: String(fields.ayahText || ""),
    khilafWords,
    badalTarget,
    badalRules,
    prompt: String(fields.prompt || "اختر جميع الأوجه الجائزة في هذا الموضع:"),
    options: shuffled.map(({ id, label, detail, badal }) => ({ id, label, detail, badal })),
    multiple: mode === "tahrirat" || correct.length > 1,
  },
  key: {
    correct,
    reasons: Object.fromEntries(shuffled.filter((o) => o.reason).map((o) => [o.id, o.reason])),
    permissibleMap: Object.fromEntries(shuffled.map((o) => [o.id, o.permissible])),
    comparisonMatrix: matrix,
    explanation: String(fields.explanation || ""),
  },
};

