// Builds the homepage's recitation clips: one short, complete ayah for each tajweed rule, in Hafs
// and in Warsh, with the seconds at which the word in question is recited.
// Recordings: everyayah.com. Hafs word timings: quran.com. Warsh timings were set per clip below.
//   node site/tools/listen.mjs        (needs ffmpeg and a connection)
import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), ".."), out = join(site, "src/assets/audio"), BARS = 48;
const BASIT = ["warsh/warsh_Abdul_Basit_128kbps", "الشيخ عبد الباسط عبد الصمد", "Shaykh Abdul Basit Abdus Samad"], DOSARY = ["warsh/warsh_ibrahim_aldosary_128kbps", "الشيخ إبراهيم الدوسري", "Shaykh Ibrahim al-Dosary"];
const HUSARY = ["Husary_128kbps", "الشيخ محمود خليل الحصري", "Shaykh Mahmoud Khalil al-Husary"];
const N = ["إظهار حلقي", "إدغام بغنة", "إدغام بغير غنة", "إقلاب", "إخفاء حقيقي"], M = ["مد واجب متصل", "مد جائز منفصل", "مد لازم كلمي", "مد عارض للسكون"];
// [ayah, words from-to, rule, other choices, Warsh reciter, Warsh word start and end, why (ar), why (en)]
const CLIPS = [
  ["108:2", [3, 3], N[0], [N[1], N[4], N[3]], BASIT, [2.2, 3.66], "جاء بعد النون الساكنة حاء، وهي من حروف الحلق الستة، فتُنطق النون ظاهرةً بلا غنة زائدة.", "The silent nun meets ha’, one of the six throat letters, so it is pronounced clearly with no added ghunnah."],
  ["99:7", [1, 2], N[1], [N[2], N[0], N[4]], DOSARY, [0, 2.75], "جاء بعد النون الساكنة ياء في كلمة أخرى، والياء من حروف «ينمو»، فتُدغم النون فيها مع غنة حركتين.", "The silent nun meets ya’ in the next word, so it merges into it with two counts of ghunnah."],
  ["104:1", [1, 2], N[2], [N[1], N[3], N[0]], BASIT, [0, 2.85], "جاء بعد التنوين لام، فيُدغم فيها إدغاماً كاملاً بلا غنة، وكذلك الراء.", "The tanwin meets lam, so it merges into it completely with no ghunnah. Ra’ does the same."],
  ["92:8", [2, 3], N[3], [N[4], N[0], "إدغام شفوي"], BASIT, [2.4, 4.6], "جاء بعد النون الساكنة باء، وهي حرف الإقلاب الوحيد، فتُقلب النون ميماً مخفاة مع غنة حركتين.", "The silent nun meets ba’, the only letter of iqlab, so it turns into a hidden mim with two counts of ghunnah."],
  ["113:2", [1, 2], N[4], [N[0], N[1], N[3]], DOSARY, [0, 2.1], "جاء بعد النون الساكنة شين، وهي من حروف الإخفاء الخمسة عشر، فتُنطق بين الإظهار والإدغام مع غنة حركتين.", "The silent nun meets shin, one of the fifteen letters of ikhfa, so it is hidden with two counts of ghunnah."],
  ["105:4", [1, 2], "إخفاء شفوي", ["إظهار شفوي", "إدغام شفوي", N[3]], BASIT, [0, 4.3], "جاء بعد الميم الساكنة باء، فتُخفى الميم مع غنة حركتين.", "The silent mim meets ba’, so it is hidden with two counts of ghunnah."],
  ["78:1", [1, 1], "غنة مشددة", ["إخفاء شفوي", N[0], N[2]], BASIT, [0, 2.05], "الميم مشددة في «عَمَّ»، وكل نون أو ميم مشددة فيها غنة بمقدار حركتين.", "The mim in “‘amma” is doubled, and every doubled nun or mim carries two counts of ghunnah."],
  ["111:1", [5, 5], "قلقلة كبرى", ["قلقلة صغرى", M[3], "غنة مشددة"], BASIT, [6.1, 7.7], "الباء من حروف «قطب جد»، وهي هنا مشددة وموقوف عليها، وهذا أقوى مواضع القلقلة.", "Ba’ is a qalqalah letter, and here it is doubled and stopped on: the strongest qalqalah of all."],
  ["105:2", [2, 2], "قلقلة صغرى", ["قلقلة كبرى", N[0], "إدغام شفوي"], BASIT, [1.1, 2.0], "الجيم من حروف «قطب جد»، وهي ساكنة في وسط الكلمة، فتُقلقل قلقلة خفيفة.", "Jim is a qalqalah letter, silent in the middle of the word, so its echo is light."],
  ["110:1", [2, 2], M[0], [M[1], M[2], M[3]], BASIT, [0.95, 3.0], "جاءت الهمزة بعد حرف المد في الكلمة نفسها، فالمد واجب: أربع حركات أو خمس لحفص، وست لورش.", "The hamzah follows the long vowel in the same word, so the madd is obligatory: four or five counts in Hafs, six in Warsh."],
  ["108:1", [1, 2], M[1], [M[0], M[2], M[3]], BASIT, [0, 5.1], "حرف المد في آخر «إِنَّآ» والهمزة في أول «أَعْطَيْنَـٰكَ»، فالمد منفصل: أربع حركات أو خمس لحفص، وست لورش.", "The long vowel ends one word and the hamzah starts the next: four or five counts in Hafs, six in Warsh."],
  ["69:1", [1, 1], M[2], [M[0], M[1], M[3]], DOSARY, [0, 4.4], "جاء بعد الألف حرف مشدد في الكلمة نفسها، فالمد لازم بمقدار ست حركات عند جميع القراء.", "The long alif is followed by a doubled letter in the same word, so every reciter holds it for six counts."],
  ["1:2", [4, 4], M[3], [M[0], M[1], M[2]], DOSARY, [3.0, 5.2], "سكنت النون لأجل الوقف وقبلها ياء مدية، فيجوز المد حركتين أو أربعاً أو ستاً.", "Stopping makes the nun silent after a long ya’, so the madd may be two, four or six counts."],
];

// Where the next word is merged into this one, the published timing runs into it.
const HAFS_END = { "105:4": 4.6, "108:1": 5.1, "92:8": 4.55 };

const tmp = join(tmpdir(), `wikae-listen-${process.pid}`);
mkdirSync(tmp, { recursive: true }); mkdirSync(out, { recursive: true });
for (const f of readdirSync(out)) if (/^(taj-\d+|\d+)-(hafs|warsh)\.mp3$/.test(f)) rmSync(join(out, f));
const get = async (url) => { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };
async function clip([folder, ar, en], file, name, word) {
  const raw = join(tmp, name);
  writeFileSync(raw, Buffer.from(await (await get(`https://everyayah.com/data/${folder}/${file}.mp3`)).arrayBuffer()));
  // Same loudness for every reciter, and no long silence after the ayah.
  execFileSync("ffmpeg", ["-y", "-v", "error", "-i", raw, "-af", "areverse,silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.35,areverse,loudnorm=I=-17:TP=-1.5", "-ac", "1", "-ar", "44100", "-b:a", "80k", "-map_metadata", "-1", join(out, name)]);
  const pcm = execFileSync("ffmpeg", ["-v", "error", "-i", join(out, name), "-ac", "1", "-ar", "8000", "-f", "s16le", "-"], { maxBuffer: 1e8 });
  const s = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1), size = s.length / BARS;
  const rms = Array.from({ length: BARS }, (_, i) => { const p = s.subarray(Math.floor(i * size), Math.floor((i + 1) * size)); return Math.sqrt(p.reduce((a, v) => a + v * v, 0) / p.length); });
  const top = Math.max(...rms), seconds = Math.round(s.length / 80) / 100;
  return { src: name, reciter: ar, reciterEn: en, seconds, word: [word[0], Math.min(word[1], seconds)], peaks: rms.map((v) => Math.round((v / top) * 100)) };
}
const items = [];
for (const [key, [a, b], rule, others, warsh, span, why, whyEn] of CLIPS) {
  const file = key.split(":").map((n) => n.padStart(3, "0")).join("");
  const { verse } = await (await get(`https://api.quran.com/api/v4/verses/by_key/${key}?audio=6&fields=text_uthmani`)).json();
  const { chapter } = await (await get(`https://api.quran.com/api/v4/chapters/${key.split(":")[0]}?language=en`)).json();
  const seg = verse.audio.segments, words = verse.text_uthmani.trim().split(/\s+/);
  if (words.length !== seg.length) throw new Error(`${key}: ${words.length} words, ${seg.length} timings`);
  items.push({
    id: file, text: words.join(" "), at: [a - 1, b], rule, choices: [rule, ...others], why, whyEn,
    ref: `سورة ${chapter.name_arabic}، الآية ${key.split(":")[1]}`, refEn: `Surah ${chapter.name_simple}, ayah ${key.split(":")[1]}`,
    hafs: await clip(HUSARY, file, `${file}-hafs.mp3`, [Math.max(0, seg[a - 1][2] / 1000 - 0.06), HAFS_END[key] ?? seg[b - 1][3] / 1000 + 0.02]),
    warsh: await clip(warsh, file, `${file}-warsh.mp3`, span),
  });
}
// ad-Duha 4 whole, for the riwayah section: Hafs, then Warsh (al-Azraq).
const duha = { hafs: await clip(HUSARY, "093004", "093004-hafs.mp3", [0, 0]), azraq: await clip(BASIT, "093004", "093004-warsh.mp3", [0, 0]) };
rmSync(tmp, { recursive: true, force: true });
writeFileSync(join(site, "readings.json"), `${JSON.stringify(duha, null, 1)}\n`);
writeFileSync(join(site, "listen.json"), `${JSON.stringify(items, null, 1)}\n`);
console.log(items.map((i) => `${i.ref} · ${i.rule} · ${i.hafs.seconds}s / ${i.warsh.seconds}s`).join("\n"));
