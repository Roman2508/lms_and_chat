import {
  Check,
  ChevronDown,
  CircleHelp,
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
import { cn } from "@/lib/utils";
import { AssessmentQuestionList } from "../components/assessment-question-list";
import { AssessmentQuestionRow } from "../components/assessment-question-row";
import { AssessmentQuestionSettingsBar } from "../components/assessment-question-settings-bar";
import type {
  AssessmentQuestion,
  AssessmentQuestionItem,
} from "../components/assessment-question-types";
import {
  persistQuestionBankState,
  readQuestionBankState,
  type QuestionBankState,
} from "../model/question-banks";

const initialItems: AssessmentQuestionItem[] = [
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
  const [items, setItems] = React.useState<AssessmentQuestionItem[]>(() => {
    const storageKey = `ems-lms-assessment-items-${assessmentId}`;
    const saved = window.localStorage.getItem(storageKey);
    if (saved) {
      try {
        return JSON.parse(saved) as AssessmentQuestionItem[];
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
    ) as AssessmentQuestion[];
    if (saved.length)
      setItems((current) => {
        const present = new Set(
          current
            .filter(
              (i): i is AssessmentQuestionItem & { kind: "question" } =>
                i.kind === "question",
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
          (item): item is AssessmentQuestionItem & { kind: "question" } =>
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
      .filter(
        (i): i is AssessmentQuestionItem & { kind: "question" } =>
          i.kind === "question",
      )
      .map((i) => i.value.id),
  );
  const includedByBank = (name: string) =>
    items.filter((i) => i.kind === "question" && i.value.bank === name).length;
  const randomByBank = (name: string) =>
    items
      .filter(
        (i): i is AssessmentQuestionItem & { kind: "random" } =>
          i.kind === "random" && i.value.bank === name,
      )
      .reduce((sum, i) => sum + i.value.amount, 0);
  const availableBankQuestions: AssessmentQuestion[] = bankState.questions.map(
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
  const selectedCount = items.filter((item) =>
    pickedItems.includes(item.value.id),
  ).length;
  const allItemsSelected = items.length > 0 && selectedCount === items.length;
  const clearSelection = () => {
    setPickedItems([]);
    setSelectMode(false);
  };

  const addBankQuestions = (questions: AssessmentQuestion[]) => {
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
    clearSelection();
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
    clearSelection();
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
  const handlePagesEnabledChange = (enabled: boolean) => {
    setPagesEnabled(enabled);
    if (!enabled) return;
    const count =
      perPage === "all" ? Math.max(1, items.length) : Number(perPage);
    setPageCount(Math.max(1, Math.ceil(items.length / count)));
    setPageById(
      Object.fromEntries(
        items.map((item, index) => [
          item.value.id,
          Math.floor(index / count) + 1,
        ]),
      ),
    );
  };
  const handleItemDrop = (index: number) => {
    if (dragged !== null) move(dragged, index);
    setDragged(null);
  };
  const handleItemSelection = (id: string, checked: boolean) => {
    const next = checked
      ? [...new Set([...pickedItems, id])]
      : pickedItems.filter((selectedId) => selectedId !== id);
    if (!items.some((item) => next.includes(item.value.id))) {
      clearSelection();
      return;
    }
    setPickedItems(next);
  };
  const handlePageChange = (id: string, page: number) =>
    setPageById((current) => ({ ...current, [id]: page }));
  const handlePointsChange = (id: string, points: number) =>
    setItems((current) =>
      current.map((item) => {
        if (item.value.id !== id) return item;
        if (item.kind === "question")
          return { ...item, value: { ...item.value, points } };
        return { ...item, value: { ...item.value, points } };
      }),
    );
  const renderItem = (item: AssessmentQuestionItem, index: number) => (
    <AssessmentQuestionRow
      key={item.value.id}
      item={item}
      index={index}
      itemCount={items.length}
      selectMode={selectMode}
      selected={pickedItems.includes(item.value.id)}
      pagesEnabled={pagesEnabled}
      pageCount={pageCount}
      page={pageById[item.value.id] ?? 1}
      dragged={dragged === index}
      courseId={courseId}
      assessmentId={assessmentId}
      onSelect={handleItemSelection}
      onPageChange={handlePageChange}
      onPointsChange={handlePointsChange}
      onDragStart={setDragged}
      onDrop={handleItemDrop}
      onDragEnd={() => setDragged(null)}
      onMove={move}
      onDuplicate={duplicate}
      onRemove={remove}
    />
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
      <AssessmentQuestionSettingsBar
        itemCount={itemCount}
        totalPoints={totalPoints}
        maxTestPoints={maxTestPoints}
        onMaxTestPointsChange={setMaxTestPoints}
        perPage={perPage}
        onPerPageChange={applyPerPage}
        shuffle={shuffle}
        onShuffleChange={setShuffle}
        pagesEnabled={pagesEnabled}
        onPagesEnabledChange={handlePagesEnabledChange}
      />
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Питання тесту</h2>
          <div className="flex gap-2">
            {selectMode ? (
              <Button
                variant="outline"
                onClick={() => {
                  clearSelection();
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
              <Plus /> Додати питання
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
              onClick={() =>
                allItemsSelected
                  ? clearSelection()
                  : setPickedItems(items.map((item) => item.value.id))
              }
            >
              {allItemsSelected ? "Зняти вибір з усіх" : "Вибрати всі"}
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
        ) : (
          <AssessmentQuestionList
            items={items}
            pagesEnabled={pagesEnabled}
            pageCount={pageCount}
            pageById={pageById}
            renderItem={renderItem}
            onMergePage={mergePage}
            onAddToPage={(page) => {
              setAddToPage(page);
              setDialog("add");
            }}
            onAddPage={addNewPage}
          />
        )}
      </section>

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
