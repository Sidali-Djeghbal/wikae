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
function surahNum(val) {
  const s = toAsciiDigits(val).trim();
  const n = Number(s);
  if (Number.isInteger(n) && n >= 1 && n <= 114) return n;
  const norm = std.normalize(s).replace(/^سوره\s+/, "");
  const idx = SURAH_NAMES.findIndex((x) => std.normalize(x) === norm);
  return idx >= 0 ? idx + 1 : 1;
}
function defaultLinks(sNum, ayahNum) {
  const a = Math.max(1, Number(ayahNum) || 1);
  return [
    { title: "التفسير الميسر", url: "https://quran.com/" + sNum + "/" + a + "/tafsirs/ar-tafsir-muyassar" },
    { title: "تفسير السعدي", url: "https://quran.com/" + sNum + "/" + a + "/tafsirs/ar-tafseer-al-saddi" },
    { title: "تفسير ابن كثير", url: "https://quran.com/" + sNum + "/" + a + "/tafsirs/ar-tafsir-ibn-kathir" },
    { title: "الباحث القرآني والتناسب", url: "https://tafsir.app/" + sNum + "/" + a },
  ];
}

const DEFAULT_PROMPTS = {
  prev_ayah: "ما الآية السابقة مباشرةً لهذه الآية الكريمة؟",
  next_ayah: "ما الآية اللاحقة مباشرةً لهذه الآية الكريمة؟",
  passage_theme: "ما الموضوع المحوري الذي تتناوله هذه الآيات؟",
  link_before: "ما وجه ارتباط هذه الآية الكريمة بما قبلها؟",
  topic_transition: "ما سبب الانتقال من الموضوع السابق إلى هذا الموضوع؟",
};

const sNum = surahNum(fields.surah);
const ayahNum = Number(toAsciiDigits(fields.ayah)) || 1;
const mode = fields.mode in DEFAULT_PROMPTS ? fields.mode : "next_ayah";
const rawOpts = Array.isArray(fields.options) ? fields.options : [];
const opts = rng.shuffle(
  rawOpts
    .map((o, i) => typeof o === "string"
      ? { id: "c" + i, text: o, correct: i === 0, why: "" }
      : { id: String(o?.id || "c" + i), text: String(o?.text || ""), correct: !!o?.correct, why: String(o?.why || "") })
    .filter((o) => o.text),
);
let correctId = opts.find((o) => o.correct)?.id || opts[0]?.id || "";
const rawLinks = Array.isArray(fields.tafsirLinks) && fields.tafsirLinks.length ? fields.tafsirLinks : defaultLinks(sNum, ayahNum);
const safeLinks = rawLinks
  .map((l) => ({ title: String(l?.title || l?.titleAr || "كتاب تفسير"), url: String(l?.url || "").trim() }))
  .filter((l) => /^https:\/\//i.test(l.url));

return {
  view: {
    mode,
    surahNumber: sNum,
    surahNameAr: SURAH_NAMES[sNum - 1],
    ayah: ayahNum,
    anchorText: String(fields.anchorText || ""),
    prompt: String(fields.prompt || DEFAULT_PROMPTS[mode]),
    options: opts.map(({ id, text }) => ({ id, text })),
  },
  key: {
    correctId,
    whys: Object.fromEntries(opts.filter((o) => o.why).map((o) => [o.id, o.why])),
    prevText: String(fields.prevText || ""),
    nextText: String(fields.nextText || ""),
    passageTopic: String(fields.passageTopic || ""),
    connectionExplanation: String(fields.connectionExplanation || ""),
    tafsirLinks: safeLinks,
  },
};

