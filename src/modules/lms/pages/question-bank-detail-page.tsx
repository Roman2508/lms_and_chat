import {
  ArrowLeftRight,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  FileText,
  Hash,
  MoreHorizontal,
  Plus,
  Search,
  TextCursorInput,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/common/dropdown-menu";
import { Input } from "@/components/ui/common/input";
import { Label } from "@/components/ui/common/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/common/table";
import { EmptyState } from "@/components/ui/custom/state-views";

import {
  formatBankDate,
  makeId,
  persistQuestionBankState,
  readQuestionBankState,
  type BankQuestion,
  type QuestionBankState,
} from "../model/question-banks";

const ALL_TYPES = [
  "Одна правильна відповідь",
  "Кілька правильних відповідей",
  "Правильно / Неправильно",
  "Встановлення відповідності",
  "Коротка текстова відповідь",
  "Числова відповідь",
  "Розгорнута відповідь (есе)",
];

const QUESTION_TYPE_VISUALS: Record<
  string,
  { icon: typeof CircleCheck; color: string; background: string }
> = {
  "Одна правильна відповідь": {
    icon: CircleCheck,
    color: "text-indigo-600 dark:text-indigo-400",
    background: "bg-indigo-500/10",
  },
  "Кілька правильних відповідей": {
    icon: CheckSquare,
    color: "text-indigo-600 dark:text-indigo-400",
    background: "bg-indigo-500/10",
  },
  "Правильно / Неправильно": {
    icon: CircleCheck,
    color: "text-emerald-600 dark:text-emerald-400",
    background: "bg-emerald-500/10",
  },
  "Встановлення відповідності": {
    icon: ArrowLeftRight,
    color: "text-pink-600 dark:text-pink-400",
    background: "bg-pink-500/10",
  },
  "Коротка текстова відповідь": {
    icon: TextCursorInput,
    color: "text-amber-600 dark:text-amber-400",
    background: "bg-amber-500/10",
  },
  "Числова відповідь": {
    icon: Hash,
    color: "text-sky-600 dark:text-sky-400",
    background: "bg-sky-500/10",
  },
  "Розгорнута відповідь (есе)": {
    icon: FileText,
    color: "text-violet-600 dark:text-violet-400",
    background: "bg-violet-500/10",
  },
};

function QuestionTypeIcon({
  type,
  className,
}: {
  type: string;
  className: string;
}) {
  const Icon = QUESTION_TYPE_VISUALS[type]?.icon ?? CircleHelp;

  return <Icon className={className} />;
}

export function QuestionBankDetailPage() {
  const { courseId = "1", bankId = "" } = useParams<{
    courseId: string;
    bankId: string;
  }>();
  const navigate = useNavigate();
  const [state, setState] = React.useState<QuestionBankState>(() =>
    readQuestionBankState(courseId),
  );
  const [query, setQuery] = React.useState("");
  const [debouncedQuery, setDebouncedQuery] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("all");
  const [pageSize, setPageSize] = React.useState("25");
  const [page, setPage] = React.useState(1);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [moveIds, setMoveIds] = React.useState<string[] | null>(null);
  const [targetBankId, setTargetBankId] = React.useState("");
  const [deleteIds, setDeleteIds] = React.useState<string[] | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedQuery(query.trim().toLocaleLowerCase("uk")),
      220,
    );
    return () => window.clearTimeout(timer);
  }, [query]);
  React.useEffect(() => {
    setPage(1);
    setSelectedIds([]);
  }, [debouncedQuery, typeFilter]);

  const updateState = (next: QuestionBankState) =>
    setState(persistQuestionBankState(courseId, next));
  const bank = state.banks.find((item) => item.id === bankId);
  const bankQuestions = state.questions.filter(
    (question) => question.bankId === bankId,
  );
  const filtered = bankQuestions
    .filter(
      (question) =>
        (!debouncedQuery ||
          question.prompt.toLocaleLowerCase("uk").includes(debouncedQuery)) &&
        (typeFilter === "all" || question.type === typeFilter),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const totalPages = Math.max(1, Math.ceil(filtered.length / Number(pageSize)));
  const currentPage = Math.min(page, totalPages);
  const visible = filtered.slice(
    (currentPage - 1) * Number(pageSize),
    currentPage * Number(pageSize),
  );
  const visibleIds = visible.map((question) => question.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const selectedQuestions = state.questions.filter(
    (question) =>
      selectedIds.includes(question.id) && question.bankId === bankId,
  );
  const deletingQuestions = deleteIds
    ? state.questions.filter((question) => deleteIds.includes(question.id))
    : [];
  const hasDeleteDependencies = deletingQuestions.some(
    (question) => question.usedInTests.length > 0,
  );
  const otherBanks = state.banks.filter((item) => item.id !== bankId);
  const movingQuestions = moveIds
    ? state.questions.filter(
        (question) =>
          moveIds.includes(question.id) && question.bankId === bankId,
      )
    : [];

  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const updateQuestion = (
    id: string,
    updater: (question: BankQuestion) => BankQuestion,
  ) => {
    const updatedAt = new Date().toISOString();
    updateState({
      banks: state.banks.map((item) =>
        item.id === bankId ? { ...item, updatedAt } : item,
      ),
      questions: state.questions.map((question) =>
        question.id === id ? updater({ ...question, updatedAt }) : question,
      ),
    });
  };
  const duplicateQuestion = (question: BankQuestion) => {
    const copy = {
      ...question,
      id: makeId("question"),
      prompt: `${question.prompt} (копія)`,
      updatedAt: new Date().toISOString(),
      usedInTests: [],
      answers: question.answers ? structuredClone(question.answers) : undefined,
    };
    updateState({
      banks: state.banks.map((item) =>
        item.id === bankId ? { ...item, updatedAt: copy.updatedAt } : item,
      ),
      questions: [...state.questions, copy],
    });
    toast.success("Питання продубльовано");
  };
  const confirmMove = () => {
    if (!moveIds || !targetBankId || movingQuestions.length === 0) return;
    const timestamp = new Date().toISOString();
    updateState({
      banks: state.banks.map((item) =>
        item.id === bankId || item.id === targetBankId
          ? { ...item, updatedAt: timestamp }
          : item,
      ),
      questions: state.questions.map((question) =>
        moveIds.includes(question.id) && question.bankId === bankId
          ? { ...question, bankId: targetBankId, updatedAt: timestamp }
          : question,
      ),
    });
    setMoveIds(null);
    setSelectedIds([]);
    toast.success(`Переміщено питань: ${movingQuestions.length}`);
  };
  const confirmDelete = () => {
    if (!deleteIds || hasDeleteDependencies) return;
    const ids = new Set(deleteIds);
    updateState({
      banks: state.banks.map((item) =>
        item.id === bankId
          ? { ...item, updatedAt: new Date().toISOString() }
          : item,
      ),
      questions: state.questions.filter((question) => !ids.has(question.id)),
    });
    setDeleteIds(null);
    setSelectedIds([]);
    toast.success("Питання видалено");
  };
  const toggleSelection = (id: string, checked: boolean) =>
    setSelectedIds((current) =>
      checked
        ? current.includes(id)
          ? current
          : [...current, id]
        : current.filter((value) => value !== id),
    );
  const startMove = (ids: string[]) => {
    setTargetBankId(otherBanks[0]?.id ?? "");
    setMoveIds(ids);
  };

  if (!bank)
    return (
      <EmptyState
        title="Банк не знайдено"
        description="Можливо, його видалили або він належить іншому курсу."
        action={
          <Button asChild variant="outline">
            <Link to={`/lms/courses/${courseId}/question-banks`}>
              <ChevronLeft /> До банків питань
            </Link>
          </Button>
        }
      />
    );

  const startCreateQuestion = () => {
    if (state.banks.length === 0) {
      const created = {
        id: makeId("bank"),
        name: "Основний банк",
        updatedAt: new Date().toISOString(),
        origin: "assessment" as const,
      };
      updateState({ banks: [created], questions: [] });
      navigate(
        `/lms/courses/${courseId}/question-banks/${created.id}/questions/new`,
      );
      return;
    }
    navigate(`/lms/courses/${courseId}/question-banks/${bankId}/questions/new`);
  };

  return (
    <main className="w-full space-y-5 pb-10">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to={`/lms/courses/${courseId}/question-banks`}
              aria-label="До банків питань"
              className="text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="size-5" />
            </Link>
            <h1 className="text-2xl font-bold tracking-tight">{bank.name}</h1>
          </div>
          <p className="mt-1 pl-7 text-sm text-muted-foreground">
            {bankQuestions.length} питань
          </p>
        </div>
        <Button onClick={startCreateQuestion}>
          <Plus /> Додати питання
        </Button>
      </header>
      {bankQuestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Пошук за текстом питання"
              aria-label="Пошук питань"
              className="pl-9"
            />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger
              className="w-full sm:w-64"
              aria-label="Фільтр за типом"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Усі типи</SelectItem>
              {ALL_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {bankQuestions.length === 0 ? (
        <EmptyState
          title="У цьому банку ще немає питань"
          description="Додайте питання, щоб використовувати їх у тестах."
          action={
            <Button onClick={startCreateQuestion}>
              <Plus /> Додати питання
            </Button>
          }
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="Нічого не знайдено"
          description="Спробуйте змінити пошук або скинути фільтр."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setTypeFilter("all");
              }}
            >
              Скинути пошук і фільтр
            </Button>
          }
        />
      ) : (
        <>
          {selectedQuestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2">
              <strong className="text-sm">
                Обрано: {selectedQuestions.length}
              </strong>
              <span className="flex-1" />
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  startMove(selectedQuestions.map((question) => question.id))
                }
                disabled={otherBanks.length === 0}
              >
                Перемістити
              </Button>
              <Button
                size="sm"
                variant="destructiveOutline"
                onClick={() =>
                  setDeleteIds(selectedQuestions.map((question) => question.id))
                }
              >
                <Trash2 /> Видалити
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelectedIds([])}
              >
                Скасувати вибір
              </Button>
            </div>
          )}
          <div className="overflow-hidden rounded-xl border bg-card">
            <Table containerClassName="overflow-x-auto">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      className="size-[18px] border-2 border-muted-foreground/60 bg-card shadow-sm"
                      aria-label="Вибрати всі на сторінці"
                      checked={allVisibleSelected}
                      onCheckedChange={(checked) =>
                        visibleIds.forEach((id) =>
                          toggleSelection(id, checked === true),
                        )
                      }
                    />
                  </TableHead>
                  <TableHead>Питання</TableHead>
                  <TableHead className="hidden w-32 min-[840px]:table-cell 2xl:w-auto">
                    Тип
                  </TableHead>
                  <TableHead className="hidden w-24 2xs:table-cell">Бали</TableHead>
                  <TableHead className="hidden w-36 sm:table-cell">Оновлено</TableHead>
                  <TableHead className="w-14 text-right">Дії</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visible.map((question) => (
                  <TableRow
                    key={question.id}
                    className="transition-colors hover:bg-primary-light/45"
                  >
                    <TableCell>
                      <Checkbox
                        className="size-[18px] border-2 border-muted-foreground/60 bg-card shadow-sm"
                        aria-label={`Вибрати питання: ${question.prompt}`}
                        checked={selectedIds.includes(question.id)}
                        onCheckedChange={(checked) =>
                          toggleSelection(question.id, checked === true)
                        }
                      />
                    </TableCell>
                    <TableCell className="max-w-[520px] whitespace-normal">
                      <p className="line-clamp-2 font-medium">
                        {question.prompt}
                      </p>
                      <div className="mt-1 flex items-center gap-1.5 min-[840px]:hidden">
                        <span
                          className={`grid size-6 shrink-0 place-items-center rounded-md ${QUESTION_TYPE_VISUALS[question.type]?.background ?? "bg-muted"} ${QUESTION_TYPE_VISUALS[question.type]?.color ?? "text-muted-foreground"}`}
                        >
                          <QuestionTypeIcon
                            type={question.type}
                            className="size-3.5"
                          />
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {question.type}
                        </span>
                      </div>
                      {question.usedInTests.length > 0 && (
                        <span className="mt-1 inline-block text-xs text-muted-foreground">
                          Використовується в тесті
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="hidden w-32 min-[840px]:table-cell 2xl:w-auto">
                      <div className="flex items-center gap-2">
                        <span
                          className={`grid size-[34px] shrink-0 place-items-center rounded-[10px] ${QUESTION_TYPE_VISUALS[question.type]?.background ?? "bg-muted"} ${QUESTION_TYPE_VISUALS[question.type]?.color ?? "text-muted-foreground"}`}
                        >
                          <QuestionTypeIcon
                            type={question.type}
                            className="size-[18px]"
                          />
                        </span>
                        <span className="min-w-0 whitespace-normal break-words text-xs text-muted-foreground">
                          {question.type}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="hidden 2xs:table-cell">
                      <Input
                        type="number"
                        min="0"
                        step="0.5"
                        aria-label={`Бали: ${question.prompt}`}
                        className="h-8 w-20"
                        value={question.points}
                        onChange={(event) =>
                          updateQuestion(question.id, (current) => ({
                            ...current,
                            points: Number(event.target.value) || 0,
                          }))
                        }
                      />
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground sm:table-cell">
                      {formatBankDate(question.updatedAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Дії для питання ${question.prompt}`}
                          >
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onSelect={() =>
                              navigate(
                                `/lms/courses/${courseId}/question-banks/${bankId}/questions/${question.id}/edit`,
                              )
                            }
                          >
                            Редагувати
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onSelect={() => duplicateQuestion(question)}
                          >
                            Дублювати
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            disabled={otherBanks.length === 0}
                            onSelect={() => startMove([question.id])}
                          >
                            Перемістити до іншого банку
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            variant="destructive"
                            onSelect={() => setDeleteIds([question.id])}
                          >
                            Видалити
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span>Питань на сторінці</span>
              <Select
                value={pageSize}
                onValueChange={(value) => {
                  setPageSize(value);
                  setPage(1);
                  setSelectedIds([]);
                }}
              >
                <SelectTrigger className="h-8 w-20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[10, 25, 50, 100].map((size) => (
                    <SelectItem key={size} value={String(size)}>
                      {size}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <span>· {filtered.length} усього</span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                aria-label="Попередня сторінка"
                disabled={currentPage <= 1}
                onClick={() => setPage((value) => value - 1)}
              >
                <ChevronLeft /> Назад
              </Button>
              <span className="text-sm text-muted-foreground">
                {currentPage} / {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                aria-label="Наступна сторінка"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                Далі <ChevronRight />
              </Button>
            </div>
          </div>
        </>
      )}

      <Dialog
        open={Boolean(moveIds)}
        onOpenChange={(open) => {
          if (!open) setMoveIds(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Перемістити питання</DialogTitle>
            <DialogDescription>
              Буде переміщено питань: {movingQuestions.length}. Посилання в
              тестах залишаться незмінними.
            </DialogDescription>
          </DialogHeader>
          {otherBanks.length ? (
            <div className="space-y-2">
              <Label>Цільовий банк</Label>
              <Select value={targetBankId} onValueChange={setTargetBankId}>
                <SelectTrigger>
                  <SelectValue placeholder="Оберіть банк" />
                </SelectTrigger>
                <SelectContent>
                  {otherBanks.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              У курсі немає інших банків.
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setMoveIds(null)}>
              Скасувати
            </Button>
            <Button
              onClick={confirmMove}
              disabled={!targetBankId || movingQuestions.length === 0}
            >
              Перемістити
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(deleteIds)}
        onOpenChange={(open) => {
          if (!open) setDeleteIds(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {deleteIds?.length === 1
                ? "Видалити питання?"
                : "Видалити вибрані питання?"}
            </DialogTitle>
            <DialogDescription>
              З банку буде видалено питань: {deletingQuestions.length}. Цю дію
              не можна скасувати.
            </DialogDescription>
          </DialogHeader>
          {hasDeleteDependencies && (
            <div className="rounded-md border border-warning-border bg-warning-background p-3 text-sm text-warning">
              Видалення заблоковано:{" "}
              {
                deletingQuestions.filter(
                  (question) => question.usedInTests.length > 0,
                ).length
              }{" "}
              із вибраних питань використовуються в тестах. Спершу приберіть ці
              питання зі складу тесту.
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteIds(null)}>
              Скасувати
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={hasDeleteDependencies}
            >
              <Trash2 /> Видалити
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
