export {
  SURAH_NAMES,
  SURAHS,
  JUZS,
  JUZ_NAMES_AR,
  RUB_STARTS,
  SURAH_GROUPS,
  findSurah,
  juzForAyah,
  pageForAyah,
  surahGroupsFor,
  safeHttpsUrl,
  buildTafsirLinks,
  QURAN_RIWAYAHS,
  QURAN_TURUQ,
  WARSH_BADAL_OPTIONS,
  formatRiwayahLabel,
  type QuranTrack,
  type QuranRiwayahId,
  type QuranTariqId,
  type WarshBadalLength,
  type StudySessionContext,
  type RiwayahTariqOption,
  type SurahMeta,
  type JuzMeta,
  type SurahGroupDef,
  type TafsirLink,
} from "../../../src/core/quran.ts";

import { SURAH_NAMES } from "../../../src/core/quran.ts";

export function getSurahName(surahNumber: number): string {
  if (surahNumber >= 1 && surahNumber <= 114) {
    return SURAH_NAMES[surahNumber - 1];
  }
  return `سورة ${surahNumber}`;
}
