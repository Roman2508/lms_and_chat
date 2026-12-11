import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  ChevronLeft,
  Clock,
  Download,
  FileText,
  MessageSquare,
  Send,
  Trash2,
  Upload,
} from "lucide-react";
import * as React from "react";
import { useForm } from "react-hook-form";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { z } from "zod";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import { Input } from "@/components/ui/common/input";
import { Label } from "@/components/ui/common/label";
import { Avatar, AvatarFallback } from "@/components/ui/common/avatar";
import { Textarea } from "@/components/ui/common/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/common/tooltip";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { customDayjs } from "@/lib/dayjs";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import type { Assignment, SubmissionStatus } from "../model/types";

import { LMS_RESOURCES } from "../model/permissions";
import { computeSubmissionStats, initialsOf } from "../model/transforms";

const gradeSchema = z.object({
  score: z
    .number({
      required_error: "Введіть число",
      invalid_type_error: "Введіть число",
    })
    .min(0, "Бал не може бути меншим за 0")
    .max(100, "Бал не може бути більшим за 100"),
  feedback: z.string().trim(),
});

type GradeFormValues = z.infer<typeof gradeSchema>;

type PrivateComment = {
  author: "teacher" | "student";
  text: string;
  time: string;
};

const DEMO_PRIVATE_COMMENTS: PrivateComment[] = [
  {
    author: "student",
    text: "Доброго дня! Додала джерела окремим файлом.",
    time: "09:42",
  },
  {
    author: "teacher",
    text: "Дякую, перевірю роботу сьогодні.",
    time: "10:05",
  },
  {
    author: "student",
    text: "Буду вдячна за коментарі до таблиці.",
    time: "10:18",
  },
];

function studentShortName(name: string) {
  const [surname, ...givenNames] = name.trim().split(/\s+/);
  if (!surname) return "Студент";
  const initials = givenNames
    .map((part) => `${part[0]?.toUpperCase() ?? ""}.`)
    .join(" ");
  return initials ? `${surname} ${initials}` : surname;
}

const STATUS_LABEL = {
  not_submitted: "Не здано",
  submitted: "Очікує перевірки",
  graded: "Оцінено",
  returned: "Оцінено",
} as const;

const MOCK_SUBMISSION_FILES = [
  { name: "Практична_1_Мартін.docx", size: "1,2 МБ" },
  { name: "Таблиця_груп_ЛЗ.pdf", size: "842 КБ" },
  { name: "Джерела.docx", size: "214 КБ" },
] as const;

function fileTypeLabel(name: string) {
  const extension = name.split(".").pop()?.toUpperCase() ?? "FILE";
  return extension === "DOCX" || extension === "DOC"
    ? "DOC"
    : extension === "XLSX" || extension === "XLS"
      ? "XLS"
      : extension === "PPTX" || extension === "PPT"
        ? "PPT"
        : extension === "JPG" || extension === "JPEG" || extension === "PNG"
          ? "IMG"
          : extension === "PDF"
            ? "PDF"
            : extension;
}

function fileTypeClass(label: string) {
  return (
    {
      DOC: "bg-blue-100 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
      PDF: "bg-red-100 text-red-600 dark:bg-red-950/50 dark:text-red-300",
      XLS: "bg-green-100 text-green-600 dark:bg-green-950/50 dark:text-green-300",
      PPT: "bg-orange-100 text-orange-600 dark:bg-orange-950/50 dark:text-orange-300",
      IMG: "bg-violet-100 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300",
    }[label] ?? "bg-muted text-muted-foreground"
  );
}

/**
 * Екран оцінювання — `R.grading` референсу:
 * список робіт ліворуч, робота в центрі, оцінка та приватні коментарі праворуч.
 */
export function AssignmentPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const numericId = Number(assignmentId);
  const [searchParams, setSearchParams] = useSearchParams();

  const assignment = useAsyncData(
    () => runtime.repository.getAssignment(numericId),
    [runtime, numericId],
  );
  const submissions = useAsyncData(
    () => runtime.repository.listSubmissions(numericId),
    [runtime, numericId],
  );

  const [selectedId, setSelectedId] = React.useState<number | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(new Set());
  const [privateComment, setPrivateComment] = React.useState("");
  const [privateComments, setPrivateComments] = React.useState<
    PrivateComment[]
  >(DEMO_PRIVATE_COMMENTS);
  const [statusFilter, setStatusFilter] = React.useState<
    "all" | "graded" | "submitted" | "not_submitted"
  >("all");
  const [groupFilter, setGroupFilter] = React.useState("all");
  const [sortMode, setSortMode] = React.useState<"status" | "name">("status");
  const tabParam = searchParams.get("tab");
  const activeTab: "condition" | "submissions" | "settings" =
    tabParam === "submissions" ||
    tabParam === "settings" ||
    tabParam === "condition"
      ? tabParam
      : "condition";

  const setActiveTab = (tab: "condition" | "submissions" | "settings") => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", tab);
    setSearchParams(nextParams, { replace: true });
  };

  const form = useForm<GradeFormValues>({
    resolver: zodResolver(gradeSchema),
    defaultValues: { score: 0, feedback: "" },
  });

  const canGrade = runtime.can(LMS_RESOURCES.grade, "edit");

  const items = submissions.data ?? [];
  const stats = computeSubmissionStats(items);
  const groups = [
    ...new Set(
      items
        .map((item) => item.student.student?.group.name)
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort((a, b) => a.localeCompare(b, "uk"));
  const visible = items
    .filter((item) => {
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "graded"
          ? item.status === "graded" || item.status === "returned"
          : item.status === statusFilter);
      const matchesGroup =
        groupFilter === "all" ||
        item.student.student?.group.name === groupFilter;
      return matchesStatus && matchesGroup;
    })
    .sort((a, b) => a.student.name.localeCompare(b.student.name, "uk"));
  const selected =
    items.find((item) => item.id === selectedId) ?? visible[0] ?? null;
  const allVisibleSelected =
    visible.length > 0 &&
    visible.every((submission) => selectedIds.has(submission.id));

  const toggleSubmission = (submissionId: number, checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(submissionId);
      else next.delete(submissionId);
      return next;
    });
  };

  const toggleAllVisible = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      visible.forEach((submission) =>
        checked ? next.add(submission.id) : next.delete(submission.id),
      );
      return next;
    });
  };

  const statusGroups: {
    key: string;
    label: string;
    statuses: SubmissionStatus[];
  }[] = [
    { key: "submitted", label: "Очікують перевірки", statuses: ["submitted"] },
    { key: "graded", label: "Оцінено", statuses: ["graded", "returned"] },
    { key: "not_submitted", label: "Не здано", statuses: ["not_submitted"] },
  ] as const;

  if (!runtime.can(LMS_RESOURCES.assignment, "read")) {
    return <ForbiddenState />;
  }

  if (assignment.status === "loading" || submissions.status === "loading") {
    return <LoadingState label="Завантаження робіт…" />;
  }

  if (assignment.status === "error") {
    return (
      <ErrorState
        description={assignment.error?.message}
        onRetry={assignment.reload}
      />
    );
  }

  if (!assignment.data) {
    return <EmptyState title="Завдання не знайдено" />;
  }

  const onSubmit = form.handleSubmit(async (values) => {
    if (!selected) {
      toast.error("Оберіть роботу студента");
      return;
    }

    try {
      await runtime.repository.gradeSubmission({
        submissionId: selected.id,
        score: values.score,
        feedback: privateComment.trim(),
      });
      toast.success("Оцінку повернуто студенту");
      submissions.reload();
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Не вдалося зберегти оцінку",
      );
    }
  });

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start gap-2">
        <div className="flex items-start md:gap-2 flex-col md:flex-row">
          <Button asChild variant="ghost" size="icon" aria-label="До курсу" className="w-auto">
            <Link to="/lms/courses/1">
              <ChevronLeft aria-hidden="true" />
              <span className="inline md:hidden">До курсу</span>
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight">
              {assignment.data.title}
            </h1>
            <div className="flex min-w-0 items-center justify-start gap-2 md:block">
              <p className="text-muted-foreground min-w-0 text-sm">
                Фармакологія · Термін здачі:{" "}
                {customDayjs(assignment.data.dueAt).format("D MMMM, HH:mm")}
              </p>
              <Badge variant="warning" className="shrink-0 md:hidden">
                <Clock aria-hidden="true" />
                {selected ? STATUS_LABEL[selected.status] : "Очікує робіт"}
              </Badge>
            </div>
          </div>
        </div>
        <Badge variant="warning" className="ms-auto hidden md:flex">
          <Clock aria-hidden="true" />
          {selected ? STATUS_LABEL[selected.status] : "Очікує робіт"}
        </Badge>
      </header>

      <div className="assignment-tabs touch-pan-x overscroll-x-contain border-border flex h-10 gap-1 overflow-x-auto overflow-y-hidden border-b">
        {(
          [
            ["condition", "Умова завдання"],
            ["submissions", "Роботи студентів"],
            ["settings", "Налаштування"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            aria-current={activeTab === key ? "page" : undefined}
            className={cn(
              "text-muted-foreground -mb-px flex h-10 shrink-0 items-center border-b-[3px] border-transparent px-4 text-sm font-semibold whitespace-nowrap",
              activeTab === key
                ? "border-primary text-primary"
                : "hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === "settings" ? (
        <EmptyState
          title="Налаштування завдання"
          description="Налаштування будуть доступні пізніше."
        />
      ) : activeTab === "condition" ? (
        <AssignmentOverview assignment={assignment.data} />
      ) : (
        <div className="space-y-4">
          <div className="grid gap-2 xs:grid-cols-2 md:grid-cols-4">
            {(
              [
                ["all", "Усі", stats.total],
                [
                  "submitted",
                  "Очікують перевірки",
                  stats.submitted - stats.graded,
                ],
                ["graded", "Оцінено", stats.graded],
                ["not_submitted", "Не здано", stats.total - stats.submitted],
              ] as const
            ).map(([key, label, count]) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                aria-pressed={statusFilter === key}
                className={cn(
                  "bg-card flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left shadow-sm transition-colors",
                  statusFilter === key
                    ? "border-primary bg-primary-light"
                    : "hover:border-primary/50",
                )}
              >
                <span
                  className={cn(
                    "text-xs font-semibold",
                    statusFilter === key
                      ? "text-primary"
                      : "text-muted-foreground",
                  )}
                >
                  {label}
                </span>
                <span
                  className={cn(
                    "text-base font-bold",
                    statusFilter === key ? "text-primary" : "text-foreground",
                  )}
                >
                  {count}
                </span>
              </button>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-[300px_minmax(0,_1fr)] md:items-start">
            <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
              <div className="border-border flex items-center gap-2 border-b px-3 py-2.5">
                <Checkbox
                  className="bg-card data-[state=checked]:bg-primary dark:bg-white dark:data-[state=checked]:bg-primary"
                  checked={allVisibleSelected}
                  onCheckedChange={(checked) =>
                    toggleAllVisible(checked === true)
                  }
                  aria-label="Вибрати всіх студентів"
                />
                <b className="flex-1 text-sm">Усі студенти</b>
                <span className="text-muted-foreground text-xs">
                  {visible.length}
                </span>
              </div>

              <div className="border-border grid grid-cols-2 gap-2 border-b p-2">
                <Select
                  value={sortMode}
                  onValueChange={(value) =>
                    setSortMode(value as "status" | "name")
                  }
                >
                  <SelectTrigger size="sm" className="!h-8 w-full text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="status">За статусом</SelectItem>
                    <SelectItem value="name">За алфавітом</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={groupFilter} onValueChange={setGroupFilter}>
                  <SelectTrigger size="sm" className="!h-8 w-full text-xs">
                    <SelectValue placeholder="Усі групи" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Усі групи</SelectItem>
                    {groups.map((group) => (
                      <SelectItem key={group} value={group}>
                        {group}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="max-h-[360px] md:max-h-[520px] overflow-y-auto">
                {visible.length === 0 ? (
                  <p className="text-muted-foreground p-6 text-center text-sm">
                    Робіт немає
                  </p>
                ) : sortMode === "status" ? (
                  statusGroups.map((group) => {
                    const groupItems = visible.filter((submission) =>
                      group.statuses.includes(submission.status),
                    );
                    if (!groupItems.length) return null;
                    return (
                      <React.Fragment key={group.key}>
                        <div className="bg-muted text-muted-foreground px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide">
                          {group.label} · {groupItems.length}
                        </div>
                        {groupItems.map((submission) => (
                          <button
                            key={submission.id}
                            type="button"
                            onClick={() => setSelectedId(submission.id)}
                            aria-pressed={selected?.id === submission.id}
                            className={cn(
                              "flex w-full items-center gap-2.5 border-l-[3px] px-3 py-2.5 text-left transition-colors",
                              selected?.id === submission.id
                                ? "border-primary bg-primary-light"
                                : "border-transparent hover:bg-neutral-light",
                            )}
                          >
                            <Checkbox
                              className="bg-card data-[state=checked]:bg-primary dark:bg-white dark:data-[state=checked]:bg-primary"
                              checked={selectedIds.has(submission.id)}
                              onCheckedChange={(checked) =>
                                toggleSubmission(
                                  submission.id,
                                  checked === true,
                                )
                              }
                              onClick={(event) => event.stopPropagation()}
                              aria-label={`Вибрати ${submission.student.name}`}
                            />
                            <Avatar className="size-[22px] text-[9.5px]">
                              <AvatarFallback className="text-[9px] sm:text-[9px]">
                                {initialsOf(submission.student.name)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold">
                                {submission.student.name}
                              </span>
                              <span className="text-muted-foreground block truncate text-xs">
                                {STATUS_LABEL[submission.status]}
                              </span>
                            </span>
                            {submission.files.length > 0 ||
                            submission.score !== null ? (
                              <span
                                className={cn(
                                  "flex shrink-0",
                                  submission.score !== null
                                    ? "flex-col items-end gap-0.5"
                                    : "items-center",
                                )}
                              >
                                {submission.files.length > 0 ? (
                                  <span
                                    className="text-muted-foreground inline-flex items-center gap-1 text-xs"
                                    title={`${submission.files.length} ${submission.files.length === 1 ? "файл" : "файли"}`}
                                  >
                                    <FileText
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    {submission.files.length}
                                  </span>
                                ) : null}
                                {submission.score !== null ? (
                                  <b className="text-xs">
                                    {submission.score}/100
                                  </b>
                                ) : null}
                              </span>
                            ) : null}
                          </button>
                        ))}
                      </React.Fragment>
                    );
                  })
                ) : (
                  visible.map((submission) => (
                    <button
                      key={submission.id}
                      type="button"
                      onClick={() => setSelectedId(submission.id)}
                      aria-pressed={selected?.id === submission.id}
                      className={cn(
                        "flex w-full items-center gap-2.5 border-l-[3px] px-3 py-2.5 text-left transition-colors",
                        selected?.id === submission.id
                          ? "border-primary bg-primary-light"
                          : "border-transparent hover:bg-neutral-light",
                      )}
                    >
                      <Checkbox
                        className="bg-card data-[state=checked]:bg-primary dark:bg-white dark:data-[state=checked]:bg-primary"
                        checked={selectedIds.has(submission.id)}
                        onCheckedChange={(checked) =>
                          toggleSubmission(submission.id, checked === true)
                        }
                        onClick={(event) => event.stopPropagation()}
                        aria-label={`Вибрати ${submission.student.name}`}
                      />
                      <Avatar className="size-[22px] text-[9.5px]">
                        <AvatarFallback className="text-[9px] sm:text-[9px]">
                          {initialsOf(submission.student.name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {submission.student.name}
                        </span>
                        <span className="text-muted-foreground block truncate text-xs">
                          {STATUS_LABEL[submission.status]}
                        </span>
                      </span>
                      {submission.files.length > 0 ||
                      submission.score !== null ? (
                        <span
                          className={cn(
                            "flex shrink-0",
                            submission.score !== null
                              ? "flex-col items-end gap-0.5"
                              : "items-center",
                          )}
                        >
                          {submission.files.length > 0 ? (
                            <span
                              className="text-muted-foreground inline-flex items-center gap-1 text-xs"
                              title={`${submission.files.length} ${submission.files.length === 1 ? "файл" : "файли"}`}
                            >
                              <FileText
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              {submission.files.length}
                            </span>
                          ) : null}
                          {submission.score !== null ? (
                            <b className="text-xs">{submission.score}/100</b>
                          ) : null}
                        </span>
                      ) : null}
                    </button>
                  ))
                )}
              </div>
            </div>
            <div className="grid gap-4 3xl:grid-cols-[minmax(0,1fr)_320px] 3xl:grid-rows-[auto_auto]">
              <div className="bg-card overflow-hidden rounded-2xl border shadow-sm 3xl:col-start-2 3xl:row-start-1">
                <div className="border-border flex items-center gap-2 border-b px-4 py-3">
                  <h2 className="text-[15px] font-semibold">Оцінка</h2>
                  {selected?.status === "graded" ||
                  selected?.status === "returned" ? (
                    <Badge variant="success" className="ms-auto">
                      Повернено
                    </Badge>
                  ) : null}
                </div>
                <div className="p-4">
                  {canGrade ? (
                    <form className="space-y-3" onSubmit={onSubmit} noValidate>
                      <div className="flex items-center justify-between gap-3 3xl:block 3xl:space-y-3">
                        <div className="flex items-center gap-2">
                          <Input
                            id="score"
                            type="number"
                            min={0}
                            max={100}
                            aria-label="Оцінка"
                            aria-invalid={Boolean(form.formState.errors.score)}
                            className="w-24 text-center text-lg font-bold"
                            {...form.register("score", { valueAsNumber: true })}
                          />
                          <span className="text-muted-foreground">/ 100</span>
                        </div>
                        <Button
                          type="submit"
                          variant="primary"
                          className="!bg-primary !text-primary-foreground hover:!bg-primary-hover active:!bg-primary-hover w-auto shrink-0 3xl:w-full"
                          disabled={form.formState.isSubmitting}
                        >
                          {form.formState.isSubmitting
                            ? "Збереження…"
                            : "Повернути"}
                        </Button>
                      </div>
                      {form.formState.errors.score ? (
                        <p className="text-destructive text-xs">
                          {form.formState.errors.score.message}
                        </p>
                      ) : null}
                    </form>
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      Ваша роль не дозволяє виставляти оцінки. Зверніться до
                      викладача курсу.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4 3xl:col-start-1 3xl:row-span-2 3xl:row-start-1">
                <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
                  <div className="border-border flex flex-wrap items-center gap-2 border-b px-4 py-3">
                    <span className="bg-primary-light text-primary grid size-8 place-items-center rounded-full text-[11px] font-bold">
                      {selected ? initialsOf(selected.student.name) : "—"}
                    </span>
                    <h2 className="text-[15px] font-semibold">
                      {selected?.student.name ?? "Роботу не вибрано"}
                    </h2>
                    {selected ? (
                      <Badge
                        variant={
                          selected.status === "graded"
                            ? "success"
                            : selected.status === "submitted"
                              ? "warning"
                              : "secondary"
                        }
                        className="ms-auto"
                      >
                        {STATUS_LABEL[selected.status]}
                      </Badge>
                    ) : null}
                  </div>

                  <div className="p-4">
                    {!selected ? (
                      <p className="text-muted-foreground py-10 text-center text-sm">
                        Оберіть роботу студента у списку ліворуч.
                      </p>
                    ) : selected.files.length === 0 ? (
                      <div className="text-muted-foreground py-12 text-center">
                        <h3 className="text-foreground text-base font-semibold">
                          {selected.student.name} ще не здав(ла) роботу
                        </h3>
                        <p className="text-sm">Файлів для перегляду немає</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-muted-foreground text-sm">
                          Здано:{" "}
                          {selected.submittedAt
                            ? customDayjs(selected.submittedAt).format(
                                "D MMMM, HH:mm",
                              )
                            : "—"}
                          {selected.late ? " · пізніше терміну" : ""}
                        </p>

                        {selected.files.map((file) => {
                          const typeLabel = fileTypeLabel(file.name);
                          return (
                            <Link
                              key={file.id}
                              to={`/lms/courses/1/assignments/${numericId}/review?${new URLSearchParams(
                                {
                                  studentId: String(selected.id),
                                  fileId: String(file.id),
                                  status: statusFilter,
                                  group: groupFilter,
                                  sort: sortMode,
                                },
                              ).toString()}`}
                              className="border-border hover:border-primary flex cursor-pointer items-center 4xl:gap-3 overflow-hidden rounded-xl border transition-colors"
                            >
                              <span
                                className={cn(
                                  "grid w-[60px] 4xl:w-[92px] place-items-center self-stretch py-5 text-xs font-bold",
                                  fileTypeClass(typeLabel),
                                )}
                              >
                                {typeLabel}
                              </span>
                              <span className="min-w-0 flex-1 px-2 3xl:px-3.5 py-2 3xl:py-2.5">
                                <b className="block truncate text-sm 3xl:text-base">
                                  {file.name}
                                </b>
                                <span className="text-muted-foreground block text-xs">
                                  {file.sizeLabel}
                                </span>
                              </span>
                            </Link>
                          );
                        })}

                        {selected.comment ? (
                          <div className="bg-muted rounded-xl p-3 text-sm">
                            <b>Коментар студента:</b> {selected.comment}
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-4 3xl:col-start-2 3xl:row-start-2">
                <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
                  <div className="border-border flex items-center gap-2 border-b px-4 py-3">
                    <h2 className="text-[15px] font-semibold">
                      Приватні коментарі
                    </h2>
                    {runtime.openChat ? (
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="ms-auto size-8"
                            aria-label="Відкрити в чаті"
                            onClick={() =>
                              runtime.openChat?.({
                                userId: selected?.student.id,
                              })
                            }
                          >
                            <MessageSquare aria-hidden="true" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Відкрити в чаті</TooltipContent>
                      </Tooltip>
                    ) : null}
                  </div>
                  <div className="space-y-2 pl-4">
                    <div className="max-h-64 space-y-2 pt-2 pr-4 overflow-y-auto">
                      {[
                        ...privateComments,
                        ...(selected?.feedback
                          ? [
                              {
                                author: "teacher" as const,
                                text: selected.feedback,
                                time: "щойно",
                              },
                            ]
                          : []),
                      ].map((comment, index) => (
                        <div
                          key={`${comment.time}-${index}`}
                          className={cn(
                            "rounded-xl p-3 text-sm",
                            comment.author === "teacher"
                              ? "bg-primary-light text-primary"
                              : "bg-muted text-foreground",
                          )}
                        >
                          <div className="text-xs font-bold">
                            {comment.author === "teacher"
                              ? "Ви"
                              : studentShortName(
                                  selected?.student.name ?? "",
                                )}{" "}
                            · {comment.time}
                          </div>
                          {comment.text}
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-2 pr-4 pb-4">
                      <Input
                        value={privateComment}
                        onChange={(event) =>
                          setPrivateComment(event.target.value)
                        }
                        placeholder={
                          selected ? `Ваш коментар…` : "Оберіть студента…"
                        }
                        aria-label="Приватний коментар"
                        disabled={!selected}
                      />
                      <Button
                        type="button"
                        variant="primary"
                        className="!bg-primary !text-primary-foreground hover:!bg-primary-hover active:!bg-primary-hover"
                        size="icon"
                        aria-label="Надіслати коментар"
                        disabled={!selected || !privateComment.trim()}
                        onClick={() => {
                          setPrivateComments((comments) => [
                            ...comments,
                            {
                              author: "teacher",
                              text: privateComment.trim(),
                              time: "щойно",
                            },
                          ]);
                          setPrivateComment("");
                        }}
                      >
                        <Send aria-hidden="true" />
                      </Button>
                    </div>

                    {/* <div className="text-muted-foreground flex items-center gap-1.5 pt-1 text-xs">
                <Check className="size-3.5" aria-hidden="true" />
                Коментарі видно лише викладачу та студенту
              </div> */}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AssignmentOverview({ assignment }: { assignment: Assignment }) {
  const [uploadedFiles, setUploadedFiles] = React.useState<
    Array<{ name: string; size: string }>
  >([]);
  const [comment, setComment] = React.useState("");
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const handleFileUpload = () => {
    setUploadedFiles((files) => {
      if (files.length >= MOCK_SUBMISSION_FILES.length) return files;
      return [...files, MOCK_SUBMISSION_FILES[files.length]];
    });
  };

  const handleSubmission = () => {
    if (!uploadedFiles.length && !comment.trim()) {
      toast.error("Додайте файл або коментар");
      return;
    }
    setIsSubmitted(true);
    toast.success("Роботу здано на оцінювання");
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_270px] 2xl:grid-cols-[minmax(0,1fr)_310px]">
      <div className="space-y-4">
        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-border border-b px-4 py-3">
            <h2 className="text-[15px] font-semibold">Завдання</h2>
          </div>
          <div className="space-y-3 p-4">
            <p className="text-sm">{assignment.description}</p>
            <div className="bg-muted flex flex-wrap items-center gap-3 rounded-[10px] border p-3">
              <FileText
                className="text-muted-foreground size-5"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <b className="block truncate text-sm">Методичні вказівки.pdf</b>
                <span className="text-muted-foreground block text-xs">
                  380 КБ
                </span>
              </span>
              <Button type="button" variant="outline" size="sm">
                <Download aria-hidden="true" />
                <span className="hidden md:inline">Завантажити</span>
              </Button>
            </div>
          </div>
        </div>

        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-border flex items-center gap-2 border-b px-4 py-3">
            <h2 className="text-[15px] font-semibold">Ваше подання</h2>
            <Badge
              variant={isSubmitted ? "success" : "secondary"}
              className="ms-auto"
            >
              {isSubmitted ? "Подано" : "Чернетка"}
            </Badge>
          </div>
          <div className="p-4">
            {!isSubmitted ? (
              <button
                type="button"
                onClick={handleFileUpload}
                className="border-border text-muted-foreground hover:border-primary hover:bg-primary-light hover:text-primary flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed p-6 text-center transition-colors"
              >
                <Upload className="size-6" aria-hidden="true" />
                <span className="text-sm font-semibold">
                  {uploadedFiles.length
                    ? "Додати ще файл"
                    : "Перетягніть файли сюди або натисніть, щоб вибрати"}
                </span>
                <span className="text-xs">Макс. 3 файли · до 20 МБ</span>
              </button>
            ) : null}
            {uploadedFiles.map((file, index) => (
              <div
                key={file.name}
                className="bg-muted mt-3 flex items-center gap-3 rounded-[10px] border p-3"
              >
                <FileText
                  className="text-muted-foreground size-5"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{file.name}</b>
                  <span className="text-muted-foreground block text-xs">
                    {isSubmitted ? "Подано" : `Завантажено · ${file.size}`}
                  </span>
                </span>
                {!isSubmitted ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Видалити файл ${file.name}`}
                    onClick={() =>
                      setUploadedFiles((files) =>
                        files.filter((_, fileIndex) => fileIndex !== index),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                ) : null}
              </div>
            ))}
            <div className="space-y-1.5 mt-6 mb-4">
              <Label htmlFor="assignment-comment">Коментар до подання</Label>
              <Textarea
                id="assignment-comment"
                rows={3}
                className="bg-transparent"
                value={comment}
                disabled={isSubmitted}
                onChange={(event) => setComment(event.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                variant={isSubmitted ? "outline" : "primary"}
                onClick={() =>
                  isSubmitted ? setIsSubmitted(false) : handleSubmission()
                }
              >
                {isSubmitted ? "Редагувати подання" : "Здати роботу"}
              </Button>
            </div>
          </div>
        </div>

        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-border border-b px-4 py-3">
            <h2 className="text-[15px] font-semibold">Відгук викладача</h2>
          </div>
          <div className="text-muted-foreground p-6 text-center text-sm">
            Роботу ще не оцінено — відгук і бал з&apos;являться тут
          </div>
        </div>
      </div>

      <aside className="space-y-4">
        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-border border-b px-4 py-3">
            <h2 className="text-[15px] font-semibold">Інформація</h2>
          </div>
          <dl className="divide-border divide-y px-4 py-1 text-sm">
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Відкрито</dt>
              <dd>
                {customDayjs(assignment.openedAt).format("D MMMM, HH:mm")}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Термін здачі</dt>
              <dd>{customDayjs(assignment.dueAt).format("D MMMM, HH:mm")}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Залишилось</dt>
              <dd>
                <Badge variant="warning">
                  <Clock aria-hidden="true" />2 дні 4 год
                </Badge>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Макс. бал</dt>
              <dd>{assignment.maxScore}</dd>
            </div>
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Спроб</dt>
              <dd>{assignment.attempts}</dd>
            </div>
          </dl>
        </div>

        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          <div className="border-border border-b px-4 py-3">
            <h2 className="text-[15px] font-semibold">Критерії оцінювання</h2>
          </div>
          <div className="divide-border divide-y px-4">
            {assignment.criteria.map((criterion) => (
              <div
                key={criterion.label}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <span className="text-muted-foreground">{criterion.label}</span>
                <b>{criterion.weight}</b>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
