import { useEffect, useMemo, useRef, useState } from "react";
import { Award, BookMarked, BookOpen, Calendar, CheckCircle2, Compass, Layers, Loader2, Play, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CardFrame, type CardFrameHandle, type CardResult } from "@/components/card-frame";
import { EmptyState, Page, PageHeader, Section } from "@/components/page";
import { api, type CreateKhatmaInput, type JuzExamQuestion, type JuzExamRecord, type JuzExamSession, type KhatmaGoalKind, type KhatmaPlanProgress, type KhatmaPresetId, type QiraatRiwayah, type QuranOverview, type QuranTrack, type WarshBadalMode } from "@/lib/api";
import { SURAHS } from "@/lib/quran-meta";
import { formatPortion } from "@/lib/portion";
import { navigate } from "@/lib/router";
import { cn } from "@/lib/utils";
import { useLocale } from "@/lib/useLocale";

type TabId = "plans" | "exam" | "groups" | "juzs";

const STATUS_BADGE: Record<KhatmaPlanProgress["status"], { ar: string; en: string; cls: string }> = {
  completed: { ar: "مكتملة", en: "Completed", cls: "border-success/40 text-success" },
  ahead: { ar: "متقدم على الخطة", en: "Ahead", cls: "border-success/40 text-success" },
  on_track: { ar: "على المسار", en: "On track", cls: "border-highlight/40 text-highlight" },
  behind: { ar: "متأخر عن الجدول", en: "Behind", cls: "border-destructive/40 text-destructive" },
};

const RIWAYAH_LABEL: Record<QiraatRiwayah, { ar: string; en: string }> = {
  hafs: { ar: "حفص عن عاصم", en: "Hafs 'an 'Asim" },
  warsh: { ar: "ورش عن نافع", en: "Warsh 'an Nafi'" },
  both: { ar: "الجمع بين ورش وحفص", en: "Warsh + Hafs" },
};

const BADAL_LABEL: Record<WarshBadalMode, { ar: string; en: string }> = {
  qasr: { ar: "قصر البدل (٢)", en: "Badal Qasr (2)" },
  tawassut: { ar: "توسط البدل (٤)", en: "Badal Tawassut (4)" },
  tul: { ar: "طول البدل (٦)", en: "Badal Tul (6)" },
  all: { ar: "الأوجه الثلاثة", en: "All 3 Badal lengths" },
};

export function QuranPage({ initialTab = "plans" }: { initialTab?: string }) {
  const { locale, t } = useLocale();
  const isAr = locale === "ar";
  const [tab, setTab] = useState<TabId>(["plans", "exam", "groups", "juzs"].includes(initialTab) ? (initialTab as TabId) : "plans");
  const [overview, setOverview] = useState<QuranOverview | null>(null);
  const [decks, setDecks] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  // Active exam runner state
  const [examJuz, setExamJuz] = useState<number>(30);
  const [examPlanId, setExamPlanId] = useState<string | undefined>(undefined);
  const [examSession, setExamSession] = useState<JuzExamSession | null>(null);
  const [examReport, setExamReport] = useState<JuzExamRecord | null>(null);

  const reload = async () => {
    try {
      const [ov, d] = await Promise.all([api.quranOverview(), api.decks()]);
      setOverview(ov);
      setDecks(d.filter((x) => !x.archived).map((x) => x.name));
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  useEffect(() => {
    void reload();
  }, []);

  const launchExamFor = async (juz: number, planId?: string) => {
    try {
      setExamJuz(juz);
      setExamPlanId(planId);
      setExamReport(null);
      const sess = await api.startJuzExam({ juz, perSection: 4, includeFallback: true });
      if (!sess.totalQuestions) {
        toast.error(isAr ? "لا توجد بطاقات متاحة بعد لاختبار هذا الجزء" : "No study cards available for this Juz exam yet");
        return;
      }
      setExamSession(sess);
      setTab("exam");
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const quickCreate = async (presetId: CreateKhatmaInput["presetId"]) => {
    try {
      await api.createKhatmaPlan({ presetId, riwayah: "hafs", warshBadal: "qasr", linkedDecks: decks.filter((d) => d.includes("القرآن") || d.includes("التجويد")), syncDeckDeadlines: presetId === "exam_10_juz_month" });
      toast.success(isAr ? "تمت إضافة خطة الختمة بنجاح" : "Khatma plan created");
      await reload();
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const tabs: { id: TabId; label: string; icon: typeof BookOpen }[] = [
    { id: "plans", label: isAr ? "برنامج الختمة والأهداف" : "Khatma Planner", icon: Calendar },
    { id: "exam", label: isAr ? "امتحان إتمام الجزء" : "Juz 3-Track Exam", icon: Award },
    { id: "groups", label: isAr ? "مجموعات السور" : "Surah Groups", icon: Layers },
    { id: "juzs", label: isAr ? "خريطة الأجزاء (٣٠)" : "30 Juz Map", icon: Compass },
  ];

  return (
    <Page wide>
      <PageHeader
        title={t("Quran Mastery")}
        description={isAr ? "برنامج الختمة والمراجعة الشخصية، امتحانات الأجزاء الثلاثية، التحريرات ومجموعات السور." : "Personal Khatma & revision goals, 3-track Juz exams, Surah groups, and Qira'at support."}
        actions={
          <Button size="sm" className="gap-1.5" onClick={() => setCreating(true)}>
            <Plus className="size-4" /> {isAr ? "خطة ختمة مخصصة" : "Custom plan"}
          </Button>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2 border-b pb-3">
        {tabs.map((item) => (
          <Button
            key={item.id}
            size="sm"
            variant={tab === item.id ? "default" : "outline"}
            className="gap-1.5"
            onClick={() => setTab(item.id)}
          >
            <item.icon className="size-4" /> {item.label}
          </Button>
        ))}
      </div>

      {!overview ? (
        <div className="flex items-center gap-2 py-10 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> {t("Loading…")}
        </div>
      ) : tab === "plans" ? (
        <PlansTab
          overview={overview}
          isAr={isAr}
          onQuickCreate={quickCreate}
          onLog={async (id, rub) => {
            await api.logKhatmaProgress(id, { rub });
            toast.success(isAr ? "تم تسجيل الورد اليومي" : "Daily progress logged");
            await reload();
          }}
          onRebalance={async (id) => {
            await api.rebalanceKhatmaPlan(id);
            toast.success(isAr ? "تمت إعادة توزيع الورد اليومي" : "Plan rebalanced");
            await reload();
          }}
          onDelete={async (id) => {
            await api.deleteKhatmaPlan(id);
            toast.success(isAr ? "تم حذف الخطة" : "Plan deleted");
            await reload();
          }}
          onExam={(juz, planId) => void launchExamFor(juz, planId)}
          onCustom={() => setCreating(true)}
        />
      ) : tab === "exam" ? (
        <ExamTab
          overview={overview}
          isAr={isAr}
          juz={examJuz}
          setJuz={setExamJuz}
          session={examSession}
          report={examReport}
          onStart={() => void launchExamFor(examJuz)}
          onReset={() => { setExamSession(null); setExamReport(null); }}
          onComplete={async (answers) => {
            const rec = await api.completeJuzExam({ juz: examSession!.juz, planId: examPlanId, answers });
            setExamReport(rec);
            setExamSession(null);
            await reload();
          }}
        />
      ) : tab === "groups" ? (
        <GroupsTab overview={overview} isAr={isAr} />
      ) : (
        <JuzMapTab overview={overview} isAr={isAr} onExam={(j) => void launchExamFor(j)} />
      )}

      {creating && overview && (
        <CreatePlanDialog
          isAr={isAr}
          decks={decks}
          presets={overview.presets}
          onClose={() => setCreating(false)}
          onCreated={async () => {
            setCreating(false);
            await reload();
          }}
        />
      )}
    </Page>
  );
}

function PlansTab({
  overview,
  isAr,
  onQuickCreate,
  onLog,
  onRebalance,
  onDelete,
  onExam,
  onCustom,
}: {
  overview: QuranOverview;
  isAr: boolean;
  onQuickCreate(id: Exclude<KhatmaPresetId, "custom">): Promise<void>;
  onLog(id: string, rub: number): Promise<void>;
  onRebalance(id: string): Promise<void>;
  onDelete(id: string): Promise<void>;
  onExam(juz: number, planId: string): void;
  onCustom(): void;
}) {
  return (
    <div className="flex flex-col gap-8">
      <Section title={isAr ? "اختر هدفك للختمة أو المراجعة" : "Choose a Khatma or Revision Goal"}>
        <div className="grid gap-3 sm:grid-cols-2">
          {overview.presets.map((p) => (
            <div key={p.id} className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{isAr ? p.titleAr : p.titleEn}</h3>
                  <Badge variant="outline">{isAr ? `${p.durationDays} يوماً` : `${p.durationDays}d`}</Badge>
                </div>
                <p className="mt-1.5 text-sm text-muted-foreground">{p.subtitleAr}</p>
              </div>
              <div className="flex items-center justify-between pt-1 text-xs text-muted-foreground">
                <span>{p.fromJuz === p.toJuz ? (isAr ? `الجزء ${p.fromJuz}` : `Juz ${p.fromJuz}`) : (isAr ? `الأجزاء ${p.fromJuz}–${p.toJuz}` : `Juz ${p.fromJuz}–${p.toJuz}`)}</span>
                <Button size="sm" variant="secondary" onClick={() => void onQuickCreate(p.id)}>
                  <Plus className="size-3.5" /> {isAr ? "ابدأ هذه الخطة" : "Start plan"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title={isAr ? "خططك النشطة" : "Active Plans"}>
        {!overview.plans.length ? (
          <EmptyState
            title={isAr ? "لا توجد خطة ختمة نشطة بعد" : "No active Khatma plans yet"}
            action={<Button size="sm" onClick={onCustom}>{isAr ? "إنشاء خطة مخصصة" : "Create custom plan"}</Button>}
          >
            {isAr ? "اختر أحد الأهداف الجاهزة أعلاه أو أنشئ خطة مخصصة حسب عدد الأجزاء والرواية والمدة." : "Pick a goal preset above or create a custom Khatma/revision plan."}
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-4">
            {overview.plans.map((p) => {
              const st = STATUS_BADGE[p.status];
              return (
                <div key={p.id} className="rounded-xl border bg-card p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold">{p.title}</h3>
                        <Badge variant="outline" className={st.cls}>{isAr ? st.ar : st.en}</Badge>
                        <Badge variant="outline">{isAr ? RIWAYAH_LABEL[p.riwayah].ar : RIWAYAH_LABEL[p.riwayah].en}</Badge>
                        {p.riwayah !== "hafs" && (
                          <Badge variant="outline">{isAr ? BADAL_LABEL[p.warshBadal].ar : BADAL_LABEL[p.warshBadal].en}</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {isAr
                          ? `النطاق: الأجزاء ${p.fromJuz}–${p.toJuz} (${p.totalPages} صفحة) · الموعد المستهدف: ${p.targetDate} · تبقى ${p.daysRemaining} يوماً`
                          : `Juz ${p.fromJuz}–${p.toJuz} (${p.totalPages} pages) · Target ${p.targetDate} · ${p.daysRemaining}d left`}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {p.status === "behind" && (
                        <Button size="sm" variant="outline" className="gap-1" onClick={() => void onRebalance(p.id)}>
                          <RefreshCw className="size-3.5" /> {isAr ? "إعادة توزيع" : "Rebalance"}
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => void onDelete(p.id)} aria-label="Delete plan">
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-xs text-muted-foreground tabular-nums">
                      <span>{isAr ? `${p.completedRub} / ${p.totalRub} ربعاً` : `${p.completedRub} / ${p.totalRub} quarters`}</span>
                      <span>{p.percent}% · {isAr ? `الورد اليومي: ${formatPortion((p.dailyRubTarget / p.totalRub) * p.totalPages, true, true)}` : `${formatPortion((p.dailyRubTarget / p.totalRub) * p.totalPages, false)} a day`}</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-highlight transition-all" style={{ width: `${Math.min(100, p.percent)}%` }} />
                    </div>
                  </div>

                  {p.todayAssignment && (
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/40 px-3.5 py-2.5">
                      <div className="text-sm">
                        <span className="font-medium text-highlight">{isAr ? "ورد اليوم المقترح: " : "Today's target: "}</span>
                        <span>{p.todayAssignment.labelAr}</span>
                        <span className="text-xs text-muted-foreground"> ({isAr ? `نحو ${formatPortion(p.todayAssignment.pagesApprox, true)}` : `about ${formatPortion(p.todayAssignment.pagesApprox, false)}`})</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button size="sm" variant="default" className="gap-1.5" onClick={() => void onLog(p.id, Math.max(1, Math.round(p.dailyRubTarget)))}>
                          <CheckCircle2 className="size-3.5" /> {isAr ? "إنجاز ورد اليوم" : "Complete today's wird"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => void onLog(p.id, 1)}>
                          +1 {isAr ? "ربع" : "rub'"}
                        </Button>
                      </div>
                    </div>
                  )}

                  {p.pendingExamJuzs.length > 0 && (
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-highlight/35 bg-highlight/10 px-3.5 py-2 text-sm">
                      <span>{isAr ? `أتممت الجزء ${p.pendingExamJuzs[0]}! اختبر نفسك في الحفظ والتجويد والتدبر:` : `Completed Juz ${p.pendingExamJuzs[0]}! Take the 3-track Juz exam:`}</span>
                      <Button size="sm" className="gap-1.5" onClick={() => onExam(p.pendingExamJuzs[0], p.id)}>
                        <Award className="size-3.5" /> {isAr ? `امتحان الجزء ${p.pendingExamJuzs[0]}` : `Exam Juz ${p.pendingExamJuzs[0]}`}
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Section>
    </div>
  );
}

function ExamTab({
  overview,
  isAr,
  juz,
  setJuz,
  session,
  report,
  onStart,
  onReset,
  onComplete,
}: {
  overview: QuranOverview;
  isAr: boolean;
  juz: number;
  setJuz(n: number): void;
  session: JuzExamSession | null;
  report: JuzExamRecord | null;
  onStart(): void;
  onReset(): void;
  onComplete(answers: { track: QuranTrack; cardId?: number; score: number }[]): Promise<void>;
}) {
  const flatQuestions = useMemo(() => (session ? session.sections.flatMap((s) => s.questions) : []), [session]);
  const [idx, setIdx] = useState(0);
  const [graded, setGraded] = useState<CardResult | null>(null);
  const [answers, setAnswers] = useState<{ track: QuranTrack; cardId?: number; score: number }[]>([]);
  const [ready, setReady] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const frameRef = useRef<CardFrameHandle>(null);

  useEffect(() => {
    setIdx(0);
    setGraded(null);
    setAnswers([]);
    setReady(false);
  }, [session?.examId]);

  if (report) {
    return (
      <div className="flex flex-col gap-6">
        <div className="rounded-xl border bg-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold">{isAr ? `نتيجة امتحان ${report.juzNameAr}` : `Exam Result: Juz ${report.juz}`}</h2>
              <p className="mt-1 text-sm text-muted-foreground">{report.verdictAr}</p>
            </div>
            <div className={cn("text-3xl font-bold tabular-nums", report.passed ? "text-success" : "text-destructive")}>
              {report.overallPercent}%
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-3">
            {report.sections.map((s) => (
              <div key={s.track} className="rounded-lg border bg-muted/35 p-4">
                <div className="text-xs text-muted-foreground">{s.titleAr}</div>
                <div className="mt-1 flex items-baseline justify-between">
                  <span className="text-2xl font-bold tabular-nums">{s.percent}%</span>
                  <Badge variant="outline" className={s.passed ? "border-success/40 text-success" : "border-destructive/40 text-destructive"}>
                    {s.passed ? (isAr ? "ناجح" : "Passed") : (isAr ? "يحتاج تثبيت" : "Review")}
                  </Badge>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{s.answered} {isAr ? "بطاقات" : "cards"}</div>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button onClick={onStart} className="gap-1.5"><RefreshCw className="size-4" /> {isAr ? "إعادة الامتحان" : "Retake exam"}</Button>
            <Button variant="outline" onClick={onReset}>{isAr ? "اختيار جزء آخر" : "Choose another Juz"}</Button>
          </div>
        </div>
      </div>
    );
  }

  if (session && flatQuestions[idx]) {
    const q: JuzExamQuestion = flatQuestions[idx];
    const currentCard = q.card;
    const isLast = idx === flatQuestions.length - 1;

    const handleCardSubmit = async (answer: unknown) => {
      if (submitting || graded) return;
      setSubmitting(true);
      try {
        const res = await api.submit(currentCard, answer, true);
        const cardResult: CardResult = { grade: res.grade, key: res.key, answer };
        frameRef.current?.showResult(cardResult);
        setGraded(cardResult);
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        setSubmitting(false);
      }
    };

    const recordAndAdvance = async (scoreOverride?: number) => {
      const score = scoreOverride ?? (graded?.grade?.score ?? 0);
      const nextList = [...answers, { track: q.track, cardId: currentCard.cardId, score }];
      setAnswers(nextList);
      setGraded(null);
      setReady(false);
      if (isLast) await onComplete(nextList);
      else setIdx((i) => i + 1);
    };

    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card px-4 py-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>{session.juzNameAr}</Badge>
            <Badge variant="outline" className="border-highlight/40 text-highlight">{q.trackLabelAr}</Badge>
            {!q.exactJuzMatch && <Badge variant="outline">{isAr ? "بطاقة مساندة من نفس المسار" : "Cross-Juz track card"}</Badge>}
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground tabular-nums">
            <span>{idx + 1} / {flatQuestions.length}</span>
            <Button size="sm" variant="ghost" onClick={onReset}>{isAr ? "إنهاء" : "Exit"}</Button>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-4 sm:p-6">
          <CardFrame
            ref={frameRef}
            src={`/frame/${encodeURIComponent(currentCard.type)}?v=${encodeURIComponent(currentCard.typeVersion)}`}
            frameKey={`exam:${session.examId}:${idx}:${currentCard.cardId}:${currentCard.seed}`}
            view={currentCard.view}
            onSubmit={handleCardSubmit}
            onReady={setReady}
            onError={(m) => toast.error(m)}
          />

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
            {!graded ? (
              <Button disabled={submitting || (!ready && currentCard.grader !== "self")} onClick={() => frameRef.current?.collect()}>
                {submitting ? <Loader2 className="size-4 animate-spin" /> : currentCard.grader === "self" ? (isAr ? "إظهار الإجابة" : "Show answer") : (isAr ? "اعتماد الإجابة" : "Check answer")}
              </Button>
            ) : currentCard.grader === "self" ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-muted-foreground">{isAr ? "قيّم استحضارك:" : "Rate recall:"}</span>
                <Button size="sm" variant="destructive" onClick={() => void recordAndAdvance(0)}>{isAr ? "لم أتقنها (٠٪)" : "Missed"}</Button>
                <Button size="sm" variant="outline" onClick={() => void recordAndAdvance(0.65)}>{isAr ? "بتردد (٦٥٪)" : "Partial"}</Button>
                <Button size="sm" onClick={() => void recordAndAdvance(1)}>{isAr ? "متقنة (١٠٠٪)" : "Correct"}</Button>
              </div>
            ) : (
              <div className="flex w-full items-center justify-between gap-3">
                <span className={cn("text-sm font-semibold", graded.grade.verdict === "correct" ? "text-success" : graded.grade.verdict === "partial" ? "text-highlight" : "text-destructive")}>
                  {graded.grade.verdict === "correct"
                    ? (isAr ? "إجابة صحيحة" : "Correct")
                    : graded.grade.verdict === "partial"
                      ? (isAr ? `إجابة جزئية (${Math.round((graded.grade.score ?? 0) * 100)}٪)` : `Partial (${Math.round((graded.grade.score ?? 0) * 100)}%)`)
                      : (isAr ? "تحتاج مراجعة" : "Needs review")}
                </span>
                <Button onClick={() => void recordAndAdvance()}>{isLast ? (isAr ? "عرض نتيجة الامتحان" : "Finish exam") : (isAr ? "السؤال التالي" : "Next question")}</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-xl border bg-card p-5">
        <h3 className="text-base font-semibold">{isAr ? "امتحان إتمام الجزء الشامل بالبطاقات" : "3-Pillar Juz Completion Card Exam"}</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          {isAr
            ? "يختبر الطالب عند إتمام أي جزء من القرآن في ثلاثة محاور متكاملة: الحفظ والربط، أحكام التجويد والقراءات، والتدبر والتفسير وأسباب النزول."
            : "Assesses every completed Juz across three tracks: Memorization & Context, Tajweed & Qira'at, and Tadabbur & Tafsir."}
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div className="w-64">
            <Label className="mb-1.5 block text-xs">{isAr ? "اختر الجزء" : "Select Juz"}</Label>
            <Select value={String(juz)} onValueChange={(v) => setJuz(Number(v))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {overview.juzs.map((j) => (
                  <SelectItem key={j.number} value={String(j.number)}>{j.nameAr}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button className="gap-1.5" onClick={onStart}>
            <Play className="size-4" /> {isAr ? "بدء امتحان الجزء الآن" : "Start Juz exam"}
          </Button>
        </div>
      </div>

      {overview.exams.length > 0 && (
        <Section title={isAr ? "سجل الامتحانات السابقة" : "Recent Exam Results"}>
          <div className="flex flex-col gap-2">
            {overview.exams.slice(0, 10).map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card px-4 py-3 text-sm">
                <div>
                  <span className="font-semibold">{r.juzNameAr}</span>
                  <span className="mx-2 text-muted-foreground">·</span>
                  <span className="text-xs text-muted-foreground">{r.verdictAr}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {r.sections.map((s) => (
                    <Badge key={s.track} variant="outline">{s.titleAr.replace("امتحان ", "")}: {s.percent}%</Badge>
                  ))}
                  <Badge className={r.passed ? "bg-success text-white" : "bg-destructive text-white"}>{r.overallPercent}%</Badge>
                </div>
              </div>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}

function GroupsTab({ overview, isAr }: { overview: QuranOverview; isAr: boolean }) {
  const [selectedId, setSelectedId] = useState(overview.surahGroups[0]?.id ?? "hawamim");
  const active = overview.surahGroups.find((g) => g.id === selectedId) ?? overview.surahGroups[0];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {overview.surahGroups.map((g) => (
          <button
            key={g.id}
            onClick={() => setSelectedId(g.id)}
            className={cn(
              "rounded-xl border bg-card p-4 text-right rtl:text-right ltr:text-left transition-colors hover:border-highlight",
              g.id === active?.id && "border-highlight bg-highlight/5",
            )}
          >
            <div className="font-semibold">{isAr ? g.nameAr : g.nameEn}</div>
            <div className="mt-1 text-xs text-muted-foreground">{g.subtitleAr}</div>
          </button>
        ))}
      </div>

      {active && (
        <div className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-bold">{isAr ? active.nameAr : active.nameEn}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{active.descriptionAr}</p>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => navigate(`/browse?q=${encodeURIComponent(`tag:${active.highlightTagAr}`)}`)}>
                <BookMarked className="size-3.5" /> {isAr ? "تصفح بطاقات المجموعة" : "Browse cards"}
              </Button>
              <Button size="sm" className="gap-1.5" onClick={() => navigate(`/study?q=${encodeURIComponent(`tag:${active.highlightTagAr}`)}`)}>
                <Sparkles className="size-3.5" /> {isAr ? "ادرس المجموعة" : "Study group"}
              </Button>
            </div>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {active.surahs.map((num, i) => {
              const s = SURAHS[num - 1];
              return (
                <div key={num} className="rounded-lg border bg-muted/35 p-3 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">{i + 1}. سورة {s.nameAr}</span>
                    {s.openingLetters && <Badge variant="outline">{s.openingLetters}</Badge>}
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    {s.ayahCount} {isAr ? "آية" : "ayahs"} · {isAr ? `ص ${s.pageStart}–${s.pageEnd}` : `p.${s.pageStart}-${s.pageEnd}`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function JuzMapTab({ overview, isAr, onExam }: { overview: QuranOverview; isAr: boolean; onExam(juz: number): void }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {overview.juzs.map((j) => {
        const startS = SURAHS[j.startSurah - 1]?.nameAr ?? "";
        const endS = SURAHS[j.endSurah - 1]?.nameAr ?? "";
        return (
          <div key={j.number} className="flex flex-col justify-between gap-3 rounded-xl border bg-card p-4">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{j.nameAr}</h3>
                <Badge variant="outline">{isAr ? `${j.pagesCount} ص` : `${j.pagesCount}p`}</Badge>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {isAr ? `من ${startS} (${j.startAyah}) إلى ${endS} (${j.endAyah}) · صفحات ${j.startPage}–${j.endPage}` : `${startS} ${j.startAyah} – ${endS} ${j.endAyah} · pp.${j.startPage}-${j.endPage}`}
              </p>
            </div>
            <div className="flex justify-end">
              <Button size="sm" variant="outline" className="gap-1.5" onClick={() => onExam(j.number)}>
                <Award className="size-3.5" /> {isAr ? "امتحان الجزء" : "Juz Exam"}
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function CreatePlanDialog({ isAr, decks, onClose, onCreated }: { isAr: boolean; decks: string[]; presets: QuranOverview["presets"]; onClose(): void; onCreated(): Promise<void> }) {
  const [title, setTitle] = useState("");
  const [goalKind, setGoalKind] = useState<KhatmaGoalKind>("review");
  const [fromJuz, setFromJuz] = useState(26);
  const [toJuz, setToJuz] = useState(30);
  const [durationDays, setDurationDays] = useState(30);
  const [riwayah, setRiwayah] = useState<QiraatRiwayah>("warsh");
  const [warshBadal, setWarshBadal] = useState<WarshBadalMode>("qasr");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await api.createKhatmaPlan({
        presetId: "custom",
        title: title.trim() || undefined,
        goalKind,
        fromJuz,
        toJuz: Math.max(fromJuz, toJuz),
        durationDays,
        riwayah,
        warshBadal,
        linkedDecks: decks.filter((d) => d.includes("القرآن") || d.includes("التجويد")),
        syncDeckDeadlines: goalKind === "exam_prep",
      });
      toast.success(isAr ? "تم إنشاء خطة الختمة" : "Plan created");
      await onCreated();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isAr ? "خطة ختمة ومراجعة مخصصة" : "Custom Khatma / Revision Plan"}</DialogTitle>
          <DialogDescription>{isAr ? "حدد الأجزاء والمدة والرواية وضابط البدل." : "Choose Juz range, duration, Riwayah, and Badal rule."}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 py-2">
          <div>
            <Label className="mb-1 block text-xs">{isAr ? "عنوان الخطة (اختياري)" : "Plan title (optional)"}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={isAr ? "مثلاً: تثبيت سورة البقرة وآل عمران برواية ورش" : "e.g. Juz 26-30 Warsh Revision"} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1 block text-xs">{isAr ? "نوع الهدف" : "Goal"}</Label>
              <Select value={goalKind} onValueChange={(v) => setGoalKind(v as KhatmaGoalKind)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="consolidate">{isAr ? "تثبيت حفظ" : "Consolidation"}</SelectItem>
                  <SelectItem value="review">{isAr ? "مراجعة" : "Revision"}</SelectItem>
                  <SelectItem value="exam_prep">{isAr ? "استعداد لاختبار بموعد" : "Exam prep"}</SelectItem>
                  <SelectItem value="qiraat">{isAr ? "تحريرات وقراءات" : "Qira'at practice"}</SelectItem>
                  <SelectItem value="memorize">{isAr ? "حفظ جديد" : "Memorization"}</SelectItem>
                  <SelectItem value="recite">{isAr ? "ختمة تلاوة" : "Recitation"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="mb-1 block text-xs">{isAr ? "المدة بالأيام" : "Duration (days)"}</Label>
              <Input type="number" min={1} max={1825} value={durationDays} onChange={(e) => setDurationDays(Number(e.target.value) || 30)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1 block text-xs">{isAr ? "من الجزء" : "From Juz"}</Label>
              <Input type="number" min={1} max={30} value={fromJuz} onChange={(e) => setFromJuz(Number(e.target.value) || 1)} />
            </div>
            <div>
              <Label className="mb-1 block text-xs">{isAr ? "إلى الجزء" : "To Juz"}</Label>
              <Input type="number" min={fromJuz} max={30} value={toJuz} onChange={(e) => setToJuz(Number(e.target.value) || 30)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="mb-1 block text-xs">{isAr ? "الرواية" : "Riwayah"}</Label>
              <Select value={riwayah} onValueChange={(v) => setRiwayah(v as QiraatRiwayah)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="hafs">{isAr ? "حفص عن عاصم" : "Hafs 'an 'Asim"}</SelectItem>
                  <SelectItem value="warsh">{isAr ? "ورش عن نافع" : "Warsh 'an Nafi'"}</SelectItem>
                  <SelectItem value="both">{isAr ? "الجمع بين ورش وحفص" : "Warsh + Hafs"}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {riwayah !== "hafs" && (
              <div>
                <Label className="mb-1 block text-xs">{isAr ? "ضابط البدل في ورش" : "Warsh Badal length"}</Label>
                <Select value={warshBadal} onValueChange={(v) => setWarshBadal(v as WarshBadalMode)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="qasr">{isAr ? "قصر البدل (٢)" : "Qasr (2)"}</SelectItem>
                    <SelectItem value="tawassut">{isAr ? "توسط البدل (٤)" : "Tawassut (4)"}</SelectItem>
                    <SelectItem value="tul">{isAr ? "طول البدل (٦)" : "Tul (6)"}</SelectItem>
                    <SelectItem value="all">{isAr ? "جميع الأوجه الثلاثة" : "All 3 lengths"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>{isAr ? "إلغاء" : "Cancel"}</Button>
          <Button disabled={busy} onClick={() => void save()}>{isAr ? "حفظ الخطة" : "Create plan"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
