import { MoreHorizontal, Plus, Search, Trash2 } from "lucide-react";
import * as React from "react";
import { useParams } from "react-router";
import { toast } from "sonner";

import type { EmsUser, LmsModuleRuntime } from "@/integration/contracts";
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
  DropdownMenuTrigger,
} from "@/components/ui/common/dropdown-menu";
import { Input } from "@/components/ui/common/input";
import { Label } from "@/components/ui/common/label";
import { ResponsiveDateTimeInput } from "./responsive-date-time-input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/common/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/common/tabs";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";
import { isEnrolled } from "../model/assessment-access";
import { readEnrollment } from "../model/enrollment-preview";

type RecipientKind = "student" | "group" | "cohort";
type RecipientOption = { id: string; name: string; count: number };
type AttemptRule = {
  mode: "additional" | "total";
  value: number;
  baseLimit: number;
  resultingLimit: number;
  appliedAt: string;
};
type Override = {
  id: string;
  kind: RecipientKind;
  recipientId: string;
  recipientName: string;
  groupName?: string;
  studentCount?: number;
  openEnabled: boolean;
  open: string;
  closeEnabled: boolean;
  close: string;
  timeEnabled: boolean;
  timeLimit: string;
  attemptsEnabled: boolean;
  attempts?: AttemptRule;
  usedAttempts: number;
  updatedAt: string;
};
type FormState = {
  kind: RecipientKind;
  recipientIds: string[];
  openEnabled: boolean;
  open: string;
  closeEnabled: boolean;
  close: string;
  timeEnabled: boolean;
  timeLimit: string;
  attemptsEnabled: boolean;
  attemptMode: "additional" | "total";
  attemptValue: string;
};

const emptyForm = (kind: RecipientKind = "group"): FormState => ({
  kind,
  recipientIds: [],
  openEnabled: false,
  open: "",
  closeEnabled: false,
  close: "",
  timeEnabled: false,
  timeLimit: "",
  attemptsEnabled: false,
  attemptMode: kind === "student" ? "additional" : "total",
  attemptValue: "1",
});
const storage = (id: string) => `ems-assessment-overrides-v1-${id}`;
const defaults = (assessmentId: string) => {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(`ems-assessment-settings-${assessmentId}`) ??
        "{}",
    ) as {
      open?: string;
      close?: string;
      limitOn?: boolean;
      limit?: string;
      attempts?: string;
    };
    return {
      open: saved.open || "Не обмежено",
      close: saved.close || "Не обмежено",
      time: saved.limitOn ? `${saved.limit ?? "30"} хв` : "Не обмежено",
      attempts: Number(saved.attempts) || 1,
    };
  } catch {
    return {
      open: "Не обмежено",
      close: "Не обмежено",
      time: "Не обмежено",
      attempts: 1,
    };
  }
};
const readRows = (assessmentId: string): Override[] => {
  try {
    return JSON.parse(
      window.localStorage.getItem(storage(assessmentId)) ?? "[]",
    ) as Override[];
  } catch {
    return [];
  }
};
const dateLabel = (value: string) =>
  value
    ? new Intl.DateTimeFormat("uk-UA", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(new Date(value))
    : "За замовчуванням";
const isPast = (value: string) =>
  Boolean(
    value &&
    value !== "Не обмежено" &&
    Number.isFinite(Date.parse(value)) &&
    Date.parse(value) < Date.now(),
  );

export function AssessmentOverridesPanel({
  runtime,
  embedded = false,
}: {
  runtime: LmsModuleRuntime;
  embedded?: boolean;
}) {
  const { courseId = "1", assessmentId = "3001" } = useParams<{
    courseId: string;
    assessmentId: string;
  }>();
  const courseNumber = Number(courseId);
  const participants = useAsyncData(
    () =>
      runtime.repository.listParticipants({
        courseId: courseNumber,
        limit: 500,
      }),
    [runtime, courseNumber],
  );
  const [rows, setRows] = React.useState<Override[]>(() =>
    readRows(assessmentId),
  );
  const [tab, setTab] = React.useState<RecipientKind>("group");
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<Override | null>(null);
  const [form, setForm] = React.useState<FormState>(() => emptyForm());
  const [search, setSearch] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<Override | null>(null);
  const global = defaults(assessmentId);
  const enrollment = readEnrollment(courseId);
  const allParticipants = participants.data?.items ?? [];
  const users = allParticipants.filter(
    (user) =>
      Boolean(user.student) && isEnrolled(user, courseId, allParticipants),
  );
  const groups = [
    ...new Set([
      ...new Map(
      allParticipants
        .filter(
          (user) =>
            user.student && enrollment.groups.includes(user.student.group.id),
        )
        .map((user) => [user.student!.group.id, user.student!.group.name]),
      ).values(),
      ...rows.filter((row) => row.kind === "group").map((row) => row.recipientId),
    ]),
  ].sort((a, b) => a.localeCompare(b, "uk"));
  const enrollmentOptions: RecipientOption[] = [];
  if (users.length || enrollment.self)
    enrollmentOptions.push({
      id: "all",
      name: "Усі зараховані",
      count: users.length,
    });
  const manualCount = users.filter((user) =>
    enrollment.manual.includes(user.id),
  ).length;
  if (manualCount)
    enrollmentOptions.push({
      id: "manual",
      name: "Зараховані вручну",
      count: manualCount,
    });
  const selfCount = users.filter((user) =>
    enrollment.joined.includes(user.id),
  ).length;
  if (enrollment.self)
    enrollmentOptions.push({
      id: "self",
      name: "Самореєстрація",
      count: selfCount,
    });
  rows
    .filter((row) => row.kind === "cohort")
    .forEach((row) => {
      if (!enrollmentOptions.some((option) => option.id === row.recipientId)) {
        enrollmentOptions.push({
          id: row.recipientId,
          name: row.recipientName,
          count: row.studentCount ?? 0,
        });
      }
    });
  const query = search.trim().toLocaleLowerCase("uk");
  const matchedUsers = users.filter((user) =>
    `${user.name} ${user.student?.group.name ?? ""}`
      .toLocaleLowerCase("uk")
      .includes(query),
  );
  const matchedGroups = groups.filter((group) =>
    group.toLocaleLowerCase("uk").includes(query),
  );
  const matchedEnrollmentOptions = enrollmentOptions.filter((option) =>
    option.name.toLocaleLowerCase("uk").includes(query),
  );
  const currentRows = rows.filter((row) => row.kind === tab);
  const usedFor = (recipientId: string) =>
    Number(
      window.localStorage.getItem(
        `ems-assessment-used-${assessmentId}-${recipientId}`,
      ) ?? 0,
    ) || 0;

  const persist = (next: Override[]) => {
    setRows(next);
    window.localStorage.setItem(storage(assessmentId), JSON.stringify(next));
  };
  const toggleRecipient = (id: string) =>
    setForm((current) => ({
      ...current,
      recipientIds: current.recipientIds.includes(id)
        ? current.recipientIds.filter((item) => item !== id)
        : [...current.recipientIds, id],
    }));
  const openNew = (kind: RecipientKind = "group") => {
    setEditing(null);
    setForm(emptyForm(kind));
    setSearch("");
    setDialogOpen(true);
  };
  const openEdit = (row: Override) => {
    setEditing(row);
    setSearch("");
    setForm({
      kind: row.kind,
      recipientIds: [row.recipientId],
      openEnabled: row.openEnabled,
      open: row.open,
      closeEnabled: row.closeEnabled,
      close: row.close,
      timeEnabled: row.timeEnabled,
      timeLimit: row.timeLimit,
      attemptsEnabled: row.attemptsEnabled,
      attemptMode:
        row.attempts?.mode ?? (row.kind === "student" ? "additional" : "total"),
      attemptValue: String(row.attempts?.value ?? 1),
    });
    setDialogOpen(true);
  };
  const baseLimitFor = (recipientId: string) => {
    const existing = rows.find(
      (row) => row.kind === "student" && row.recipientId === recipientId,
    );
    return existing?.attempts?.resultingLimit ?? global.attempts;
  };
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.recipientIds.length) {
      toast.error("Оберіть хоча б одного отримувача");
      return;
    }
    const duplicates = form.recipientIds.filter((id) =>
      rows.some(
        (row) =>
          row.kind === form.kind &&
          row.recipientId === id &&
          row.id !== editing?.id,
      ),
    );
    if (duplicates.length) {
      toast.error("Для одного з отримувачів перевизначення вже існує");
      return;
    }
    if (
      form.attemptsEnabled &&
      (!Number.isInteger(Number(form.attemptValue)) ||
        Number(form.attemptValue) < 1)
    ) {
      toast.error("Кількість спроб має бути цілим числом від 1");
      return;
    }
    if (
      (form.openEnabled && !form.open) ||
      (form.closeEnabled && !form.close)
    ) {
      toast.error("Вкажіть дату та час для кожного перевизначеного поля");
      return;
    }
    if (
      form.timeEnabled &&
      (!Number.isInteger(Number(form.timeLimit)) || Number(form.timeLimit) < 1)
    ) {
      toast.error("Обмеження часу має бути цілим числом від 1 хвилини");
      return;
    }
    if (
      form.openEnabled &&
      form.closeEnabled &&
      form.close &&
      form.open &&
      form.close <= form.open
    ) {
      toast.error("Завершення має бути пізніше за початок");
      return;
    }
    const now = new Date().toISOString();
    const recipients =
      form.kind === "student"
        ? form.recipientIds
            .map((id) => {
              const user = users.find((item) => String(item.id) === id);
              return user
                ? {
                    id,
                    name: user.name,
                    group: user.student?.group.name ?? "",
                    count: 0,
                  }
                : null;
            })
            .filter(
              (
                item,
              ): item is {
                id: string;
                name: string;
                group: string;
                count: number;
              } => Boolean(item),
            )
        : form.kind === "group"
          ? form.recipientIds.map((name) => ({
              id: name,
              name,
              group: name,
              count: users.filter((user) => user.student?.group.name === name)
                .length,
            }))
          : form.recipientIds
              .map((id) => {
                const option = enrollmentOptions.find((item) => item.id === id);
                return option
                  ? { id, name: option.name, group: "", count: option.count }
                  : null;
              })
              .filter(
                (
                  item,
                ): item is {
                  id: string;
                  name: string;
                  group: string;
                  count: number;
                } => Boolean(item),
              );
    if (!recipients.length) {
      toast.error("Не вдалося знайти вибраних отримувачів");
      return;
    }
    const nextRows = [...rows];
    for (const recipient of recipients) {
      const previous = rows.find(
        (row) => row.kind === form.kind && row.recipientId === recipient.id,
      );
      const shouldChangeAttempts =
        form.attemptsEnabled &&
        (!previous?.attemptsEnabled ||
          previous.attempts?.mode !== form.attemptMode ||
          previous.attempts?.value !== Number(form.attemptValue));
      let attemptRule = previous?.attempts;
      if (shouldChangeAttempts) {
        const used =
          previous?.usedAttempts ??
          (form.kind === "student" ? usedFor(recipient.id) : 0);
        const additional =
          form.kind === "student" && form.attemptMode === "additional";
        const base = additional ? baseLimitFor(recipient.id) : global.attempts;
        const resulting = additional
          ? base + Number(form.attemptValue)
          : Number(form.attemptValue);
        attemptRule = {
          mode: additional ? "additional" : "total",
          value: Number(form.attemptValue),
          baseLimit: base,
          resultingLimit: resulting,
          appliedAt: now,
        };
        if (used > resulting)
          toast.warning(
            `${recipient.name}: новий ліміт менший за вже використані спроби (${used})`,
          );
      }
      const row: Override = {
        id: previous?.id ?? `${form.kind}-${recipient.id}`,
        kind: form.kind,
        recipientId: recipient.id,
        recipientName: recipient.name,
        groupName: form.kind === "student" ? recipient.group : undefined,
        studentCount: form.kind === "student" ? undefined : recipient.count,
        openEnabled: form.openEnabled,
        open: form.open,
        closeEnabled: form.closeEnabled,
        close: form.close,
        timeEnabled: form.timeEnabled,
        timeLimit: form.timeLimit,
        attemptsEnabled: form.attemptsEnabled,
        attempts: form.attemptsEnabled ? attemptRule : undefined,
        usedAttempts:
          previous?.usedAttempts ??
          (form.kind === "student" ? usedFor(recipient.id) : 0),
        updatedAt: now,
      };
      const index = nextRows.findIndex((item) => item.id === row.id);
      if (index < 0) nextRows.push(row);
      else nextRows[index] = row;
    }
    persist(nextRows);
    setDialogOpen(false);
    toast.success("Перевизначення збережено");
  };
  const remove = () => {
    if (!deleteTarget) return;
    persist(rows.filter((row) => row.id !== deleteTarget.id));
    setDeleteTarget(null);
    toast.success("Перевизначення видалено");
  };
  const effectiveAttempts = (() => {
    if (!form.attemptsEnabled)
      return editing?.attempts?.resultingLimit ?? global.attempts;
    const count = Number(form.attemptValue) || 0;
    const used =
      editing?.usedAttempts ??
      (form.kind === "student" && form.recipientIds.length === 1
        ? usedFor(form.recipientIds[0]!)
        : 0);
    return {
      limit:
        form.kind !== "student" || form.attemptMode === "total"
          ? count
          : baseLimitFor(form.recipientIds[0] ?? "") + count,
      used,
    };
  })();
  const effectiveClose = form.closeEnabled ? form.close : global.close;
  const latestClosePassed =
    form.kind === "student" &&
    form.attemptsEnabled &&
    form.attemptMode === "additional" &&
    isPast(effectiveClose);

  if (participants.status === "loading")
    return <LoadingState label="Завантаження учасників курсу…" />;
  if (participants.status === "error")
    return (
      <ErrorState
        description={participants.error?.message}
        onRetry={participants.reload}
      />
    );

  return (
    <main className="w-full space-y-5 pb-10">
      {!embedded && (
      <header>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Перевизначення умов тестування
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Налаштуйте особливі умови проходження тесту для способу
            зарахування, академічної групи або окремих студентів.
          </p>
        </div>
      </header>
      )}
      <Tabs
        value={tab}
        onValueChange={(value) => setTab(value as RecipientKind)}
      >
        <div className="flex w-full flex-wrap items-center gap-3">
          <TabsList className="inline-grid w-fit grid-cols-3">
            <TabsTrigger value="cohort">Зарахування</TabsTrigger>
            <TabsTrigger value="group">Групи</TabsTrigger>
            <TabsTrigger value="student">Студенти</TabsTrigger>
          </TabsList>
          <Button className="ms-auto shrink-0" onClick={() => openNew(tab)}>
            <Plus /> Додати перевизначення
          </Button>
        </div>
        {(["cohort", "group", "student"] as const).map((kind) => (
          <TabsContent key={kind} value={kind}>
            {kind === "group" && (
              <p className="mb-3 rounded-md border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                Якщо студент має кілька групових перевизначень, для кожного
                параметра застосовується останнє збережене. Індивідуальне
                перевизначення має пріоритет.
              </p>
            )}
            {currentRows.length === 0 ? (
              <EmptyState
                title={
                  kind === "student"
                    ? "Перевизначень для студентів немає"
                    : kind === "group"
                      ? "Перевизначень для груп немає"
                      : "Перевизначень для зарахувань немає"
                }
                description="Додайте особливі умови для одного чи кількох отримувачів."
              />
            ) : (
              <div className="overflow-hidden rounded-xl border bg-card">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-sm">
                    <thead>
                      <tr className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
                        <th className="px-4 py-3">
                          {kind === "student"
                            ? "Студент"
                            : kind === "group"
                              ? "Академічна група"
                              : "Спосіб зарахування"}
                        </th>
                        {kind !== "student" && (
                          <th className="px-4 py-3">Студентів</th>
                        )}
                        <th className="px-4 py-3">Початок</th>
                        <th className="px-4 py-3">Завершення</th>
                        <th className="px-4 py-3">Обмеження часу</th>
                        <th className="px-4 py-3">Кількість спроб</th>
                        {kind === "student" && (
                          <th className="px-4 py-3">Використано</th>
                        )}
                        <th className="px-4 py-3 text-right">Дії</th>
                      </tr>
                    </thead>
                    <tbody>
                      {currentRows.map((row) => (
                        <tr
                          key={row.id}
                          className="border-b last:border-0 hover:bg-muted/40"
                        >
                          <td className="px-4 py-3 font-medium">
                            {row.recipientName}
                            {kind === "student" && (
                              <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                                {row.groupName || "Без групи"}
                              </span>
                            )}
                          </td>
                          {kind !== "student" && (
                            <td className="px-4 py-3">{row.studentCount}</td>
                          )}
                          <td className="px-4 py-3 text-muted-foreground">
                            {row.openEnabled
                              ? dateLabel(row.open)
                              : "За замовчуванням"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {row.closeEnabled
                              ? dateLabel(row.close)
                              : "За замовчуванням"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {row.timeEnabled
                              ? `${row.timeLimit} хв`
                              : "За замовчуванням"}
                          </td>
                          <td className="px-4 py-3 text-muted-foreground">
                            {row.attemptsEnabled && row.attempts
                              ? `${row.attempts.resultingLimit} загалом${row.attempts.mode === "additional" ? ` (+${row.attempts.value})` : ""}`
                              : "За замовчуванням"}
                          </td>
                          {kind === "student" && (
                            <td className="px-4 py-3">
                              {usedFor(row.recipientId)} /{" "}
                              {row.attempts?.resultingLimit ?? global.attempts}
                            </td>
                          )}
                          <td className="px-4 py-3 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Дії: ${row.recipientName}`}
                                >
                                  <MoreHorizontal />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem
                                  onSelect={() => openEdit(row)}
                                >
                                  Редагувати
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  variant="destructive"
                                  onSelect={() => setDeleteTarget(row)}
                                >
                                  <Trash2 /> Видалити
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="flex max-h-[90vh] flex-col overflow-hidden p-0 sm:max-w-3xl">
          <form onSubmit={save} className="flex min-h-0 flex-1 flex-col">
            <DialogHeader className="shrink-0 px-6 pt-6">
              <DialogTitle>
                {editing
                  ? "Редагувати перевизначення"
                  : "Додати перевизначення"}
              </DialogTitle>
              <DialogDescription>
                Змінюються лише позначені параметри. Інші успадковуються з
                налаштувань тесту.
              </DialogDescription>
            </DialogHeader>
            <div className="min-h-0 flex-1 overflow-y-auto py-4">
              <div className="space-y-5 px-6">
                <div className="space-y-2">
                  <Label>Тип отримувача</Label>
                  <RadioGroup
                    value={form.kind}
                    onValueChange={(value) =>
                      setForm({
                        ...form,
                        kind: value as RecipientKind,
                        recipientIds: [],
                        attemptMode:
                          value === "student" ? "additional" : "total",
                      })
                    }
                    className="flex flex-wrap gap-4"
                  >
                    <label className="flex items-center gap-2">
                      <RadioGroupItem
                        value="cohort"
                        disabled={Boolean(editing)}
                      />{" "}
                      Спосіб зарахування
                    </label>
                    <label className="flex items-center gap-2">
                      <RadioGroupItem
                        value="group"
                        disabled={Boolean(editing)}
                      />{" "}
                      Група
                    </label>
                    <label className="flex items-center gap-2">
                      <RadioGroupItem
                        value="student"
                        disabled={Boolean(editing)}
                      />{" "}
                      Студент
                    </label>
                  </RadioGroup>
                </div>
                <div className="space-y-2">
                  <Label>
                    {form.kind === "student"
                      ? "Студенти курсу"
                      : form.kind === "group"
                        ? "Академічні групи"
                        : "Зарахування на курс"}
                  </Label>
                  {form.kind === "cohort" ? (
                    <>
                      <Select
                        value={form.recipientIds[0] ?? ""}
                        onValueChange={(id) =>
                          setForm((current) => ({
                            ...current,
                            recipientIds: [id],
                          }))
                        }
                      >
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="Оберіть отримувачів" />
                        </SelectTrigger>
                        <SelectContent>
                          {matchedEnrollmentOptions.map((option) => (
                            <SelectItem key={option.id} value={option.id}>
                              {option.name} · {option.count} студ.
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {enrollmentOptions.length === 0 && (
                        <p className="text-sm text-muted-foreground">
                          Немає активних способів зарахування для
                          перевизначення.
                        </p>
                      )}
                    </>
                  ) : (
                    <>
                      {!editing && (
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                          <Input
                            className="pl-9"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder={
                              form.kind === "student"
                                ? "Пошук за ПІБ або групою"
                                : "Пошук групи"
                            }
                          />{" "}
                        </div>
                      )}
                      <div className="max-h-44 space-y-1 overflow-y-auto rounded-md border p-2">
                        {form.kind === "student"
                          ? matchedUsers.map((user: EmsUser) => (
                              <label
                                key={user.id}
                                className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 text-sm hover:bg-muted"
                              >
                                <Checkbox
                                  checked={form.recipientIds.includes(
                                    String(user.id),
                                  )}
                                  onCheckedChange={() =>
                                    toggleRecipient(String(user.id))
                                  }
                                />
                                <span className="min-w-0 flex-1 truncate">
                                  {user.name}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {user.student?.group.name}
                                </span>
                              </label>
                            ))
                          : matchedGroups.map((group) => (
                              <label
                                key={group}
                                className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 text-sm hover:bg-muted"
                              >
                                <Checkbox
                                  checked={form.recipientIds.includes(group)}
                                  onCheckedChange={() => toggleRecipient(group)}
                                />
                                <span>{group}</span>
                                <span className="ml-auto text-xs text-muted-foreground">
                                  {
                                    users.filter(
                                      (user) =>
                                        user.student?.group.name === group,
                                    ).length
                                  }{" "}
                                  студентів
                                </span>
                              </label>
                            ))}
                      </div>
                    </>
                  )}
                  {form.kind === "cohort" ? (
                    <p className="text-xs text-muted-foreground">
                      Правило охоплює всіх учасників вибраного способу
                      зарахування, зокрема тих, хто зарахується пізніше.
                    </p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Обрано: {form.recipientIds.length}. Для кожного буде
                      створено окреме перевизначення.
                    </p>
                  )}
                </div>
                <section className="space-y-3 rounded-lg border p-4">
                  <h3 className="font-semibold">Доступність</h3>
                  {(["open", "close", "time"] as const).map((field) => {
                    const enabledKey =
                      field === "open"
                        ? "openEnabled"
                        : field === "close"
                          ? "closeEnabled"
                          : "timeEnabled";
                    const valueKey = field === "time" ? "timeLimit" : field;
                    const label =
                      field === "open"
                        ? "Початок тестування"
                        : field === "close"
                          ? "Завершення тестування"
                          : "Обмеження часу (хвилини)";
                    const current =
                      field === "open"
                        ? global.open
                        : field === "close"
                          ? global.close
                          : global.time;
                    return (
                      <div
                        key={field}
                        className="grid gap-2 border-t pt-3 sm:grid-cols-[minmax(190px,1fr)_minmax(180px,1.2fr)_minmax(130px,1fr)] sm:items-center"
                      >
                        <label className="flex items-center gap-2 text-sm">
                          <Checkbox
                            checked={form[enabledKey]}
                            onCheckedChange={(checked) =>
                              setForm({
                                ...form,
                                [enabledKey]: checked === true,
                              })
                            }
                          />
                          Перевизначити
                        </label>
                        <div className="space-y-1">
                          <Label>{label}</Label>
                          {field === "time" ? (
                            <Input
                              type="number"
                              min={1}
                              disabled={!form[enabledKey]}
                              value={form[valueKey]}
                              onChange={(event) =>
                                setForm({
                                  ...form,
                                  [valueKey]: event.target.value,
                                })
                              }
                            />
                          ) : (
                            <ResponsiveDateTimeInput
                              type="datetime-local"
                              disabled={!form[enabledKey]}
                              value={form[valueKey]}
                              onChange={(value) =>
                                setForm({ ...form, [valueKey]: value })
                              }
                            />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Зараз: {current}
                        </p>
                      </div>
                    );
                  })}
                </section>
                <section className="space-y-3 rounded-lg border p-4">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={form.attemptsEnabled}
                      onCheckedChange={(checked) =>
                        setForm({ ...form, attemptsEnabled: checked === true })
                      }
                    />
                    <h3 className="font-semibold">
                      Перевизначити кількість спроб
                    </h3>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Поточне загальне обмеження: {global.attempts}{" "}
                    {global.attempts === 1 ? "спроба" : "спроб"}
                  </p>
                  {form.attemptsEnabled && (
                    <>
                      {form.kind === "student" && (
                        <RadioGroup
                          value={form.attemptMode}
                          onValueChange={(value) =>
                            setForm({
                              ...form,
                              attemptMode: value as "additional" | "total",
                            })
                          }
                          className="grid gap-2 sm:grid-cols-2"
                        >
                          <label className="flex cursor-pointer items-start gap-2 rounded-md border p-3">
                            <RadioGroupItem value="additional" />
                            <span>
                              <b className="block text-sm">
                                Надати додаткові спроби
                              </b>
                              <span className="text-xs text-muted-foreground">
                                Збільшує поточний ліміт студента.
                              </span>
                            </span>
                          </label>
                          <label className="flex cursor-pointer items-start gap-2 rounded-md border p-3">
                            <RadioGroupItem value="total" />
                            <span>
                              <b className="block text-sm">
                                Встановити загальний ліміт
                              </b>
                              <span className="text-xs text-muted-foreground">
                                Замінює поточну кількість дозволених спроб.
                              </span>
                            </span>
                          </label>
                        </RadioGroup>
                      )}
                      <div className="max-w-xs space-y-1">
                        <Label>
                          {form.kind === "group" || form.attemptMode === "total"
                            ? "Загальна кількість дозволених спроб"
                            : "Додаткові спроби"}
                        </Label>
                        <Input
                          type="number"
                          min="1"
                          step="1"
                          value={form.attemptValue}
                          onChange={(event) =>
                            setForm({
                              ...form,
                              attemptValue: event.target.value,
                            })
                          }
                        />
                      </div>
                      {typeof effectiveAttempts !== "number" && (
                        <div className="rounded-md bg-muted/60 p-3 text-sm">
                          <div className="grid gap-1 sm:grid-cols-3">
                            <span>
                              Використано спроб: <b>{effectiveAttempts.used}</b>
                            </span>
                            <span>
                              Новий загальний ліміт:{" "}
                              <b>{effectiveAttempts.limit}</b>
                            </span>
                            <span>
                              Залишиться доступно:{" "}
                              <b>
                                {Math.max(
                                  0,
                                  effectiveAttempts.limit -
                                    effectiveAttempts.used,
                                )}
                              </b>
                            </span>
                          </div>
                          <p className="mt-2 text-xs text-muted-foreground">
                            Попередні спроби та результати студента
                            зберігаються.
                          </p>
                        </div>
                      )}
                      {latestClosePassed && (
                        <p className="rounded-md border border-warning-border bg-warning-background p-3 text-sm text-warning">
                          Термін тестування вже завершився. Щоб студент міг
                          скористатися додатковими спробами, продовжте дату
                          завершення.
                        </p>
                      )}
                      {typeof effectiveAttempts !== "number" &&
                        effectiveAttempts.limit < effectiveAttempts.used && (
                          <p className="text-sm text-warning">
                            Новий ліміт менший за кількість уже використаних
                            спроб.
                          </p>
                        )}
                    </>
                  )}
                </section>
              </div>
            </div>
            <DialogFooter className="shrink-0 border-t bg-background px-6 pt-4 pb-6">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
              >
                Скасувати
              </Button>
              <Button type="submit">Зберегти перевизначення</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Видалити перевизначення?</DialogTitle>
            <DialogDescription>
              Умови для «{deleteTarget?.recipientName}» буде прибрано. Спроби та
              результати не видаляються.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Скасувати
            </Button>
            <Button variant="destructive" onClick={remove}>
              <Trash2 /> Видалити
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}
