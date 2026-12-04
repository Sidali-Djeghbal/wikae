import { autoSync } from "@/lib/sync";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowLeftToLine, BookOpen, Check, ChevronLeft, Plus, X as XIcon, FastForward, CornerDownLeft, Dices, EyeOff, Loader2, Maximize2, MessageSquareText, Minimize2, MoreHorizontal, Pause, Pencil, RotateCcw, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { CardFrame, type CardFrameHandle, type CardResult } from "@/components/card-frame";
import { AnswerRetry } from "@/components/answer-retry";
import { Markdown } from "@/components/markdown";
import { api, humanInterval, relative, RATING_LABEL, type Counts, type LearnerSummary, type Rating, type Scope, type StudyCard, type StudyScopeProfile } from "@/lib/api";
import { formatRiwayahLabel, QURAN_RIWAYAHS, QURAN_TURUQ, WARSH_BADAL_OPTIONS, type QuranRiwayahId, type QuranTariqId, type WarshBadalLength } from "@/lib/quran-meta";
import { cn } from "@/lib/utils";
import { navigate } from "@/lib/router";
import { usePhone } from "@/lib/phone";
import { useLocale } from "@/lib/useLocale";
import { t } from "@/lib/i18n";
import { ActionSheet, Tally } from "@/components/phone-shell";
import { SketchBar, SketchLayer, sketchTransform, useSketch } from "@/components/sketch-pad";

type Phase = "loading" | "answer" | "grading" | "result" | "done";

const RATING_STYLE: Record<Rating, string> = {
  1: "text-again border-again/30 hover:bg-again/10",
  2: "text-hard border-hard/30 hover:bg-hard/10",
  3: "text-good border-good/30 hover:bg-good/10",
  4: "text-easy border-easy/30 hover:bg-easy/10",
};

const FOCUS_KEY = "wikae.study.focus";

// On a phone, focus mode runs the card edge to edge; this strip under it holds the leave-focus button,
// so the button never covers the card.
const PHONE_FOCUS_STRIP = 56;

const VERDICT_TEXT: Record<string, { label: string; cls: string }> = {
  correct: { label: "Correct", cls: "text-good" },
  partial: { label: "Partly right", cls: "text-hard" },
  incorrect: { label: "Not quite", cls: "text-again" },
};

export function StudyPage({ scope, title, startCard }: { scope: Scope; title: string; startCard?: number }) {
  const { t, locale } = useLocale();
  const [card, setCard] = useState<StudyCard | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const phaseRef = useRef<Phase>("loading");
  phaseRef.current = phase;
  const [profile, setProfile] = useState<StudyScopeProfile | null>(null);
  const [sessionStudy, setSessionStudy] = useState<{ riwayah: QuranRiwayahId; tariq: QuranTariqId; badal: WarshBadalLength } | null>(() =>
    scope.riwayah
      ? {
          riwayah: scope.riwayah,
          tariq: scope.tariq ?? (scope.riwayah === "warsh" ? "azraq" : scope.riwayah === "hafs" ? "shatibiyyah" : "all"),
          badal: scope.badal ?? "all",
        }
      : null,
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const effectiveScope: Scope = useMemo(
    () => ({ ...scope, ...(sessionStudy ?? {}) }),
    [scope.deck, scope.q, scope.ahead, scope.placement, sessionStudy],
  );
  const [result, setResult] = useState<CardResult | null>(null);
  const [retry, setRetry] = useState<{ hint: string; count: number } | null>(null);
  const [attemptId, setAttemptId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ text?: string; loading?: boolean; error?: string } | null>(null);
  const [ready, setReady] = useState(true);
  const [practice, setPractice] = useState(false);
  const phone = usePhone();
  const [tools, setTools] = useState(false);
  const [plus, setPlus] = useState(false);
  // Focus mode: only the card, for cards that fill the screen (games). Remembered per browser.
  const [focus, setFocus] = useState(() => { try { return (localStorage.getItem(FOCUS_KEY) ?? localStorage.getItem("wikaa.study.focus") ?? localStorage.getItem("etude.study.focus")) === "1"; } catch { return false; } });
  useEffect(() => {
    try {
      localStorage.setItem(FOCUS_KEY, focus ? "1" : "0");
    } catch { /* storage blocked */ }
  }, [focus]);
  const mainRef = useRef<HTMLElement>(null);
  const frame = useRef<CardFrameHandle>(null);
  const shownAt = useRef(Date.now());
  const lastCard = useRef<number | undefined>(undefined);
  const busy = useRef(false);
  const batchSyncing = useRef(false);
  const resultRef = useRef<HTMLElement>(null);
  const sk = useSketch(card ? `${card.cardId}:${card.seed}` : null);

  const syncBatches = useCallback(async (deckName?: string, force = false) => {
    const targetDeck = deckName ?? scope.deck;
    if (!targetDeck || scope.placement || batchSyncing.current) return false;
    batchSyncing.current = true;
    try {
      const r = await api.marketSyncBatches({ deck: targetDeck, force });
      if (r.downloaded.length > 0) {
        const added = r.downloaded.reduce((n, b) => n + b.items, 0);
        const st = r.entries[0];
        toast.success(
          st
            ? t("Downloaded {count} new offline audio clips ({done}/{total} batches)", {
                count: added,
                done: st.downloadedBatches,
                total: st.totalBatches,
              })
            : t("Downloaded {count} new offline audio clips", { count: added }),
        );
        const freshCounts = await api.counts(effectiveScope).catch(() => null);
        if (freshCounts) setCounts(freshCounts);
        if (!sessionStudy) {
          const prof = await api.studyProfile(scope).catch(() => null);
          if (prof) setProfile(prof);
        }
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      batchSyncing.current = false;
    }
  }, [effectiveScope, sessionStudy]);

  useEffect(() => {
    if (phase === "result") setTimeout(() => resultRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 60);
  }, [phase, feedback?.text]);

  const load = useCallback(async (exclude?: number, overrideStudy?: { riwayah: QuranRiwayahId; tariq: QuranTariqId; badal: WarshBadalLength }) => {
    const activeScope: Scope = overrideStudy ? { ...scope, ...overrideStudy } : effectiveScope;
    setPhase("loading");
    setResult(null);
    setRetry(null);
    setAttemptId(null);
    setFeedback(null);
    setReady(true);
    try {
      const r = await api.next(activeScope, exclude);
      setCounts(r.counts);
      setCard(r.card);
      setPractice(false);
      setPhase(r.card ? "answer" : "done");
      shownAt.current = Date.now();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }, [effectiveScope]);

  const initRef = useRef(false);
  useEffect(() => {
    if (startCard) {
      Promise.all([api.card(startCard, undefined, sessionStudy ?? undefined), api.counts(effectiveScope), api.studyProfile(scope).catch(() => null)])
        .then(([c, cnt, prof]) => {
          setCard(c);
          setCounts(cnt);
          if (prof) setProfile(prof);
          setPhase("answer");
          shownAt.current = Date.now();
        })
        .catch((e) => toast.error((e as Error).message));
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    if (sessionStudy) {
      void load();
      void syncBatches(scope.deck).then((gotNew) => {
        if (gotNew && phaseRef.current === "done") void load();
      });
      return;
    }
    let cancelled = false;
    api
      .studyProfile(scope)
      .then((prof) => {
        if (cancelled) return;
        setProfile(prof);
        if (prof.riwayahSensitive) {
          setPickerOpen(true);
          void syncBatches(scope.deck);
        } else {
          void load();
          void syncBatches(scope.deck).then((gotNew) => {
            if (gotNew && phaseRef.current === "done") void load();
          });
        }
      })
      .catch(() => {
        if (!cancelled) void load();
      });
    return () => {
      cancelled = true;
    };
  }, [startCard]);

  const applyRiwayahChoice = useCallback((choice: { riwayah: QuranRiwayahId; tariq: QuranTariqId; badal: WarshBadalLength }) => {
    setSessionStudy(choice);
    setPickerOpen(false);
    void load(undefined, choice);
  }, [load]);

  const askFeedback = useCallback(async (id: number) => {
    setFeedback({ loading: true });
    try {
      const f = await api.feedback(id);
      setFeedback({ text: f.feedback });
    } catch (e) {
      setFeedback({ error: (e as Error).message });
    }
  }, []);

  const onSubmit = useCallback(async (answer: unknown) => {
    if (!card || busy.current) return;
    busy.current = true;
    setPhase("grading");
    try {
      const r = await api.submit(card, answer, practice);
      if (r.retry) {
        setRetry((previous) => ({ hint: r.retry!.hint, count: (previous?.count ?? 0) + 1 }));
        setReady(true);
        setPhase("answer");
        return;
      }
      const res: CardResult = { grade: r.grade, key: r.key, answer };
      setResult(res);
      setAttemptId(r.attemptId);
      frame.current?.showResult(res);
      setPhase("result");
      if (r.grade.feedback && card.showVerdict !== false) setFeedback({ text: r.grade.feedback });
      else if (r.wantsFeedback && r.attemptId !== null) askFeedback(r.attemptId);
      if (r.grade.grader.error) toast.warning("Couldn't grade automatically", { description: r.grade.grader.error.slice(0, 200) });
    } catch (e) {
      toast.error((e as Error).message);
      setPhase("answer");
    } finally {
      busy.current = false;
    }
  }, [card, practice, askFeedback]);

  const reveal = useCallback(() => {
    if (!card || phase !== "answer") return;
    // Cards say when an answer is complete enough to submit (e.g. not an empty box).
    if (!ready && card.grader !== "self") return;
    frame.current?.collect();
  }, [card, phase, ready]);

  const rate = useCallback(async (rating: Rating | 0) => {
    if (!card || phase !== "result" || busy.current) return;
    busy.current = true;
    const deckName = card.deck;
    try {
      await api.rate(card.cardId, rating, { attemptId: attemptId ?? undefined, durationMs: Date.now() - shownAt.current, practice });
      lastCard.current = card.cardId;
      void syncBatches(deckName).then((gotNew) => {
        if (gotNew && phaseRef.current === "done") void load();
      });
      await load(card.cardId);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      busy.current = false;
    }
  }, [card, phase, attemptId, practice, load, syncBatches]);

  const undo = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const r = await api.undo();
      if (!r) return toast("Nothing to undo");
      const c = await api.card(r.cardId, undefined, sessionStudy ?? undefined);
      const cnt = await api.counts(effectiveScope);
      setCounts(cnt);
      setCard(c);
      setResult(null);
      setRetry(null);
      setAttemptId(null);
      setFeedback(null);
      setReady(true);
      setPractice(false);
      setPhase("answer");
      shownAt.current = Date.now();
      toast("Undid the last rating");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      busy.current = false;
    }
  }, [effectiveScope, sessionStudy]);

  /** A drill: record this result, then go straight into another run of the same card. */
  const again = useCallback(async () => {
    if (!card || phase !== "result" || busy.current) return;
    busy.current = true;
    try {
      await api.rate(card.cardId, 0, { attemptId: attemptId ?? undefined, durationMs: Date.now() - shownAt.current, practice });
      const [c, cnt] = await Promise.all([api.card(card.cardId, undefined, sessionStudy ?? undefined), api.counts(effectiveScope)]);
      setCounts(cnt);
      setCard(c);
      setResult(null);
      setRetry(null);
      setAttemptId(null);
      setFeedback(null);
      setReady(false);
      setPractice(false);
      setPhase("answer");
      shownAt.current = Date.now();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      busy.current = false;
    }
  }, [card, phase, attemptId, practice, effectiveScope, sessionStudy]);

  /** Same card, a new random variant, as practice: logged but doesn't move the schedule. */
  const anotherVariant = useCallback(async () => {
    if (!card) return;
    const c = await api.card(card.cardId, undefined, sessionStudy ?? undefined);
    setCard(c);
    setResult(null);
    setRetry(null);
    setAttemptId(null);
    setFeedback(null);
    setPractice(true);
    setPhase("answer");
  }, [card]);

  /** Bury or suspend the card or its whole note, then move on without rating. Undo restores only what this changed. */
  const setAside = useCallback(async (how: "bury" | "suspend", note: boolean) => {
    if (!card || busy.current || (phase !== "answer" && phase !== "result")) return;
    busy.current = true;
    const shown = card.cardId;
    try {
      const r = how === "bury" ? await api.buryCards([shown], note) : await api.suspendCards([shown], note);
      await load();
      const what = note ? "this note" : "this card";
      toast(how === "bury" ? `Buried ${what} until tomorrow` : `Suspended ${what}`, {
        action: r.cardIds.length ? {
          label: "Undo",
          onClick: async () => {
            if (busy.current) return;
            busy.current = true;
            try {
              await api.bulkCards(how === "bury" ? "unbury" : "unsuspend", r.cardIds);
              const [c, cnt] = await Promise.all([api.card(shown, undefined, sessionStudy ?? undefined), api.counts(effectiveScope)]);
              setCard(c);
              setCounts(cnt);
              setResult(null);
              setRetry(null);
              setAttemptId(null);
              setFeedback(null);
              setReady(true);
              setPractice(false);
              setPhase("answer");
              shownAt.current = Date.now();
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              busy.current = false;
            }
          },
        } : undefined,
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      busy.current = false;
    }
  }, [card, phase, load, effectiveScope, sessionStudy]);

  const onKey = useCallback((key: string) => {
    if (key === "Escape") return void setFocus(false);
    if (phase === "answer" || phase === "result") {
      // As in Anki: - and = bury the card or the note, @ and ! suspend them.
      if (key === "-" || key === "=") return void setAside("bury", key === "=");
      if (key === "@" || key === "!") return void setAside("suspend", key === "!");
    }
    if ((key === "Undo" || key.toLowerCase() === "u") && (phase === "answer" || phase === "result" || phase === "done")) return void undo();
    if (phase === "answer") {
      if (key === "Mod+Enter" || ((key === " " || key === "Enter") && card?.grader === "self")) reveal();
      return;
    }
    if (phase === "result") {
      if (card && !card.scheduler.ratings) {
        if (key === " " || key === "Enter" || key === "Mod+Enter") rate(0);
        else if (key.toLowerCase() === "r") again();
        return;
      }
      if (key === "1" || key === "2" || key === "3" || key === "4") rate(Number(key) as Rating);
      else if (key === " " || key === "Enter" || key === "Mod+Enter") {
        const s = result?.grade.suggested ?? 3;
        rate(s);
      }
    }
  }, [phase, card, reveal, rate, result, undo, setAside, again]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (pickerOpen) return;
      if (e.repeat && (["u", "U", "=", "-", "@", "!"].includes(e.key) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z"))) return;
      const t = e.target as HTMLElement;
      if (t?.closest("input, textarea, [contenteditable]")) return;
      if (e.key === "Escape") return focus ? setFocus(false) : navigate("/");
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") return onKey("Mod+Enter");
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "z") {
        e.preventDefault();
        return onKey("Undo");
      }
      if (!e.ctrlKey && !e.metaKey && !e.altKey) onKey(e.key);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onKey, focus, pickerOpen]);

  const suggested = result?.grade.suggested ?? null;
  const verdict = card?.showVerdict !== false && result?.grade.verdict && VERDICT_TEXT[result.grade.verdict];
  const total = counts ? counts.new + counts.learning + counts.review : 0;
  // In focus mode the header and the card's badges go, and the bottom bar only shows when it has
  // something to press: not while grading, nor while a card that submits by itself keeps Check disabled.
  const bare = !pickerOpen && focus && !!card && phase !== "done" && phase !== "loading";
  const idleBar = phase === "grading" || (phase === "answer" && !ready && card?.grader !== "self");
  const showBar = !pickerOpen && (!bare || !idleBar);

  return (
    <div className={cn("mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-4 sm:px-8", showBar ? "pb-44" : "pb-6", bare && "pt-[env(safe-area-inset-top)]", bare && phone && "px-0", bare && phone && !showBar && "pb-0", sk.on && "overflow-x-clip")}>
      {bare ? null : phone ? (
        <header className="sticky top-0 z-10 -mx-4 flex h-[calc(3.5rem+env(safe-area-inset-top))] items-end bg-background/92 px-1 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="flex h-14 w-full items-center gap-1">
            <button onClick={() => navigate("/")} className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-accent" aria-label={t("Back to decks")}><ChevronLeft className="size-6 rtl-flip" /></button>
            <div className="min-w-0 flex-1">
              <div className="score-serif truncate text-[1.15rem] leading-tight">{card && !scope.deck && !scope.q ? card.deck.split("::").pop() : t(title)}</div>
              {counts && <Tally n={counts.new} l={counts.learning} r={counts.review} className="mt-0.5 text-[12px]" />}
            </div>
            {card && (phase === "answer" || phase === "result") && (
              <button onClick={() => setFocus(true)} className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-accent" aria-label={t("Focus on the card")}><Maximize2 className="size-5" /></button>
            )}
            {card && (phase === "answer" || phase === "result") && (
              <button onClick={() => setTools(true)} className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground active:bg-accent" aria-label={t("Card actions")}><MoreHorizontal className="size-5" /></button>
            )}
          </div>
        </header>
      ) : (
      <header className="sticky top-0 z-10 -mx-4 flex items-center gap-2 bg-background/90 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] backdrop-blur sm:-mx-8 sm:gap-3 sm:px-8 sm:py-4">
        <Button variant="ghost" size="icon" className="-ml-2 rtl:-mr-2 rtl:ml-0" onClick={() => navigate("/")} aria-label={t("Back to decks")}>
          <ArrowLeft className="rtl-flip" />
        </Button>
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{card && !scope.deck && !scope.q ? card.deck.split("::")[0] : t(title)}</div>
          {card && <div className="truncate text-xs text-muted-foreground">{card.deck.split("::").slice(1).join(" › ") || card.deck}</div>}
        </div>
        {counts && (
          <div className="flex items-center gap-3 text-sm tabular">
            <Tooltip><TooltipTrigger asChild><span className="text-new">{counts.new}</span></TooltipTrigger><TooltipContent>{t("New")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><span className="text-learn">{counts.learning}</span></TooltipTrigger><TooltipContent>{t("Learning")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><span className="text-review">{counts.review}</span></TooltipTrigger><TooltipContent>{t("Review")}</TooltipContent></Tooltip>
          </div>
        )}
        {card && (phase === "answer" || phase === "result") && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={() => setAside("bury", true)} aria-label={t("Bury note until tomorrow")} aria-keyshortcuts="="><EyeOff /></Button>
            </TooltipTrigger>
            <TooltipContent>{t("Bury until tomorrow: = the note, - just this card")}</TooltipContent>
          </Tooltip>
        )}
        {card && (phase === "answer" || phase === "result") && (
          <DropdownMenu>
            <Tooltip>
              <TooltipTrigger asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" aria-label={t("Suspend")}><Pause /></Button>
                </DropdownMenuTrigger>
              </TooltipTrigger>
              <TooltipContent>{t("Suspend: @ just this card, ! the note")}</TooltipContent>
            </Tooltip>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setAside("suspend", false)}>{t("Suspend this card")}<kbd className="ml-auto rtl:mr-auto rtl:ml-0 pl-4 rtl:pr-4 rtl:pl-0 text-xs opacity-60">@</kbd></DropdownMenuItem>
              <DropdownMenuItem onClick={() => setAside("suspend", true)}>{t("Suspend the whole note")}<kbd className="ml-auto rtl:mr-auto rtl:ml-0 pl-4 rtl:pr-4 rtl:pl-0 text-xs opacity-60">!</kbd></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        {card && (phase === "answer" || phase === "result") && (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" onClick={() => setFocus(true)} aria-label={t("Focus on the card")}><Maximize2 /></Button>
            </TooltipTrigger>
            <TooltipContent>{t("Focus: hide everything but the card. Esc leaves")}</TooltipContent>
          </Tooltip>
        )}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" disabled={phase === "loading" || phase === "grading"} onClick={undo} aria-label={t("Undo")}><Undo2 /></Button>
          </TooltipTrigger>
          <TooltipContent>{t("Undo last rating")} <kbd className="ml-1 rtl:mr-1 rtl:ml-0 opacity-70">Ctrl Z</kbd></TooltipContent>
        </Tooltip>
      </header>
      )}

      {pickerOpen && profile && (
        <RiwayahLaunchPicker
          title={title}
          profile={profile}
          locale={locale === "ar" ? "ar" : "en"}
          initial={sessionStudy}
          canCancel={!!sessionStudy && (!!card || phase === "done")}
          onCancel={() => setPickerOpen(false)}
          onStart={applyRiwayahChoice}
        />
      )}

      {!pickerOpen && phase === "done" && (
        scope.placement ? (
          <PlacementDone deck={scope.deck ?? ""} />
        ) : (
          <Done
            counts={counts}
            scope={effectiveScope}
            onUnlocked={() => load()}
            onChangeRiwayah={profile?.riwayahSensitive ? () => { void api.studyProfile(scope).then(setProfile).catch(() => {}); setPickerOpen(true); } : undefined}
          />
        )
      )}

      {!pickerOpen && card && phase !== "done" && (
        <main ref={mainRef} style={phone ? sketchTransform(sk.view, mainRef.current) : undefined} className={cn("flex flex-1 flex-col gap-5 pt-3 sm:gap-6 sm:pt-6", bare && phone && "pt-0")}>
          <div className={cn("flex flex-wrap items-center gap-2 text-xs text-muted-foreground", bare && "hidden")}>
            <Badge variant="outline" className="font-normal">{t(card.type)}</Badge>
            {(sessionStudy || profile?.riwayahSensitive) && (
              <button
                type="button"
                onClick={() => { void api.studyProfile(scope).then(setProfile).catch(() => {}); setPickerOpen(true); }}
                className="inline-flex items-center gap-1 rounded-full border border-highlight/35 bg-highlight/10 px-2.5 py-0.5 text-[11px] font-medium text-highlight transition hover:bg-highlight/20"
                title={t("Switch Riwayah / Tariq")}
              >
                <BookOpen className="size-3" />
                {sessionStudy ? formatRiwayahLabel(sessionStudy, locale === "ar" ? "ar" : "en") : t("Switch Riwayah / Tariq")}
              </button>
            )}
            {card.scheduler.id !== "fsrs" && <Badge variant="outline" className="font-normal">{t(card.scheduler.name.toLowerCase())}</Badge>}
            {card.state === 0 && <Badge variant="outline" className="border-new/30 font-normal text-new">{t("new")}</Badge>}
            {card.generated && (
              <Tooltip>
                <TooltipTrigger asChild><Badge variant="outline" className="gap-1 font-normal"><Dices className="size-3" />variant</Badge></TooltipTrigger>
                <TooltipContent>Generated: the numbers change every review</TooltipContent>
              </Tooltip>
            )}
            {scope.ahead && <Badge variant="outline" className="gap-1 font-normal"><FastForward className="size-3" />practicing ahead</Badge>}
            {card.placement && <Badge variant="outline" className="border-highlight/40 font-normal text-highlight">finding your level</Badge>}
            {card.quickCheck && (
              <Tooltip>
                <TooltipTrigger asChild><Badge variant="outline" className="font-normal">quick check</Badge></TooltipTrigger>
                <TooltipContent>Your placement suggests you know this. Right on first sight sends it weeks away.</TooltipContent>
              </Tooltip>
            )}
            {practice && <Badge variant="outline" className="border-highlight/40 font-normal text-highlight">{t("practice, not scheduled")}</Badge>}
            <div className="flex-1" />
            <Button variant="ghost" size="sm" className="h-7 gap-1.5 px-2 text-xs text-muted-foreground max-md:hidden" onClick={() => navigate(`/browse?item=${encodeURIComponent(card.itemId)}`)}>
              <Pencil className="size-3.5" /> {t("Edit")}
            </Button>
          </div>

          {retry && phase === "answer" && <AnswerRetry hint={retry.hint} />}
          <CardFrame
            ref={frame}
            src={`/frame/${encodeURIComponent(card.type)}?v=${encodeURIComponent(card.typeVersion)}`}
            frameKey={`${card.cardId}:${card.seed}:${card.typeVersion}:${retry?.count ?? 0}`}
            view={card.view}
            onSubmit={onSubmit}
            onReady={setReady}
            onKey={onKey}
            onError={(m) => toast.error("Card error", { description: m })}
            fitScreen={bare}
            fitMargin={bare && phone && !showBar ? PHONE_FOCUS_STRIP : undefined}
          />

          {phase === "result" && result && (
            <section ref={resultRef} className="flex scroll-mb-36 flex-col gap-3 pt-1">
              {verdict && (
                <div className="flex items-center gap-2 text-sm">
                  <span className={cn("font-medium", verdict.cls)}>{t(verdict.label)}</span>
                  {result.grade.score != null && result.grade.verdict === "partial" && <span className="tabular text-muted-foreground">{Math.round(result.grade.score * 100)}%</span>}
                  {result.grade.grader.kind === "ai" && result.grade.grader.model && (
                    <span className="truncate text-xs text-muted-foreground">· {t("graded by")} {result.grade.grader.model.split("/").pop()}</span>
                  )}
                </div>
              )}
              {result.grade.adaptive?.reason && <div className="text-xs text-muted-foreground">{t("Picked for you")}: {result.grade.adaptive.reason}.</div>}
              {feedback?.loading && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> {t("Writing feedback…")}</div>
              )}
              {feedback?.text && (
                <div className="rounded-lg border bg-card/60 px-4 py-3">
                  <div className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">{t("Feedback")}</div>
                  <Markdown className="text-[0.95rem]">{feedback.text}</Markdown>
                </div>
              )}
              {feedback?.error && <div className="text-sm text-destructive">{t("Feedback failed")}: {feedback.error}</div>}
              <div className="flex flex-wrap items-center gap-2">
                {!feedback && attemptId && card.showVerdict !== false && (
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={() => askFeedback(attemptId)}>
                    <MessageSquareText className="size-4" /> {t("Explain my answer")}
                  </Button>
                )}
                {card.generated && (
                  <Button variant="outline" size="sm" className="gap-1.5" onClick={anotherVariant}>
                    <RotateCcw className="size-4" /> {t("Try another variant")}
                  </Button>
                )}
                {card.source && <span className="w-full text-xs text-muted-foreground sm:ml-auto sm:w-auto">{t("Source")}: {card.source}</span>}
              </div>
            </section>
          )}
        </main>
      )}

      {bare && (
        <button
          onClick={() => setFocus(false)}
          aria-label={t("Leave focus mode")}
          title={t("Leave focus mode (Esc)")}
          className={cn(
            "fixed right-[max(1rem,env(safe-area-inset-right))] rtl:right-auto rtl:left-[max(1rem,env(safe-area-inset-left))] z-30 flex size-10 items-center justify-center rounded-full border bg-background/80 text-muted-foreground shadow-sm backdrop-blur hover:text-foreground",
            showBar ? "bottom-[calc(6.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(7.5rem+env(safe-area-inset-bottom))]" : phone ? "bottom-[max(0.5rem,env(safe-area-inset-bottom))]" : "bottom-[max(1rem,env(safe-area-inset-bottom))]",
          )}
        >
          <Minimize2 className="size-4" />
        </button>
      )}
      {card && showBar && (phase === "answer" || phase === "grading" || phase === "result") && (
        <footer className="fixed inset-x-0 bottom-0 z-20 border-t bg-background pb-[env(safe-area-inset-bottom)] max-md:border-t-0 max-md:pb-[max(0.5rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex max-w-3xl items-center justify-center gap-2 px-3 py-3 max-md:px-4 sm:px-8 sm:py-4">
            {phone && sk.on ? (
              <SketchBar sk={sk} />
            ) : <>
            {phone && phase !== "result" && (
              <div className="relative shrink-0">
                {plus && (
                  <div className="absolute bottom-[calc(100%+0.6rem)] left-0 rtl:left-auto rtl:right-0 z-20 w-60 rounded-[1.6rem] border bg-card p-1.5 shadow-2xl">
                    {[
                      { label: t("Sketchpad"), icon: Pencil, hl: true, onClick: () => { setPlus(false); sk.setOn(true); } },
                      { label: t("Previous card"), icon: ArrowLeftToLine, onClick: () => { setPlus(false); undo(); } },
                      { label: t("Suspend"), icon: Pause, onClick: () => { setPlus(false); setAside("suspend", false); } },
                      { label: t("More actions"), icon: MoreHorizontal, onClick: () => { setPlus(false); setTools(true); } },
                    ].map((a) => (
                      <button key={a.label} onClick={a.onClick} className={cn("flex h-[2.9rem] w-full items-center gap-3 rounded-full px-4 text-[15px] active:bg-accent", a.hl ? "bg-highlight/10 text-highlight" : "text-foreground/85")}>
                        <a.icon className="size-5" />{a.label}
                      </button>
                    ))}
                  </div>
                )}
                <button onClick={() => setPlus((v) => !v)} disabled={phase === "grading"} aria-label={plus ? t("Close") : t("More")} aria-expanded={plus} className="flex size-[3.25rem] items-center justify-center rounded-full border bg-card text-foreground active:bg-accent disabled:opacity-40">
                  {plus ? <XIcon className="size-5" /> : <Plus className="size-5" />}
                </button>
              </div>
            )}
            {phase !== "result" ? (
              <Button size="lg" className="h-[3.25rem] flex-1 gap-2 rounded-full text-[16px] pointer-coarse:h-[3.25rem] sm:h-10 sm:w-auto sm:min-w-48 sm:flex-none sm:rounded-md sm:text-sm" disabled={phase === "grading" || (!ready && card.grader !== "self")} onClick={reveal}>
                {phase === "grading" ? <><Loader2 className="size-4 animate-spin" /> {t("Grading…")}</> : card.grader === "self" ? <>{t("Show answer")} <kbd className="hidden text-xs opacity-60 sm:inline">Space</kbd></> : <>{t("Check")} <span className="hidden items-center gap-0.5 text-xs opacity-60 sm:flex"><kbd>Ctrl</kbd><CornerDownLeft className="size-3" /></span></>}
              </Button>
            ) : !card.scheduler.ratings ? (
              <>
                <Button variant="outline" size="lg" className="h-[3.25rem] flex-1 gap-2 rounded-full pointer-coarse:h-[3.25rem] sm:h-10 sm:max-w-44 sm:flex-none sm:rounded-md" onClick={again}>
                  <RotateCcw className="size-4" /> {t("Go again")} <kbd className="hidden text-xs opacity-60 sm:inline">R</kbd>
                </Button>
                <Button size="lg" className="h-[3.25rem] flex-1 gap-2 rounded-full pointer-coarse:h-[3.25rem] sm:h-10 sm:max-w-56 sm:flex-none sm:rounded-md" onClick={() => rate(0)}>
                  {t("Next")}
                  <span className="text-xs font-normal opacity-70">{practice ? t("practice") : card.scheduler.next ? (new Date(card.scheduler.next).getTime() <= Date.now() + 60_000 ? t("again today") : `back ${relative(card.scheduler.next)}`) : ""}</span>
                </Button>
              </>
            ) : (
              ([1, 2, 3, 4] as Rating[]).map((r) => (
                <button
                  key={r}
                  onClick={() => rate(r)}
                  className={cn(
                    "flex min-w-0 flex-1 flex-col items-center gap-0.5 rounded-2xl border px-1 py-3 text-[15px] font-medium transition-[colors,transform] active:scale-95 sm:max-w-36 sm:rounded-lg sm:px-3 sm:py-2 sm:text-sm",
                    RATING_STYLE[r],
                    suggested === r && "ring-2 ring-current/60 max-sm:bg-current/10 max-md:ring-inset",
                  )}
                >
                  <span>{t(RATING_LABEL[r])}</span>
                  <span className="tabular text-xs font-normal opacity-70">{practice ? t("practice") : humanInterval(card.intervals[r])}</span>
                </button>
              ))
            )}
            </>}
          </div>
          {phase === "result" && (
            <div className="hidden pb-3 text-center text-xs text-muted-foreground sm:block">
              {card.scheduler.ratings ? (
                <><kbd>1</kbd>–<kbd>4</kbd> {t("to rate")}{suggested ? <>, <kbd>{t("Space")}</kbd> {t("for")} {t(RATING_LABEL[suggested])}</> : null}</>
              ) : (
                <>{t("Your result is saved either way.")} <kbd>{t("Space")}</kbd> {t("for next")}, <kbd>R</kbd> {t("to go again")}</>
              )}
            </div>
          )}
        </footer>
      )}
      {phone && card && <SketchLayer sk={sk} />}
      {phone && plus && <div className="fixed inset-0 z-[9] bg-background/60" onClick={() => setPlus(false)} />}
      {phone && card && (
        <ActionSheet
          open={tools}
          onClose={() => setTools(false)}
          title={card.deck.split("::").pop()}
          description={`${card.type}${card.generated ? " · a new variant each time" : ""}`}
          groups={[
            [{ label: "Undo last rating", icon: Undo2, onClick: undo }],
            [
              { label: "Bury this card", icon: EyeOff, hint: "until tomorrow", onClick: () => setAside("bury", false) },
              { label: "Bury the whole note", icon: EyeOff, onClick: () => setAside("bury", true) },
              { label: "Suspend this card", icon: Pause, onClick: () => setAside("suspend", false) },
              { label: "Suspend the whole note", icon: Pause, onClick: () => setAside("suspend", true) },
            ],
            [
              { label: "Focus on the card", icon: Maximize2, hint: "hide everything else", onClick: () => setFocus(true) },
              { label: "Edit card", icon: Pencil, onClick: () => navigate(`/browse?item=${encodeURIComponent(card.itemId)}`) },
            ],
          ]}
        />
      )}
      {!pickerOpen && phase === "loading" && !card && (
        <div className="flex flex-1 items-center justify-center text-muted-foreground"><Loader2 className="animate-spin" /></div>
      )}
      {total === 0 && phase === "loading" && null}
    </div>
  );
}

function PlacementDone({ deck }: { deck: string }) {
  const [summary, setSummary] = useState<LearnerSummary | null>(null);
  useEffect(() => {
    api.skills(deck).then(setSummary, () => setSummary(null));
  }, [deck]);
  const skills = summary?.adaptive ? summary.skills.filter((s) => s.placement) : [];
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
      <div className="text-2xl font-semibold tracking-tight">Placement done</div>
      {skills.length > 0 ? (
        <ul className="flex flex-col gap-1 text-muted-foreground">
          {skills.map((s) => (
            <li key={s.skill}>
              <span className="font-medium text-foreground">{s.skill}</span>: you start at {s.placement!.frontier}
            </li>
          ))}
        </ul>
      ) : (
        <p className="max-w-sm text-muted-foreground">There was nothing to place: the deck has no new cards for it.</p>
      )}
      <p className="max-w-sm text-sm text-muted-foreground">Earlier cards come up as quick checks. Right on first sight sends them weeks away.</p>
      <div className="mt-4 flex gap-2">
        <Button variant="outline" onClick={() => navigate(`/deck?${new URLSearchParams({ name: deck })}`)}>Back to the deck</Button>
        <Button onClick={() => navigate(`/study?${new URLSearchParams({ deck })}`)}>Start studying</Button>
      </div>
    </div>
  );
}

function RiwayahLaunchPicker({
  title,
  profile,
  locale,
  initial,
  canCancel,
  onCancel,
  onStart,
}: {
  title: string;
  profile: StudyScopeProfile;
  locale: "ar" | "en";
  initial: { riwayah: QuranRiwayahId; tariq: QuranTariqId; badal: WarshBadalLength } | null;
  canCancel: boolean;
  onCancel: () => void;
  onStart: (choice: { riwayah: QuranRiwayahId; tariq: QuranTariqId; badal: WarshBadalLength }) => void;
}) {
  const { t } = useLocale();
  const [riwayah, setRiwayah] = useState<QuranRiwayahId>(initial?.riwayah ?? "warsh");
  const [tariq, setTariq] = useState<QuranTariqId>(() => {
    if (initial?.tariq) return initial.tariq;
    return initial?.riwayah === "hafs" ? "shatibiyyah" : initial?.riwayah === "all" ? "all" : "azraq";
  });
  const [badal, setBadal] = useState<WarshBadalLength>(initial?.badal ?? "all");

  const turuq = QURAN_TURUQ.filter((x) => x.riwayah === riwayah);
  const effectiveTariq: QuranTariqId = riwayah === "all" ? "all" : (turuq.some((x) => x.id === tariq) ? tariq : (turuq[0]?.id ?? "all"));
  const effectiveBadal: WarshBadalLength = riwayah === "warsh" && effectiveTariq === "azraq" ? badal : "all";
  const selKey = riwayah === "all" ? "all" : `${riwayah}:${effectiveTariq}`;
  const matchCount = profile.byOption[selKey] ?? profile.totalCards;
  const activeTariqMeta = QURAN_TURUQ.find((x) => x.id === effectiveTariq);

  const pickRiwayah = (next: QuranRiwayahId) => {
    setRiwayah(next);
    if (next === "all") setTariq("all");
    else if (next === "warsh") setTariq("azraq");
    else setTariq("shatibiyyah");
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-5 py-6">
      <div className="rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Badge variant="outline" className="border-highlight/40 bg-highlight/10 text-highlight">
            <BookOpen className="me-1.5 size-3.5" />
            {t("Reading path")}
          </Badge>
          <span className="text-xs text-muted-foreground">{t(title)}</span>
        </div>
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("Choose Riwayah & Tariq for this session")}</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {t("Configure your reading tradition before starting. You can pick again on each study launch.")}
        </p>

        <div className="mt-5 space-y-5">
          <div>
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("1. Choose Riwayah")}</div>
            <div className="grid gap-2.5 sm:grid-cols-3">
              {QURAN_RIWAYAHS.map((r) => {
                const active = riwayah === r.id;
                const count = r.id === "all"
                  ? profile.totalCards
                  : QURAN_TURUQ.filter((tq) => tq.riwayah === r.id).reduce((max, tq) => Math.max(max, profile.byOption[`${r.id}:${tq.id}`] ?? 0), 0);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => pickRiwayah(r.id)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-3.5 text-start transition",
                      active ? "border-highlight bg-highlight/10 ring-1 ring-highlight/40" : "hover:border-foreground/30 hover:bg-accent/40",
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{locale === "ar" ? r.nameAr : r.nameEn}</span>
                      {active && <Check className="size-4 shrink-0 text-highlight" />}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{locale === "ar" ? r.subtitleAr : r.subtitleEn}</p>
                    {r.id === "all" && (
                      <span className="mt-2 rounded-full bg-muted px-2 py-0.5 text-[11px] tabular text-muted-foreground">
                        {count} {t("matching cards")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {riwayah !== "all" && (
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("2. Choose Tariq")}</div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {turuq.map((tq) => {
                  const active = effectiveTariq === tq.id;
                  const count = profile.byOption[`${riwayah}:${tq.id}`] ?? 0;
                  return (
                    <button
                      key={tq.id}
                      type="button"
                      onClick={() => setTariq(tq.id)}
                      className={cn(
                        "flex flex-col items-start rounded-xl border p-3.5 text-start transition",
                        active ? "border-highlight bg-highlight/10 ring-1 ring-highlight/40" : "hover:border-foreground/30 hover:bg-accent/40",
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="font-semibold text-sm">{locale === "ar" ? tq.nameAr : tq.nameEn}</span>
                        <span className="rounded-full bg-background/80 px-2 py-0.5 text-[11px] tabular text-muted-foreground border">
                          {count}
                        </span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{locale === "ar" ? tq.summaryAr : tq.summaryEn}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTariqMeta?.supportsBadal && (
            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("3. Warsh Al-Azraq Badal length")}</div>
              <div className="flex flex-wrap gap-2">
                {WARSH_BADAL_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBadal(b.id)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-xs font-medium transition",
                      effectiveBadal === b.id ? "border-highlight bg-highlight text-white" : "hover:border-foreground/30 hover:bg-accent/40",
                    )}
                  >
                    {locale === "ar" ? b.nameAr : b.nameEn}
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchCount === 0 && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-700 dark:text-amber-300">
              {t("No cards match this specific Tariq in this deck yet; try Combined or another Tariq.")}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <Button variant="ghost" onClick={() => (canCancel ? onCancel() : navigate("/"))}>
            {canCancel ? t("Cancel") : t("Back to decks")}
          </Button>
          <Button
            size="lg"
            disabled={matchCount === 0}
            onClick={() => onStart({ riwayah, tariq: effectiveTariq, badal: effectiveBadal })}
          >
            {t("Start session ({count})", { count: matchCount })}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Done({
  counts,
  scope,
  onUnlocked,
  onChangeRiwayah,
}: {
  counts: Counts | null;
  scope: Scope;
  onUnlocked(): void;
  onChangeRiwayah?: () => void;
}) {
  const [batchInfo, setBatchInfo] = useState<{ pending: number; nextItems: number; nextBytes: number; loading: boolean; error?: string } | null>(null);
  useEffect(() => { void autoSync(); }, []);
  useEffect(() => {
    if (!scope.deck) return;
    api.marketBatches({ deck: scope.deck }).then((r) => {
      const st = r.entries.find((e) => e.pendingBatches > 0);
      if (st?.nextBatch) {
        setBatchInfo({ pending: st.pendingBatches, nextItems: st.nextBatch.items, nextBytes: st.nextBatch.bytes, loading: false, error: st.lastError });
      } else {
        setBatchInfo(null);
      }
    }).catch(() => {});
  }, [scope.deck]);
  const downloadNext = async () => {
    if (!scope.deck || !batchInfo || batchInfo.loading) return;
    setBatchInfo({ ...batchInfo, loading: true, error: undefined });
    try {
      const r = await api.marketSyncBatches({ deck: scope.deck, force: true });
      if (r.downloaded.length > 0) {
        toast.success(t("Downloaded {count} new offline audio clips", { count: r.downloaded.reduce((n, b) => n + b.items, 0) }));
        onUnlocked();
        return;
      }
      setBatchInfo({ ...batchInfo, loading: false, error: r.errors[0]?.error || (r.offline ? t("You appear to be offline") : undefined) });
    } catch (e) {
      setBatchInfo({ ...batchInfo, loading: false, error: (e as Error).message });
    }
  };
  const aheadUrl = () => {
    const p = new URLSearchParams();
    if (scope.deck) p.set("deck", scope.deck);
    if (scope.q) p.set("q", scope.q);
    if (scope.riwayah) p.set("riwayah", scope.riwayah);
    if (scope.tariq) p.set("tariq", scope.tariq);
    if (scope.badal) p.set("badal", scope.badal);
    p.set("ahead", "1");
    return `/study?${p}`;
  };
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 py-24 text-center">
      <div className="text-2xl font-semibold tracking-tight">{scope.ahead ? t("Nothing left to study") : t("All done for now")}</div>
      <p className="max-w-sm text-muted-foreground">
        {counts?.doneToday ? t("{count} reviews today. ", { count: counts.doneToday }) : ""}
        {scope.ahead ? t("There are no cards in this deck.") : counts?.nextDue ? t("The next card comes back {time}.", { time: relative(counts.nextDue) }) : t("Nothing else is scheduled.")}
      </p>
      {batchInfo && (
        <div className="mt-2 flex flex-col items-center gap-2 rounded-xl border bg-card/70 px-5 py-3.5 text-sm">
          <div className="text-muted-foreground">
            {t("More offline audio clips are available ({n} clips in the next batch).", { n: batchInfo.nextItems })}
          </div>
          {batchInfo.error && <div className="text-xs text-destructive">{batchInfo.error}</div>}
          <Button size="sm" variant="secondary" disabled={batchInfo.loading} onClick={downloadNext} className="gap-1.5">
            {batchInfo.loading && <Loader2 className="size-3.5 animate-spin" />}
            {t("Download next batch")}
          </Button>
        </div>
      )}
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        <Button variant="outline" onClick={() => navigate("/")}>{t("Back to decks")}</Button>
        {onChangeRiwayah && (
          <Button variant="outline" className="gap-1.5" onClick={onChangeRiwayah}>
            <BookOpen className="size-4" />
            {t("Change Riwayah / Tariq")}
          </Button>
        )}
        {!scope.ahead && counts?.nextDue && (
          <Button className="gap-1.5" onClick={() => navigate(aheadUrl())} title={t("Review cards before they're due. FSRS counts an early review for less.")}>
            <FastForward className="size-4 rtl:rotate-180" />{t("Practice ahead")}
          </Button>
        )}
      </div>
    </div>
  );
}
