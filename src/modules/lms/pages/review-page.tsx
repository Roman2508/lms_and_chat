import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  File,
  MessageSquare,
  MoreHorizontal,
  Send,
  X,
} from "lucide-react";
import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";

import type { LmsModuleRuntime } from "@/integration/contracts";

import {
  FilePreview,
  PreviewToolbar,
} from "@/components/ui/custom/file-preview/file-preview";
import { previewSamples } from "@/mocks/fixtures/lms/preview-files";
import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import { Input } from "@/components/ui/common/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/common/popover";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/common/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/common/tooltip";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import type { Submission, SubmissionStatus } from "../model/types";
import { LMS_RESOURCES } from "../model/permissions";

function FileIcon({ name }: { name: string }) {
  const label = fileTypeLabel(name);
  const extension = name.slice(name.lastIndexOf(".") + 1);
  return (
    <span
      className={cn(
        "grid size-8 shrink-0 place-items-center rounded-md text-[10px] font-bold",
        fileTypeClass(label),
      )}
      title={
        label === "FILE"
          ? extension && name.lastIndexOf(".") > 0
            ? "." + extension
            : "Файл без розширення"
          : undefined
      }
    >
      {label === "FILE" ? <File className="size-4" aria-hidden /> : label}
    </span>
  );
}

function fileTypeLabel(name: string) {
  const dot = name.lastIndexOf(".");
  const extension = dot > 0 ? name.slice(dot + 1).toUpperCase() : "";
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
            : "FILE";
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

function fileTypeDescription(label: string) {
  return (
    {
      DOC: "Документ Word",
      PDF: "PDF-документ",
      XLS: "Таблиця Excel",
      PPT: "Презентація",
      IMG: "Зображення",
    }[label] ?? "Файл"
  );
}

/**
 * Екран перегляду роботи — `R.review` референсу:
 * попередній перегляд файлу, навігація по студентах, панель оцінки.
 */
export function ReviewPage({
  runtime,
  work,
}: {
  runtime: LmsModuleRuntime;
  work?: {
    submission: Submission;
    maxScore: number;
    navigation: React.ReactNode;
    back: string;
    onSaved: () => void;
  };
}) {
  const [saving, setSaving] = React.useState(false);
  const { assignmentId, courseId } = useParams();
  const numericId = Number(assignmentId);
  const [searchParams, setSearchParams] = useSearchParams();

  const submissions = useAsyncData(
    () =>
      work
        ? Promise.resolve([work.submission])
        : runtime.repository.listSubmissions(numericId),
    [runtime, numericId],
  );
  const requestedStudentId = Number(searchParams.get("studentId"));
  const requestedFileId = Number(searchParams.get("fileId"));
  const [studentPickerOpen, setStudentPickerOpen] = React.useState(false);
  const [scoreDraft, setScoreDraft] = React.useState<number | null | undefined>(
    undefined,
  );
  const [mobilePanelOpen, setMobilePanelOpen] = React.useState(false);

  if (!runtime.can(LMS_RESOURCES.grade, "read")) {
    return <ForbiddenState />;
  }

  if (submissions.status === "loading") {
    return <LoadingState label="Завантаження роботи…" />;
  }

  if (submissions.status === "error") {
    return (
      <ErrorState
        description={submissions.error?.message}
        onRetry={submissions.reload}
      />
    );
  }

  const items = work ? [work.submission] : (submissions.data ?? []);

  if (items.length === 0) {
    return (
      <EmptyState
        title="Робіт немає"
        description="Студенти ще не здали роботу."
      />
    );
  }

  const rawStatusFilter = searchParams.get("status");
  const statusFilter: "all" | "graded" | "submitted" | "not_submitted" =
    rawStatusFilter === "graded" ||
    rawStatusFilter === "submitted" ||
    rawStatusFilter === "not_submitted"
      ? rawStatusFilter
      : "all";
  const groupFilter = searchParams.get("group") ?? "all";
  const sortMode = searchParams.get("sort") === "name" ? "name" : "status";
  const groups = [
    ...new Set(
      items
        .map((item) => item.student.student?.group.name)
        .filter((value): value is string => Boolean(value)),
    ),
  ].sort((a, b) => a.localeCompare(b, "uk"));
  const statusRank: Record<SubmissionStatus, number> = {
    submitted: 0,
    graded: 1,
    returned: 1,
    not_submitted: 2,
  };
  const filteredItems = items.filter((item) => {
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "graded"
        ? item.status === "graded" || item.status === "returned"
        : item.status === statusFilter);
    const matchesGroup =
      groupFilter === "all" || item.student.student?.group.name === groupFilter;
    return matchesStatus && matchesGroup;
  });
  const orderedItems = [...filteredItems].sort((a, b) =>
    sortMode === "name"
      ? a.student.name.localeCompare(b.student.name, "uk")
      : statusRank[a.status] - statusRank[b.status] ||
        a.student.name.localeCompare(b.student.name, "uk"),
  );
  const selected =
    orderedItems.find((item) => item.id === requestedStudentId) ??
    orderedItems[0] ??
    items[0];
  const index = orderedItems.findIndex((item) => item.id === selected.id);
  const showSamples = !work && courseId === "1" && numericId === 2002;
  const files = showSamples
    ? [...selected.files, ...previewSamples]
    : selected.files;
  const file =
    files.find((item) => item.id === requestedFileId) ?? selected.files[0];

  const selectStudent = (value: string) => {
    const nextStudent = orderedItems.find((item) => item.id === Number(value));
    if (!nextStudent) return;
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("studentId", String(nextStudent.id));
    if (nextStudent.files[0])
      nextParams.set("fileId", String(nextStudent.files[0].id));
    else nextParams.delete("fileId");
    setSearchParams(nextParams, { replace: true });
    setStudentPickerOpen(false);
    setScoreDraft(undefined);
  };

  const moveStudent = (offset: number) => {
    const nextStudent = orderedItems[index + offset];
    if (nextStudent) selectStudent(String(nextStudent.id));
  };

  const setFilterParam = (key: "status" | "group" | "sort", value: string) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set(key, value);
    setSearchParams(nextParams, { replace: true });
    setScoreDraft(undefined);
  };

  const isReturned =
    selected.status === "graded" || selected.status === "returned";
  const currentScore = scoreDraft !== undefined ? scoreDraft : selected.score;
  const selectFile = (fileId: number) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("studentId", String(selected.id));
    nextParams.set("fileId", String(fileId));
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div
      className={cn(
        "bg-muted/40 -mx-2 -my-5 flex min-h-[calc(100dvh-65px)] flex-col 2xs:-mx-4 md:-mx-6 md:-my-6 md:h-[calc(100dvh-65px)] md:max-h-[calc(100dvh-65px)] md:overflow-hidden",
        mobilePanelOpen
          ? "h-auto overflow-visible"
          : "h-[calc(100dvh-65px)] max-h-[calc(100dvh-65px)] overflow-hidden",
      )}
    >
      <header className="bg-card border-border flex min-h-14 flex-nowrap items-center gap-2 border-b px-3 py-2 md:px-4">
        {work ? (
          work.navigation
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Попередній студент"
              disabled={index === 0}
              onClick={() => moveStudent(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Popover
              open={studentPickerOpen}
              onOpenChange={setStudentPickerOpen}
            >
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 w-[220px] justify-between text-xs"
                >
                  <span className="truncate">{selected.student.name}</span>
                  <ChevronDown aria-hidden="true" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="start"
                className="w-[390px] max-w-[calc(100vw-1rem)] p-3"
              >
                <div className="grid grid-cols-3 gap-2 border-b pb-3">
                  <div className="min-w-0 text-muted-foreground text-[11px] font-semibold">
                    Статус
                    <Select
                      value={statusFilter}
                      onValueChange={(value) => setFilterParam("status", value)}
                    >
                      <SelectTrigger
                        aria-label="Статус"
                        className="mt-1 w-full gap-1 px-2 text-xs text-foreground [&>span]:truncate"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Усі</SelectItem>
                        <SelectItem value="submitted">Очікують</SelectItem>
                        <SelectItem value="graded">Оцінено</SelectItem>
                        <SelectItem value="not_submitted">Не здано</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0 text-muted-foreground text-[11px] font-semibold">
                    Група
                    <Select
                      value={groupFilter}
                      onValueChange={(value) => setFilterParam("group", value)}
                    >
                      <SelectTrigger
                        aria-label="Група"
                        className="mt-1 w-full gap-1 px-2 text-xs text-foreground [&>span]:truncate"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Усі</SelectItem>
                        {groups.map((group) => (
                          <SelectItem key={group} value={group}>
                            {group}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="min-w-0 text-muted-foreground text-[11px] font-semibold">
                    Сортування
                    <Select
                      value={sortMode}
                      onValueChange={(value) => setFilterParam("sort", value)}
                    >
                      <SelectTrigger
                        aria-label="Сортування"
                        className="mt-1 w-full gap-1 px-2 text-xs text-foreground [&>span]:truncate"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="status">Статус</SelectItem>
                        <SelectItem value="name">Алфавіт</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="mt-2 max-h-96 overflow-y-auto">
                  {orderedItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => selectStudent(String(item.id))}
                      className={cn(
                        "hover:bg-muted flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm",
                        item.id === selected.id &&
                          "bg-primary-light text-primary",
                      )}
                    >
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {item.student.name}
                      </span>
                      <span className="text-muted-foreground text-[11px]">
                        {item.student.student?.group.name ?? "—"}
                      </span>
                    </button>
                  ))}
                </div>
              </PopoverContent>
            </Popover>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Наступний студент"
              disabled={index === items.length - 1}
              onClick={() => moveStudent(1)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
            <span className="text-muted-foreground hidden text-nowrap text-xs sm:inline">
              {index + 1} / {items.length}
            </span>
          </>
        )}
        {!work && file && (
          <PreviewToolbar
            {...file}
            icon={<FileIcon name={file.name} />}
            iconOnly
            className="hidden min-w-0 max-w-[40%] shrink border-b-0 py-0 3xl:flex"
          />
        )}
        {!work && <span className="flex-1" />}
        {work ? (
          <Button
            disabled={
              saving ||
              !runtime.can(LMS_RESOURCES.grade, "edit") ||
              currentScore == null ||
              !Number.isFinite(currentScore) ||
              currentScore < 0 ||
              currentScore > work.maxScore
            }
            onClick={async () => {
              if (currentScore == null) return;
              setSaving(true);
              try {
                await runtime.repository.gradeSubmission({
                  submissionId: selected.id,
                  score: currentScore,
                  feedback: selected.feedback ?? "",
                });
                toast.success("Оцінку збережено");
                work.onSaved();
              } catch {
                toast.error("Не вдалося зберегти оцінку");
              } finally {
                setSaving(false);
              }
            }}
          >
            Зберегти
          </Button>
        ) : (
          <>
            {currentScore !== null && currentScore !== undefined ? (
              <Badge
                variant={isReturned ? "success" : "outline"}
                className={cn(
                  "px-3 py-1 text-[13px]",
                  !isReturned && "border-0 bg-muted text-muted-foreground",
                )}
              >
                {isReturned
                  ? `Оцінка: ${currentScore}/100`
                  : `Чернетка: ${currentScore}/100`}
              </Badge>
            ) : null}
            <Button type="button" variant="default" asChild>
              <Link
                to={`/lms/courses/1/assignments/${numericId}?tab=submissions`}
              >
                Повернути
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Інші дії"
                >
                  <MoreHorizontal aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={() => toast.info("Повернути всі — лише UI")}
                >
                  Повернути всі
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => toast.info("Звільнити — лише UI")}
                >
                  Звільнити
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => toast.info("Позначити як відсутнє — лише UI")}
                >
                  Позначити як відсутнє
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        )}
        <Button
          type="button"
          variant="outline"
          size="icon"
          asChild
          aria-label="Закрити перегляд"
        >
          <Link to={work?.back ?? `/lms/courses/1/assignments/${numericId}`}>
            <X aria-hidden="true" />
          </Link>
        </Button>
      </header>

      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col md:grid md:flex-1 md:grid-cols-[minmax(0,1fr)_300px] md:overflow-hidden 2xl:grid-cols-[minmax(0,1fr)_360px]",
          mobilePanelOpen
            ? "justify-between overflow-visible"
            : "overflow-hidden",
        )}
      >
        <main
          className={cn(
            "bg-muted/60 flex min-h-0 flex-1 flex-col overflow-hidden md:block md:min-h-0 md:max-h-none md:overflow-hidden",
            mobilePanelOpen &&
              "h-[44dvh] max-h-[44dvh] flex-none md:h-auto md:flex-1",
          )}
        >
          <FilePreview
            key={selected.id}
            file={file}
            toolbarClassName={work ? undefined : "3xl:hidden"}
          />
        </main>

        <div className="bg-card border-border mx-2 mb-2 overflow-hidden rounded-xl border shadow-sm md:hidden">
          <button
            type="button"
            aria-expanded={mobilePanelOpen}
            aria-controls="mobile-review-panel"
            className="flex w-full shrink-0 cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
            onClick={() => setMobilePanelOpen((open) => !open)}
          >
            <span className="min-w-0">
              <span className="block font-semibold">Оцінка й відгук</span>
              <span className="text-muted-foreground block text-xs">
                {selected.status === "not_submitted"
                  ? "Не здано"
                  : `Здано${selected.late ? " · пізніше терміну" : ""}`}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "text-muted-foreground size-4 shrink-0 transition-transform",
                mobilePanelOpen && "rotate-180",
              )}
              aria-hidden="true"
            />
          </button>
          <div
            id="mobile-review-panel"
            hidden={!mobilePanelOpen}
            className="border-border border-t"
          >
            <ReviewSidebarContent
              maxScore={work?.maxScore}
              selected={selected}
              files={files}
              file={file}
              currentScore={currentScore}
              scoreInputId="review-score-mobile"
              onSelectFile={selectFile}
              onScoreChange={(value) => setScoreDraft(value)}
            />
          </div>
        </div>

        <aside className="bg-card border-border hidden min-h-0 overflow-y-auto overscroll-contain border-l md:block">
          <ReviewSidebarContent
            maxScore={work?.maxScore}
            selected={selected}
            files={files}
            file={file}
            currentScore={currentScore}
            scoreInputId="review-score-desktop"
            onSelectFile={selectFile}
            onScoreChange={(value) => setScoreDraft(value)}
          />
        </aside>
      </div>
    </div>
  );
}

function ReviewSidebarContent({
  maxScore = 100,
  selected,
  files,
  file,
  currentScore,
  scoreInputId,
  onSelectFile,
  onScoreChange,
}: {
  maxScore?: number;
  selected: Submission;
  files: Submission["files"];
  file: Submission["files"][number] | undefined;
  currentScore: number | null | undefined;
  scoreInputId: string;
  onSelectFile: (fileId: number) => void;
  onScoreChange: (score: number | null) => void;
}) {
  return (
    <>
      <div className="border-border hidden border-b px-5 py-2 md:block">
        <h2 className="text-lg font-bold">Оцінка й відгук</h2>
        <p className="text-muted-foreground text-xs">
          {selected.status === "not_submitted"
            ? "Не здано"
            : `Здано${selected.late ? " · пізніше терміну" : ""}`}
        </p>
      </div>
      {selected.comment && (
        <div className="border-b px-5 py-4 text-sm">
          <p className="mb-1 font-semibold">Коментар студента</p>
          <p className="whitespace-pre-wrap break-words italic">{selected.comment}</p>
        </div>
      )}
      {files.length ? (
        <div className="border-border border-b px-5 py-4">
          <p className="text-muted-foreground mb-2 text-xs font-semibold">
            Завантажені файли ({files.length})
          </p>
          <div className="divide-y">
            {files.map((item) => {
              const typeLabel = fileTypeLabel(item.name);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2 p-1.5 text-left transition-colors hover:bg-muted",
                    item.id === file?.id && "bg-primary-light text-primary",
                  )}
                  onClick={() => onSelectFile(item.id)}
                >
                  <FileIcon name={item.name} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold">
                      {item.name}
                    </span>
                    <span className="text-muted-foreground block text-xs">
                      {fileTypeDescription(typeLabel)} · {item.sizeLabel}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}
      <div className="border-border border-b px-5 py-4">
        <label
          className="text-muted-foreground mb-2 block text-xs font-semibold"
          htmlFor={scoreInputId}
        >
          Оцінка
        </label>
        <div className="flex items-center gap-2">
          <Input
            id={scoreInputId}
            type="number"
            min={0}
            max={maxScore}
            value={currentScore ?? ""}
            onChange={(event) =>
              onScoreChange(
                event.target.value === "" ? null : Number(event.target.value),
              )
            }
            placeholder="—"
            className="w-24 text-center text-lg font-bold"
            disabled={selected.status === "not_submitted"}
          />
          <span className="text-muted-foreground text-sm">/ {maxScore}</span>
          <span className="flex-1" />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Інші дії з оцінкою"
              >
                <MoreHorizontal aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onSelect={() =>
                  toast.info("Зміна максимальної оцінки — лише UI")
                }
              >
                Змінити максимальну оцінку
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <div className="px-5 pt-4 pb-12">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-bold">Приватні коментарі</h3>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Відкрити в чаті"
              >
                <MessageSquare aria-hidden="true" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Відкрити в чаті</TooltipContent>
          </Tooltip>
        </div>
        <div className="space-y-2">
          <div className="bg-muted rounded-xl p-3 text-sm">
            <div className="text-muted-foreground mb-1 text-xs">
              Студент · 09:42
            </div>
            Додала джерела окремим файлом.
          </div>
          <div className="bg-primary-light text-primary rounded-xl p-3 text-sm">
            <div className="mb-1 text-xs">Ви · 10:05</div>
            Дякую, перевірю роботу сьогодні.
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <Input placeholder="Ваш коментар…" aria-label="Приватний коментар" />
          <Button
            type="button"
            variant="default"
            size="icon"
            aria-label="Надіслати коментар"
          >
            <Send aria-hidden="true" />
          </Button>
        </div>
      </div>
    </>
  );
}
