// Takes a few real lines from each Market pack for the homepage's shelf.
//   node site/tools/packs.mjs [../wikae-market]
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const site = join(dirname(fileURLToPath(import.meta.url)), ".."), market = process.argv[2] ?? join(site, "../../wikae-market");
const items = (deck) => JSON.parse(readFileSync(join(market, `entries/decks/${deck}.json`), "utf8")).content.items;
// A poem's lines, each as its two halves.
const poem = (deck, from, count) => items(deck).filter((i) => i.type === "basic" && /البيت رقم/.test(i.fields.front)).slice(from, from + count).map((i) => i.fields.back.replaceAll("**", "").split(" ... ").map((t) => t.trim()));
// Hadith wordings, each checked against the pack it comes from.
const bare = (t) => t.replace(/[\u064b-\u0652\u0670]/g, "").replace(/\s+/g, " ");
const forty = bare(items("nawawi-forty").map((i) => i.fields.back ?? "").join("\n"));
const HADITH = [["إنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ،", "وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى"], ["لَا يُؤْمِنُ أَحَدُكُمْ", "حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ"]];
for (const h of HADITH) if (!forty.includes(bare(h.join(" ")))) throw new Error(`not in the pack: ${h.join(" ")}`);
// Look-alikes: the words before the difference, then the difference itself.
const alike = (n) => items("quran-mutashabihat-baqarah").filter((i) => i.fields.siblings)[n].fields.siblings.slice(0, 2).map((s) => {
  const [ref, text] = s.split(" | "), [before, rest] = text.split("["), words = before.trim().split(/\s+/).filter((w) => !/^[\u06d6-\u06dc]$/.test(w));
  return [words.slice(-3).join(" "), rest.split("]")[0].replace(/\s*[\u06d6-\u06dc]\s*$/, ""), ref.replace(":", " ")];
});
const groups = items("quran-surah-groups"), group = (re) => groups.find((i) => re.test(i.fields.titleAr)).fields.surahs.join("، ");
const tajweed = items("quran-tajweed-audio"), rule = (n) => [tajweed[n].fields.text.trim(), tajweed[n].fields.rule];
const packs = {
  "matn-al-jazariyyah": poem("matn-al-jazariyyah", 0, 4),
  "matn-tuhfat-al-atfal": poem("matn-tuhfat-al-atfal", 0, 4),
  "nawawi-forty": HADITH,
  "quran-mutashabihat-baqarah": [...alike(0), ...alike(6)],
  "quran-tajweed-audio": [1, 3, 9, 16].map(rule),
  "quran-surah-groups": [["الحواميم", group(/الحواميم السبع/)], ["المسبّحات", group(/المسبحات/)], ["الطواسين", group(/الطواسين/)]],
};
writeFileSync(join(site, "packs.json"), `${JSON.stringify(packs, null, 1)}\n`);
