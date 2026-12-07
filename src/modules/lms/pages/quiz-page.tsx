import {
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Flag,
  XCircle,
} from "lucide-react";
import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/common/dropdown-menu";
import { Input } from "@/components/ui/common/input";
import { Textarea } from "@/components/ui/common/textarea";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/common/alert-dialog";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import { LMS_RESOURCES } from "../model/permissions";
import {
  readStoredAssessmentAttempts,
  saveStoredAssessmentAttempt,
  type StoredAssessmentExitEvent,
} from "../model/assessment-attempts";

type QuizQuestion = {
  id: number;
  prompt: string;
  points: number;
  type:
    | "single"
    | "multiple"
    | "boolean"
    | "matching"
    | "short"
    | "number"
    | "essay";
  options?: string[];
  correctOptions?: number[];
  acceptedAnswers?: string[];
  correctNumber?: number;
  tolerance?: number;
  pairs?: { left: string; right: string }[];
};

type QuizProgress = {
  attemptId: string;
  current: number;
  answers: number[][];
  textAnswers: string[];
  matchingAnswers: string[][];
  flagged: boolean[];
  secondsLeft: number;
};
type StudentAttempt = {
  id: string;
  status: "started" | "completed";
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
  score?: number;
  mode?: "scheduled" | "live";
  sessionId?: string;
  sessionCode?: string;
};
const attemptRowsKey = (id: string) => `ems-assessment-student-attempts-${id}`;
const activeAttemptKey = (id: string) => `ems-assessment-active-attempt-${id}`;
const quizProgressKey = (id: string) => `ems-assessment-quiz-progress-${id}`;
function readQuizProgress(id: string): QuizProgress | null {
  try {
    const progress = JSON.parse(window.localStorage.getItem(quizProgressKey(id)) ?? "null") as QuizProgress | null;
    const activeId = window.localStorage.getItem(activeAttemptKey(id));
    return progress && progress.attemptId === activeId ? progress : null;
  } catch { return null; }
}

const QUESTIONS: QuizQuestion[] = [
  {
    id: 1,
    prompt: "Який механізм дії має амоксицилін?",
    points: 1,
    type: "single",
    correctOptions: [0],
    options: [
      "Інгібування синтезу бактеріальної клітинної стінки",
      "Інгібування синтезу ДНК",
      "Порушення функції рибосом",
      "Інгібування фолатових ферментів",
    ],
  },
  {
    id: 2,
    prompt: "Які з наведених препаратів належать до НПЗП?",
    points: 2,
    type: "multiple",
    correctOptions: [0, 2],
    options: ["Ібупрофен", "Парацетамол", "Диклофенак", "Амоксицилін"],
  },
  {
    id: 3,
    prompt: "Твердження: більшість лікарських засобів виводиться нирками.",
    points: 1,
    type: "boolean",
    options: ["Правильно", "Неправильно"],
    correctOptions: [0],
  },
  {
    id: 4,
    prompt: "Установіть відповідність між процесом і його описом.",
    points: 2,
    type: "matching",
    pairs: [
      { left: "Абсорбція", right: "Надходження речовини в кров" },
      { left: "Елімінація", right: "Виведення речовини з організму" },
      { left: "Метаболізм", right: "Хімічне перетворення речовини" },
    ],
  },
  {
    id: 5,
    prompt: "Який орган є основним для виведення більшості лікарських засобів?",
    points: 1,
    type: "short",
    acceptedAnswers: ["нирки", "нирка"],
  },
  {
    id: 6,
    prompt:
      "Пацієнт приймає препарат кожні 8 годин. Скільки прийомів буде за добу?",
    points: 1,
    type: "number",
    correctNumber: 3,
    tolerance: 0,
  },
  {
    id: 7,
    prompt:
      "Поясніть, чому важливо враховувати функцію нирок під час призначення лікарських засобів.",
    points: 3,
    type: "essay",
  },
];

function getQuestionAnswerMark(
  item: QuizQuestion,
  index: number,
  answers: number[][],
  textAnswers: string[],
  matchingAnswers: string[][],
): "correct" | "incorrect" | "open" | "pending" {
  const selected = answers[index] ?? [];
  const text = (textAnswers[index] ?? "").trim();
  const matching = matchingAnswers[index] ?? [];
  const answered = item.type === "matching"
    ? Boolean(matching.length && matching.every(Boolean))
    : selected.length > 0 || Boolean(text);
  if (!answered) return "pending";
  if (item.type === "essay") return "open";
  const correct = item.type === "single" || item.type === "boolean"
    ? selected[0] === item.correctOptions?.[0]
    : item.type === "multiple"
      ? selected.length === item.correctOptions?.length && item.correctOptions.every((option) => selected.includes(option))
      : item.type === "short"
        ? (item.acceptedAnswers ?? []).some((answer) => answer.toLocaleLowerCase("uk") === text.toLocaleLowerCase("uk"))
        : item.type === "number"
          ? text !== "" && Math.abs(Number(text) - (item.correctNumber ?? 0)) <= (item.tolerance ?? 0)
          : Boolean(item.pairs?.every((pair, pairIndex) => matching[pairIndex] === pair.right));
  return correct ? "correct" : "incorrect";
}

function getQuestionResponse(
  item: QuizQuestion,
  index: number,
  answers: number[][],
  textAnswers: string[],
  matchingAnswers: string[][],
) {
  if (item.type === "matching") {
    return (item.pairs ?? []).map((pair, pairIndex) => `${pair.left}: ${matchingAnswers[index]?.[pairIndex] || "Без відповіді"}`).join(" · ");
  }
  if (item.type === "short" || item.type === "number" || item.type === "essay") {
    return textAnswers[index]?.trim() || "Без відповіді";
  }
  return (answers[index] ?? []).map((optionIndex) => item.options?.[optionIndex]).filter(Boolean).join(", ") || "Без відповіді";
}

/**
 * Екран тестування — `R.quiz` референсу:
 * таймер, картка питання з варіантами, панель навігації.
 */
export function QuizPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { assessmentId } = useParams<{ assessmentId: string }>();
  const [searchParams] = useSearchParams();
  const liveSessionCode = searchParams.get("session") ?? undefined;
  const numericId = Number(assessmentId);

  const assessments = useAsyncData(
    () => runtime.repository.listAssessments(1),
    [runtime, numericId],
  );

  const savedProgress = React.useMemo(() => readQuizProgress(assessmentId ?? "3001"), [assessmentId]);
  const [current, setCurrent] = React.useState(() => savedProgress?.current ?? 0);
  const [answers, setAnswers] = React.useState<number[][]>(() => savedProgress?.answers ?? QUESTIONS.map(() => []));
  const [textAnswers, setTextAnswers] = React.useState<string[]>(() => savedProgress?.textAnswers ?? QUESTIONS.map(() => ""));
  const [matchingAnswers, setMatchingAnswers] = React.useState<string[][]>(() => savedProgress?.matchingAnswers ?? QUESTIONS.map((item) => item.pairs?.map(() => "") ?? []));
  const [flagged, setFlagged] = React.useState<boolean[]>(() => savedProgress?.flagged ?? QUESTIONS.map(() => false));
  const [secondsLeft, setSecondsLeft] = React.useState(() => savedProgress?.secondsLeft ?? 20 * 60);
  const [finishOpen, setFinishOpen] = React.useState(false);
  const [finished, setFinished] = React.useState(false);
  const currentQuestionRef = React.useRef(current + 1);
  currentQuestionRef.current = current + 1;
  const activeExitRef = React.useRef<{ exitedAt: string; question: number; startedAtMs: number } | null>(null);
  const exitEventsRef = React.useRef<StoredAssessmentExitEvent[]>([]);
  const exitEventsInitializedRef = React.useRef(false);
  if (!exitEventsInitializedRef.current) {
    const id = assessmentId ?? "3001";
    const attemptId = window.localStorage.getItem(activeAttemptKey(id));
    exitEventsRef.current = readStoredAssessmentAttempts(id).find((attempt) => attempt.id === attemptId)?.exitEvents ?? [];
    exitEventsInitializedRef.current = true;
  }

  const persistExitEvents = React.useCallback(() => {
    const id = assessmentId ?? "3001";
    const attemptId = window.localStorage.getItem(activeAttemptKey(id));
    const existing = readStoredAssessmentAttempts(id).find((attempt) => attempt.id === attemptId);
    if (!existing) return;
    saveStoredAssessmentAttempt(id, {
      ...existing,
      outsideCount: exitEventsRef.current.length,
      outsideSeconds: exitEventsRef.current.reduce((total, event) => total + event.seconds, 0),
      exitEvents: exitEventsRef.current,
    });
  }, [assessmentId]);

  const finishExit = React.useCallback(() => {
    const exit = activeExitRef.current;
    if (!exit) return;
    const returnedAt = new Date().toISOString();
    exitEventsRef.current = [...exitEventsRef.current, {
      exitedAt: exit.exitedAt,
      returnedAt,
      question: exit.question,
      seconds: Math.max(0, Math.round((Date.now() - exit.startedAtMs) / 1000)),
    }];
    activeExitRef.current = null;
    persistExitEvents();
  }, [persistExitEvents]);

  const startExit = React.useCallback(() => {
    if (activeExitRef.current) return;
    activeExitRef.current = {
      exitedAt: new Date().toISOString(),
      question: currentQuestionRef.current,
      startedAtMs: Date.now(),
    };
  }, []);

  React.useEffect(() => {
    const onVisibilityChange = () => document.visibilityState === "hidden" ? startExit() : finishExit();
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", startExit);
    window.addEventListener("focus", finishExit);
    window.addEventListener("pagehide", finishExit);
    return () => {
      finishExit();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", startExit);
      window.removeEventListener("focus", finishExit);
      window.removeEventListener("pagehide", finishExit);
    };
  }, [finishExit, startExit]);

  React.useEffect(() => {
    const id = assessmentId ?? "3001";
    const attemptId = window.localStorage.getItem(activeAttemptKey(id));
    if (!attemptId || finished) return;
    const progress: QuizProgress = { attemptId, current, answers, textAnswers, matchingAnswers, flagged, secondsLeft };
    window.localStorage.setItem(quizProgressKey(id), JSON.stringify(progress));
    try {
      const attempts = JSON.parse(window.localStorage.getItem(attemptRowsKey(id)) ?? "[]") as StudentAttempt[];
      const activeAttempt = attempts.find((attempt) => attempt.id === attemptId);
      if (activeAttempt?.mode === "live" || liveSessionCode) {
        const rows = QUESTIONS.map((item, index) => ({
          questionId: item.id,
          mark: getQuestionAnswerMark(item, index, answers, textAnswers, matchingAnswers),
          response: getQuestionResponse(item, index, answers, textAnswers, matchingAnswers),
        }));
        const correct = rows.filter((row) => row.mark === "correct").length;
        const incorrect = rows.filter((row) => row.mark === "incorrect").length;
        const maximumRaw = QUESTIONS.reduce((sum, item) => sum + item.points, 0);
        const earnedRaw = QUESTIONS.reduce((sum, item, index) => sum + (rows[index]?.mark === "correct" ? item.points : 0), 0);
        const session = JSON.parse(window.localStorage.getItem(`ems-assessment-live-session-${id}`) ?? "null") as { id?: string; code?: string } | null;
        saveStoredAssessmentAttempt(id, {
          id: attemptId,
          userId: runtime.currentUser.id,
          userName: runtime.currentUser.name,
          groupName: runtime.currentUser.student?.group.name ?? "Без групи",
          mode: "live",
          sessionId: activeAttempt?.sessionId ?? (session?.code === liveSessionCode ? session?.id : undefined),
          sessionCode: activeAttempt?.sessionCode ?? liveSessionCode,
          status: "started",
          startedAt: activeAttempt?.startedAt ?? new Date().toISOString(),
          durationSeconds: Math.max(0, 20 * 60 - secondsLeft),
          currentQuestion: current + 1,
          score: Math.round((earnedRaw / maximumRaw) * (assessments.data?.find((item) => item.id === numericId)?.maxScore ?? 100)),
          correct,
          incorrect,
          outsideCount: exitEventsRef.current.length,
          outsideSeconds: exitEventsRef.current.reduce((total, event) => total + event.seconds, 0),
          exitEvents: exitEventsRef.current,
          answers: rows,
        });
      }
    } catch {
      // Keep answering even if local preview storage is unavailable.
    }
  }, [assessmentId, current, answers, textAnswers, matchingAnswers, flagged, secondsLeft, finished, liveSessionCode, runtime, assessments.data, numericId]);

  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((value) => (value > 0 ? value - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  if (!runtime.can(LMS_RESOURCES.assessment, "read")) {
    return <ForbiddenState />;
  }

  if (assessments.status === "loading") {
    return <LoadingState label="Завантаження тесту…" />;
  }

  if (assessments.status === "error") {
    return (
      <ErrorState
        description={assessments.error?.message}
        onRetry={assessments.reload}
      />
    );
  }

  const assessment = (assessments.data ?? []).find(
    (item) => item.id === numericId,
  );

  if (!assessment) {
    return (
      <EmptyState
        title="Тест не знайдено"
        description="Спробуйте обрати інший тест у курсі."
      />
    );
  }

  const question = QUESTIONS[current];
  const selected = answers[current];
  const text = textAnswers[current];
  const matchingSelected = matchingAnswers[current] ?? [];
  const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const seconds = String(secondsLeft % 60).padStart(2, "0");
  const hasAnswer = (index: number) => {
    const item = QUESTIONS[index];
    if (item?.type === "matching")
      return Boolean(
        matchingAnswers[index]?.length && matchingAnswers[index].every(Boolean),
      );
    return answers[index]!.length > 0 || textAnswers[index]!.trim().length > 0;
  };
  const answeredCount = QUESTIONS.filter((_, index) => hasAnswer(index)).length;
  const resultRows = QUESTIONS.map((item, index) => {
    const answer = answers[index];
    const textAnswer = textAnswers[index]!.trim();
    const isCorrect: boolean | null =
      item.type === "essay"
        ? null
        : item.type === "single" || item.type === "boolean"
          ? answer[0] === item.correctOptions?.[0]
          : item.type === "multiple"
            ? answer.length === item.correctOptions?.length &&
              item.correctOptions.every((option) => answer.includes(option))
            : item.type === "short"
              ? (item.acceptedAnswers ?? []).some(
                  (accepted) =>
                    accepted.toLocaleLowerCase("uk") ===
                    textAnswer.toLocaleLowerCase("uk"),
                )
              : item.type === "number"
                ? textAnswer !== "" &&
                  Math.abs(Number(textAnswer) - (item.correctNumber ?? 0)) <=
                    (item.tolerance ?? 0)
                : Boolean(
                    matchingAnswers[index]?.length &&
                    (item.pairs ?? []).every(
                      (pair, pairIndex) =>
                        matchingAnswers[index]?.[pairIndex] === pair.right,
                    ),
                  );
    const answerLabel =
      item.type === "matching"
        ? (item.pairs ?? [])
            .map(
              (pair, pairIndex) =>
                `${pair.left}: ${matchingAnswers[index]?.[pairIndex] || "Без відповіді"}`,
            )
            .join(" · ")
        : item.type === "short" ||
            item.type === "number" ||
            item.type === "essay"
          ? textAnswer || "Без відповіді"
          : answer.length > 0
            ? answer
                .map((optionIndex) => item.options?.[optionIndex])
                .join(", ")
            : "Без відповіді";

    return { item, answered: hasAnswer(index), isCorrect, answerLabel };
  });
  const earnedRawPoints = resultRows.reduce(
    (total, row) => (row.isCorrect ? total + row.item.points : total),
    0,
  );
  const maximumRawPoints = QUESTIONS.reduce(
    (total, item) => total + item.points,
    0,
  );
  const maximumPoints = assessment.maxScore;
  const earnedPoints = Math.round(
    (earnedRawPoints / maximumRawPoints) * maximumPoints,
  );
  const correctAnswersCount = resultRows.filter(
    (row) => row.isCorrect === true,
  ).length;
  const awaitingReviewCount = resultRows.filter(
    (row) => row.item.type === "essay" && row.answered,
  ).length;
  const resultPercentage = Math.round(
    (earnedRawPoints / maximumRawPoints) * 100,
  );

  const toggleOption = (index: number) => {
    if (question.type === "multiple") {
      setAnswers((current_) =>
        current_.map((answer, questionIndex) =>
          questionIndex === current
            ? answer.includes(index)
              ? answer.filter((item) => item !== index)
              : [...answer, index]
            : answer,
        ),
      );

      return;
    }

    setAnswers((current_) =>
      current_.map((answer, questionIndex) =>
        questionIndex === current ? [index] : answer,
      ),
    );
  };

  const finishAttempt = () => {
    setFinishOpen(false);
    finishExit();
    setFinished(true);
    const id = assessmentId ?? "3001";
    const activeId = window.localStorage.getItem(activeAttemptKey(id));
    if (activeId) {
      try {
        const attempts = JSON.parse(window.localStorage.getItem(attemptRowsKey(id)) ?? "[]") as StudentAttempt[];
        const completedAt = new Date().toISOString();
        const activeAttempt = attempts.find((attempt) => attempt.id === activeId);
        const durationSeconds = Math.max(0, 20 * 60 - secondsLeft);
        const next = attempts.map((attempt) => attempt.id === activeId ? { ...attempt, status: "completed" as const, completedAt, durationSeconds, score: earnedPoints } : attempt);
        window.localStorage.setItem(attemptRowsKey(id), JSON.stringify(next));
        const session = (() => {
          try {
            return JSON.parse(window.localStorage.getItem(`ems-assessment-live-session-${id}`) ?? "null") as { id?: string; code?: string } | null;
          } catch { return null; }
        })();
        saveStoredAssessmentAttempt(id, {
          id: activeId,
          userId: runtime.currentUser.id,
          userName: runtime.currentUser.name,
          groupName: runtime.currentUser.student?.group.name ?? "Без групи",
          mode: activeAttempt?.mode ?? (liveSessionCode ? "live" : "scheduled"),
          sessionId: activeAttempt?.sessionId ?? (session?.code === liveSessionCode ? session?.id : undefined),
          sessionCode: activeAttempt?.sessionCode ?? liveSessionCode,
          status: "completed",
          startedAt: activeAttempt?.startedAt ?? completedAt,
          completedAt,
          durationSeconds,
          currentQuestion: current + 1,
          score: earnedPoints,
          correct: correctAnswersCount,
          incorrect: resultRows.filter((row) => row.isCorrect === false).length,
          outsideCount: exitEventsRef.current.length,
          outsideSeconds: exitEventsRef.current.reduce((total, event) => total + event.seconds, 0),
          exitEvents: exitEventsRef.current,
          answers: resultRows.map((row, index) => ({
            questionId: row.item.id,
            mark: row.item.type === "essay" && row.answered
              ? "open" as const
              : !row.answered
                ? "pending" as const
                : row.isCorrect
                  ? "correct" as const
                  : "incorrect" as const,
            response: row.answerLabel,
          })),
        });
      } catch { /* Ignore malformed local demo attempt data. */ }
      window.localStorage.removeItem(activeAttemptKey(id));
      window.localStorage.removeItem(quizProgressKey(id));
    }
  };

  if (finished) {
    return (
      <div className="space-y-4">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">
            {assessment.title}
          </h1>
          <p className="text-muted-foreground text-sm">
            Фармакологія · спроба {assessment.attemptsUsed + 1} з{" "}
            {assessment.attempts}
          </p>
        </header>

        <section className="bg-card rounded-2xl border p-4 sm:p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center gap-4 border-b pb-5">
            <div className="border-primary/20 bg-primary/5 text-primary grid size-20 shrink-0 place-items-center rounded-full border-8 text-xl font-bold">
              {resultPercentage}%
            </div>
            <div>
              <h2 className="text-xl font-semibold">Спробу завершено</h2>
              <p className="text-muted-foreground text-sm">
                Отримано балів:{" "}
                <span className="text-foreground font-semibold">
                  {earnedPoints}
                </span>{" "}
                з {maximumPoints}
              </p>
              <p className="text-muted-foreground mt-1 text-sm">
                Правильних відповідей:{" "}
                <span className="text-foreground font-semibold">
                  {correctAnswersCount}
                </span>{" "}
                з {QUESTIONS.length}
              </p>
              {awaitingReviewCount > 0 && (
                <p className="mt-1 text-sm text-warning">
                  На ручну перевірку: {awaitingReviewCount}{" "}
                  {awaitingReviewCount === 1 ? "відповідь" : "відповіді"}
                </p>
              )}
            </div>
            <Button
              asChild
              type="button"
              variant="default"
              className="w-full sm:w-auto sm:ms-auto"
            >
              <Link to="/lms/courses/1">Повернутись до курсу</Link>
            </Button>
          </div>

          <div className="divide-border mt-5 divide-y">
            {resultRows.map((row, index) => (
              <div
                key={row.item.id}
                className="flex items-center flex-row-reverse sm:flex-row gap-3 py-3"
              >
                {row.isCorrect === null ? (
                  <Clock
                    className="size-5 shrink-0 text-warning"
                    aria-hidden="true"
                  />
                ) : row.answered && row.isCorrect ? (
                  <CheckCircle2
                    className="size-5 shrink-0 text-emerald-600"
                    aria-hidden="true"
                  />
                ) : (
                  <XCircle
                    className="text-destructive size-5 shrink-0"
                    aria-hidden="true"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">
                    {index + 1}. {row.item.prompt}
                  </p>
                  <p className="text-muted-foreground mt-1 text-xs font-normal">
                    {row.answerLabel}
                  </p>
                </div>

                <Badge
                  variant="outline"
                  className={cn(
                    "rounded-full border-0 px-2.5 py-0.5 text-[11.5px] font-semibold hidden sm:inline-flex",
                    row.isCorrect === null
                      ? "bg-warning-background text-warning"
                      : row.answered && row.isCorrect
                        ? "bg-success-background text-success"
                        : "bg-destructive/10 text-destructive",
                  )}
                >
                  {row.isCorrect === null
                    ? "На перевірці"
                    : row.answered && row.isCorrect
                      ? "Правильно"
                      : "Неправильно"}
                </Badge>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {assessment.title}
          </h1>
          <p className="text-muted-foreground text-sm">
            {QUESTIONS.length} питань · спроба {assessment.attemptsUsed + 1} з{" "}
            {assessment.attempts}
          </p>
        </div>

        <Badge
          variant="secondary"
          className="ms-auto gap-1.5 px-3 py-1.5 text-sm"
        >
          <Clock aria-hidden="true" />
          {minutes}:{seconds}
        </Badge>
      </header>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,310px)]">
        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-border flex items-center gap-2 border-b px-5 py-3">
            <Badge variant="default">
              Питання {current + 1} з {QUESTIONS.length}
            </Badge>
            <span className="text-muted-foreground text-xs">
              {question.points} бали
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="ms-auto"
              onClick={() =>
                setFlagged((current_) =>
                  current_.map((value, index) =>
                    index === current ? !value : value,
                  ),
                )
              }
            >
              <Flag aria-hidden="true" />
              {flagged[current] ? "Зняти позначку" : "Позначити"}
            </Button>
          </div>

          <div className="px-5 py-4">
            <h2 className="text-lg leading-snug font-semibold">
              {question.prompt}
            </h2>
            {question.type === "multiple" ? (
              <p className="text-muted-foreground mt-1 text-xs">
                Оберіть усі правильні відповіді
              </p>
            ) : question.type === "matching" ? (
              <p className="text-muted-foreground mt-1 text-xs">
                Для кожного пункту виберіть відповідний варіант.
              </p>
            ) : question.type === "essay" ? (
              <p className="text-muted-foreground mt-1 text-xs">
                Розгорнуту відповідь перевірить викладач.
              </p>
            ) : null}

            <div className="mt-4 space-y-2">
              {question.type === "short" || question.type === "number" ? (
                <Input
                  type={question.type === "number" ? "number" : "text"}
                  value={text}
                  onChange={(event) =>
                    setTextAnswers((current_) =>
                      current_.map((answer, questionIndex) =>
                        questionIndex === current ? event.target.value : answer,
                      ),
                    )
                  }
                  placeholder={
                    question.type === "number"
                      ? "Введіть число"
                      : "Ваша відповідь"
                  }
                  aria-label="Ваша відповідь"
                  className="max-w-sm"
                />
              ) : question.type === "essay" ? (
                <Textarea
                  value={text}
                  onChange={(event) =>
                    setTextAnswers((current_) =>
                      current_.map((answer, questionIndex) =>
                        questionIndex === current ? event.target.value : answer,
                      ),
                    )
                  }
                  placeholder="Введіть розгорнуту відповідь…"
                  aria-label="Розгорнута відповідь"
                  rows={7}
                />
              ) : question.type === "matching" ? (
                <div className="max-w-2xl space-y-3">
                  {question.pairs?.map((pair, index) => (
                    <div
                      key={pair.left}
                      className="grid items-center gap-2 sm:grid-cols-[minmax(120px,0.8fr)_minmax(220px,1fr)]"
                    >
                      <span className="text-sm font-medium">{pair.left}</span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            aria-label={`Відповідність для: ${pair.left}`}
                            className="h-10 w-full justify-between font-normal"
                          >
                            <span className="truncate">
                              {matchingSelected[index] ||
                                "Оберіть відповідність"}
                            </span>
                            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                          align="start"
                          className="w-[var(--radix-dropdown-menu-trigger-width)] min-w-64"
                        >
                          {question.pairs?.map((option) => {
                            const isSelected = matchingSelected.includes(
                              option.right,
                            );
                            return (
                              <DropdownMenuItem
                                key={option.right}
                                onSelect={() =>
                                  setMatchingAnswers((current_) =>
                                    current_.map((item, questionIndex) =>
                                      questionIndex === current
                                        ? item.map((value, pairIndex) =>
                                            pairIndex === index
                                              ? option.right
                                              : value === option.right
                                                ? ""
                                                : value,
                                          )
                                        : item,
                                    ),
                                  )
                                }
                              >
                                <Check
                                  className={`size-4 shrink-0 ${isSelected ? "opacity-100" : "opacity-0"}`}
                                  aria-hidden="true"
                                />
                                <span>{option.right}</span>
                              </DropdownMenuItem>
                            );
                          })}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onSelect={() =>
                              setMatchingAnswers((current_) =>
                                current_.map((item, questionIndex) =>
                                  questionIndex === current
                                    ? item.map((value, pairIndex) =>
                                        pairIndex === index ? "" : value,
                                      )
                                    : item,
                                ),
                              )
                            }
                          >
                            Очистити вибір
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  ))}
                </div>
              ) : (
                (question.options ?? []).map((option, index) => {
                  const isSelected = selected.includes(index);

                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleOption(index)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                        isSelected
                          ? "border-primary bg-primary-light font-medium"
                          : "hover:bg-muted/60 border-border",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-5 shrink-0 place-items-center border-2 transition-colors",
                          question.type === "multiple"
                            ? "rounded-md"
                            : "rounded-full",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border",
                        )}
                      >
                        {isSelected ? (
                          <Check className="size-3" aria-hidden="true" />
                        ) : null}
                      </span>
                      {option}
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-6 flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={current === 0}
                onClick={() => setCurrent((value) => Math.max(0, value - 1))}
              >
                ← Назад
              </Button>
              <span className="ms-auto text-xs">
                {hasAnswer(current) ? "Відповідь надано" : "Без відповіді"}
              </span>
              {current < QUESTIONS.length - 1 ? (
                <Button
                  type="button"
                  onClick={() => setCurrent((value) => value + 1)}
                >
                  Далі →
                </Button>
              ) : (
                <Button type="button" onClick={() => setFinishOpen(true)}>
                  Завершити спробу
                </Button>
              )}
            </div>
          </div>
        </div>

        <aside className="bg-card h-fit overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-border border-b px-4 py-3">
            <h3 className="font-semibold">Навігація</h3>
          </div>
          <div className="p-4">
            <div className="grid grid-cols-[repeat(5,minmax(0,36px))] gap-1.5">
              {QUESTIONS.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCurrent(index)}
                  aria-current={index === current ? "true" : undefined}
                  className={cn(
                    "relative grid h-8 place-items-center rounded-lg border text-xs font-semibold transition-colors after:absolute after:right-1 after:top-1 after:size-2 after:rounded-full after:bg-warning",
                    index === current
                      ? "border-primary bg-card text-foreground shadow-[0_0_0_3px] shadow-primary/20"
                      : hasAnswer(index)
                        ? "border-2 border-primary bg-primary/5 font-bold text-primary"
                        : "hover:bg-muted border-border",
                    !flagged[index] && "after:hidden",
                  )}
                >
                  {index + 1}
                </button>
              ))}
            </div>

            <div className="text-muted-foreground mt-4 space-y-1 text-xs">
              <span>
                ● Відповідь надано ·{" "}
                <b className="text-foreground">
                  {QUESTIONS.filter((_, index) => hasAnswer(index)).length}
                </b>{" "}
                з {QUESTIONS.length}
              </span>
              <span className="text-warning block">
                ● Позначено · {flagged.filter(Boolean).length}
              </span>
            </div>

            <Button
              type="button"
              className="mt-4 w-full"
              onClick={() => setFinishOpen(true)}
            >
              Завершити спробу
            </Button>
          </div>
        </aside>
      </div>

      <AlertDialog open={finishOpen} onOpenChange={setFinishOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Завершити спробу?</AlertDialogTitle>
            <AlertDialogDescription>
              Відповідей надано: <b>{answeredCount}</b> з {QUESTIONS.length}.
              {answeredCount < QUESTIONS.length ? (
                <span className="text-warning">
                  {" "}
                  Без відповіді: {QUESTIONS.length - answeredCount}.
                </span>
              ) : null}{" "}
              Після завершення змінити відповіді не можна.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Повернутись</AlertDialogCancel>
            <AlertDialogAction onClick={finishAttempt}>
              Завершити
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
