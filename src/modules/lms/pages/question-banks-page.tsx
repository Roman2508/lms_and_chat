import { MoreHorizontal, Plus, Trash2 } from "lucide-react";
import * as React from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/common/button";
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
  type QuestionBank,
  type QuestionBankState,
} from "../model/question-banks";

type BankFormMode = "create" | "rename";

export function QuestionBanksPage() {
  const { courseId = "1" } = useParams<{ courseId: string }>();
  const [state, setState] = React.useState<QuestionBankState>(() =>
    readQuestionBankState(courseId),
  );
  const [formOpen, setFormOpen] = React.useState(false);
  const [formMode, setFormMode] = React.useState<BankFormMode>("create");
  const [formBank, setFormBank] = React.useState<QuestionBank | null>(null);
  const [name, setName] = React.useState("");
  const [formError, setFormError] = React.useState("");
  const [deleteBank, setDeleteBank] = React.useState<QuestionBank | null>(null);
  const [targetBankId, setTargetBankId] = React.useState("");

  const updateState = (next: QuestionBankState) =>
    setState(persistQuestionBankState(courseId, next));
  const getQuestionCount = (bankId: string) =>
    state.questions.filter((question) => question.bankId === bankId).length;
  const latestUpdate = (bank: QuestionBank) =>
    state.questions
      .filter((question) => question.bankId === bank.id)
      .reduce(
        (date, question) =>
          question.updatedAt > date ? question.updatedAt : date,
        bank.updatedAt,
      );
  const deleteQuestions = deleteBank
    ? state.questions.filter((question) => question.bankId === deleteBank.id)
    : [];
  const usedQuestions = deleteQuestions.filter(
    (question) => question.usedInTests.length > 0,
  );
  const hasRandomDependency = deleteBank
    ? readRandomBankReferences().includes(deleteBank.name)
    : false;
  const targetBanks = deleteBank
    ? state.banks.filter((bank) => bank.id !== deleteBank.id)
    : [];
  const assessmentBanks = state.banks.filter(
    (bank) => bank.origin === "assessment",
  );
  const manualBanks = state.banks.filter(
    (bank) => bank.origin !== "assessment",
  );

  const renderBankTable = (banks: QuestionBank[]) =>
    banks.length === 0 ? (
      <p className="rounded-lg border border-dashed px-4 py-6 text-sm text-muted-foreground">
        Банків поки немає.
      </p>
    ) : (
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <div className="w-full text-left">Назва банку</div>
              </TableHead>
              <TableHead className="hidden w-40 md:table-cell">
                <div className="w-full text-left">
                  <span className="md:inline lg:hidden">Питання</span>
                  <span className="hidden lg:inline">Кількість питань</span>
                </div>
              </TableHead>
              <TableHead className="hidden w-30 2xs:table-cell md:w-48">
                <div className="w-full text-left">Оновлено</div>
              </TableHead>
              <TableHead className="w-14 text-right">Дії</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {banks.map((bank) => (
              <TableRow key={bank.id}>
                <TableCell className="max-w-0">
                  <Link
                    to={`/lms/courses/${courseId}/question-banks/${bank.id}`}
                    className="block text-wrap font-medium text-primary leading-tight hover:underline"
                  >
                    {bank.name}
                  </Link>
                  <span className="mt-0.5 block text-sm text-muted-foreground md:hidden">
                    Питань: {getQuestionCount(bank.id)}
                    <span className="2xs:hidden">
                      <span className="mx-1" aria-hidden="true">•</span>
                      Оновлено: {formatBankDate(latestUpdate(bank))}
                    </span>
                  </span>
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  {getQuestionCount(bank.id)}
                </TableCell>
                <TableCell className="hidden text-muted-foreground 2xs:table-cell">
                  {formatBankDate(latestUpdate(bank))}
                </TableCell>
                <TableCell className="text-right">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Дії для банку ${bank.name}`}
                      >
                        <MoreHorizontal />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem asChild>
                        <Link
                          to={`/lms/courses/${courseId}/question-banks/${bank.id}`}
                        >
                          Відкрити
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => openRename(bank)}>
                        Перейменувати
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => {
                          setDeleteBank(bank);
                          setTargetBankId(
                            state.banks.find((other) => other.id !== bank.id)
                              ?.id ?? "",
                          );
                        }}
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
    );

  function readRandomBankReferences() {
    const stored = window.localStorage.getItem("ems-lms-assessment-items-3001");
    if (!stored) return ["Комп'ютерні мережі"]; // seeded test contains a random block from this bank
    try {
      const items = JSON.parse(stored) as {
        kind?: string;
        value?: { bank?: string };
      }[];
      return items
        .filter((item) => item.kind === "random")
        .map((item) => item.value?.bank ?? "");
    } catch {
      return [];
    }
  }

  const openCreate = () => {
    setFormMode("create");
    setFormBank(null);
    setName("");
    setFormError("");
    setFormOpen(true);
  };
  const openRename = (bank: QuestionBank) => {
    setFormMode("rename");
    setFormBank(bank);
    setName(bank.name);
    setFormError("");
    setFormOpen(true);
  };
  const submitForm = (event: React.FormEvent) => {
    event.preventDefault();
    const normalized = name.trim().replace(/\s+/g, " ");
    if (!normalized) {
      setFormError("Вкажіть назву банку.");
      return;
    }
    if (
      state.banks.some(
        (bank) =>
          bank.id !== formBank?.id &&
          bank.name.trim().toLocaleLowerCase("uk") ===
            normalized.toLocaleLowerCase("uk"),
      )
    ) {
      setFormError("Банк із такою назвою вже існує.");
      return;
    }
    const updatedAt = new Date().toISOString();
    if (formMode === "create") {
      updateState({
        ...state,
        banks: [
          ...state.banks,
          { id: makeId("bank"), name: normalized, updatedAt, origin: "manual" },
        ],
      });
      toast.success("Банк створено");
    } else if (formBank) {
      updateState({
        banks: state.banks.map((bank) =>
          bank.id === formBank.id
            ? { ...bank, name: normalized, updatedAt }
            : bank,
        ),
        questions: state.questions,
      });
      for (let index = 0; index < window.localStorage.length; index += 1) {
        const key = window.localStorage.key(index);
        if (!key?.startsWith("ems-lms-assessment-items-")) continue;
        try {
          const items = JSON.parse(
            window.localStorage.getItem(key) ?? "[]",
          ) as { kind?: string; value?: { bank?: string } }[];
          const renamed = items.map((item) =>
            item.kind === "random" && item.value?.bank === formBank.name
              ? { ...item, value: { ...item.value, bank: normalized } }
              : item,
          );
          window.localStorage.setItem(key, JSON.stringify(renamed));
        } catch {
          /* Ignore unrelated malformed local demo data. */
        }
      }
      toast.success("Назву банку змінено");
    }
    setFormOpen(false);
  };

  const removeEmptyBank = () => {
    if (
      !deleteBank ||
      getQuestionCount(deleteBank.id) > 0 ||
      hasRandomDependency
    )
      return;
    updateState({
      banks: state.banks.filter((bank) => bank.id !== deleteBank.id),
      questions: state.questions,
    });
    setDeleteBank(null);
    toast.success("Банк видалено");
  };
  const transferThenDelete = () => {
    if (!deleteBank || !targetBankId || hasRandomDependency) return;
    const updatedAt = new Date().toISOString();
    updateState({
      banks: state.banks.filter((bank) => bank.id !== deleteBank.id),
      questions: state.questions.map((question) =>
        question.bankId === deleteBank.id
          ? { ...question, bankId: targetBankId, updatedAt }
          : question,
      ),
    });
    setDeleteBank(null);
    toast.success("Питання перенесено, банк видалено");
  };
  const deleteBankAndQuestions = () => {
    if (!deleteBank || usedQuestions.length || hasRandomDependency) return;
    updateState({
      banks: state.banks.filter((bank) => bank.id !== deleteBank.id),
      questions: state.questions.filter(
        (question) => question.bankId !== deleteBank.id,
      ),
    });
    setDeleteBank(null);
    toast.success("Банк і його питання видалено");
  };

  return (
    <main className="w-full space-y-5 pb-10">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Банки питань</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {state.banks.length} банків · {state.questions.length} питань
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus /> Створити банк
        </Button>
      </header>
      {state.banks.length === 0 ? (
        <EmptyState
          title="У курсі ще немає банків"
          description="Створіть банк, щоб організовувати питання тестів."
          action={
            <Button onClick={openCreate}>
              <Plus /> Створити банк
            </Button>
          }
        />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold">Створені вручну</h2>
              <p className="text-sm text-muted-foreground">
                Банки, створені викладачем для повторного використання.
              </p>
            </div>
            {renderBankTable(manualBanks)}
          </section>
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold">Банки тестових завдань</h2>
              <p className="text-sm text-muted-foreground">
                Банки, створені автоматично для тестових завдань.
              </p>
            </div>
            {renderBankTable(assessmentBanks)}
          </section>
        </div>
      )}

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <form onSubmit={submitForm} className="space-y-4">
            <DialogHeader>
              <DialogTitle>
                {formMode === "create" ? "Створити банк" : "Перейменувати банк"}
              </DialogTitle>
              <DialogDescription>
                Назва має бути унікальною в межах цього курсу.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="bank-name">Назва банку</Label>
              <Input
                id="bank-name"
                autoFocus
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  setFormError("");
                }}
                aria-invalid={Boolean(formError)}
              />
              {formError && (
                <p className="text-sm text-destructive">{formError}</p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setFormOpen(false)}
              >
                Скасувати
              </Button>
              <Button type="submit">
                {formMode === "create" ? "Створити" : "Зберегти"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(deleteBank)}
        onOpenChange={(open) => {
          if (!open) setDeleteBank(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Видалити банк «{deleteBank?.name}»?</DialogTitle>
            <DialogDescription>
              {deleteQuestions.length === 0
                ? "Банк порожній — його можна безпечно видалити."
                : `У банку є ${deleteQuestions.length} питань.`}
            </DialogDescription>
          </DialogHeader>
          {hasRandomDependency && (
            <div className="rounded-md border border-warning-border bg-warning-background p-3 text-sm text-warning">
              Банк використовується випадковим блоком тесту. Спочатку приберіть
              цей зв’язок у налаштуваннях питань тесту.
            </div>
          )}
          {deleteQuestions.length > 0 && !hasRandomDependency && (
            <div className="space-y-4">
              {targetBanks.length > 0 ? (
                <div className="space-y-2">
                  <Label>Перенести питання до іншого банку</Label>
                  <Select value={targetBankId} onValueChange={setTargetBankId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Оберіть банк" />
                    </SelectTrigger>
                    <SelectContent>
                      {targetBanks.map((bank) => (
                        <SelectItem key={bank.id} value={bank.id}>
                          {bank.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Питання залишаться доступними в тестах і будуть перенесені
                    перед видаленням банку.
                  </p>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Немає іншого банку, куди можна перенести питання.
                </p>
              )}
              {usedQuestions.length > 0 && (
                <p className="rounded-md border border-warning-border bg-warning-background p-3 text-sm text-warning">
                  {usedQuestions.length} питань використовуються в тестах.
                  Перенести їх можна, але видалити разом із банком не можна,
                  поки вони використовуються.
                </p>
              )}
            </div>
          )}
          <DialogFooter className="flex-wrap">
            <Button variant="outline" onClick={() => setDeleteBank(null)}>
              Скасувати
            </Button>
            {deleteQuestions.length === 0 ? (
              <Button
                variant="destructive"
                disabled={hasRandomDependency}
                onClick={removeEmptyBank}
              >
                <Trash2 /> Видалити банк
              </Button>
            ) : (
              !hasRandomDependency && (
                <>
                  <Button
                    variant="outline"
                    disabled={!targetBankId}
                    onClick={transferThenDelete}
                  >
                    Перенести питання й видалити
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={usedQuestions.length > 0}
                    onClick={deleteBankAndQuestions}
                  >
                    Видалити разом із питаннями
                  </Button>
                </>
              )
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
