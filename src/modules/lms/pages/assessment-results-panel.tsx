import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  Eye,
  Search,
  Settings2,
  X,
} from "lucide-react";
import * as React from "react";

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
import { Input } from "@/components/ui/common/input";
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
  LoadingState,
} from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";

import type { Assessment } from "../model/types";
import { readStoredAssessmentAttempts } from "../model/assessment-attempts";

type Mark = "correct" | "incorrect" | "open" | "pending";
type Attempt = {
  id: string;
  status: "completed" | "started";
  startedAt: string;
  completedAt?: string;
  durationSeconds: number;
  score: number;
  correct: number;
  incorrect: number;
  outsideCount: number;
  outsideSeconds: number;
  answers: Mark[];
  mode?: "scheduled" | "live";
  sessionCode?: string;
};
type StudentResults = {
  id: number;
  name: string;
  group: string;
  attempts: Attempt[];
};
type SortKey = "name" | "score" | "duration" | "completed";
const sortDirectionLabels: Record<SortKey, { asc: string; desc: string }> = {
  name: { asc: "Від А до Я", desc: "Від Я до А" },
  score: { asc: "Від меншого до більшого", desc: "Від більшого до меншого" },
  duration: {
    asc: "Від коротшого до довшого",
    desc: "Від довшого до коротшого",
  },
  completed: {
    asc: "Спочатку старі",
    desc: "Спочатку нові",
  },
};
type MainAttempt = "latest" | "highest";
type ColumnKey =
  | "group"
  | "score"
  | "answers"
  | "outside"
  | "started"
  | "completed"
  | "duration";
type ViewSettings = {
  sort: SortKey;
  direction: "asc" | "desc";
  mainAttempt: MainAttempt;
  columns: Record<ColumnKey, boolean>;
  questions: number[];
};
type QuestionColumn = { id: number; open: boolean };

const viewStorageKey = (assessmentId: number) =>
  `ems-assessment-results-view-${assessmentId}`;
const baseColumns: Record<ColumnKey, boolean> = {
  group: true,
  score: true,
  answers: true,
  outside: true,
  started: true,
  completed: true,
  duration: true,
};
const additionalDemoStudents = [
  "Мельничук Олена Вікторівна",
  "Петренко Андрій Сергійович",
  "Козак Софія Миколаївна",
  "Гриценко Максим Олегович",
  "Романенко Вікторія Іванівна",
  "Іваненко Дмитро Петрович",
  "Клименко Марія Андріївна",
  "Поліщук Назар Володимирович",
  "Олійник Катерина Романівна",
  "Бойко Артем Михайлович",
];
function defaultView(questionCount: number): ViewSettings {
  return {
    sort: "name",
    direction: "asc",
    mainAttempt: "latest",
    columns: { ...baseColumns },
    questions: Array.from({ length: questionCount }, (_, index) => index + 1),
  };
}
function readView(assessmentId: number, questionCount: number): ViewSettings {
  try {
    const saved = JSON.parse(
      localStorage.getItem(viewStorageKey(assessmentId)) ?? "null",
    ) as Partial<ViewSettings> | null;
    if (!saved) return defaultView(questionCount);
    const fallback = defaultView(questionCount);
    return {
      sort:
        saved.sort === "score" ||
        saved.sort === "duration" ||
        saved.sort === "completed"
          ? saved.sort
          : "name",
      direction: saved.direction === "desc" ? "desc" : "asc",
      mainAttempt: saved.mainAttempt === "highest" ? "highest" : "latest",
      columns: { ...fallback.columns, ...saved.columns },
      questions: Array.isArray(saved.questions)
        ? saved.questions.filter((id) => id >= 1 && id <= questionCount)
        : fallback.questions,
    };
  } catch {
    return defaultView(questionCount);
  }
}
function readQuestions(
  assessmentId: number,
  fallbackCount: number,
): QuestionColumn[] {
  type Item = { kind?: string; value?: { type?: string } };
  try {
    const items = JSON.parse(
      localStorage.getItem(`ems-lms-assessment-items-${assessmentId}`) ?? "[]",
    ) as Item[];
    const types = items
      .filter((item) => item.kind === "question")
      .map((item) => item.value?.type ?? "");
    return Array.from({ length: fallbackCount }, (_, index) => ({
      id: index + 1,
      open: /відкр|есе|розгор|коротк/i.test(types[index] ?? ""),
    }));
  } catch {
    return Array.from({ length: fallbackCount }, (_, index) => ({
      id: index + 1,
      open: index === 3,
    }));
  }
}
function makeDemoAttempts(
  studentIndex: number,
  questionColumns: QuestionColumn[],
  maxScore: number,
): Attempt[] {
  const countByStudent = [2, 3, 1, 0, 2, 1, 3, 2][studentIndex % 8] ?? 1;
  const now = Date.now();
  return Array.from({ length: countByStudent }, (_, attemptIndex) => {
    const isCurrent =
      studentIndex % 9 === 0 && attemptIndex === countByStudent - 1;
    const startedAt = new Date(
      now -
        (studentIndex * 37 + (countByStudent - attemptIndex) * 95 + 12) *
          60_000,
    );
    const durationSeconds =
      360 + ((studentIndex * 211 + attemptIndex * 137) % 2400);
    const completedAt = isCurrent
      ? undefined
      : new Date(startedAt.getTime() + durationSeconds * 1000);
    const answeredCount = isCurrent
      ? Math.min(
          questionColumns.length,
          2 + (studentIndex % Math.max(1, questionColumns.length)),
        )
      : questionColumns.length;
    const answers = questionColumns.map((question, index): Mark => {
      if (index >= answeredCount) return "pending";
      if (question.open) return "open";
      return (studentIndex + attemptIndex + index) % 5 === 0
        ? "incorrect"
        : "correct";
    });
    const correct = answers.filter((mark) => mark === "correct").length;
    const incorrect = answers.filter((mark) => mark === "incorrect").length;
    const marked = correct + incorrect;
    const score = marked
      ? Math.round((correct / marked) * maxScore * 10) / 10
      : 0;
    return {
      id: `${studentIndex}-${attemptIndex}`,
      status: completedAt ? "completed" : "started",
      startedAt: startedAt.toISOString(),
      completedAt: completedAt?.toISOString(),
      durationSeconds,
      score,
      correct,
      incorrect,
      outsideCount: studentIndex % 6 === 0 ? 1 + (studentIndex % 2) : 0,
      outsideSeconds: studentIndex % 6 === 0 ? 24 + studentIndex * 3 : 0,
      answers,
      mode: studentIndex % 4 === 0 || (studentIndex % 4 === 1 && attemptIndex === 1)
        ? "live"
        : "scheduled",
      sessionCode: studentIndex % 4 === 0 || (studentIndex % 4 === 1 && attemptIndex === 1)
        ? String(620000 + studentIndex * 10 + attemptIndex)
        : undefined,
    };
  });
}
function chooseMainAttempt(
  attempts: Attempt[],
  policy: MainAttempt,
): Attempt | undefined {
  if (policy === "highest") {
    const completed = attempts.filter(
      (attempt) => attempt.status === "completed",
    );
    if (completed.length)
      return [...completed].sort(
        (a, b) => b.score - a.score || b.startedAt.localeCompare(a.startedAt),
      )[0];
  }
  return [...attempts].sort((a, b) =>
    b.startedAt.localeCompare(a.startedAt),
  )[0];
}
function durationLabel(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return minutes ? `${minutes} хв ${remaining} с` : `${remaining} с`;
}
function dateLabel(value?: string) {
  return value
    ? new Intl.DateTimeFormat("uk-UA", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value))
    : "—";
}
function MarkCell({
  mark,
  question,
}: {
  mark: Mark;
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
          ? "Відповідь очікує перевірки"
          : "Без відповіді";
  return (
    <span
      title={`Питання ${question.id}: ${label}`}
      className={`mx-auto grid size-8 place-items-center rounded-md ${className}`}
    >
      {Icon ? (
        <Icon className="size-4" aria-hidden="true" />
      ) : (
        <span className="size-1.5 rounded-full bg-current/45" />
      )}
    </span>
  );
}

export function AssessmentResultsPanel({
  runtime,
  courseId,
  courseGroupIds,
  assessment,
  maxScore,
}: {
  runtime: LmsModuleRuntime;
  courseId: number;
  courseGroupIds: number[];
  assessment: Assessment;
  maxScore: number;
}) {
  const participants = useAsyncData(
    () => runtime.repository.listParticipants({ courseId, limit: 1000 }),
    [runtime, courseId],
  );
  const questionColumns = React.useMemo(
    () => readQuestions(assessment.id, assessment.questionCount || 10),
    [assessment.id, assessment.questionCount],
  );
  const [search, setSearch] = React.useState("");
  const [group, setGroup] = React.useState("all");
  const [attemptMode, setAttemptMode] = React.useState<"all" | "scheduled" | "live">("all");
  const [expanded, setExpanded] = React.useState<Set<number>>(() => new Set());
  const [settingsOpen, setSettingsOpen] = React.useState(false);
  const [view, setView] = React.useState(() =>
    readView(assessment.id, questionColumns.length),
  );
  const [draft, setDraft] = React.useState(view);

  React.useEffect(() => {
    const next = readView(assessment.id, questionColumns.length);
    setView(next);
    setDraft(next);
  }, [assessment.id, questionColumns.length]);

  const records = React.useMemo(() => {
    const savedAttempts = readStoredAssessmentAttempts(assessment.id);
    const toAttempt = (stored: (typeof savedAttempts)[number]): Attempt => ({
      id: stored.id,
      status: stored.status,
      startedAt: stored.startedAt,
      completedAt: stored.completedAt,
      durationSeconds: stored.durationSeconds,
      score: stored.score,
      correct: stored.correct,
      incorrect: stored.incorrect,
      outsideCount: stored.outsideCount,
      outsideSeconds: stored.outsideSeconds,
      answers: Array.from({ length: questionColumns.length }, (_, index) =>
        stored.answers.find((answer) => answer.questionId === index + 1)?.mark ?? "pending",
      ),
      mode: stored.mode,
      sessionCode: stored.sessionCode,
    });
    const enrolled = (participants.data?.items ?? [])
      .filter(
        (user) =>
          user.student &&
          !user.teacher &&
          courseGroupIds.includes(user.student.group.id),
      )
      .map((user, index): StudentResults => {
        const studentAttempts = savedAttempts.filter((attempt) => attempt.userId === user.id);
        return {
          id: user.id,
          name: user.name,
          group: user.student?.group.name ?? "Без групи",
          attempts: studentAttempts.length
            ? studentAttempts.map(toAttempt)
            : makeDemoAttempts(index, questionColumns, maxScore),
        };
      });
    const groupNames = [...new Set(enrolled.map((student) => student.group))];
    const enrolledIds = new Set(enrolled.map((student) => student.id));
    const filled = [...enrolled];
    savedAttempts
      .filter((attempt) => !enrolledIds.has(attempt.userId))
      .forEach((attempt) => {
        const existing = filled.find((student) => student.id === attempt.userId);
        const mapped = toAttempt(attempt);
        if (existing) existing.attempts.push(mapped);
        else filled.push({
          id: attempt.userId,
          name: attempt.userName,
          group: attempt.groupName || "Без групи",
          attempts: [mapped],
        });
      });
    while (filled.length < 10) {
      const index = filled.length;
      filled.push({
        id: -1000 - index,
        name:
          additionalDemoStudents[index % additionalDemoStudents.length] ??
          `Демо студент ${index + 1}`,
        group:
          groupNames[index % Math.max(groupNames.length, 1)] ?? "Група курсу",
        attempts: makeDemoAttempts(index, questionColumns, maxScore),
      });
    }
    return filled;
  }, [assessment.id, courseGroupIds, maxScore, participants.data, questionColumns]);

  if (participants.status === "loading")
    return <LoadingState label="Завантаження результатів…" />;
  if (participants.status === "error")
    return (
      <ErrorState
        description={participants.error?.message}
        onRetry={participants.reload}
      />
    );

  const groups = [...new Set(records.map((student) => student.group))].sort(
    (a, b) => a.localeCompare(b, "uk"),
  );
  const normalizedSearch = search.trim().toLocaleLowerCase("uk");
  const filtered = records
    .map((student) => ({
      ...student,
      attempts: attemptMode === "all"
        ? student.attempts
        : student.attempts.filter((attempt) => attempt.mode === attemptMode),
    }))
    .filter(
      (student) =>
        (group === "all" || student.group === group) &&
        (attemptMode === "all" || student.attempts.length > 0) &&
        (!normalizedSearch ||
          student.name.toLocaleLowerCase("uk").includes(normalizedSearch)),
    );
  const sorted = [...filtered].sort((a, b) => {
    const first = chooseMainAttempt(a.attempts, view.mainAttempt);
    const second = chooseMainAttempt(b.attempts, view.mainAttempt);
    const direction = view.direction === "asc" ? 1 : -1;
    if (view.sort === "score")
      return direction * ((first?.score ?? -1) - (second?.score ?? -1));
    if (view.sort === "duration")
      return (
        direction *
        ((first?.durationSeconds ?? Infinity) -
          (second?.durationSeconds ?? Infinity))
      );
    if (view.sort === "completed")
      return (
        direction *
        ((first?.completedAt ? Date.parse(first.completedAt) : 0) -
          (second?.completedAt ? Date.parse(second.completedAt) : 0))
      );
    return direction * a.name.localeCompare(b.name, "uk");
  });
  const visibleQuestions = questionColumns.filter((question) =>
    view.questions.includes(question.id),
  );
  const mainAttemptLabel =
    view.mainAttempt === "latest" ? "Остання спроба" : "Найвищий бал";
  const saveView = () => {
    localStorage.setItem(viewStorageKey(assessment.id), JSON.stringify(draft));
    setView(draft);
    setSettingsOpen(false);
  };
  const toggleColumn = (key: ColumnKey, checked: boolean) =>
    setDraft((current) => ({
      ...current,
      columns: { ...current.columns, [key]: checked },
    }));
  const toggleQuestion = (id: number, checked: boolean) =>
    setDraft((current) => ({
      ...current,
      questions: checked
        ? [...new Set([...current.questions, id])].sort((a, b) => a - b)
        : current.questions.filter((questionId) => questionId !== id),
    }));

  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
        <div className="relative min-w-56 flex-1">
          <label
            htmlFor="assessment-results-search"
            className="mb-1.5 block text-sm font-medium"
          >
            Пошук студента
          </label>
          <Search className="absolute start-3 top-[2.35rem] size-4 text-muted-foreground" />
          <Input
            id="assessment-results-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="ПІБ студента"
            className="ps-9"
          />
        </div>
        <div className="w-full sm:w-64">
          <label
            htmlFor="assessment-results-group"
            className="mb-1.5 block text-sm font-medium"
          >
            Група
          </label>
          <Select value={group} onValueChange={setGroup}>
            <SelectTrigger id="assessment-results-group" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Усі групи</SelectItem>
              {groups.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="w-full sm:w-56">
          <label
            htmlFor="assessment-results-mode"
            className="mb-1.5 block text-sm font-medium"
          >
            Режим проходження
          </label>
          <Select value={attemptMode} onValueChange={(value) => setAttemptMode(value as typeof attemptMode)}>
            <SelectTrigger id="assessment-results-mode" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Усі спроби</SelectItem>
              <SelectItem value="scheduled">За розкладом</SelectItem>
              <SelectItem value="live">У реальному часі</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setDraft(view);
            setSettingsOpen(true);
          }}
        >
          <Settings2 /> Налаштувати перегляд
        </Button>
      </section>

      {sorted.length === 0 ? (
        <EmptyState
          title="Студентів не знайдено"
          description="Змініть пошуковий запит або виберіть іншу групу."
        />
      ) : (
        <section className="overflow-hidden rounded-xl border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
            <div>
              <h2 className="font-semibold">Результати спроб</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Основний рядок показує:{" "}
                {mainAttemptLabel.toLocaleLowerCase("uk")}.
              </p>
            </div>
            <Badge variant="secondary">Студентів: {sorted.length}</Badge>
          </div>
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full min-w-max border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left text-xs text-muted-foreground">
                  <th className="sticky left-0 top-0 z-30 min-w-12 border-b bg-muted px-3 py-3 text-center">
                    №
                  </th>
                  <th className="sticky left-12 top-0 z-30 min-w-64 border-b bg-muted px-3 py-3">
                    Здобувач освіти
                  </th>
                  {view.columns.group && (
                    <th className="sticky top-0 z-20 min-w-28 border-b bg-muted px-3 py-3">
                      Група
                    </th>
                  )}
                  {view.columns.score && (
                    <th className="sticky top-0 z-20 min-w-32 border-b bg-muted px-3 py-3 text-right">
                      Результат
                    </th>
                  )}
                  {view.columns.answers && (
                    <th className="sticky top-0 z-20 min-w-44 border-b bg-muted px-3 py-3">
                      Відповіді
                    </th>
                  )}
                  {view.columns.outside && (
                    <th className="sticky top-0 z-20 min-w-36 border-b bg-muted px-3 py-3">
                      Виходи
                    </th>
                  )}
                  {view.columns.started && (
                    <th className="sticky top-0 z-20 min-w-36 border-b bg-muted px-3 py-3">
                      Початок
                    </th>
                  )}
                  {view.columns.completed && (
                    <th className="sticky top-0 z-20 min-w-36 border-b bg-muted px-3 py-3">
                      Завершення
                    </th>
                  )}
                  {view.columns.duration && (
                    <th className="sticky top-0 z-20 min-w-32 border-b bg-muted px-3 py-3">
                      Затрачений час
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
                        {question.open ? "відкрите" : "питання"}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sorted.map((student, rowIndex) => {
                  const primary = chooseMainAttempt(
                    student.attempts,
                    view.mainAttempt,
                  );
                  const otherAttempts = student.attempts
                    .filter((attempt) => attempt.id !== primary?.id)
                    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
                  const isExpanded = expanded.has(student.id);
                  const attemptsSorted = [...student.attempts].sort((a, b) =>
                    b.startedAt.localeCompare(a.startedAt),
                  );
                  const primaryNumber = primary
                    ? attemptsSorted.findIndex(
                        (attempt) => attempt.id === primary.id,
                      ) + 1
                    : 0;
                  const visibleRows = [
                    { attempt: primary, number: primaryNumber, isMain: true },
                    ...(isExpanded
                      ? otherAttempts.map((attempt) => ({
                          attempt,
                          number:
                            attemptsSorted.findIndex(
                              (item) => item.id === attempt.id,
                            ) + 1,
                          isMain: false,
                        }))
                      : []),
                  ];
                  return visibleRows.map(({ attempt, number, isMain }) => (
                    <tr
                      key={`${student.id}-${attempt?.id ?? "none"}`}
                      className="group hover:bg-muted"
                    >
                      <td className="sticky left-0 z-10 border-b bg-card px-3 py-3 text-center text-muted-foreground group-hover:bg-muted">
                        {isMain ? rowIndex + 1 : "↳"}
                      </td>
                      <td className="sticky left-12 z-10 border-b bg-card px-3 py-3 group-hover:bg-muted">
                        {isMain ? (
                          <>
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="min-w-0 flex-1 truncate font-medium"
                                title={student.name}
                              >
                                {student.name}
                              </span>
                              {primary && (
                                <Badge variant="outline" className="shrink-0 text-[10px] font-normal h-5">
                                  {primary.mode === "live" ? "У реальному часі" : "За розкладом"}
                                </Badge>
                              )}
                            </div>
                            <span className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                              {otherAttempts.length > 0 && (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-auto p-0 text-xs text-primary hover:bg-transparent"
                                  aria-expanded={isExpanded}
                                  onClick={() =>
                                    setExpanded((current) => {
                                      const next = new Set(current);
                                      if (next.has(student.id))
                                        next.delete(student.id);
                                      else next.add(student.id);
                                      return next;
                                    })
                                  }
                                >
                                  {isExpanded ? (
                                    <ChevronDown className="size-3" />
                                  ) : (
                                    <ChevronRight className="size-3" />
                                  )}
                                  {otherAttempts.length} інші спроби
                                </Button>
                              )}
                              {primary && (
                                <span className="text-muted-foreground">
                                  {mainAttemptLabel} · спроба {number}
                                </span>
                              )}
                            </span>
                          </>
                        ) : (
                          <span className="block truncate ps-5 text-xs font-medium text-muted-foreground">
                            Спроба {number}
                            {attempt?.status === "started"
                              ? " · в процесі"
                              : ""}
                            {attempt && (
                              <Badge variant="outline" className="ms-2 text-[10px] font-normal">
                                {attempt.mode === "live" ? "У реальному часі" : "За розкладом"}
                              </Badge>
                            )}
                          </span>
                        )}
                      </td>
                      {view.columns.group && (
                        <td className="border-b px-3 py-3 text-muted-foreground">
                          {isMain ? student.group : ""}
                        </td>
                      )}
                      {view.columns.score && (
                        <td className="border-b px-3 py-3 text-right font-semibold">
                          {attempt ? (
                            <>
                              {attempt.score}
                              <span className="font-normal text-muted-foreground">
                                {" "}
                                / {maxScore}
                              </span>
                            </>
                          ) : (
                            "—"
                          )}
                        </td>
                      )}
                      {view.columns.answers && (
                        <td className="border-b px-3 py-3">
                          {attempt ? (
                            <div className="flex items-center gap-1.5 text-xs">
                              <Badge variant="success" className="gap-1">
                                <Check className="size-3" />
                                {attempt.correct}
                              </Badge>
                              <Badge variant="destructive" className="gap-1">
                                <X className="size-3" />
                                {attempt.incorrect}
                              </Badge>
                              <Badge variant="secondary">
                                Σ {questionColumns.length}
                              </Badge>
                            </div>
                          ) : (
                            <span className="text-muted-foreground">
                              Немає спроб
                            </span>
                          )}
                        </td>
                      )}
                      {view.columns.outside && (
                        <td className="border-b px-3 py-3">
                          {attempt ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Eye className="size-3.5 text-muted-foreground" />
                              {attempt.outsideCount} ·{" "}
                              {durationLabel(attempt.outsideSeconds)}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      )}
                      {view.columns.started && (
                        <td className="border-b px-3 py-3 text-muted-foreground">
                          {dateLabel(attempt?.startedAt)}
                        </td>
                      )}
                      {view.columns.completed && (
                        <td className="border-b px-3 py-3">
                          {attempt?.status === "started" ? (
                            <Badge variant="warning">В процесі</Badge>
                          ) : (
                            <span className="text-muted-foreground">
                              {dateLabel(attempt?.completedAt)}
                            </span>
                          )}
                        </td>
                      )}
                      {view.columns.duration && (
                        <td className="border-b px-3 py-3 text-muted-foreground">
                          {attempt ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock3 className="size-3.5" />
                              {durationLabel(attempt.durationSeconds)}
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                      )}
                      {visibleQuestions.map((question) => (
                        <td
                          key={question.id}
                          className="border-b px-2 py-2 text-center"
                        >
                          {attempt ? (
                            <MarkCell
                              mark={
                                attempt.answers[question.id - 1] ?? "pending"
                              }
                              question={question}
                            />
                          ) : (
                            <span className="text-muted-foreground">—</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ));
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="shrink-0 px-6 pt-6 pb-4">
            <DialogTitle>Налаштувати перегляд результатів</DialogTitle>
            <DialogDescription>
              Виберіть основну спробу, порядок сортування та колонки таблиці.
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto border-y">
            <div className="space-y-5 px-6 py-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="results-main-attempt"
                  className="text-sm font-medium"
                >
                  Основна спроба
                </label>
                <Select
                  value={draft.mainAttempt}
                  onValueChange={(value) =>
                    setDraft((current) => ({
                      ...current,
                      mainAttempt: value as MainAttempt,
                    }))
                  }
                >
                  <SelectTrigger id="results-main-attempt" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="latest">Остання спроба</SelectItem>
                    <SelectItem value="highest">
                      Спроба з найвищим балом
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="results-sort" className="text-sm font-medium">
                    Сортувати за
                  </label>
                  <Select
                    value={draft.sort}
                    onValueChange={(value) =>
                      setDraft((current) => ({
                        ...current,
                        sort: value as SortKey,
                        direction:
                          value === "completed" ? "desc" : current.direction,
                      }))
                    }
                  >
                    <SelectTrigger id="results-sort" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="name">ПІБ</SelectItem>
                      <SelectItem value="score">Результат</SelectItem>
                      <SelectItem value="duration">Затрачений час</SelectItem>
                      <SelectItem value="completed">Час завершення</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="results-sort-direction"
                    className="text-sm font-medium"
                  >
                    Порядок
                  </label>
                  <Select
                    value={draft.direction}
                    onValueChange={(value) =>
                      setDraft((current) => ({
                        ...current,
                        direction: value as "asc" | "desc",
                      }))
                    }
                  >
                    <SelectTrigger id="results-sort-direction" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="asc">
                        {sortDirectionLabels[draft.sort].asc}
                      </SelectItem>
                      <SelectItem value="desc">
                        {sortDirectionLabels[draft.sort].desc}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <section className="space-y-2 border-t pt-4">
                <h3 className="text-sm font-semibold">Колонки результатів</h3>
                {(
                  [
                    ["group", "Група"],
                    ["score", "Результат"],
                    ["answers", "Правильні / неправильні / усі питання"],
                    ["outside", "Виходи з тесту та час поза ним"],
                    ["started", "Час початку"],
                    ["completed", "Час завершення"],
                    ["duration", "Затрачений час"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-3 rounded-md py-1.5 text-sm"
                  >
                    <Checkbox
                      checked={draft.columns[key]}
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
                        draft.questions.length === questionColumns.length
                      }
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          questions: questionColumns.map(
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
                      disabled={draft.questions.length === 0}
                      onClick={() =>
                        setDraft((current) => ({ ...current, questions: [] }))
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
                        checked={draft.questions.includes(question.id)}
                        onCheckedChange={(checked) =>
                          toggleQuestion(question.id, checked === true)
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
    </div>
  );
}
