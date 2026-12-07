import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  CircleHelp,
  Copy,
  GripVertical,
  ListPlus,
  Plus,
  Search,
  Shuffle,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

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
import { Label } from "@/components/ui/common/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import { Switch } from "@/components/ui/common/switch";
import { cn } from "@/lib/utils";
import {
  persistQuestionBankState,
  readQuestionBankState,
  type QuestionBankState,
} from "../model/question-banks";

type Question = {
  id: string;
  prompt: string;
  type: string;
  points: number;
  bank: string;
};
type RandomBlock = {
  id: string;
  bank: string;
  amount: number;
  available: number;
  points: number;
};
type Item =
  | { kind: "question"; value: Question }
  | { kind: "random"; value: RandomBlock };
const initialItems: Item[] = [
  {
    kind: "question",
    value: {
      id: "qb-1",
      prompt: "Що з наведеного є прикладом операційної системи?",
      type: "Одна правильна відповідь",
      points: 1,
      bank: "Основний банк",
    },
  },
  {
    kind: "question",
    value: {
      id: "qb-2",
      prompt: "Які функції виконує операційна система?",
      type: "Кілька правильних відповідей",
      points: 2,
      bank: "Основний банк",
    },
  },
  {
    kind: "random",
    value: {
      id: "r1",
      bank: "Комп'ютерні мережі",
      amount: 2,
      available: 3,
      points: 1,
    },
  },
];

type DialogMode = "add" | "bank" | "all" | "random" | "bulk-points" | null;

export function AssessmentQuestionsPage({
  embedded = false,
}: { embedded?: boolean } = {}) {
  const { courseId = "1", assessmentId = "3001" } = useParams<{
    courseId: string;
    assessmentId: string;
  }>();
  const editorUrl = `/lms/courses/${courseId}/assessments/${assessmentId}/questions/new`;
  const [items, setItems] = React.useState<Item[]>(() => {
    const storageKey = `ems-lms-assessment-items-${assessmentId}`;
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      try {
        return JSON.parse(saved) as Item[];
      } catch {
        window.localStorage.removeItem(storageKey);
      }
    }
    return initialItems;
  });
  const [bankState, setBankState] = React.useState<QuestionBankState>(() =>
    readQuestionBankState(courseId),
  );
  const [shuffle, setShuffle] = React.useState(false);
  const [maxTestPoints, setMaxTestPoints] = React.useState("100");
  const [perPage, setPerPage] = React.useState("1");
  const [pagesEnabled, setPagesEnabled] = React.useState(false);
  const [pageCount, setPageCount] = React.useState(1);
  const [pageById, setPageById] = React.useState<Record<string, number>>({
    "qb-1": 1,
    "qb-2": 1,
    r1: 1,
  });
  const [addToPage, setAddToPage] = React.useState(1);
  const [selectMode, setSelectMode] = React.useState(false);
  const [pickedItems, setPickedItems] = React.useState<string[]>([]);
  const [bulkPoints, setBulkPoints] = React.useState("1");
  const [dialog, setDialog] = React.useState<DialogMode>(null);
  const [bank, setBank] = React.useState("Основний банк");
  const [search, setSearch] = React.useState("");
  const [selected, setSelected] = React.useState<string[]>([]);
  const [randomCount, setRandomCount] = React.useState("1");
  const [randomPoints, setRandomPoints] = React.useState("1");
  const [dragged, setDragged] = React.useState<number | null>(null);

  React.useEffect(() => {
    const saved = JSON.parse(
      window.localStorage.getItem("ems-lms-test-questions") ?? "[]",
    ) as Question[];
    if (saved.length)
      setItems((current) => {
        const present = new Set(
          current
            .filter(
              (i): i is Item & { kind: "question" } => i.kind === "question",
            )
            .map((i) => i.value.id),
        );
        const newQuestions = saved.filter((q) => !present.has(q.id));
        const targetPage = Number(
          window.sessionStorage.getItem("ems-question-add-page") ?? "1",
        );
        window.sessionStorage.removeItem("ems-question-add-page");
        if (newQuestions.length)
          setPageById((pages) => ({
            ...pages,
            ...Object.fromEntries(newQuestions.map((q) => [q.id, targetPage])),
          }));
        return [
          ...current,
          ...newQuestions.map((value) => ({
            kind: "question" as const,
            value,
          })),
        ];
      });
  }, []);

  React.useEffect(() => {
    window.localStorage.setItem(
      `ems-lms-assessment-items-${assessmentId}`,
      JSON.stringify(items),
    );
  }, [assessmentId, items]);

  React.useEffect(() => {
    const usedIds = new Set(
      items
        .filter(
          (item): item is Item & { kind: "question" } =>
            item.kind === "question",
        )
        .map((item) => item.value.id),
    );
    let changed = false;
    const questions = bankState.questions.map((question) => {
      const isUsed = question.usedInTests.includes(assessmentId);
      const shouldBeUsed = usedIds.has(question.id);
      if (isUsed === shouldBeUsed) return question;
      changed = true;
      return {
        ...question,
        usedInTests: shouldBeUsed
          ? [...question.usedInTests, assessmentId]
          : question.usedInTests.filter((id) => id !== assessmentId),
        updatedAt: new Date().toISOString(),
      };
    });
    if (changed)
      setBankState(
        persistQuestionBankState(courseId, { ...bankState, questions }),
      );
  }, [assessmentId, bankState, courseId, items]);

  React.useEffect(() => {
    setItems((current) =>
      current.map((item) => {
        if (item.kind !== "question") return item;
        const source = bankState.questions.find(
          (question) => question.id === item.value.id,
        );
        if (!source) return item;
        const sourceBank = bankState.banks.find(
          (candidate) => candidate.id === source.bankId,
        );
        return {
          ...item,
          value: {
            ...item.value,
            prompt: source.prompt,
            type: source.type,
            bank: sourceBank?.name ?? item.value.bank,
          },
        };
      }),
    );
    if (
      bankState.banks.length &&
      !bankState.banks.some((item) => item.name === bank)
    )
      setBank(bankState.banks[0].name);
  }, [bankState.banks, bankState.questions]);

  const allIncludedIds = new Set(
    items
      .filter((i): i is Item & { kind: "question" } => i.kind === "question")
      .map((i) => i.value.id),
  );
  const includedByBank = (name: string) =>
    items.filter((i) => i.kind === "question" && i.value.bank === name).length;
  const randomByBank = (name: string) =>
    items
      .filter(
        (i): i is Item & { kind: "random" } =>
          i.kind === "random" && i.value.bank === name,
      )
      .reduce((sum, i) => sum + i.value.amount, 0);
  const availableBankQuestions: Question[] = bankState.questions.map(
    (question) => ({
      id: question.id,
      prompt: question.prompt,
      type: question.type,
      points: question.points,
      bank:
        bankState.banks.find((candidate) => candidate.id === question.bankId)
          ?.name ?? "Банк питань",
    }),
  );
  const bankNames = bankState.banks.map((item) => item.name);
  const availableRandom = (name: string) =>
    Math.max(
      0,
      availableBankQuestions.filter(
        (q) => q.bank === name && !allIncludedIds.has(q.id),
      ).length - randomByBank(name),
    );
  const totalPoints = items.reduce(
    (sum, item) =>
      sum +
      (item.kind === "question"
        ? item.value.points
        : item.value.amount * item.value.points),
    0,
  );
  const itemCount = items.reduce(
    (sum, item) => sum + (item.kind === "question" ? 1 : item.value.amount),
    0,
  );
  const bankQuestions = availableBankQuestions.filter((q) => q.bank === bank);
  const visibleBankQuestions = bankQuestions.filter((q) =>
    q.prompt.toLowerCase().includes(search.toLowerCase()),
  );
  const selectedCount = pickedItems.length;

  const addBankQuestions = (questions: Question[]) => {
    const unique = questions.filter((q) => !allIncludedIds.has(q.id));
    if (!unique.length) {
      toast.info("Усі питання цього банку вже є в тесті");
      return;
    }
    setItems((current) => [
      ...current,
      ...unique.map((value) => ({ kind: "question" as const, value })),
    ]);
    setPageById((current) => ({
      ...current,
      ...Object.fromEntries(unique.map((q) => [q.id, addToPage])),
    }));
    setDialog(null);
    setSelected([]);
    toast.success(`Додано питань: ${unique.length}`);
  };
  const move = (from: number, to: number) =>
    setItems((current) => {
      if (to < 0 || to >= current.length) return current;
      const next = [...current];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  const remove = (index: number) => {
    if (
      !window.confirm(
        "Видалити елемент зі складу цього тесту? Питання залишиться в банку.",
      )
    )
      return;
    setItems((current) => current.filter((_, i) => i !== index));
  };
  const duplicate = (index: number) =>
    setItems((current) => {
      const item = current[index];
      if (item.kind === "question")
        return [
          ...current.slice(0, index + 1),
          {
            kind: "question",
            value: { ...item.value, id: `copy-${Date.now()}` },
          },
          ...current.slice(index + 1),
        ];
      if (availableRandom(item.value.bank) < item.value.amount) {
        toast.error("У банку недостатньо вільних питань для копії блоку");
        return current;
      }
      return [
        ...current.slice(0, index + 1),
        { kind: "random", value: { ...item.value, id: `copy-${Date.now()}` } },
        ...current.slice(index + 1),
      ];
    });
  const addRandom = () => {
    const amount = Number(randomCount);
    const points = Number(randomPoints);
    const available = availableRandom(bank);
    if (!Number.isInteger(amount) || amount < 1 || amount > available) {
      toast.error(`Вкажіть від 1 до ${available} питань`);
      return;
    }
    if (!Number.isFinite(points) || points <= 0) {
      toast.error("Бал за питання має бути додатним числом");
      return;
    }
    const id = `random-${Date.now()}`;
    setItems((current) => [
      ...current,
      { kind: "random", value: { id, bank, amount, available, points } },
    ]);
    setPageById((current) => ({ ...current, [id]: addToPage }));
    setDialog(null);
    toast.success("Випадковий блок додано");
  };
  const addNewPage = () => setPageCount((count) => count + 1);
  const mergePage = (page: number) => {
    setPageById((current) =>
      Object.fromEntries(
        Object.entries(current).map(([id, value]) => [
          id,
          value === page + 1 ? page : value > page + 1 ? value - 1 : value,
        ]),
      ),
    );
    setPageCount((count) => Math.max(1, count - 1));
  };
  const changeSelectedPoints = () => {
    const points = Number(bulkPoints);
    if (!Number.isFinite(points) || points <= 0) {
      toast.error("Бал має бути додатним числом");
      return;
    }
    setItems((current) =>
      current.map((item) =>
        pickedItems.includes(item.value.id)
          ? item.kind === "question"
            ? { ...item, value: { ...item.value, points } }
            : { ...item, value: { ...item.value, points } }
          : item,
      ),
    );
    setPickedItems([]);
    setDialog(null);
    toast.success("Бали оновлено");
  };
  const deleteSelected = () => {
    if (
      !window.confirm(
        `Видалити з тесту вибрані елементи (${selectedCount})? Питання залишаться в банках.`,
      )
    )
      return;
    setItems((current) =>
      current.filter((item) => !pickedItems.includes(item.value.id)),
    );
    setPickedItems([]);
    setSelectMode(false);
  };
  const applyPerPage = (value: string) => {
    setPerPage(value);
    if (pagesEnabled) {
      const count = value === "all" ? Math.max(1, items.length) : Number(value);
      setPageCount(Math.max(1, Math.ceil(items.length / count)));
      setPageById(
        Object.fromEntries(
          items.map((item, index) => [
            item.value.id,
            Math.floor(index / count) + 1,
          ]),
        ),
      );
    }
  };
  const renderItem = (item: Item, index: number) => (
    <li
      key={item.value.id}
      draggable
      onDragStart={() => setDragged(index)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => {
        if (dragged !== null) move(dragged, index);
        setDragged(null);
      }}
      onDragEnd={() => setDragged(null)}
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-lg border flex-wrap bg-card px-2 py-2.5 transition-shadow sm:gap-3 sm:px-3",
        dragged === index && "opacity-50 shadow-md",
      )}
    >
      <button
        type="button"
        draggable
        aria-label={`Перемістити елемент ${index + 1}`}
        title="Перетягніть для зміни порядку"
        className="cursor-grab rounded p-1 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <GripVertical className="size-4" />
      </button>
      {selectMode && (
        <Checkbox
          aria-label={`Вибрати елемент ${index + 1}`}
          checked={pickedItems.includes(item.value.id)}
          onCheckedChange={(checked) =>
            setPickedItems((current) =>
              checked
                ? [...current, item.value.id]
                : current.filter((id) => id !== item.value.id),
            )
          }
        />
      )}
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
        {index + 1}
      </span>
      {pagesEnabled && (
        <Select
          value={String(pageById[item.value.id] ?? 1)}
          onValueChange={(value) =>
            setPageById((current) => ({
              ...current,
              [item.value.id]: Number(value),
            }))
          }
        >
          <SelectTrigger
            aria-label="Сторінка питання"
            className="h-8 w-36 shrink-0"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: pageCount }, (_, i) => (
              <SelectItem key={i + 1} value={String(i + 1)}>
                Сторінка {i + 1}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {item.kind === "question" ? (
        <>
          <div className="min-w-full 2xs:min-w-[360px] md:min-w-0 flex-1 w-full">
            <p className="line-clamp-2 text-sm font-medium">
              {item.value.prompt}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="font-normal">
                {item.value.type}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {item.value.bank}
              </span>
            </div>
          </div>
          <Input
            type="number"
            min="0.01"
            step="any"
            aria-label="Бали за питання"
            className="w-[76px]"
            value={item.value.points}
            onChange={(e) =>
              setItems((current) =>
                current.map((x, i) =>
                  i === index && x.kind === "question"
                    ? {
                        ...x,
                        value: { ...x.value, points: Number(e.target.value) },
                      }
                    : x,
                ),
              )
            }
          />
        </>
      ) : (
        <div className="min-w-full sm:min-w-0 flex-1">
          <p className="flex flex-nowrap items-center gap-2 text-sm font-semibold">
            <Shuffle className="min-w-4 w-4 min-h-4 h-4 text-muted-foreground" />{" "}
            Випадкові питання · {item.value.amount} питань
          </p>
          <p className="mt-1  text-xs text-muted-foreground">
            {item.value.bank} · {item.value.available} доступних ·{" "}
            {item.value.amount} × {item.value.points} бал ={" "}
            {item.value.amount * item.value.points} балів
          </p>
        </div>
      )}
      <div className="flex shrink-0 items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Перемістити вгору"
          title="Перемістити вгору"
          disabled={index === 0}
          onClick={() => move(index, index - 1)}
        >
          <ArrowUp />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Перемістити вниз"
          title="Перемістити вниз"
          disabled={index === items.length - 1}
          onClick={() => move(index, index + 1)}
        >
          <ArrowDown />
        </Button>
        {item.kind === "question" && (
          <Button
            asChild
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Редагувати"
            title="Редагувати питання"
          >
            <Link
              to={`/lms/courses/${courseId}/assessments/${assessmentId}/questions/${item.value.id}/edit`}
            >
              <ListPlus />
            </Link>
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Дублювати"
          title={
            item.kind === "random"
              ? "Дублювати випадковий блок"
              : "Створити копію питання"
          }
          onClick={() => duplicate(index)}
        >
          <Copy />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Видалити"
          title={
            item.kind === "random"
              ? "Видалити випадковий блок"
              : "Видалити питання з тесту"
          }
          onClick={() => remove(index)}
        >
          <Trash2 className="text-muted-foreground" />
        </Button>
      </div>
    </li>
  );

  const PageContainer = embedded ? "div" : "main";
  return (
    <PageContainer
      className={embedded ? "w-full space-y-5" : "w-full space-y-5 pb-10"}
    >
      {!embedded && (
        <>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Link to="/lms" className="hover:text-foreground">
              Тести
            </Link>
            <span>/</span>
            <Link
              to={`/lms/courses/${courseId}/assessments/${assessmentId}`}
              className="hover:text-foreground"
            >
              Основи інформатики
            </Link>
            <span>/</span>
            <span className="text-foreground">Питання</span>
          </div>
          <header className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  Основи інформатики
                </h1>
                <Badge variant="secondary">Чернетка</Badge>
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Питання тесту
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link to={`/lms/courses/${courseId}/assessments/${assessmentId}`}>
                Попередній перегляд
              </Link>
            </Button>
          </header>
        </>
      )}
      <section className="grid grid-cols-2 items-start gap-4 rounded-xl border bg-card px-4 py-3 sm:flex sm:flex-col sm:gap-6 2xl:flex-row">
        <div className="contents sm:flex sm:gap-6 sm:py-1">
          <div className="rounded-lg border bg-muted/40 p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <strong className="text-xl">{itemCount}</strong>
            <div className="text-sm text-muted-foreground">питань</div>
          </div>
          <div className="rounded-lg border bg-muted/40 p-3 sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0">
            <strong className="text-xl">{totalPoints}</strong>
            <div className="text-sm text-muted-foreground">сума балів</div>
          </div>

          <div className="min-w-0 space-y-1.5 sm:ml-4">
            <Label htmlFor="test-max-points" className="text-xs sm:text-sm">
              Максимальна оцінка
            </Label>
            <div className="flex min-w-0 items-center gap-2">
              <Input
                id="test-max-points"
                type="number"
                min="0.01"
                step="any"
                value={maxTestPoints}
                onChange={(e) => setMaxTestPoints(e.target.value)}
                className="h-9 min-w-0 flex-1 sm:w-24 sm:flex-none"
              />
              <span className="text-sm text-muted-foreground">балів</span>
            </div>
          </div>
        </div>

        <div className="contents sm:flex sm:min-w-0 sm:flex-1 sm:gap-8 md:flex-wrap md:justify-end">
          <div className="min-w-0 space-y-1.5 self-end">
            <Label htmlFor="questions-per-page" className="text-xs sm:text-sm">
              На сторінці
            </Label>
            <Select value={perPage} onValueChange={applyPerPage}>
              <SelectTrigger
                id="questions-per-page"
                className="!h-9 w-full sm:w-24"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {[
                  ["1", "1"],
                  ["2", "2"],
                  ["3", "3"],
                  ["5", "5"],
                  ["10", "10"],
                  ["20", "20"],
                  ["all", "Усі"],
                ].map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex min-w-0 items-start gap-2 self-start pb-0 sm:items-center sm:self-end sm:pb-2 mt-2">
            <Switch
              id="shuffle-questions"
              className="shrink-0"
              checked={shuffle}
              onCheckedChange={setShuffle}
            />
            <Label htmlFor="shuffle-questions" className="min-w-0">
              Перемішувати питання
            </Label>
          </div>
          <div className="flex min-w-0 items-start gap-2 self-start pb-0 sm:items-center sm:self-end sm:pb-2 mt-2">
            <Switch
              id="pages-mode"
              className="shrink-0"
              checked={pagesEnabled}
              onCheckedChange={(enabled) => {
                setPagesEnabled(enabled);
                if (enabled) {
                  const count =
                    perPage === "all"
                      ? Math.max(1, items.length)
                      : Number(perPage);
                  setPageCount(Math.max(1, Math.ceil(items.length / count)));
                  setPageById(
                    Object.fromEntries(
                      items.map((item, index) => [
                        item.value.id,
                        Math.floor(index / count) + 1,
                      ]),
                    ),
                  );
                }
              }}
            />
            <Label htmlFor="pages-mode" className="min-w-0">
              Налаштувати сторінки
            </Label>
          </div>
        </div>
      </section>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Питання тесту</h2>
          <div className="flex gap-2">
            {selectMode ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSelectMode(false);
                  setPickedItems([]);
                }}
              >
                Готово
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setSelectMode(true)}>
                Вибрати кілька
              </Button>
            )}
            <Button
              onClick={() => {
                setAddToPage(pageCount);
                setDialog("add");
              }}
            >
              <Plus /> Додати питання <ChevronDown className="size-4" />
            </Button>
          </div>
        </div>
        {selectMode && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card px-3 py-2">
            <strong className="text-sm">Обрано: {selectedCount}</strong>
            <span className="flex-1" />
            <Button
              variant="outline"
              size="sm"
              disabled={!selectedCount}
              onClick={() => {
                setBulkPoints("1");
                setDialog("bulk-points");
              }}
            >
              Замінити бал
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPickedItems(items.map((item) => item.value.id))}
            >
              Вибрати всі
            </Button>
            <Button
              variant="destructiveOutline"
              size="sm"
              disabled={!selectedCount}
              onClick={deleteSelected}
            >
              <Trash2 /> Видалити
            </Button>
          </div>
        )}
        {items.length === 0 ? (
          <div className="rounded-xl border border-dashed p-10 text-center">
            <CircleHelp className="mx-auto mb-2 size-7 text-muted-foreground" />
            <h3 className="font-semibold">У тесті ще немає питань</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Створіть нове питання або виберіть готові з банку.
            </p>
            <Button
              className="mt-4"
              onClick={() => {
                setAddToPage(1);
                setDialog("add");
              }}
            >
              <Plus /> Додати питання
            </Button>
          </div>
        ) : pagesEnabled ? (
          <div className="space-y-4">
            {Array.from({ length: pageCount }, (_, pageIndex) => {
              const page = pageIndex + 1;
              const pageItems = items
                .map((item, index) => ({ item, index }))
                .filter(({ item }) => (pageById[item.value.id] ?? 1) === page);
              return (
                <section key={page} className="rounded-xl border bg-card p-3">
                  <div className="mb-2 flex items-center gap-2">
                    <h3 className="font-semibold">Сторінка {page}</h3>
                    <span className="flex-1" />
                    {page < pageCount && (
                      <Button
                        className="bg-card"
                        size="sm"
                        variant="outline"
                        onClick={() => mergePage(page)}
                      >
                        Об'єднати з наступною
                      </Button>
                    )}
                  </div>
                  {pageItems.length ? (
                    <ol className="space-y-2">
                      {pageItems.map(({ item, index }) =>
                        renderItem(item, index),
                      )}
                    </ol>
                  ) : (
                    <p className="rounded-lg border border-dashed bg-card px-3 py-5 text-center text-sm text-muted-foreground">
                      На цій сторінці ще немає питань
                    </p>
                  )}
                  <Button
                    className="mt-3 bg-card"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setAddToPage(page);
                      setDialog("add");
                    }}
                  >
                    <Plus /> Додати
                  </Button>
                </section>
              );
            })}
            <div className="flex justify-center">
              <Button
                className="bg-card"
                variant="outline"
                onClick={addNewPage}
              >
                <Plus /> Додати сторінку
              </Button>
            </div>
          </div>
        ) : (
          <ol className="space-y-2">{items.map(renderItem)}</ol>
        )}
      </section>
      <div className="flex justify-end border-t pt-3">
        <Button
          variant="outline"
          onClick={() => toast.success("Зміни збережено локально")}
        >
          Зберегти
        </Button>
      </div>

      <Dialog
        open={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setDialog(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          {dialog === "add" && (
            <>
              <DialogHeader>
                <DialogTitle>Додати питання</DialogTitle>
                <DialogDescription>
                  Оберіть, як додати питання до тесту.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-2">
                <Button
                  asChild
                  variant="outline"
                  className="h-auto justify-start py-3"
                >
                  <Link
                    to={editorUrl}
                    onClick={() =>
                      window.sessionStorage.setItem(
                        "ems-question-add-page",
                        String(addToPage),
                      )
                    }
                  >
                    <Plus /> Створити нове питання
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  className="h-auto justify-start py-3"
                  onClick={() => setDialog("bank")}
                >
                  <Search /> Вибрати питання з банку
                </Button>
                <Button
                  variant="outline"
                  className="h-auto justify-start py-3"
                  onClick={() => setDialog("all")}
                >
                  <ListPlus /> Додати всі питання з банку
                </Button>
                <Button
                  variant="outline"
                  className="h-auto justify-start py-3"
                  onClick={() => setDialog("random")}
                >
                  <Shuffle /> Додати випадкові питання
                </Button>
              </div>
            </>
          )}
          {dialog === "bank" && (
            <>
              <DialogHeader>
                <DialogTitle>Вибрати питання з банку</DialogTitle>
                <DialogDescription>
                  Позначте одне або кілька питань для додавання.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Select value={bank} onValueChange={setBank}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {bankNames.map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                    <Input
                      className="pl-9"
                      placeholder="Пошук питання"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                </div>
                <div className="max-h-64 divide-y overflow-y-auto rounded-md border">
                  {visibleBankQuestions.map((q) => {
                    const already = allIncludedIds.has(q.id);
                    return (
                      <label
                        key={q.id}
                        className={cn(
                          "flex items-start gap-3 p-3",
                          already
                            ? "opacity-60"
                            : "cursor-pointer hover:bg-muted/50",
                        )}
                      >
                        <Checkbox
                          disabled={already}
                          checked={already || selected.includes(q.id)}
                          onCheckedChange={(checked) =>
                            setSelected((current) =>
                              checked
                                ? [...current, q.id]
                                : current.filter((id) => id !== q.id),
                            )
                          }
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block text-sm">{q.prompt}</span>
                          <span className="text-xs text-muted-foreground">
                            {q.type} · {q.points} бал
                          </span>
                        </span>
                        {already && <Badge variant="secondary">Додано</Badge>}
                      </label>
                    );
                  })}
                </div>
                <p className="text-sm text-muted-foreground">
                  Вибрано:{" "}
                  {selected.filter((id) => !allIncludedIds.has(id)).length}
                </p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialog(null)}>
                  Скасувати
                </Button>
                <Button
                  disabled={!selected.some((id) => !allIncludedIds.has(id))}
                  onClick={() =>
                    addBankQuestions(
                      availableBankQuestions.filter((q) =>
                        selected.includes(q.id),
                      ),
                    )
                  }
                >
                  <Check /> Додати вибрані
                </Button>
              </DialogFooter>
            </>
          )}
          {dialog === "all" && (
            <>
              <DialogHeader>
                <DialogTitle>Додати всі питання з банку</DialogTitle>
                <DialogDescription>
                  Питання додадуться окремими елементами тесту.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <Select value={bank} onValueChange={setBank}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {bankNames.map((name) => (
                      <SelectItem key={name} value={name}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="rounded-md border bg-muted/30 p-3 text-sm">
                  <p className="font-medium">{bank}</p>
                  <p className="mt-1 text-muted-foreground">
                    {bankQuestions.length} доступно · {includedByBank(bank)} вже
                    в тесті ·{" "}
                    {
                      bankQuestions.filter((q) => !allIncludedIds.has(q.id))
                        .length
                    }{" "}
                    буде додано
                  </p>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialog(null)}>
                  Скасувати
                </Button>
                <Button onClick={() => addBankQuestions(bankQuestions)}>
                  Додати питання
                </Button>
              </DialogFooter>
            </>
          )}
          {dialog === "random" && (
            <>
              <DialogHeader>
                <DialogTitle>Додати випадкові питання</DialogTitle>
                <DialogDescription>
                  У кожній спробі тест вибере різні питання з обраного банку.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Банк питань</Label>
                  <Select value={bank} onValueChange={setBank}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {bankNames.map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Доступно для випадкової вибірки: {availableRandom(bank)}
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="random-count">Кількість питань</Label>
                    <Input
                      id="random-count"
                      type="number"
                      min="1"
                      max={availableRandom(bank)}
                      value={randomCount}
                      onChange={(e) => setRandomCount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="random-points">Бал за одне питання</Label>
                    <Input
                      id="random-points"
                      type="number"
                      min="0.01"
                      step="any"
                      value={randomPoints}
                      onChange={(e) => setRandomPoints(e.target.value)}
                    />
                  </div>
                </div>
                <p className="rounded-md bg-muted/50 p-3 text-sm">
                  {Number(randomCount) || 0} випадкових питань ×{" "}
                  {Number(randomPoints) || 0} бал ={" "}
                  {(Number(randomCount) || 0) * (Number(randomPoints) || 0)}{" "}
                  балів
                </p>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialog(null)}>
                  Скасувати
                </Button>
                <Button
                  onClick={addRandom}
                  disabled={availableRandom(bank) < 1}
                >
                  Додати випадкові питання
                </Button>
              </DialogFooter>
            </>
          )}
          {dialog === "bulk-points" && (
            <>
              <DialogHeader>
                <DialogTitle>Замінити бали</DialogTitle>
                <DialogDescription>
                  Встановити однакову кількість балів для вибраних елементів (
                  {selectedCount}).
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Label htmlFor="bulk-points">Бал за питання</Label>
                <Input
                  id="bulk-points"
                  type="number"
                  min="0.01"
                  step="any"
                  value={bulkPoints}
                  onChange={(e) => setBulkPoints(e.target.value)}
                />
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDialog(null)}>
                  Скасувати
                </Button>
                <Button onClick={changeSelectedPoints}>Застосувати</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </PageContainer>
  );
}
