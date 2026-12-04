// Phone only: the fifth tab. The places you visit less (card types, the Market, Settings) plus the
// import and the update, so the tab bar can stay at four tabs and the ε.
import { useEffect } from "react";
import { Blocks, BookOpen, ChevronRight, CircleArrowUp, Globe, Settings, Store } from "lucide-react";
import { navigate } from "@/lib/router";
import { usePhone } from "@/lib/phone";
import { PhoneTitle } from "@/components/phone-shell";
import { Logo, Wordmark, WikaeLogo } from "@/components/logo";
import { useUpdater } from "@/components/update-bar";
import { ImportButton } from "@/pages/decks";
import { useLocale } from "@/lib/useLocale";

export function MorePage() {
  const phone = usePhone();
  const { locale, toggle, t } = useLocale();
  // On a wide screen everything here is in the sidebar already.
  useEffect(() => {
    if (!phone) navigate("/settings", { replace: true });
  }, [phone]);
  const { st, behind } = useUpdater();
  const rows = [
    { icon: BookOpen, label: t("Quran Mastery"), sub: t("Personal Khatma, Juz exams & Surah groups"), to: "/quran" },
    { icon: Blocks, label: t("Card types"), sub: t("The kinds of cards, and their code"), to: "/types" },
    { icon: Store, label: t("Market"), sub: t("Shared decks, themes and types"), to: "/market" },
    { icon: Settings, label: t("Settings"), sub: behind ? t("An update is ready") : t("AI grading, appearance, data"), to: "/settings", dot: behind > 0 },
    { icon: Globe, label: t("Language"), sub: locale === "ar" ? "العربية (Arabic)" : "English", onClick: toggle },
  ];
  return (
    <div className="pb-6">
      <PhoneTitle title={t("More")} />
      <div className="score-list">
        {rows.map((r) => (
          <button
            key={r.label}
            onClick={() => (r.onClick ? r.onClick() : navigate(r.to!))}
            className="flex min-h-[4.25rem] w-full items-center gap-4 px-5 text-left rtl:text-right"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border bg-card">
              <r.icon className="size-[18px] text-muted-foreground" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[16px]">{r.label}</span>
              <span className="block truncate text-[13px] text-muted-foreground">{r.sub}</span>
            </span>
            {r.dot && <span className="size-2 rounded-full bg-highlight" aria-label={t("Update available")} />}
            <ChevronRight className="size-4 shrink-0 text-muted-foreground/70 rtl-flip" />
          </button>
        ))}
      </div>

      <div className="mt-8 px-5">
        <div className="score-kicker mb-3">{t("Bring cards in")}</div>
        <ImportButton onDone={() => navigate("/")} phone />
        <p className="mt-2 text-[13px] text-muted-foreground">{t("A Wikae pack (.json) or an Anki deck (.apkg, .colpkg).")}</p>
      </div>

      {behind > 0 && st && (
        <button onClick={() => navigate("/settings")} className="mx-5 mt-8 flex w-[calc(100%-2.5rem)] items-center gap-3 rounded-2xl border bg-card px-4 py-3.5 text-left rtl:text-right">
          <CircleArrowUp className="size-5 shrink-0 text-highlight" />
          <span className="min-w-0 flex-1 text-[15px]">{st.kind === "git" ? t("Update Wikae · {behind} new", { behind }) : t("Wikae {version} is out", { version: st.latest ?? "" })}</span>
          <ChevronRight className="size-4 text-muted-foreground rtl-flip" />
        </button>
      )}

      <div className="mt-12 flex flex-col gap-2 px-5 text-muted-foreground">
        <WikaeLogo variant="full" size="md" showTagline />
        <div className="text-[12px] opacity-75">
          {st?.version ? `${t("Version")} ${st.version}` : ""}
        </div>
      </div>
    </div>
  );
}
