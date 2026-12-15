import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  ChevronLeft,
  Clock,
  Download,
  FileText,
  MessageSquare,
  Save,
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
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/common/accordion";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/common/dialog";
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

import type {
  Assignment,
  MaterialAttachment,
  SubmissionStatus,
} from "../model/types";

import { LMS_RESOURCES } from "../model/permissions";
import { computeSubmissionStats, initialsOf } from "../model/transforms";
import { MaterialFileBlock } from "../components/material-file-block";
import { ResponsiveDateTimeInput } from "../components/responsive-date-time-input";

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
  { name: "Практична_1_Мартін.docx", size: "1,2 МБ", sizeMb: 1.2 },
  { name: "Таблиця_груп_ЛЗ.pdf", size: "842 КБ", sizeMb: 0.82 },
  { name: "Джерела.docx", size: "214 КБ", sizeMb: 0.21 },
] as const;

const SUBMISSION_FILE_GROUPS = [
  {
    label: "Таблиці",
    types: ["xls", "xlsx", "xlsm", "csv", "gsheet", "ods", "ots"],
  },
  {
    label: "Документи",
    types: [
      "doc",
      "docx",
      "epub",
      "gdoc",
      "odt",
      "ott",
      "oth",
      "pdf",
      "rtf",
      "fdb",
    ],
  },
  {
    label: "Зображення",
    types: [
      "bmp",
      "gif",
      "heic",
      "heif",
      "jpeg",
      "jpg",
      "png",
      "svg",
      "tif",
      "tiff",
      "webp",
    ],
  },
  {
    label: "Презентації",
    types: ["odp", "ppt", "pptx", "gslides"],
  },
  {
    label: "Аудіо",
    types: ["aac", "flac", "m4a", "mp3", "ogg", "wav"],
  },
  {
    label: "Відео",
    types: ["avi", "mov", "mp4", "mpeg", "webm"],
  },
  {
    label: "Архіви",
    types: ["7z", "gz", "rar", "tar", "zip"],
  },
  {
    label: "Код та інші текстові файли",
    types: ["css", "html", "js", "json", "md", "py", "xml"],
  },
] as const;

const ALL_SUBMISSION_FILE_TYPES = SUBMISSION_FILE_GROUPS.flatMap(
  (group) => group.types,
);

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
  const canEditAssignment = runtime.can(LMS_RESOURCES.assignment, "edit");
  const tabParam = searchParams.get("tab");
  const activeTab: "condition" | "submissions" | "settings" =
    tabParam === "submissions" || tabParam === "condition"
      ? tabParam
      : tabParam === "settings" && canEditAssignment
        ? "settings"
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
  const currentAssignmentId = assignment.data.id;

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
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label="До курсу"
            className="w-auto"
          >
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
                Фармакологія
                {assignment.data.dueDateEnabled === false
                  ? " · без терміну здачі"
                  : ` · Термін здачі: ${customDayjs(assignment.data.dueAt).format("D MMMM, HH:mm")}`}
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
        )
          .filter(([key]) => key !== "settings" || canEditAssignment)
          .map(([key, label]) => (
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
        <AssignmentSettings
          assignment={assignment.data}
          onSave={async (changes) => {
            const updateAssignment = runtime.repository.updateAssignment;
            if (!updateAssignment) {
              toast.error("Збереження налаштувань завдання недоступне.");
              return;
            }

            try {
              const updated = await updateAssignment(
                currentAssignmentId,
                changes,
              );
              if (!updated) throw new Error("Завдання не знайдено");
              assignment.reload();
              toast.success("Налаштування завдання збережено");
            } catch (cause) {
              toast.error(
                cause instanceof Error
                  ? cause.message
                  : "Не вдалося зберегти налаштування завдання",
              );
            }
          }}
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

          <div className="grid gap-4 md:grid-cols-[340px_minmax(0,_1fr)] md:items-start">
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

function toDateTimeLocal(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

function fromDateTimeLocal(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

function formatAssignmentFileSize(size: number) {
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} КБ`;
  }
  return `${(size / (1024 * 1024)).toFixed(1).replace(".", ",")} МБ`;
}

function AssignmentSettings({
  assignment,
  onSave,
}: {
  assignment: Assignment;
  onSave: (changes: Partial<Assignment>) => Promise<void>;
}) {
  const [title, setTitle] = React.useState(assignment.title);
  const [description, setDescription] = React.useState(assignment.description);
  const [openedAt, setOpenedAt] = React.useState(
    toDateTimeLocal(assignment.openedAt),
  );
  const [dueAt, setDueAt] = React.useState(toDateTimeLocal(assignment.dueAt));
  const [openDateEnabled, setOpenDateEnabled] = React.useState(
    assignment.openDateEnabled === true,
  );
  const [dueDateEnabled, setDueDateEnabled] = React.useState(
    assignment.dueDateEnabled === true,
  );
  const [maxScore, setMaxScore] = React.useState(
    String(assignment.maxScore ?? 12),
  );
  const [files, setFiles] = React.useState(assignment.files ?? []);
  const [maxSubmissionFiles, setMaxSubmissionFiles] = React.useState(
    String(assignment.maxSubmissionFiles ?? 3),
  );
  const [maxSubmissionSizeMb, setMaxSubmissionSizeMb] = React.useState(
    String(assignment.maxSubmissionSizeMb ?? 20),
  );
  const [allowedSubmissionExtensions, setAllowedSubmissionExtensions] =
    React.useState<string[]>(
      assignment.allowedSubmissionExtensions ?? [...ALL_SUBMISSION_FILE_TYPES],
    );
  const [draftSubmissionExtensions, setDraftSubmissionExtensions] =
    React.useState<string[]>([]);
  const [expandedSubmissionGroups, setExpandedSubmissionGroups] =
    React.useState<string[]>([]);
  const [fileTypesDialogOpen, setFileTypesDialogOpen] = React.useState(false);
  const [showOnCoursePage, setShowOnCoursePage] = React.useState(
    assignment.showOnCoursePage !== false,
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setTitle(assignment.title);
    setDescription(assignment.description);
    setOpenedAt(toDateTimeLocal(assignment.openedAt));
    setDueAt(toDateTimeLocal(assignment.dueAt));
    setOpenDateEnabled(assignment.openDateEnabled === true);
    setDueDateEnabled(assignment.dueDateEnabled === true);
    setMaxScore(String(assignment.maxScore ?? 12));
    setFiles(assignment.files ?? []);
    setMaxSubmissionFiles(String(assignment.maxSubmissionFiles ?? 3));
    setMaxSubmissionSizeMb(String(assignment.maxSubmissionSizeMb ?? 20));
    setAllowedSubmissionExtensions(
      assignment.allowedSubmissionExtensions ?? [...ALL_SUBMISSION_FILE_TYPES],
    );
    setShowOnCoursePage(assignment.showOnCoursePage !== false);
  }, [assignment]);

  const addFiles = (selected: FileList | null) => {
    if (!selected) return;
    const additions: MaterialAttachment[] = Array.from(selected).map(
      (file) => ({
        id: Date.now() + Math.floor(Math.random() * 100000),
        name: file.name,
        sizeLabel: formatAssignmentFileSize(file.size),
        url: URL.createObjectURL(file),
      }),
    );
    setFiles((current) => [...current, ...additions]);
  };

  const toggleDraftExtension = (extension: string, checked: boolean) => {
    setDraftSubmissionExtensions((current) =>
      checked
        ? current.includes(extension)
          ? current
          : [...current, extension]
        : current.filter((item) => item !== extension),
    );
  };

  const toggleDraftGroup = (
    extensions: readonly string[],
    checked: boolean,
  ) => {
    setDraftSubmissionExtensions((current) => {
      if (checked) {
        return [...new Set([...current, ...extensions])];
      }
      return current.filter((extension) => !extensions.includes(extension));
    });
  };

  const openFileTypesDialog = () => {
    setDraftSubmissionExtensions([...allowedSubmissionExtensions]);
    setFileTypesDialogOpen(true);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsedMaxScore = Number(maxScore);
    const parsedMaxSubmissionFiles = Number(maxSubmissionFiles);
    const parsedMaxSubmissionSizeMb = Number(maxSubmissionSizeMb);
    const normalizedOpenedAt = fromDateTimeLocal(openedAt);
    const normalizedDueAt = fromDateTimeLocal(dueAt);

    if (!title.trim()) {
      toast.error("Вкажіть назву завдання");
      return;
    }
    if (files.some((file) => !file.name.trim())) {
      toast.error("Вкажіть назву для кожного файлу завдання");
      return;
    }
    if (openDateEnabled && !normalizedOpenedAt) {
      toast.error("Вкажіть дату відкриття завдання");
      return;
    }
    if (dueDateEnabled && !normalizedDueAt) {
      toast.error("Вкажіть кінцевий термін здачі");
      return;
    }
    if (
      openDateEnabled &&
      dueDateEnabled &&
      new Date(normalizedDueAt) < new Date(normalizedOpenedAt)
    ) {
      toast.error("Термін здачі не може бути раніше за дату відкриття");
      return;
    }
    if (!Number.isFinite(parsedMaxScore) || parsedMaxScore < 0) {
      toast.error("Максимальна оцінка має бути невід’ємним числом");
      return;
    }
    if (
      !Number.isInteger(parsedMaxSubmissionFiles) ||
      parsedMaxSubmissionFiles < 0
    ) {
      toast.error("Максимум файлів має бути цілим числом не менше 0");
      return;
    }
    if (
      !Number.isFinite(parsedMaxSubmissionSizeMb) ||
      parsedMaxSubmissionSizeMb <= 0
    ) {
      toast.error("Максимальний розмір має бути більшим за 0 МБ");
      return;
    }

    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        description,
        openedAt: normalizedOpenedAt || assignment.openedAt,
        dueAt: normalizedDueAt || assignment.dueAt,
        openDateEnabled,
        dueDateEnabled,
        maxScore: parsedMaxScore,
        files: files.map((file) => ({ ...file, name: file.name.trim() })),
        maxSubmissionFiles: parsedMaxSubmissionFiles,
        maxSubmissionSizeMb: parsedMaxSubmissionSizeMb,
        allowedSubmissionExtensions,
        showOnCoursePage,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="space-y-4" onSubmit={(event) => void handleSubmit(event)}>
      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Загальні</h2>
        </div>
        <div className="grid gap-4 p-4">
          <div className="space-y-1.5">
            <Label htmlFor="assignment-settings-title">Назва завдання</Label>
            <Input
              id="assignment-settings-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="assignment-settings-description">
              Умова завдання
            </Label>
            <Textarea
              id="assignment-settings-description"
              rows={5}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Файли завдання</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Додайте матеріали, які знадобляться здобувачам для виконання.
          </p>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm">
              Ці файли будуть доступні на сторінці завдання.
            </p>
            <Label
              htmlFor="assignment-instruction-files"
              className="bg-background hover:bg-muted inline-flex h-10 cursor-pointer items-center rounded-md border px-3 text-sm font-medium"
            >
              Додати файли
            </Label>
            <input
              id="assignment-instruction-files"
              type="file"
              multiple
              className="sr-only"
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
          {files.length > 0 ? (
            <div className="space-y-3">
              {files.map((file) => (
                <MaterialFileBlock
                  key={file.id}
                  name={file.name}
                  sizeLabel={file.sizeLabel}
                  url={file.url}
                  onNameChange={(name) =>
                    setFiles((current) =>
                      current.map((item) =>
                        item.id === file.id ? { ...item, name } : item,
                      ),
                    )
                  }
                  action={
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      aria-label={`Видалити ${file.name}`}
                      onClick={() =>
                        setFiles((current) =>
                          current.filter((item) => item.id !== file.id),
                        )
                      }
                    >
                      <Trash2 aria-hidden="true" />
                      <span className="hidden md:inline">Видалити</span>
                    </Button>
                  }
                />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-6 text-center text-sm">
              Файли до завдання ще не додані.
            </p>
          )}
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Типи подання відповідей</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Налаштуйте файли, які здобувачі зможуть додати до своєї відповіді.
          </p>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="assignment-max-submission-files">
              Максимум файлів для завантаження
            </Label>
            <Input
              id="assignment-max-submission-files"
              type="number"
              min="0"
              step="1"
              value={maxSubmissionFiles}
              onChange={(event) => setMaxSubmissionFiles(event.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="assignment-max-submission-size">
              Макс. сумарний розмір файлів, МБ
            </Label>
            <Input
              id="assignment-max-submission-size"
              type="number"
              min="0.1"
              step="0.1"
              value={maxSubmissionSizeMb}
              onChange={(event) => setMaxSubmissionSizeMb(event.target.value)}
              required
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <p className="text-sm font-medium">Прийнятні типи файлів</p>
            <Button
              type="button"
              variant="outline"
              className="w-full justify-between sm:w-auto"
              onClick={openFileTypesDialog}
            >
              {allowedSubmissionExtensions.length ===
              ALL_SUBMISSION_FILE_TYPES.length
                ? "Усі типи файлів"
                : `Вибрано типів: ${allowedSubmissionExtensions.length}`}
              <FileText aria-hidden="true" />
            </Button>
            <div className="space-y-1 text-sm">
              {SUBMISSION_FILE_GROUPS.map((group) => {
                const selected = group.types.filter((extension) =>
                  allowedSubmissionExtensions.includes(extension),
                );
                if (selected.length === 0) return null;

                return (
                  <p key={group.label}>
                    <strong>{group.label}:</strong>{" "}
                    <span className="text-muted-foreground font-normal">
                      {selected.map((extension) => `.${extension}`).join(", ")}
                    </span>
                  </p>
                );
              })}
              {allowedSubmissionExtensions.length === 0 ? (
                <p className="text-muted-foreground">Типи файлів не вибрані.</p>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Доступність</h2>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <Checkbox
                checked={openDateEnabled}
                onCheckedChange={(checked) =>
                  setOpenDateEnabled(checked === true)
                }
              />
              Відкрити завдання з:
            </label>
            <ResponsiveDateTimeInput
              id="assignment-opened-at"
              type="datetime-local"
              value={openedAt}
              aria-label="Дата й час відкриття завдання"
              disabled={!openDateEnabled}
              onChange={setOpenedAt}
            />
          </div>
          <div className="space-y-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
              <Checkbox
                checked={dueDateEnabled}
                onCheckedChange={(checked) =>
                  setDueDateEnabled(checked === true)
                }
              />
              Кінцевий термін здачі:
            </label>
            <ResponsiveDateTimeInput
              id="assignment-due-at"
              type="datetime-local"
              value={dueAt}
              aria-label="Кінцевий термін здачі"
              disabled={!dueDateEnabled}
              onChange={setDueAt}
            />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Оцінювання</h2>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="assignment-max-score">Максимальна оцінка</Label>
            <Input
              id="assignment-max-score"
              type="number"
              min="0"
              step="any"
              value={maxScore}
              onChange={(event) => setMaxScore(event.target.value)}
              required
            />
          </div>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
        <h2 className="text-[15px] font-semibold">Видимість матеріалу</h2>
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox
            checked={showOnCoursePage}
            onCheckedChange={(checked) => setShowOnCoursePage(checked === true)}
            className="mt-0.5"
          />
          <span>
            <span className="block text-sm font-medium">
              Показувати на сторінці курсу
            </span>
            <span className="text-muted-foreground mt-1 block text-sm">
              Якщо вимкнути, завдання не відображатиметься в структурі курсу для
              здобувачів освіти, але залишиться видимим викладачам і
              адміністраторам.
            </span>
          </span>
        </label>
      </section>

      <div className="flex justify-end">
        <Button type="submit" disabled={saving || !title.trim()}>
          <Save className="size-4" aria-hidden="true" />
          Зберегти
        </Button>
      </div>

      <Dialog open={fileTypesDialogOpen} onOpenChange={setFileTypesDialogOpen}>
        <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
          <DialogHeader className="shrink-0 px-5 pt-5 pb-4 pr-14 text-left">
            <DialogTitle>Прийнятні типи файлів</DialogTitle>
            <DialogDescription>
              Виберіть формати, які здобувачі зможуть додавати до відповіді.
            </DialogDescription>
          </DialogHeader>
          <div className="flex shrink-0 flex-wrap items-center gap-2 px-5 pb-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                setExpandedSubmissionGroups(
                  SUBMISSION_FILE_GROUPS.map((group) => group.label),
                )
              }
            >
              Розгорнути всі
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setExpandedSubmissionGroups([])}
            >
              Згорнути всі
            </Button>
            <span className="text-muted-foreground ms-auto text-xs hidden sm:inline-flex">
              Вибрано {draftSubmissionExtensions.length} із{" "}
              {ALL_SUBMISSION_FILE_TYPES.length}
            </span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto border-y px-5 py-3">
            <label className="mb-2 flex min-h-10 cursor-pointer items-center gap-2 border-b pb-2 text-sm font-medium">
              <Checkbox
                checked={
                  draftSubmissionExtensions.length ===
                  ALL_SUBMISSION_FILE_TYPES.length
                    ? true
                    : draftSubmissionExtensions.length > 0
                      ? "indeterminate"
                      : false
                }
                onCheckedChange={(checked) =>
                  setDraftSubmissionExtensions(
                    checked === true ? [...ALL_SUBMISSION_FILE_TYPES] : [],
                  )
                }
                aria-label="Вибрати всі типи файлів"
              />
              Усі типи файлів
            </label>
            <Accordion
              type="multiple"
              value={expandedSubmissionGroups}
              onValueChange={setExpandedSubmissionGroups}
              className="w-full"
            >
              {SUBMISSION_FILE_GROUPS.map((group) => {
                const selectedCount = group.types.filter((extension) =>
                  draftSubmissionExtensions.includes(extension),
                ).length;

                return (
                  <AccordionItem
                    key={group.label}
                    value={group.label}
                    className="border-border border-b last:border-b-0"
                  >
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={
                          selectedCount === group.types.length
                            ? true
                            : selectedCount > 0
                              ? "indeterminate"
                              : false
                        }
                        onCheckedChange={(checked) =>
                          toggleDraftGroup(group.types, checked === true)
                        }
                        aria-label={`Вибрати всі типи: ${group.label}`}
                      />
                      <AccordionTrigger className="min-h-11 rounded-none border-0 px-2 py-2 hover:no-underline">
                        <span className="flex min-w-0 flex-1 items-center justify-between gap-3">
                          <span>{group.label}</span>
                          <span className="text-muted-foreground text-xs font-normal">
                            {selectedCount}/{group.types.length}
                          </span>
                        </span>
                      </AccordionTrigger>
                    </div>
                    <AccordionContent className="border-0 px-2 pt-1 pb-3">
                      <div className="grid grid-cols-2 gap-2 2xs:grid-cols-3">
                        {group.types.map((extension) => (
                          <label
                            key={extension}
                            className="hover:bg-muted flex min-h-10 cursor-pointer items-center gap-2 rounded-md px-2 text-sm"
                          >
                            <Checkbox
                              checked={draftSubmissionExtensions.includes(
                                extension,
                              )}
                              onCheckedChange={(checked) =>
                                toggleDraftExtension(
                                  extension,
                                  checked === true,
                                )
                              }
                            />
                            .{extension}
                          </label>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>
          <DialogFooter className="shrink-0 border-t bg-background px-5 py-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setFileTypesDialogOpen(false)}
            >
              Скасувати
            </Button>
            <Button
              type="button"
              onClick={() => {
                setAllowedSubmissionExtensions([...draftSubmissionExtensions]);
                setFileTypesDialogOpen(false);
              }}
            >
              Застосувати
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </form>
  );
}

function AssignmentOverview({ assignment }: { assignment: Assignment }) {
  const [uploadedFiles, setUploadedFiles] = React.useState<
    Array<{ name: string; size: string; sizeMb: number }>
  >([]);
  const [comment, setComment] = React.useState("");
  const [isSubmitted, setIsSubmitted] = React.useState(false);

  const maxSubmissionFiles = assignment.maxSubmissionFiles ?? 3;
  const maxSubmissionSizeMb = assignment.maxSubmissionSizeMb ?? 20;
  const allowedExtensions = assignment.allowedSubmissionExtensions ?? [
    ...ALL_SUBMISSION_FILE_TYPES,
  ];
  const totalUploadedSizeMb = uploadedFiles.reduce(
    (total, file) => total + file.sizeMb,
    0,
  );

  const handleFileUpload = () => {
    if (uploadedFiles.length >= maxSubmissionFiles) return;
    if (allowedExtensions.length === 0) {
      toast.error("Для подання не дозволено жодного типу файлів");
      return;
    }

    const mockFile = MOCK_SUBMISSION_FILES[uploadedFiles.length];
    const mockExtension = mockFile?.name.split(".").pop()?.toLowerCase();
    const nextFile =
      mockFile && mockExtension && allowedExtensions.includes(mockExtension)
        ? mockFile
        : {
            name: `Відповідь_${uploadedFiles.length + 1}.${allowedExtensions[0]}`,
            size: "480 КБ",
            sizeMb: 0.47,
          };

    if (totalUploadedSizeMb + nextFile.sizeMb > maxSubmissionSizeMb) {
      toast.error("Перевищено максимальний сумарний розмір файлів");
      return;
    }

    setUploadedFiles((current) => [...current, nextFile]);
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
            {(assignment.files ?? []).map((file) => (
              <MaterialFileBlock
                key={file.id}
                name={file.name}
                sizeLabel={file.sizeLabel}
                url={file.url}
              />
            ))}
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
            {!isSubmitted &&
            uploadedFiles.length < maxSubmissionFiles &&
            allowedExtensions.length > 0 ? (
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
                <span className="text-xs">
                  Макс. {maxSubmissionFiles} файлів · до {maxSubmissionSizeMb}{" "}
                  МБ загалом
                </span>
              </button>
            ) : null}
            {!isSubmitted && allowedExtensions.length === 0 ? (
              <p className="text-muted-foreground text-sm">
                Викладач не дозволив завантаження файлів. Ви можете залишити
                коментар.
              </p>
            ) : null}
            {!isSubmitted &&
            maxSubmissionFiles === 0 &&
            allowedExtensions.length > 0 ? (
              <p className="text-muted-foreground text-sm">
                Завантаження файлів для відповіді вимкнено. Ви можете залишити
                коментар.
              </p>
            ) : null}
            {!isSubmitted &&
            uploadedFiles.length >= maxSubmissionFiles &&
            maxSubmissionFiles > 0 ? (
              <p className="text-muted-foreground text-sm">
                Досягнуто максимальну кількість файлів для подання.
              </p>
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
            {assignment.openDateEnabled !== false ? (
              <div className="flex items-center justify-between gap-3 py-2">
                <dt className="text-muted-foreground">Відкрито</dt>
                <dd>
                  {customDayjs(assignment.openedAt).format("D MMMM, HH:mm")}
                </dd>
              </div>
            ) : null}
            {assignment.dueDateEnabled !== false ? (
              <>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Термін здачі</dt>
                  <dd>
                    {customDayjs(assignment.dueAt).format("D MMMM, HH:mm")}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Залишилось</dt>
                  <dd>
                    <Badge variant="warning">
                      <Clock aria-hidden="true" />2 дні 4 год
                    </Badge>
                  </dd>
                </div>
              </>
            ) : null}
            <div className="flex items-center justify-between gap-3 py-2">
              <dt className="text-muted-foreground">Макс. бал</dt>
              <dd>{assignment.maxScore}</dd>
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
