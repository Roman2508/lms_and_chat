import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  Settings2,
  Square,
  X,
} from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import type { LmsModuleRuntime } from "@/integration/contracts";
import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/common/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";

import { AssessmentAccessCodeDialog } from "../components/assessment-access-code-dialog";
import {
  finishLiveSession,
  readStoredAssessmentAttempts,
} from "../model/assessment-attempts";
import { LMS_RESOURCES } from "../model/permissions";

type Session = {
  code: string;
  startedAt: string;
  settings?: { score?: string };
};
type AnswerMark = "correct" | "incorrect" | "open" | "pending";
type QuestionColumn = { id: number; type: string; isOpen: boolean };
type ExitEvent = {
  exitedAt: string;
  returnedAt: string;
  question: number;
  seconds: number;
};
type LiveStudent = {
  id: number;
  name: string;
  group: string;
  score: number;
  correct: number;
  incorrect: number;
  answered: number;
  answers: AnswerMark[];
  currentQuestion: number;
  exits: number;
  outsideSeconds: number;
  elapsedSeconds: number;
  exitEvents: ExitEvent[];
};
type SortKey = "name" | "result" | "time";
type ColumnKey = "group" | "score" | "answers" | "outside" | "time";
type ViewSettings = {
  sort: SortKey;
  direction: "asc" | "desc";
  columns: Record<ColumnKey, boolean>;
  questionColumns: number[];
};
type AccessDialog = { title: string; description: string; code: string } | null;

const viewKey = (assessmentId: string) =>
  `ems-assessment-live-view-${assessmentId}`;
const sessionKey = (assessmentId: string) =>
  `ems-assessment-live-session-${assessmentId}`;
const defaultView = (questionCount: number): ViewSettings => ({
  sort: "name",
  direction: "asc",
  columns: {
    group: true,
    score: true,
    answers: true,
    outside: true,
    time: true,
  },
  questionColumns: Array.from(
    { length: questionCount },
    (_, index) => index + 1,
  ),
});

function readSession(assessmentId: string): Session | null {
  try {
    return JSON.parse(
      window.localStorage.getItem(sessionKey(assessmentId)) ?? "null",
    ) as Session | null;
  } catch {
    return null;
  }
}

function readView(assessmentId: string, questionCount: number): ViewSettings {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(viewKey(assessmentId)) ?? "null",
    ) as Partial<ViewSettings> | null;
    if (!saved) return defaultView(questionCount);
    const defaults = defaultView(questionCount);
    return {
      sort:
        saved.sort === "result" || saved.sort === "time" ? saved.sort : "name",
      direction: saved.direction === "desc" ? "desc" : "asc",
      columns: { ...defaults.columns, ...saved.columns },
      questionColumns: saved.questionColumns ?? defaults.questionColumns,
    };
  } catch {
    return defaultView(questionCount);
  }
}

function readQuestionColumns(
  assessmentId: string,
  questionCount: number,
): QuestionColumn[] {
  type Item = { kind?: string; value?: { id?: string; type?: string } };
  let stored: Item[] = [];
  try {
    stored = JSON.parse(
      window.localStorage.getItem(`ems-lms-assessment-items-${assessmentId}`) ??
        "[]",
    ) as Item[];
  } catch {
    /* Use demo question metadata. */
  }
  const types = stored
    .filter((item) => item.kind === "question")
    .map((item) => item.value?.type ?? "Одна правильна відповідь");
  return Array.from({ length: questionCount }, (_, index) => {
    const type =
      types[index] ??
      (index === 3 ? "Розгорнута відповідь" : "Одна правильна відповідь");
    return {
      id: index + 1,
      type,
      isOpen: /есе|відкр|розгор|коротк/i.test(type),
    };
  });
}

function makeDemoStudents(
  questionColumns: QuestionColumn[],
  maxScore: number,
): LiveStudent[] {
  const surnames = [
    "Бондаренко",
    "Ковальчук",
    "Савчук",
    "Левченко",
    "Ткаченко",
    "Мельник",
    "Шевченко",
    "Кравченко",
    "Олійник",
    "Поліщук",
    "Романенко",
    "Мороз",
    "Лисенко",
    "Петренко",
    "Клименко",
    "Марченко",
    "Бойко",
    "Іваненко",
    "Козак",
    "Гриценко",
  ];
  const firstNames = [
    "Анастасія",
    "Олександр",
    "Ірина",
    "Денис",
    "Марія",
    "Андрій",
    "Софія",
    "Максим",
    "Вікторія",
    "Дмитро",
  ];
  const middleNames = [
    "Вікторівна",
    "Дмитрович",
    "Миколаївна",
    "Сергійович",
    "Іванівна",
    "Олегович",
    "Андріївна",
    "Володимирович",
  ];
  const questionCount = Math.max(1, questionColumns.length);
  const source = Array.from({ length: 40 }, (_, index) => {
    const currentQuestion = 1 + ((index * 3 + 2) % questionCount);
    const answered =
      index % 9 === 0
        ? questionCount
        : Math.max(0, currentQuestion - (index % 3));
    const exits = index % 7 === 0 ? (index % 3) + 1 : index % 5 === 0 ? 1 : 0;
    return {
      id: 201 + index,
      name: `${surnames[index % surnames.length]} ${firstNames[index % firstNames.length]} ${middleNames[index % middleNames.length]}`,
      group: `ФА-${23 + (index % 3)}-${1 + (Math.floor(index / 3) % 4)}`,
      currentQuestion: index % 9 === 0 ? questionCount : currentQuestion,
      answered,
      exits,
      outsideSeconds: exits * (18 + ((index * 13) % 61)),
      elapsedSeconds: 180 + ((index * 47) % 520),
    };
  });
  return source.map((student, studentIndex) => {
    const currentQuestion = Math.max(
      1,
      Math.min(student.currentQuestion, questionColumns.length),
    );
    const answeredCount = Math.min(student.answered, questionColumns.length);
    let correct = 0;
    let incorrect = 0;
    const answers = questionColumns.map((question, index): AnswerMark => {
      if (index >= answeredCount) return "pending";
      if (question.isOpen) return "open";
      const wrong = (index + studentIndex) % 4 === 0;
      if (wrong) incorrect += 1;
      else correct += 1;
      return wrong ? "incorrect" : "correct";
    });
    const scored = correct + incorrect;
    const score = scored ? Math.round((correct / scored) * maxScore) : 0;
    const exitEvents: ExitEvent[] = Array.from(
      { length: student.exits },
      (_, index) => {
        const seconds = [22, 35, 21, 58][(index + studentIndex) % 4]!;
        const returnTime = Date.now() - (student.exits - index) * 3 * 60_000;
        return {
          exitedAt: new Date(returnTime - seconds * 1000).toISOString(),
          returnedAt: new Date(returnTime).toISOString(),
          question: Math.max(1, currentQuestion - (index % 2)),
          seconds,
        };
      },
    );
    return {
      ...student,
      currentQuestion,
      answered: answeredCount,
      answers,
      correct,
      incorrect,
      score,
      exitEvents,
    };
  });
}

function formatDuration(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return minutes ? `${minutes} хв ${remainder} с` : `${remainder} с`;
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("uk-UA", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function AnswerCell({
  mark,
  current,
  question,
}: {
  mark: AnswerMark;
  current: boolean;
  question: QuestionColumn;
}) {
  const className =
    mark === "correct"
      ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
      : mark === "incorrect"
        ? "bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
        : mark === "open"
          ? "bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300"
          : "border border-border bg-card text-muted-foreground";
  const Icon =
    mark === "correct"
      ? Check
      : mark === "incorrect"
        ? X
        : mark === "open"
          ? Eye
          : null;
  const label =
    mark === "correct"
      ? "Правильно"
      : mark === "incorrect"
        ? "Неправильно"
        : mark === "open"
          ? "Відповідь надано, очікує перевірки"
          : "Відповіді ще немає";
  return (
    <div
      title={`Питання ${question.id}: ${label}${current ? " · поточне питання" : ""}`}
      aria-label={`Питання ${question.id}: ${label}${current ? ", поточне питання" : ""}`}
      className={`mx-auto grid size-8 place-items-center rounded-md ${className} ${current ? "ring-2 ring-primary ring-offset-1 ring-offset-background" : ""}`}
    >
      {Icon ? (
        <Icon className="size-4" strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <span className="size-1.5 rounded-full bg-current/45" />
      )}
    </div>
  );
}

export function AssessmentLiveSessionPage({
  runtime,
}: {
  runtime: LmsModuleRuntime;
}) {
  const { courseId = "1", assessmentId = "3001" } = useParams<{
    courseId: string;
    assessmentId: string;
  }>();
  const navigate = useNavigate();
  const course = useAsyncData(
    () => runtime.repository.getCourse(Number(courseId)),
    [runtime, courseId],
  );
  const assessments = useAsyncData(
    () => runtime.repository.listAssessments(Number(courseId)),
    [runtime, courseId],
  );
  const [session, setSession] = React.useState(() => readSession(assessmentId));
  const [accessDialog, setAccessDialog] = React.useState<AccessDialog>(null);
  const [detailsStudent, setDetailsStudent] =
    React.useState<LiveStudent | null>(null);
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [view, setView] = React.useState<ViewSettings>(() =>
    readView(assessmentId, 10),
  );
  const [viewDraft, setViewDraft] = React.useState(view);

  React.useEffect(() => {
    const questionCount =
      assessments.data?.find((item) => item.id === Number(assessmentId))
        ?.questionCount || 10;
    const next = readView(assessmentId, questionCount);
    setView(next);
    setViewDraft(next);
  }, [assessmentId, assessments.data]);

  React.useEffect(() => {
    const refresh = () => setSession(readSession(assessmentId));
    window.addEventListener("storage", refresh);
    const timer = window.setInterval(refresh, 1500);
    return () => {
      window.removeEventListener("storage", refresh);
      window.clearInterval(timer);
    };
  }, [assessmentId]);

  if (!runtime.can(LMS_RESOURCES.assessment, "edit")) return <ForbiddenState />;
  if (course.status === "loading" || assessments.status === "loading")
    return <LoadingState label="Завантаження сесії…" />;
  if (course.status === "error")
    return (
      <ErrorState description={course.error?.message} onRetry={course.reload} />
    );
  if (assessments.status === "error")
    return (
      <ErrorState
        description={assessments.error?.message}
        onRetry={assessments.reload}
      />
    );
  const assessment = assessments.data?.find(
    (item) => item.id === Number(assessmentId),
  );
  if (!assessment || !course.data)
    return <EmptyState title="Тест не знайдено" />;
  if (!session)
    return (
      <EmptyState
        title="Активної сесії немає"
        description="Запустіть тестування в реальному часі зі сторінки тестового завдання."
        action={
          <Button
            onClick={() =>
              navigate(
                `/lms/courses/${courseId}/assessments/${assessmentId}/task`,
              )
            }
          >
            <ArrowLeft /> До тестового завдання
          </Button>
        }
      />
    );

  const settings = (() => {
    try {
      return JSON.parse(
        window.localStorage.getItem(
          `ems-assessment-settings-${assessmentId}`,
        ) ?? "{}",
      ) as { name?: string; max?: string };
    } catch {
      return {};
    }
  })();
  const title = settings.name?.trim() || assessment.title;
  const maxScore = Number(settings.max) || assessment.maxScore;
  const questionColumns = readQuestionColumns(
    assessmentId,
    assessment.questionCount || 10,
  );
  const demoStudents = makeDemoStudents(questionColumns, maxScore);
  const storedLiveAttempts = readStoredAssessmentAttempts(assessmentId).filter(
    (attempt) =>
      attempt.mode === "live" && attempt.sessionCode === session.code,
  );
  const liveStudentIds = new Set(
    storedLiveAttempts.map((attempt) => attempt.userId),
  );
  const recordedStudents: LiveStudent[] = storedLiveAttempts.map((attempt) => {
    const answers = questionColumns.map(
      (question) =>
        attempt.answers.find((answer) => answer.questionId === question.id)
          ?.mark ?? "pending",
    );
    const answered = answers.filter((answer) => answer !== "pending").length;
    return {
      id: attempt.userId,
      name: attempt.userName,
      group: attempt.groupName,
      score: attempt.score,
      correct: attempt.correct,
      incorrect: attempt.incorrect,
      answered,
      answers,
      currentQuestion: Math.min(
        questionColumns.length,
        attempt.currentQuestion ?? answered + 1,
      ),
      exits: attempt.outsideCount,
      outsideSeconds: attempt.outsideSeconds,
      elapsedSeconds: attempt.durationSeconds,
      exitEvents: attempt.exitEvents ?? [],
    };
  });
  const displayedStudents = [
    ...demoStudents.filter((student) => !liveStudentIds.has(student.id)),
    ...recordedStudents,
  ].sort((a, b) => {
    const multiplier = view.direction === "asc" ? 1 : -1;
    if (view.sort === "result") return multiplier * (a.score - b.score);
    if (view.sort === "time")
      return multiplier * (a.elapsedSeconds - b.elapsedSeconds);
    return multiplier * a.name.localeCompare(b.name, "uk");
  });
  const copySessionCode = () => {
    if (!navigator.clipboard) {
      toast.info(`Код приєднання: ${session.code}`);
      return;
    }
    void navigator.clipboard
      .writeText(session.code)
      .then(() => toast.success("Код приєднання скопійовано"))
      .catch(() => toast.error("Не вдалося скопіювати код"));
  };
  const endSession = () => {
    finishLiveSession(assessmentId);
    setSession(null);
    toast.success("Тестування в реальному часі завершено");
    navigate(`/lms/courses/${courseId}/assessments/${assessmentId}/task`);
  };
  const saveView = () => {
    const next = {
      ...viewDraft,
      questionColumns: viewDraft.questionColumns.filter(
        (id) => id <= questionColumns.length,
      ),
    };
    window.localStorage.setItem(viewKey(assessmentId), JSON.stringify(next));
    setView(next);
    setSettingsOpen(false);
    toast.success("Вигляд таблиці збережено");
  };
  const toggleQuestionColumn = (id: number, checked: boolean) =>
    setViewDraft((current) => ({
      ...current,
      questionColumns: checked
        ? [...new Set([...current.questionColumns, id])].sort((a, b) => a - b)
        : current.questionColumns.filter((item) => item !== id),
    }));
  const toggleColumn = (key: ColumnKey, checked: boolean) =>
    setViewDraft((current) => ({
      ...current,
      columns: { ...current.columns, [key]: checked },
    }));
  const openViewSettings = () => {
    setViewDraft(view);
    setSettingsOpen(true);
  };
  const visibleQuestions = questionColumns.filter((question) =>
    view.questionColumns.includes(question.id),
  );
  return (
    <main className="w-full space-y-5 pb-10">
      <header className="flex items-start md:items-center md:justify-between gap-4 flex-col md:flex-row">
        <div className="flex flex-col items-start sm:gap-3 sm:flex-row sm:flex-wrap">
          <Button
            asChild
            variant="ghost"
            className="pl-0 sm:h-9 sm:min-w-0 sm:w-9 sm:px-0 sm:py-0"
            aria-label="Повернутися до тесту"
          >
            <Link
              to={`/lms/courses/${courseId}/assessments/${assessmentId}/task`}
            >
              <ArrowLeft />
              <span className="sm:hidden">Назад</span>
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight">
                Тестування в реальному часі
              </h1>
              <Badge variant="success">
                <span className="me-1.5 size-2 rounded-full bg-current" />
                Активне
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {title} · {course.data.title}
            </p>
          </div>
        </div>

        <Button type="button" variant="destructive" onClick={endSession}>
          <Square /> Завершити тестування
        </Button>
      </header>

      <section className="bg-card rounded-xl border p-4">
        <div className="flex flex-wrap items-center justify-center sm:justify-between gap-4">
          <div className="text-center sm:text-left">
            <p className="text-sm font-medium text-muted-foreground">
              Код приєднання до тестування
            </p>
            <p className="mt-1 font-mono text-3xl font-extrabold tracking-[0.16em]">
              {session.code}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={copySessionCode}>
              <Copy className="hidden 2xs:inline-block" />{" "}
              <span>Копіювати код</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setAccessDialog({
                  title: "Приєднання до тестування",
                  description:
                    "Відскануйте QR-код або введіть цей код, щоб приєднатися до активного тестування.",
                  code: session.code,
                })
              }
            >
              <Eye className="hidden 2xs:inline-block" /> Показати QR-код
            </Button>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3">
          <div>
            <h2 className="font-semibold">Відповіді учасників</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Статус у клітинці позначає відповідь на питання; обведена клітинка
              — де учасник зараз.
            </p>
          </div>
          <Button type="button" variant="outline" onClick={openViewSettings}>
            <Settings2 /> Налаштувати перегляд
          </Button>
        </div>
        <div
          className="live-session-scroll-container max-h-[70vh] overflow-auto"
          onScroll={(event) => {
            event.currentTarget.classList.toggle(
              "is-scrolled",
              event.currentTarget.scrollLeft > 0,
            );
          }}
        >
          <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="text-left text-xs text-muted-foreground">
                <th className="sticky left-0 top-0 z-30 min-w-8 sm:min-w-12 border-b bg-muted p-1 2xs:p-2 sm:p-3 text-center">
                  №
                </th>
                <th className="live-session-sticky-edge sticky left-8 sm:left-12 top-0 z-30 max-w-44 sm:max-w-64 border-b bg-muted p-1 2xs:p-2 sm:p-3">
                  <p className="text-left sm:text-center">Здобувач освіти</p>
                </th>
                {view.columns.group && (
                  <th className="sticky top-0 z-20 min-w-28 border-b bg-muted p-1 2xs:p-2 sm:p-3">
                    <p className="text-left sm:text-center">Група</p>
                  </th>
                )}
                {view.columns.score && (
                  <th className="sticky top-0 z-20 min-w-28 border-b bg-muted p-1 2xs:p-2 sm:p-3 text-right">
                    <p className="text-left sm:text-center">Результат</p>
                  </th>
                )}
                {view.columns.answers && (
                  <th className="sticky top-0 z-20 min-w-48 border-b bg-muted p-1 2xs:p-2 sm:p-3">
                    <p className="text-left sm:text-center">Відповіді</p>
                  </th>
                )}
                {view.columns.outside && (
                  <th className="sticky top-0 z-20 min-w-48 border-b bg-muted p-1 2xs:p-2 sm:p-3">
                    <p className="text-left sm:text-center">Поза тестом</p>
                  </th>
                )}
                {view.columns.time && (
                  <th className="sticky top-0 z-20 min-w-32 border-b bg-muted p-1 2xs:p-2 sm:p-3">
                    <p className="text-left sm:text-center">Затрачений час</p>
                  </th>
                )}
                {visibleQuestions.map((question) => (
                  <th
                    key={question.id}
                    className="sticky top-0 z-20 min-w-16 border-b bg-muted px-2 py-3 text-center"
                  >
                    <span className="block font-semibold text-foreground">
                      {question.id}
                    </span>
                    <span className="font-normal">
                      {question.isOpen ? "відкрите" : "питання"}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {displayedStudents.map((student, rowIndex) => (
                <tr key={student.id} className="group hover:bg-muted">
                  <td className="sticky left-0 z-10 border-b bg-card px-0 py-1 2xs:p-2 sm:p-3 text-center text-muted-foreground group-hover:bg-muted">
                    {rowIndex + 1}
                  </td>
                  <td className="live-session-sticky-edge sticky left-8 sm:left-12 max-w-44 sm:max-w-64 z-10 border-b bg-card p-1 2xs:p-2 sm:p-3 group-hover:bg-muted">
                    <p
                      className="block sm:max-w-64 sm:truncate font-medium"
                      title={student.name}
                    >
                      {student.name}
                    </p>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 text-xs">
                      <span
                        className={
                          student.answered >= questionColumns.length
                            ? "font-medium text-emerald-700 dark:text-emerald-300"
                            : "font-medium text-primary"
                        }
                      >
                        {student.answered >= questionColumns.length
                          ? "Завершено"
                          : "В процесі"}
                      </span>
                      <span className="text-muted-foreground">
                        Питання {student.currentQuestion} з{" "}
                        {questionColumns.length}
                      </span>
                    </span>
                  </td>

                  {view.columns.group && (
                    <td className="border-b p-1 2xs:p-2 sm:p-3 text-muted-foreground">
                      {student.group}
                    </td>
                  )}
                  {view.columns.score && (
                    <td className="border-b p-1 2xs:p-2 sm:p-3 text-right font-semibold">
                      <p className="text-left sm:text-center">
                        {student.score}
                        <span className="font-normal text-muted-foreground">
                          {" "}
                          / {maxScore}
                        </span>
                      </p>
                    </td>
                  )}
                  {view.columns.answers && (
                    <td className="border-b p-1 2xs:p-2 sm:p-3">
                      <div className="flex items-center gap-2 text-xs">
                        <span
                          title="Правильні відповіді"
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-100 px-1.5 py-1 font-semibold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300"
                        >
                          <Check className="size-3" />
                          {student.correct}
                        </span>
                        <span
                          title="Неправильні відповіді"
                          className="inline-flex items-center gap-1 rounded-md bg-rose-100 px-1.5 py-1 font-semibold text-rose-800 dark:bg-rose-950/70 dark:text-rose-300"
                        >
                          <X className="size-3" />
                          {student.incorrect}
                        </span>
                        <span
                          title="Усього питань"
                          className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-1 font-semibold text-muted-foreground"
                        >
                          <span aria-hidden="true">Σ</span>
                          {questionColumns.length}
                        </span>
                      </div>
                    </td>
                  )}
                  {view.columns.outside && (
                    <td className="border-b p-1 2xs:p-2 sm:p-3">
                      <div className="flex items-center gap-2">
                        <span className="text-sm">
                          {student.exits}{" "}
                          {student.exits === 1 ? "вихід" : "виходи"} ·{" "}
                          {formatDuration(student.outsideSeconds)}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          aria-label={`Деталі виходів: ${student.name}`}
                          onClick={() => setDetailsStudent(student)}
                        >
                          <Eye className="size-4" />
                        </Button>
                      </div>
                    </td>
                  )}
                  {view.columns.time && (
                    <td className="border-b p-1 2xs:p-2 sm:p-3 text-muted-foreground">
                      {formatDuration(student.elapsedSeconds)}
                    </td>
                  )}
                  {visibleQuestions.map((question) => (
                    <td key={question.id} className="border-b p-2 text-center">
                      <AnswerCell
                        mark={student.answers[question.id - 1] ?? "pending"}
                        current={student.currentQuestion === question.id}
                        question={question}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-2 border-t px-4 py-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <Check className="size-3" />
            </span>
            Правильно
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300">
              <X className="size-3" />
            </span>
            Неправильно
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="grid size-5 place-items-center rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              <Eye className="size-3" />
            </span>
            Відкрита відповідь
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-5 rounded bg-muted/60" />
            Без відповіді
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-5 rounded border-2 border-primary" />
            Поточне питання
          </span>
        </div>
      </section>

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
          <DialogHeader className="shrink-0 px-6 pt-6 pb-4">
            <DialogTitle>Налаштувати перегляд</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto border-y">
            <div className="space-y-5 px-6 py-4">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold">Сортування учасників</h3>
                <div className="grid w-full grid-cols-2 gap-3">
                  <div className="w-full space-y-1.5">
                    <label htmlFor="live-sort" className="text-sm">
                      Сортувати за
                    </label>
                    <Select
                      value={viewDraft.sort}
                      onValueChange={(value) =>
                        setViewDraft((current) => ({
                          ...current,
                          sort: value as SortKey,
                        }))
                      }
                    >
                      <SelectTrigger id="live-sort" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="name">ПІБ</SelectItem>
                        <SelectItem value="result">Результат</SelectItem>
                        <SelectItem value="time">Затрачений час</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="w-full space-y-1.5">
                    <label htmlFor="live-sort-direction" className="text-sm">
                      Порядок
                    </label>
                    <Select
                      value={viewDraft.direction}
                      onValueChange={(value) =>
                        setViewDraft((current) => ({
                          ...current,
                          direction: value as "asc" | "desc",
                        }))
                      }
                    >
                      <SelectTrigger
                        id="live-sort-direction"
                        className="w-full"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="asc">За зростанням</SelectItem>
                        <SelectItem value="desc">За спаданням</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </section>
              <section className="space-y-2 border-t pt-4">
                <h3 className="text-sm font-semibold">Основні колонки</h3>
                {(
                  [
                    ["group", "Група"],
                    ["score", "Результат"],
                    ["answers", "Відповіді"],
                    ["outside", "Виходи й час поза тестом"],
                    ["time", "Затрачений час"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-3 rounded-md py-1.5 text-sm"
                  >
                    <Checkbox
                      checked={viewDraft.columns[key]}
                      onCheckedChange={(checked) =>
                        toggleColumn(key, checked === true)
                      }
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </section>
              <section className="space-y-2 border-t pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold">Колонки питань</h3>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={
                        viewDraft.questionColumns.length ===
                        questionColumns.length
                      }
                      onClick={() =>
                        setViewDraft((current) => ({
                          ...current,
                          questionColumns: questionColumns.map(
                            (question) => question.id,
                          ),
                        }))
                      }
                    >
                      Показати всі
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={viewDraft.questionColumns.length === 0}
                      onClick={() =>
                        setViewDraft((current) => ({
                          ...current,
                          questionColumns: [],
                        }))
                      }
                    >
                      Сховати всі
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-x-3 gap-y-1 sm:grid-cols-4">
                  {questionColumns.map((question) => (
                    <label
                      key={question.id}
                      className="flex cursor-pointer items-center gap-2 rounded-md py-1.5 text-sm"
                    >
                      <Checkbox
                        checked={viewDraft.questionColumns.includes(
                          question.id,
                        )}
                        onCheckedChange={(checked) =>
                          toggleQuestionColumn(question.id, checked === true)
                        }
                      />
                      <span>Питання {question.id}</span>
                    </label>
                  ))}
                </div>
              </section>
            </div>
          </div>
          <DialogFooter className="shrink-0 bg-background px-6 pt-4 pb-6">
            <Button
              type="button"
              variant="outline"
              onClick={() => setSettingsOpen(false)}
            >
              Скасувати
            </Button>
            <Button type="button" onClick={saveView}>
              Застосувати
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={detailsStudent !== null}
        onOpenChange={(open) => {
          if (!open) setDetailsStudent(null);
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Виходи з тесту</DialogTitle>
            <DialogDescription>
              {detailsStudent?.name} · {detailsStudent?.group}
            </DialogDescription>
          </DialogHeader>
          {detailsStudent && detailsStudent.exitEvents.length > 0 ? (
            <div className="max-h-[60vh] space-y-3 overflow-y-auto">
              {detailsStudent.exitEvents.map((event, index) => (
                <article
                  key={`${event.exitedAt}-${index}`}
                  className="rounded-lg border p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-medium">Вихід {index + 1}</h3>
                    <Badge variant="secondary">
                      {formatDuration(event.seconds)} поза тестом
                    </Badge>
                  </div>
                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-muted-foreground">Вийшов</dt>
                      <dd>{formatDate(event.exitedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">
                        Повернувся
                      </dt>
                      <dd>{formatDate(event.returnedAt)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">Питання</dt>
                      <dd>№ {event.question}</dd>
                    </div>
                  </dl>
                </article>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Виходів не зафіксовано"
              description="Для цього учасника немає історії виходів із тесту."
            />
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDetailsStudent(null)}
            >
              Закрити
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {accessDialog && (
        <AssessmentAccessCodeDialog
          open
          onOpenChange={(open) => {
            if (!open) setAccessDialog(null);
          }}
          title={accessDialog.title}
          description={accessDialog.description}
          code={accessDialog.code}
        />
      )}
    </main>
  );
}
