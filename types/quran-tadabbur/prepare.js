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
function toAsciiDigits(s) {
  return String(s || "").replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
}
function surahNum(val) {
  const s = toAsciiDigits(val).trim();
  const n = Number(s);
  if (Number.isInteger(n) && n >= 1 && n <= 114) return n;
  const norm = std.normalize(s).replace(/^سوره\s+/, "");
  const idx = SURAH_NAMES.findIndex((x) => std.normalize(x) === norm);
  return idx >= 0 ? idx + 1 : 1;
}
function surahName(val) {
  const n = surahNum(val);
  return SURAH_NAMES[n - 1] || String(val || "");
}
function defaultLinks(sNum, ayahNum) {
  const a = Math.max(1, Number(ayahNum) || 1);
  return [
    { title: "التفسير الميسر", url: "https://quran.com/" + sNum + "/" + a + "/tafsirs/ar-tafsir-muyassar" },
    { title: "تفسير السعدي", url: "https://quran.com/" + sNum + "/" + a + "/tafsirs/ar-tafseer-al-saddi" },
    { title: "تفسير ابن كثير", url: "https://quran.com/" + sNum + "/" + a + "/tafsirs/ar-tafsir-ibn-kathir" },
    { title: "تفسير الطبري والباحث القرآني", url: "https://tafsir.app/" + sNum + "/" + a },
  ];
}

const sNum = surahNum(fields.surah);
const ayahNum = Number(toAsciiDigits(fields.ayah)) || 1;
const mode = fields.mode === "sabab_nuzul" || fields.mode === "tadabbur_reflection" ? fields.mode : "tafsir";
const rawOpts = Array.isArray(fields.options) ? fields.options : [];
const parsedOpts = rawOpts.map((o, i) => {
  if (typeof o === "string") return { id: "o" + i, text: o, correct: i === 0, why: "" };
  return {
    id: String(o?.id || "o" + i),
    text: String(o?.text || o?.label || ""),
    correct: !!o?.correct,
    why: String(o?.why || ""),
  };
}).filter((o) => o.text);
const shuffled = rng.shuffle(parsedOpts);
const correct = shuffled.filter((o) => o.correct).map((o) => o.id);
if (!correct.length && shuffled.length) {
  shuffled[0].correct = true;
  correct.push(shuffled[0].id);
}

const rawLinks = Array.isArray(fields.tafsirLinks) && fields.tafsirLinks.length ? fields.tafsirLinks : defaultLinks(sNum, ayahNum);
const safeLinks = rawLinks
  .map((l) => ({ title: String(l?.title || l?.titleAr || "رابط تفسير"), url: String(l?.url || "").trim() }))
  .filter((l) => /^https:\/\//i.test(l.url));

const view = {
  mode,
  surahNumber: sNum,
  surahNameAr: surahName(sNum),
  ayah: ayahNum,
  ayahText: String(fields.ayahText || ""),
  focusPhrase: String(fields.focusPhrase || ""),
  prompt: String(fields.prompt || (mode === "sabab_nuzul" ? "ما سبب نزول هذه الآية الكريمة؟" : "ما الفهم التفسيري الصحيح لهذه الآية؟")),
  options: shuffled.map(({ id, text }) => ({ id, text })),
  multiple: correct.length > 1,
};

const key = {
  correct,
  whys: Object.fromEntries(shuffled.filter((o) => o.why).map((o) => [o.id, o.why])),
  explanation: String(fields.explanation || ""),
  tadabburPoint: String(fields.tadabburPoint || ""),
  sourceBook: String(fields.sourceBook || ""),
  tafsirLinks: safeLinks,
};

return { view, key };

