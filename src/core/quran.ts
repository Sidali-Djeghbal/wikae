// Authoritative Quran metadata: 114 Surahs, 30 Juzs, 240 Hizb quarters, 604 Madinah pages,
// thematic Surah groups, and validated Tafsir links. Pure TypeScript so core and web can share it.

export type QuranTrack = "memorization" | "tajweed" | "tadabbur";

export interface SurahMeta {
  number: number;
  nameAr: string;
  ayahCount: number;
  revelation: "makki" | "madani";
  openingLetters: string | null;
  pageStart: number;
  pageEnd: number;
  juzStart: number;
  juzEnd: number;
}

export interface JuzMeta {
  number: number;
  nameAr: string;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
  startPage: number;
  endPage: number;
  hizbStart: number;
  hizbEnd: number;
  rubStart: number;
  rubEnd: number;
  pagesCount: number;
  surahs: number[];
}

export interface SurahGroupDef {
  id: string;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  descriptionAr: string;
  surahs: number[];
  highlightTagAr: string;
}

export interface TafsirLink {
  titleAr: string;
  titleEn: string;
  url: string;
}

export const SURAH_NAMES: readonly string[] = ["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة","يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه","الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم","لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى","الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم","القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون","التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر","القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الانفطار","المطففين","الانشقاق","البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين","العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل","قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];

const AYAH_COUNTS: readonly number[] = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6];

const REVELATION_MAKKA: readonly number[] = [1,0,0,0,0,1,1,0,0,1,1,1,0,1,1,1,1,1,1,1,1,0,1,0,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,0,1,1,1,1,1,0,1,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1,1,1,1,0,1,1,1,1];

const OPENING_LETTERS: Readonly<Record<number, string>> = {"2":"الم","3":"الم","7":"المص","10":"الر","11":"الر","12":"الر","13":"المر","14":"الر","15":"الر","19":"كهيعص","20":"طه","26":"طسم","27":"طس","28":"طسم","29":"الم","30":"الم","31":"الم","32":"الم","36":"يس","38":"ص","40":"حم","41":"حم","42":"حم عسق","43":"حم","44":"حم","45":"حم","46":"حم","50":"ق","68":"ن"};

export const JUZ_NAMES_AR: readonly string[] = ["الجزء ١ (الم)","الجزء ٢ (سيقول)","الجزء ٣ (تلك الرسل)","الجزء ٤ (لن تنالوا)","الجزء ٥ (والمحصنات)","الجزء ٦ (لا يحب الله)","الجزء ٧ (وإذا سمعوا)","الجزء ٨ (ولو أننا)","الجزء ٩ (قال الملأ)","الجزء ١٠ (واعلموا)","الجزء ١١ (يعتذرون)","الجزء ١٢ (وما من دابة)","الجزء ١٣ (وما أبرئ)","الجزء ١٤ (ربما)","الجزء ١٥ (سبحان الذي)","الجزء ١٦ (قال ألم)","الجزء ١٧ (اقترب)","الجزء ١٨ (قد أفلح)","الجزء ١٩ (وقال الذين)","الجزء ٢٠ (أمن خلق)","الجزء ٢١ (اتل ما أوحي)","الجزء ٢٢ (ومن يقنت)","الجزء ٢٣ (وما لي)","الجزء ٢٤ (فمن أظلم)","الجزء ٢٥ (إليه يرد)","الجزء ٢٦ (حم)","الجزء ٢٧ (قال فما خطبكم)","الجزء ٢٨ (قد سمع الله)","الجزء ٢٩ (تبارك الذي)","الجزء ٣٠ (عمّ)"];

export const JUZ_STARTS: readonly (readonly [number, number])[] = [[1,1],[2,142],[2,253],[3,93],[4,24],[4,148],[5,82],[6,111],[7,88],[8,41],[9,93],[11,6],[12,53],[15,1],[17,1],[18,75],[21,1],[23,1],[25,21],[27,56],[29,46],[33,31],[36,28],[39,32],[41,47],[46,1],[51,31],[58,1],[67,1],[78,1]];

export const RUB_STARTS: readonly (readonly [number, number])[] = [[1,1],[2,26],[2,44],[2,60],[2,75],[2,92],[2,106],[2,124],[2,142],[2,158],[2,177],[2,189],[2,203],[2,219],[2,233],[2,243],[2,253],[2,263],[2,272],[2,283],[3,15],[3,33],[3,52],[3,75],[3,93],[3,113],[3,133],[3,153],[3,171],[3,186],[4,1],[4,12],[4,24],[4,36],[4,58],[4,74],[4,88],[4,100],[4,114],[4,135],[4,148],[4,163],[5,1],[5,12],[5,27],[5,41],[5,51],[5,67],[5,82],[5,97],[5,109],[6,13],[6,36],[6,59],[6,74],[6,95],[6,111],[6,127],[6,141],[6,151],[7,1],[7,31],[7,47],[7,65],[7,88],[7,117],[7,142],[7,156],[7,171],[7,189],[8,1],[8,22],[8,41],[8,61],[9,1],[9,19],[9,34],[9,46],[9,60],[9,75],[9,93],[9,111],[9,122],[10,11],[10,26],[10,53],[10,71],[10,90],[11,6],[11,24],[11,41],[11,61],[11,84],[11,108],[12,7],[12,30],[12,53],[12,77],[12,101],[13,5],[13,19],[13,35],[14,10],[14,28],[15,1],[15,50],[16,1],[16,30],[16,51],[16,75],[16,90],[16,111],[17,1],[17,23],[17,50],[17,70],[17,99],[18,17],[18,32],[18,51],[18,75],[18,99],[19,22],[19,59],[20,1],[20,55],[20,83],[20,111],[21,1],[21,29],[21,51],[21,83],[22,1],[22,19],[22,38],[22,60],[23,1],[23,36],[23,75],[24,1],[24,21],[24,35],[24,53],[25,1],[25,21],[25,53],[26,1],[26,52],[26,111],[26,181],[27,1],[27,27],[27,56],[27,82],[28,12],[28,29],[28,51],[28,76],[29,1],[29,26],[29,46],[30,1],[30,31],[30,54],[31,22],[32,11],[33,1],[33,18],[33,31],[33,51],[33,60],[34,10],[34,24],[34,46],[35,15],[35,41],[36,28],[36,60],[37,22],[37,83],[37,145],[38,21],[38,52],[39,8],[39,32],[39,53],[40,1],[40,21],[40,41],[40,66],[41,9],[41,25],[41,47],[42,13],[42,27],[42,51],[43,24],[43,57],[44,17],[45,12],[46,1],[46,21],[47,10],[47,33],[48,18],[49,1],[49,14],[50,27],[51,31],[52,24],[53,26],[54,9],[55,1],[56,1],[56,75],[57,16],[58,1],[58,14],[59,11],[60,7],[62,1],[63,4],[65,1],[66,1],[67,1],[68,1],[69,1],[70,19],[72,1],[73,20],[75,1],[76,19],[78,1],[80,1],[82,1],[84,1],[87,1],[90,1],[94,1],[100,9]];

export const PAGE_STARTS: readonly (readonly [number, number])[] = [[1,1],[2,1],[2,6],[2,17],[2,25],[2,30],[2,38],[2,49],[2,58],[2,62],[2,70],[2,77],[2,84],[2,89],[2,94],[2,102],[2,106],[2,113],[2,120],[2,127],[2,135],[2,142],[2,146],[2,154],[2,164],[2,170],[2,177],[2,182],[2,187],[2,191],[2,197],[2,203],[2,211],[2,216],[2,220],[2,225],[2,231],[2,234],[2,238],[2,246],[2,249],[2,253],[2,257],[2,260],[2,265],[2,270],[2,275],[2,282],[2,283],[3,1],[3,10],[3,16],[3,23],[3,30],[3,38],[3,46],[3,53],[3,62],[3,71],[3,78],[3,84],[3,92],[3,101],[3,109],[3,116],[3,122],[3,133],[3,141],[3,149],[3,154],[3,158],[3,166],[3,174],[3,181],[3,187],[3,195],[4,1],[4,7],[4,12],[4,15],[4,20],[4,24],[4,27],[4,34],[4,38],[4,45],[4,52],[4,60],[4,66],[4,75],[4,80],[4,87],[4,92],[4,95],[4,102],[4,106],[4,114],[4,122],[4,128],[4,135],[4,141],[4,148],[4,155],[4,163],[4,171],[4,176],[5,3],[5,6],[5,10],[5,14],[5,18],[5,24],[5,32],[5,37],[5,42],[5,46],[5,51],[5,58],[5,65],[5,71],[5,77],[5,83],[5,90],[5,96],[5,104],[5,109],[5,114],[6,1],[6,9],[6,19],[6,28],[6,36],[6,45],[6,53],[6,60],[6,69],[6,74],[6,82],[6,91],[6,95],[6,102],[6,111],[6,119],[6,125],[6,132],[6,138],[6,143],[6,147],[6,152],[6,158],[7,1],[7,12],[7,23],[7,31],[7,38],[7,44],[7,52],[7,58],[7,68],[7,74],[7,82],[7,88],[7,96],[7,105],[7,121],[7,131],[7,138],[7,144],[7,150],[7,156],[7,160],[7,164],[7,171],[7,179],[7,188],[7,196],[8,1],[8,9],[8,17],[8,26],[8,34],[8,41],[8,46],[8,53],[8,62],[8,70],[9,1],[9,7],[9,14],[9,21],[9,27],[9,32],[9,37],[9,41],[9,48],[9,55],[9,62],[9,69],[9,73],[9,80],[9,87],[9,94],[9,100],[9,107],[9,112],[9,118],[9,123],[10,1],[10,7],[10,15],[10,21],[10,26],[10,34],[10,43],[10,54],[10,62],[10,71],[10,79],[10,89],[10,98],[10,107],[11,6],[11,13],[11,20],[11,29],[11,38],[11,46],[11,54],[11,63],[11,72],[11,82],[11,89],[11,98],[11,109],[11,118],[12,5],[12,15],[12,23],[12,31],[12,38],[12,44],[12,53],[12,64],[12,70],[12,79],[12,87],[12,96],[12,104],[13,1],[13,6],[13,14],[13,19],[13,29],[13,35],[13,43],[14,6],[14,11],[14,19],[14,25],[14,34],[14,43],[15,1],[15,16],[15,32],[15,52],[15,71],[15,91],[16,7],[16,15],[16,27],[16,35],[16,43],[16,55],[16,65],[16,73],[16,80],[16,88],[16,94],[16,103],[16,111],[16,119],[17,1],[17,8],[17,18],[17,28],[17,39],[17,50],[17,59],[17,67],[17,76],[17,87],[17,97],[17,105],[18,5],[18,16],[18,21],[18,28],[18,35],[18,46],[18,54],[18,62],[18,75],[18,84],[18,98],[19,1],[19,12],[19,26],[19,39],[19,52],[19,65],[19,77],[19,96],[20,13],[20,38],[20,52],[20,65],[20,77],[20,88],[20,99],[20,114],[20,126],[21,1],[21,11],[21,25],[21,36],[21,45],[21,58],[21,73],[21,82],[21,91],[21,102],[22,1],[22,6],[22,16],[22,24],[22,31],[22,39],[22,47],[22,56],[22,65],[22,73],[23,1],[23,18],[23,28],[23,43],[23,60],[23,75],[23,90],[23,105],[24,1],[24,11],[24,21],[24,28],[24,32],[24,37],[24,44],[24,54],[24,59],[24,62],[25,3],[25,12],[25,21],[25,33],[25,44],[25,56],[25,68],[26,1],[26,20],[26,40],[26,61],[26,84],[26,112],[26,137],[26,160],[26,184],[26,207],[27,1],[27,14],[27,23],[27,36],[27,45],[27,56],[27,64],[27,77],[27,89],[28,6],[28,14],[28,22],[28,29],[28,36],[28,44],[28,51],[28,60],[28,71],[28,78],[28,85],[29,7],[29,15],[29,24],[29,31],[29,39],[29,46],[29,53],[29,64],[30,6],[30,16],[30,25],[30,33],[30,42],[30,51],[31,1],[31,12],[31,20],[31,29],[32,1],[32,12],[32,21],[33,1],[33,7],[33,16],[33,23],[33,31],[33,36],[33,44],[33,51],[33,55],[33,63],[34,1],[34,8],[34,15],[34,23],[34,32],[34,40],[34,49],[35,4],[35,12],[35,19],[35,31],[35,39],[35,45],[36,13],[36,28],[36,41],[36,55],[36,71],[37,1],[37,25],[37,52],[37,77],[37,103],[37,127],[37,154],[38,1],[38,17],[38,27],[38,43],[38,62],[38,84],[39,6],[39,11],[39,22],[39,32],[39,41],[39,48],[39,57],[39,68],[39,75],[40,8],[40,17],[40,26],[40,34],[40,41],[40,50],[40,59],[40,67],[40,78],[41,1],[41,12],[41,21],[41,30],[41,39],[41,47],[42,1],[42,11],[42,16],[42,23],[42,32],[42,45],[42,52],[43,11],[43,23],[43,34],[43,48],[43,61],[43,74],[44,1],[44,19],[44,40],[45,1],[45,14],[45,23],[45,33],[46,6],[46,15],[46,21],[46,29],[47,1],[47,12],[47,20],[47,30],[48,1],[48,10],[48,16],[48,24],[48,29],[49,5],[49,12],[50,1],[50,16],[50,36],[51,7],[51,31],[51,52],[52,15],[52,32],[53,1],[53,27],[53,45],[54,7],[54,28],[54,50],[55,17],[55,41],[55,68],[56,17],[56,51],[56,77],[57,4],[57,12],[57,19],[57,25],[58,1],[58,7],[58,12],[58,22],[59,4],[59,10],[59,17],[60,1],[60,6],[60,12],[61,6],[62,1],[62,9],[63,5],[64,1],[64,10],[65,1],[65,6],[66,1],[66,8],[67,1],[67,13],[67,27],[68,16],[68,43],[69,9],[69,35],[70,11],[70,40],[71,11],[72,1],[72,14],[73,1],[73,20],[74,18],[74,48],[75,20],[76,6],[76,26],[77,20],[78,1],[78,31],[79,16],[80,1],[81,1],[82,1],[83,7],[83,35],[85,1],[86,1],[87,16],[89,1],[89,24],[91,1],[92,15],[95,1],[97,1],[98,8],[100,10],[103,1],[106,1],[109,1],[112,1]];

const cmpPos = (s1: number, a1: number, s2: number, a2: number) => (s1 !== s2 ? s1 - s2 : a1 - a2);

function prevAyahOf(surah: number, ayah: number): [number, number] {
  if (ayah > 1) return [surah, ayah - 1];
  const prevSurah = Math.max(1, surah - 1);
  return [prevSurah, AYAH_COUNTS[prevSurah - 1]];
}

export function juzForAyah(surah: number, ayah = 1): number {
  const s = Math.max(1, Math.min(114, Math.trunc(surah)));
  const a = Math.max(1, Math.trunc(ayah));
  let juz = 1;
  for (let i = 0; i < JUZ_STARTS.length; i++) {
    const [js, ja] = JUZ_STARTS[i];
    if (cmpPos(s, a, js, ja) >= 0) juz = i + 1;
    else break;
  }
  return juz;
}

export function pageForAyah(surah: number, ayah = 1): number {
  const s = Math.max(1, Math.min(114, Math.trunc(surah)));
  const a = Math.max(1, Math.trunc(ayah));
  let page = 1;
  for (let i = 0; i < PAGE_STARTS.length; i++) {
    const [ps, pa] = PAGE_STARTS[i];
    if (cmpPos(s, a, ps, pa) >= 0) page = i + 1;
    else break;
  }
  return page;
}

export const SURAHS: readonly SurahMeta[] = SURAH_NAMES.map((nameAr, idx) => {
  const number = idx + 1;
  const ayahCount = AYAH_COUNTS[idx];
  return {
    number,
    nameAr,
    ayahCount,
    revelation: REVELATION_MAKKA[idx] ? "makki" : "madani",
    openingLetters: OPENING_LETTERS[number] ?? null,
    pageStart: pageForAyah(number, 1),
    pageEnd: pageForAyah(number, ayahCount),
    juzStart: juzForAyah(number, 1),
    juzEnd: juzForAyah(number, ayahCount),
  };
});

export const JUZS: readonly JuzMeta[] = JUZ_STARTS.map(([startSurah, startAyah], idx) => {
  const number = idx + 1;
  const [endSurah, endAyah]: [number, number] = idx < 29 ? prevAyahOf(JUZ_STARTS[idx + 1][0], JUZ_STARTS[idx + 1][1]) : [114, AYAH_COUNTS[113]];
  const startPage = pageForAyah(startSurah, startAyah);
  const endPage = pageForAyah(endSurah, endAyah);
  const surahs: number[] = [];
  for (let s = startSurah; s <= endSurah; s++) surahs.push(s);
  return {
    number,
    nameAr: JUZ_NAMES_AR[idx],
    startSurah,
    startAyah,
    endSurah,
    endAyah,
    startPage,
    endPage,
    hizbStart: idx * 2 + 1,
    hizbEnd: idx * 2 + 2,
    rubStart: idx * 8 + 1,
    rubEnd: idx * 8 + 8,
    pagesCount: Math.max(1, endPage - startPage + 1),
    surahs,
  };
});

export const SURAH_GROUPS: readonly SurahGroupDef[] = [
  {
    id: "hawamim",
    nameAr: "السور الحواميم (ذوات حم)",
    nameEn: "Al-Hawamim (Ha-Mim Surahs)",
    subtitleAr: "٧ سور متتالية تبدأ بـ «حم»",
    descriptionAr: "عقد متناسق من غافر إلى الأحقاف يدور حول صدق التنزيل، ووحدة الرسالات، ومصارع المكذبين، وشرف القرآن الكريم.",
    surahs: [40, 41, 42, 43, 44, 45, 46],
    highlightTagAr: "حواميم",
  },
  {
    id: "alif-lam-ra",
    nameAr: "السور التي تبدأ بـ «الر»",
    nameEn: "Alif-Lam-Ra Surahs",
    subtitleAr: "٥ سور متتالية تبدأ بـ «الر» (وتليها الرعد «المر»)",
    descriptionAr: "يونس وهود ويوسف وإبراهيم والحجر، تفتتح بالتنويه بآيات الكتاب الحكيم وتستعرض قصص الأنبياء وسنن النصر والثبات.",
    surahs: [10, 11, 12, 14, 15],
    highlightTagAr: "الر",
  },
  {
    id: "qul",
    nameAr: "السور التي تبدأ بـ «قل»",
    nameEn: "Qul Surahs",
    subtitleAr: "٥ سور تفتتح بالأمر النبوي «قُلْ»",
    descriptionAr: "الجن، الكافرون، الإخلاص، الفلق، الناس — تقرير التوحيد والبراءة من الشرك والتحصين بالمعوذات.",
    surahs: [72, 109, 112, 113, 114],
    highlightTagAr: "ذوات-قل",
  },
  {
    id: "musabbihat",
    nameAr: "السور المفتتحة بالتسبيح (المسبحات)",
    nameEn: "Al-Musabbihat (Glorification Surahs)",
    subtitleAr: "الإسراء (سُبْحَانَ) و«سَبَّحَ / يُسَبِّحُ» الست",
    descriptionAr: "تفتتح بتنزيه الله وتسبيح الكائنات له: الإسراء، الحديد، الحشر، الصف، الجمعة، التغابن، الأعلى (مع تنبيه الفروق اللفظية في فواتحها).",
    surahs: [17, 57, 59, 61, 62, 64, 87],
    highlightTagAr: "مسبحات",
  },
  {
    id: "alif-lam-mim",
    nameAr: "السور المفتتحة بـ «الم»",
    nameEn: "Alif-Lam-Mim Surahs",
    subtitleAr: "٦ سور خالصة بـ «الم»",
    descriptionAr: "البقرة وآل عمران في أول المصحف، ثم العنكبوت والروم ولقمان والسجدة متتالية في النصف الثاني.",
    surahs: [2, 3, 29, 30, 31, 32],
    highlightTagAr: "الم",
  },
  {
    id: "tawasin",
    nameAr: "السور الطواسين",
    nameEn: "Al-Tawasin",
    subtitleAr: "الشعراء «طسم» · النمل «طس» · القصص «طسم»",
    descriptionAr: "ثلاث سور متوالية تعرض قصص الأنبياء خصوصاً موسى عليه السلام وسليمان وداود بزوايا متكاملة.",
    surahs: [26, 27, 28],
    highlightTagAr: "طواسين",
  },
  {
    id: "sab-tiwal",
    nameAr: "السبع الطوال",
    nameEn: "The Seven Long Surahs",
    subtitleAr: "أوائل القرآن الكبرى من البقرة إلى براءة",
    descriptionAr: "البقرة، آل عمران، النساء، المائدة، الأنعام، الأعراف، والأنفال والتوبة.",
    surahs: [2, 3, 4, 5, 6, 7, 8, 9],
    highlightTagAr: "السبع-الطوال",
  },
  {
    id: "juz-amma",
    nameAr: "سور جزء عمّ (الجزء ٣٠)",
    nameEn: "Juz Amma Surahs",
    subtitleAr: "٣٧ سورة من النبأ إلى الناس",
    descriptionAr: "مقررة الحفظ الأساسي والتثبيت والامتحان الشامل لقصر آياتها وقوة إيقاعها وعنايتها باليوم الآخر.",
    surahs: Array.from({ length: 37 }, (_, i) => 78 + i),
    highlightTagAr: "جزء-عم",
  },
  {
    id: "sajdah",
    nameAr: "السور ذات سجدات التلاوة",
    nameEn: "Surahs with Prostration (Sajdah)",
    subtitleAr: "١٤ سورة (١٥ موضعاً باحتساب السجدة الثانية في الحج)",
    descriptionAr: "الأعراف، الرعد، النحل، الإسراء، مريم، الحج، الفرقان، النمل، السجدة، ص، فصلت، النجم، الانشقاق، العلق.",
    surahs: [7, 13, 16, 17, 19, 22, 25, 27, 32, 38, 41, 53, 84, 96],
    highlightTagAr: "سجدات",
  },
];

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
const normArName = (s: string) =>
  String(s || "")
    .replace(/[\u064b-\u065f\u0670\u06d6-\u06ed]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/^سوره\s+/, "")
    .replace(/\s+/g, " ")
    .trim();

export function findSurah(ref: number | string | null | undefined): SurahMeta | null {
  if (typeof ref === "number" && Number.isInteger(ref) && ref >= 1 && ref <= 114) return SURAHS[ref - 1];
  const raw = String(ref ?? "").replace(/[٠-٩]/g, (ch) => String(AR_DIGITS.indexOf(ch))).trim();
  if (/^\d+$/.test(raw)) {
    const n = Number(raw);
    if (n >= 1 && n <= 114) return SURAHS[n - 1];
  }
  const needle = normArName(raw);
  if (!needle) return null;
  for (const s of SURAHS) {
    if (normArName(s.nameAr) === needle) return s;
  }
  return null;
}

export function surahGroupsFor(surahNumber: number): SurahGroupDef[] {
  return SURAH_GROUPS.filter((g) => g.surahs.includes(surahNumber));
}

export function safeHttpsUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    return u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

export function buildTafsirLinks(surahNumber: number, ayahNumber = 1): TafsirLink[] {
  const s = Math.max(1, Math.min(114, Math.trunc(surahNumber || 1)));
  const a = Math.max(1, Math.trunc(ayahNumber || 1));
  return [
    {
      titleAr: "التفسير الميسر (مجمع الملك فهد)",
      titleEn: "Al-Tafsir al-Muyassar",
      url: `https://quran.com/${s}/${a}/tafsirs/ar-tafsir-muyassar`,
    },
    {
      titleAr: "تفسير السعدي (تيسير الكريم الرحمن)",
      titleEn: "Tafsir al-Sa'di",
      url: `https://quran.com/${s}/${a}/tafsirs/ar-tafseer-al-saddi`,
    },
    {
      titleAr: "تفسير ابن كثير",
      titleEn: "Tafsir Ibn Kathir",
      url: `https://quran.com/${s}/${a}/tafsirs/ar-tafsir-ibn-kathir`,
    },
    {
      titleAr: "تفسير الطبري وعلوم الآية",
      titleEn: "Tafsir al-Tabari (Tafsir.app)",
      url: `https://tafsir.app/${s}/${a}`,
    },
  ];
}

export function extractSurahAndJuz(item: { type: string; tags?: string[]; fields?: Record<string, unknown>; deck?: string }): { surah: number | null; ayah: number; juzs: number[] } {
  const tags = (item.tags ?? []).map((t) => String(t).toLowerCase());
  const explicitJuz = new Set<number>();
  for (const tag of tags) {
    const norm = tag.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
    const m = /(?:^|[:_-])(?:juz|جزء)[:-]?(\d{1,2})$/.exec(norm);
    if (m) {
      const n = Number(m[1]);
      if (n >= 1 && n <= 30) explicitJuz.add(n);
    }
    if (norm === "جزء-عم" || norm === "juz-amma") explicitJuz.add(30);
  }
  const f = item.fields ?? {};
  const ayahNum = Number(String(f.ayah ?? f.ayahNumber ?? "1").replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))) || 1;
  let surahMeta: SurahMeta | null =
    findSurah(f.surahNumber as any) ||
    findSurah(f.surah as any) ||
    findSurah(f.surahNameAr as any);
  if (!surahMeta && Array.isArray(f.siblings) && f.siblings.length) {
    const first = f.siblings[0] as any;
    surahMeta = findSurah(first?.surahNumber ?? first?.surahNameAr ?? first?.surah);
  }
  if (!surahMeta && typeof f.surah === "string") {
    const tokens = normArName(f.surah).split(/[\s·:()\[\]–—-]+/).filter(Boolean);
    const ordered = [...SURAHS].sort((a, b) => b.nameAr.length - a.nameAr.length);
    for (const s of ordered) {
      const target = normArName(s.nameAr);
      if (tokens.includes(target) || (target.includes(" ") && normArName(f.surah).includes(target))) {
        surahMeta = s;
        break;
      }
    }
  }
  if (!surahMeta) {
    for (const s of SURAHS) {
      if (tags.some((t) => normArName(t) === normArName(s.nameAr))) {
        surahMeta = s;
        break;
      }
    }
  }
  if (surahMeta) {
    if (!explicitJuz.size) {
      if (f.ayah || f.ayahNumber) explicitJuz.add(juzForAyah(surahMeta.number, ayahNum));
      else for (let j = surahMeta.juzStart; j <= surahMeta.juzEnd; j++) explicitJuz.add(j);
    }
    return { surah: surahMeta.number, ayah: ayahNum, juzs: [...explicitJuz].sort((a, b) => a - b) };
  }
  return { surah: null, ayah: ayahNum, juzs: [...explicitJuz].sort((a, b) => a - b) };
}

export function classifyQuranTrack(item: { type: string; tags?: string[]; deck?: string }): QuranTrack | null {
  const type = String(item.type || "").toLowerCase();
  const tags = (item.tags ?? []).map((t) => normArName(String(t).toLowerCase()));
  const deck = normArName(String(item.deck ?? "").toLowerCase());
  const hasTag = (...words: string[]) => tags.some((tg) => words.some((w) => tg.includes(normArName(w))));

  if (type === "quran-tajweed" || type === "quran-qiraat" || hasTag("تجويد", "قراءات", "تحريرات", "ورش", "حفص", "tajweed", "qiraat") || deck.includes("تجويد") || deck.includes("قراءات") || deck.includes("الجزريه") || deck.includes("تحفه الاطفال")) {
    return "tajweed";
  }
  if (type === "quran-tadabbur" || type === "quran-stories" || hasTag("تدبر", "تفسير", "اسباب النزول", "قصص", "tadabbur", "tafsir", "asbab") || deck.includes("تدبر") || deck.includes("تفسير") || deck.includes("قصص")) {
    return "tadabbur";
  }
  if (type === "quran-mutashabihat" || type === "quran-context" || type === "quran-surah-groups" || hasTag("حفظ", "متشابهات", "ربط", "سياق", "memorization", "hifz", "mutashabihat", "context") || deck.includes("متشابهات") || deck.includes("ربط") || deck.includes("حفظ")) {
    return "memorization";
  }
  return null;
}

export type QuranRiwayahId = "all" | "hafs" | "warsh";
export type QuranTariqId = "all" | "shatibiyyah" | "tayyibah" | "azraq" | "asbahani";
export type WarshBadalLength = "all" | "qasr" | "tawassut" | "tul";

export interface StudySessionContext {
  riwayah?: QuranRiwayahId;
  tariq?: QuranTariqId;
  badal?: WarshBadalLength;
  lastRating?: 1 | 2 | 3 | 4 | null;
  reps?: number;
  lapses?: number;
  state?: number;
  difficulty?: number;
}

export interface RiwayahTariqOption {
  id: Exclude<QuranTariqId, "all">;
  riwayah: Exclude<QuranRiwayahId, "all">;
  nameAr: string;
  nameEn: string;
  summaryAr: string;
  summaryEn: string;
  supportsBadal?: boolean;
}

export const QURAN_RIWAYAHS: readonly {
  id: QuranRiwayahId;
  nameAr: string;
  nameEn: string;
  subtitleAr: string;
  subtitleEn: string;
}[] = [
  {
    id: "warsh",
    nameAr: "ورش عن نافع",
    nameEn: "Warsh 'an Nafi'",
    subtitleAr: "قراءة أهل المدينة والمغرب — بطريقي الأزرق والأصبهاني",
    subtitleEn: "Madinah & Maghrib tradition — Al-Azraq & Al-Asbahani paths",
  },
  {
    id: "hafs",
    nameAr: "حفص عن عاصم",
    nameEn: "Hafs 'an 'Asim",
    subtitleAr: "قراءة أهل الكوفة والمشرق — بطريقي الشاطبية وطيبة النشر",
    subtitleEn: "Kufan tradition — Ash-Shatibiyyah & Tayyibat an-Nashr paths",
  },
  {
    id: "all",
    nameAr: "الجمع والمقارنة بين الروايات",
    nameEn: "Combined & Comparative",
    subtitleAr: "دراسة مقارنة بين ورش وحفص بجميع طرقهما وتحرير أوجه الخلاف",
    subtitleEn: "Compare Warsh & Hafs across all canonical paths",
  },
];

export const QURAN_TURUQ: readonly RiwayahTariqOption[] = [
  {
    id: "azraq",
    riwayah: "warsh",
    nameAr: "طريق الأزرق (من الشاطبية والتيسير)",
    nameEn: "Tariq Al-Azraq (Shatibiyyah)",
    summaryAr: "أوجه البدل الثلاثة (٢، ٤، ٦) وتحريراتها مع ذوات الياء، والنقل، وتغليظ اللام وترقيق الراء، وإشباع المتصل والمنفصل (٦).",
    summaryEn: "Three Badal lengths (2, 4, 6) with Dhat al-Ya', Naql, emphatic Lam, attenuated Ra', and 6-count Madd.",
    supportsBadal: true,
  },
  {
    id: "asbahani",
    riwayah: "warsh",
    nameAr: "طريق الأصبهاني (من طيبة النشر)",
    nameEn: "Tariq Al-Asbahani (Tayyibah)",
    summaryAr: "قصر البدل (٢) قولاً واحداً، والنقل، وفتح ذوات الياء، وترقيق اللام وتفخيم الراء كالأصل، وتوسط المنفصل (٤).",
    summaryEn: "Strict 2-count Badal, Naql, Fath on Dhat al-Ya', default Lam/Ra', and 4-count Munfasil.",
  },
  {
    id: "shatibiyyah",
    riwayah: "hafs",
    nameAr: "طريق الشاطبية والتيسير",
    nameEn: "Tariq Ash-Shatibiyyah",
    summaryAr: "توسط المتصل والمنفصل (٤–٥ حركات)، وإدغام النون في اللام والراء بلا غنة، والسكتات الأربع المتواترة.",
    summaryEn: "Moderate 4–5 Muttasil/Munfasil, complete Idgham in Lam/Ra', and obligatory Sakt at the 4 places.",
  },
  {
    id: "tayyibah",
    riwayah: "hafs",
    nameAr: "طريق طيبة النشر (طريق الفيل وزرعان/عمرو)",
    nameEn: "Tariq Tayyibat an-Nashr",
    summaryAr: "قصر المنفصل (٢) وما يترتب عليه في الغنة عند اللام والراء، وإدغام نخلقكم، وتوجيه السكت، وضم/فتح ضَعْفٍ، والسين والصاد.",
    summaryEn: "Allows 2-count Munfasil with linked rulings on Ghunnah in Lam/Ra', Sakt, Nakhlukkum, and Da'f.",
  },
];

export const WARSH_BADAL_OPTIONS: readonly { id: WarshBadalLength; nameAr: string; nameEn: string }[] = [
  { id: "all", nameAr: "جميع الأوجه (٢ و٤ و٦)", nameEn: "All lengths (2, 4, 6)" },
  { id: "qasr", nameAr: "قصر البدل (٢)", nameEn: "Qasr (2)" },
  { id: "tawassut", nameAr: "توسط البدل (٤)", nameEn: "Tawassut (4)" },
  { id: "tul", nameAr: "طول البدل (٦)", nameEn: "Tul (6)" },
];

export function formatRiwayahLabel(sel: { riwayah?: QuranRiwayahId; tariq?: QuranTariqId; badal?: WarshBadalLength }, locale: "ar" | "en" = "ar"): string {
  const r = sel.riwayah ?? "all";
  if (r === "all") return locale === "ar" ? "الجمع (ورش وحفص)" : "Combined (Warsh & Hafs)";
  const rMeta = QURAN_RIWAYAHS.find((x) => x.id === r);
  const tMeta = sel.tariq && sel.tariq !== "all" ? QURAN_TURUQ.find((x) => x.id === sel.tariq) : undefined;
  const base = locale === "ar" ? (rMeta?.nameAr ?? r) : (rMeta?.nameEn ?? r);
  if (!tMeta) return base;
  const tName = locale === "ar" ? tMeta.nameAr.replace(/\s*\(.*\)/, "") : tMeta.nameEn.replace(/\s*\(.*\)/, "");
  if (tMeta.supportsBadal && sel.badal && sel.badal !== "all") {
    const bMeta = WARSH_BADAL_OPTIONS.find((b) => b.id === sel.badal);
    const bName = bMeta ? (locale === "ar" ? bMeta.nameAr : bMeta.nameEn) : sel.badal;
    return `${base} · ${tName} · ${bName}`;
  }
  return `${base} · ${tName}`;
}

export function isItemRiwayahSensitive(item: { type: string; tags?: string[]; fields?: Record<string, unknown> }): boolean {
  const type = String(item.type || "").toLowerCase();
  if (type === "quran-qiraat" || type === "quran-tajweed" || type.includes("qiraat") || type.includes("tajweed") || type.includes("riwayah")) {
    return true;
  }
  const f = item.fields ?? {};
  if (f.riwayah !== undefined || f.riwayahKey !== undefined || f.tariqKey !== undefined || f.badalTarget !== undefined) {
    return true;
  }
  const tags = (item.tags ?? []).map((t) => normArName(String(t).toLowerCase()));
  return tags.some((tg) =>
    ["قراءات", "تجود", "تجويد", "ورش", "حفص", "تحريرات", "الازرق", "الاصبهاني", "الشاطبيه", "الطيبه", "qiraat", "tajweed", "warsh", "hafs", "riwayah", "track::tajweed"].some((k) =>
      tg.includes(normArName(k)),
    ),
  );
}

export function matchesRiwayahSelection(
  item: { type: string; tags?: string[]; fields?: Record<string, unknown> },
  sel: { riwayah?: QuranRiwayahId; tariq?: QuranTariqId },
): boolean {
  const riwayah = sel.riwayah ?? "all";
  const tariq = sel.tariq ?? "all";
  if (riwayah === "all") return true;

  const f = item.fields ?? {};
  const explicitTuruq = Array.isArray(f.applicableTuruq)
    ? f.applicableTuruq.map((x) => String(x).toLowerCase())
    : Array.isArray(f.turuq)
      ? f.turuq.map((x) => String(x).toLowerCase())
      : null;
  if (explicitTuruq && explicitTuruq.length) {
    if (explicitTuruq.includes("universal")) return true;
    if (tariq !== "all") {
      return explicitTuruq.includes(tariq) || explicitTuruq.includes(`${riwayah}:${tariq}`);
    }
    const matchingTuruq = QURAN_TURUQ.filter((x) => x.riwayah === riwayah).map((x) => x.id as string);
    return explicitTuruq.some((x) => x === riwayah || matchingTuruq.includes(x) || x.startsWith(`${riwayah}:`));
  }

  const explicitRiwayah = typeof f.riwayahKey === "string" ? f.riwayahKey.toLowerCase() : null;
  const explicitTariq = typeof f.tariqKey === "string" ? f.tariqKey.toLowerCase() : null;
  if (explicitRiwayah && explicitRiwayah !== "all") {
    if (explicitRiwayah !== riwayah) return false;
    if (tariq !== "all" && explicitTariq && explicitTariq !== "all" && explicitTariq !== tariq) return false;
    return true;
  }

  const type = String(item.type || "").toLowerCase();
  if (type === "quran-tajweed" || (!type.includes("qiraat") && f.riwayah === undefined)) {
    return true;
  }

  const text = normArName([String(f.riwayah ?? ""), String(f.titleAr ?? ""), ...(item.tags ?? [])].join(" ").toLowerCase());
  const isCompare = f.mode === "riwayah_compare" || (text.includes("ورش") && text.includes("حفص")) || text.includes("الجمع");
  if (isCompare && type === "quran-qiraat") {
    return false;
  }
  const hasWarsh = text.includes("ورش") || text.includes("warsh") || text.includes("ازرق") || text.includes("اصبهاني") || text.includes("azraq") || text.includes("asbahani");
  const hasHafs = text.includes("حفص") || text.includes("hafs") || text.includes("شاطبيه") || text.includes("طيبه") || text.includes("shatibiyyah") || text.includes("tayyibah");

  if (riwayah === "warsh") {
    if (hasHafs && !hasWarsh) return false;
    if (tariq === "azraq" && text.includes("اصبهاني") && !text.includes("ازرق")) return false;
    if (tariq === "asbahani" && text.includes("ازرق") && !text.includes("اصبهاني")) return false;
    return true;
  }
  if (riwayah === "hafs") {
    if (hasWarsh && !hasHafs) return false;
    if (tariq === "shatibiyyah" && text.includes("طيبه") && !text.includes("شاطبيه")) return false;
    if (tariq === "tayyibah" && text.includes("شاطبيه") && !text.includes("طيبه")) return false;
    return true;
  }
  return true;
}
