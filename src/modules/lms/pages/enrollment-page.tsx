import { ArrowLeft, ChevronDown, Plus, Search, Unlink } from "lucide-react";
import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router";

import type { EmsUser, LmsModuleRuntime } from "@/integration/contracts";
import { enrollmentGroupInfo, mockEnrollmentGroups } from "@/mocks/fixtures/lms/enrollment-groups";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/common/accordion";
import { Checkbox } from "@/components/ui/common/checkbox";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/common/badge";
import { Button, buttonVariants } from "@/components/ui/common/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader,
  AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/common/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/common/dialog";
import { Input } from "@/components/ui/common/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/common/tabs";
import {
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";

import { ManualEnrollmentPicker } from "../components/manual-enrollment-picker";
import { EnrollmentMemberTable } from "../components/enrollment-member-rows";
import { readEnrollment, writeEnrollment } from "../model/enrollment-preview";
import { LMS_RESOURCES } from "../model/permissions";

type Modal = "sync" | "manual" | "self" | null;
type PreviewGroup = { id: number; name: string; members: EmsUser[] };

function toggle<T>(items: T[], item: T): T[] {
  return items.includes(item)
    ? items.filter((value) => value !== item)
    : [...items, item];
}

export function EnrollmentPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const [modal, setModal] = React.useState<Modal>(
    params.get("add") === "manual" ? "manual" : null,
  );
  const [state, setState] = React.useState(() => readEnrollment(courseId));
  const [selectedGroups, setSelectedGroups] = React.useState<number[]>([]);
  const [selectedSubgroups, setSelectedSubgroups] = React.useState<string[]>(
    [],
  );
  const [syncTab, setSyncTab] = React.useState("workload");
  const [query, setQuery] = React.useState("");
  const [password, setPassword] = React.useState(state.password);
  const [expanded, setExpanded] = React.useState({
    sync: true, manual: false, self: false,
  });
  const people = useAsyncData(async () => {
    const query = { courseId: Number(courseId), limit: 1000 };
    const first = await runtime.repository.listParticipants(query);
    const items = [...first.items];
    for (let page = 2; page <= first.totalPages; page++) {
      const next = await runtime.repository.listParticipants({ ...query, page });
      items.push(...next.items);
    }
    return items;
  }, [runtime, courseId]);
  const users = people.data ?? [];
  const groups: PreviewGroup[] = Array.from(
    new Map(
      users
        .filter((user) => user.student)
        .map((user) => [user.student!.group.id, user.student!.group]),
    ).values(),
  ).map((group) => ({
    ...group,
    members: users.filter((user) => user.student?.group.id === group.id),
  }));
  const syncGroups = [
    ...groups.map((group, index) => ({ ...group, ...enrollmentGroupInfo(group.id), inWorkload: index < 2 })),
    ...mockEnrollmentGroups,
  ];
  const directory = [...users, ...mockEnrollmentGroups.flatMap(group => group.members)];
  const subgroups = syncGroups.flatMap((group) =>
    [0, 1]
      .map((index) => ({
        id: `${group.id}:${index + 1}`,
        groupId: group.id,
        courseNumber: group.courseNumber,
        curator: group.curator,
        name: `${group.name} · підгрупа ${index + 1}`,
        members: group.members.filter(
          (_, memberIndex) => memberIndex % 2 === index,
        ),
      }))
      .filter((subgroup) => subgroup.members.length),
  );
  const visibleGroups = syncGroups.filter(
    (group) =>
      (syncTab === "all" || group.inWorkload) &&
      group.name.toLowerCase().includes(query.toLowerCase().trim()),
  );
  const save = (next: typeof state) => {
    setState(next);
    writeEnrollment(courseId, next);
  };
  const close = () => {
    setModal(null);
    setSelectedGroups([]);
    setSelectedSubgroups([]);
    setQuery("");
    setParams({}, { replace: true });
  };
  const selectedCount = selectedGroups.length + selectedSubgroups.length;

  if (!runtime.can(LMS_RESOURCES.participant, "edit"))
    return <ForbiddenState />;
  if (people.status === "loading")
    return <LoadingState label="Завантаження способів зарахування…" />;
  if (people.status === "error")
    return (
      <ErrorState description={people.error?.message} onRetry={people.reload} />
    );

  const methodToggle = (key: keyof typeof expanded, title: string) => (
    <button
      type="button"
      aria-expanded={expanded[key]}
      className="flex cursor-pointer items-center gap-2 text-left font-bold text-foreground hover:text-primary"
      onClick={() => setExpanded(prev => ({ ...prev, [key]: !prev[key] }))}
    >
      <ChevronDown aria-hidden="true" className={cn(
        "size-4 shrink-0 transition-transform", !expanded[key] && "-rotate-90",
      )} />
      {title}
    </button>
  );

  return (
    <div className="space-y-5 pb-8">
      <div>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">
          Способи зарахування
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Керуйте доступом учасників до курсу.
        </p>
      </div>

      <div className="overflow-x-auto text-sm">
        <div className="space-y-4 md:min-w-[42rem]">
          <section className="overflow-hidden rounded-xl border bg-card" aria-label="Синхронізовані склади">
            <div className="grid grid-cols-[1fr_auto] items-center md:grid-cols-[minmax(14rem,1fr)_13rem_15rem] bg-card">
              <div className="col-span-2 px-4 pt-3 md:col-span-1 md:pb-3">
                {methodToggle("sync", "Синхронізація складів")}
                <p className="text-muted-foreground mt-1 text-xs">
                  Групи та підгрупи з автоматичним оновленням складу
                </p>
              </div>
              <div className="px-4 py-3">
                <Badge variant="secondary">
                  {state.groups.length + state.subgroups.length} підключено
                </Badge>
              </div>
              <div className="px-4 py-3 text-right">
                <Button size="sm" onClick={() => setModal("sync")}>
                  <Plus /> Підключити
                </Button>
              </div>
            </div>
            {expanded.sync && (
              !state.groups.length && !state.subgroups.length ? (
                <p className="border-t py-3 pl-8 text-muted-foreground">Групи та підгрупи ще не підключено.</p>
              ) : (
                <div className="overflow-x-auto border-t">
                  <table aria-label="Синхронізовані склади" className="w-full text-left md:min-w-[600px]">
                    <thead className="bg-muted text-[11.5px] text-muted-foreground tracking-wide uppercase">
                      <tr>
                        <th scope="col" className="py-2.5 pl-4 pr-2 md:pl-8 md:pr-4 !text-left font-semibold uppercase">Група або підгрупа</th>
                        <th scope="col" className="hidden px-4 py-2.5 !text-left md:table-cell font-semibold uppercase">Курс</th>
                        <th scope="col" className="hidden px-4 py-2.5 !text-left md:table-cell font-semibold uppercase">Куратор</th>
                        <th scope="col" className="px-4 py-2.5 !text-right font-semibold uppercase">Дії</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y border-t">
                      {[...state.groups, ...state.subgroups].map(id => {
                        const item = typeof id === "number"
                          ? syncGroups.find(group => group.id === id)
                          : subgroups.find(subgroup => subgroup.id === id);
                        return (
                          <tr key={id} className="bg-card hover:bg-muted">
                            <td className="py-2 pl-4 pr-2 md:pl-8 md:pr-4">
                              <span className="font-medium">{item?.name ?? id}</span>
                              {item && <span className="ml-2 text-xs text-muted-foreground">· {item.members.length} студ.</span>}
                              {item && (
                                <div className="mt-1 text-xs text-muted-foreground md:hidden">
                                  Курс {item.courseNumber ?? "—"} · {item.curator ?? "—"}
                                </div>
                              )}
                            </td>
                            <td className="hidden px-4 py-2 md:table-cell">{item?.courseNumber ?? "—"}</td>
                            <td className="hidden px-4 py-2 md:table-cell">{item?.curator ?? "—"}</td>
                            <td className="px-4 py-2 text-right">
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="max-2xs:w-11 max-2xs:px-0"
                                    aria-label={`Відключити ${item?.name ?? id}`}
                                    title="Відключити"
                                  >
                                    <Unlink className="2xs:hidden" aria-hidden="true" />
                                    <span className="hidden 2xs:inline">Відключити</span>
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Відключити «{item?.name ?? id}»?</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Синхронізація цього складу з курсом припиниться.
                                      Студенти, зараховані лише через цей склад, втратять доступ до курсу.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Скасувати</AlertDialogCancel>
                                    <AlertDialogAction
                                      className={buttonVariants({ variant: "destructive" })}
                                      onClick={() => save({
                                        ...state,
                                        groups: state.groups.filter(value => value !== id),
                                        subgroups: state.subgroups.filter(value => value !== id),
                                      })}
                                    >
                                      Відключити
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            )}
          </section>
          <section className="overflow-hidden rounded-xl border bg-card" aria-label="Ручне зарахування">
            <div className="flex flex-wrap items-center justify-between bg-card md:grid md:grid-cols-[minmax(14rem,1fr)_13rem_15rem]">
              <div className="w-full px-4 pt-3 md:pb-3">
                {methodToggle("manual", "Ручне зарахування")}
                <p className="text-muted-foreground mt-1 text-xs">
                  Окремі студенти, групи та викладачі
                </p>
              </div>
              <div className="px-4 py-3">
                <Badge variant="secondary">
                  {state.manual.length} додано
                </Badge>
              </div>
              <div className="px-4 py-3 text-right">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => setModal("manual")}
                >
                  <Plus /> Додати
                </Button>
              </div>
            </div>
            {expanded.manual && (
              <EnrollmentMemberTable
                manual
                users={directory}
                ids={state.manual}
                onRemove={removed => save({
                  ...state,
                  manual: state.manual.filter(userId => !removed.has(userId)),
                })}
              />
            )}
          </section>
          <section className="overflow-hidden rounded-xl border bg-card" aria-label="Самореєстрація">
            <div className="flex flex-wrap items-center justify-between bg-card md:grid md:grid-cols-[minmax(14rem,1fr)_13rem_15rem]">
              <div className="w-full px-4 pt-3 md:pb-3">
                {methodToggle("self", "Самореєстрація")}
                <p className="text-muted-foreground mt-1 text-xs">
                  Самостійний запис
                  {state.self && state.password
                    ? " за паролем"
                    : " без пароля"}
                </p>
              </div>
              <div className="px-4 py-3">
                <Badge variant="secondary">
                  {state.self ? "Увімкнено" : "Не додано"} · {state.joined.length} зараховано
                </Badge>
              </div>
              <div className="px-4 py-3 text-right">
                <div className="flex flex-wrap justify-end gap-2">
                  {state.self && (
                    <Button
                      variant="destructiveOutline"
                      size="sm"
                      onClick={() =>
                        save({ ...state, self: false, password: "" })
                      }
                    >
                      Видалити
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setPassword(state.password);
                      setModal("self");
                    }}
                  >
                    {state.self ? "Налаштувати" : "Додати"}
                  </Button>
                </div>
              </div>
            </div>
            {expanded.self && (
              <EnrollmentMemberTable
                users={directory}
                ids={state.joined}
                onRemove={removed => save({
                  ...state,
                  joined: state.joined.filter(userId => !removed.has(userId)),
                })}
              />
            )}
          </section>
        </div>
      </div>
      <Dialog
        open={modal !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
      >
        <DialogContent
          className={cn(
            "sm:max-w-xl",
            modal === "sync" || modal === "manual"
              ? "flex max-h-[85dvh] w-[calc(100%-2rem)] flex-col gap-0 overflow-hidden rounded-xl p-0"
              : "max-h-[90dvh] overflow-y-auto",
          )}
        >
          {modal === "sync" && (
            <>
              <div className="space-y-3 p-5">
                <div className="space-y-1">
                  <DialogTitle className="pr-8">Підключити склад</DialogTitle>
                  <DialogDescription>
                    Оберіть цілі групи або окремі підгрупи. Можна вибрати кілька
                    складів.
                  </DialogDescription>
                </div>
                <Tabs value={syncTab} onValueChange={setSyncTab}>
                  <TabsList className="w-full">
                    <TabsTrigger value="workload">Моє навантаження</TabsTrigger>
                    <TabsTrigger value="all">Усі групи</TabsTrigger>
                  </TabsList>
                </Tabs>

                <div className="relative">
                  <Search className="text-muted-foreground absolute inset-y-0 left-3 my-auto size-4" />
                  <Input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Пошук групи"
                    className="pl-9"
                  />
                </div>
              </div>
              <div className="min-h-0 overflow-y-auto border-y p-3">
                <Accordion type="multiple" defaultValue={[]}>
                  {visibleGroups.map((group) => {
                    const children = subgroups.filter(
                      (item) => item.groupId === group.id,
                    );
                    const connected = state.groups.includes(group.id);
                    const whole =
                      connected || selectedGroups.includes(group.id);
                    const partial = children.some(
                      (child) =>
                        selectedSubgroups.includes(child.id) ||
                        state.subgroups.includes(child.id),
                    );
                    return (
                      <AccordionItem
                        key={group.id}
                        value={String(group.id)}
                        className="last:border-b-0"
                      >
                        <div className="flex items-center gap-1">
                          <label
                            className={cn(
                              "flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold",
                              !connected && "cursor-pointer hover:bg-muted",
                              whole && "bg-primary-light text-primary",
                            )}
                          >
                            <Checkbox
                              disabled={connected}
                              checked={
                                whole || (partial ? "indeterminate" : false)
                              }
                              onCheckedChange={(checked) => {
                                setSelectedGroups(
                                  toggle(selectedGroups, group.id),
                                );
                                if (checked === true) {
                                  setSelectedSubgroups((ids) =>
                                    ids.filter(
                                      (id) =>
                                        !children.some(
                                          (child) => child.id === id,
                                        ),
                                    ),
                                  );
                                }
                              }}
                            />
                            <span className="min-w-0 flex-1 break-words">
                              {group.name}
                              <span className="text-muted-foreground block text-xs font-normal">
                                Уся група · {group.members.length} студ.
                              </span>
                            </span>
                            {connected && (
                              <Badge variant="secondary">Підключено</Badge>
                            )}
                          </label>
                          {children.length > 0 && (
                            <AccordionTrigger
                              aria-label={`Підгрупи «${group.name}»`}
                              className="size-11 items-center justify-center border-0 p-0 hover:bg-muted"
                            />
                          )}
                        </div>
                        <AccordionContent className="pb-0 pl-4">
                          {children.map((child) => {
                            const linked = state.subgroups.includes(child.id);
                            const checked =
                              whole ||
                              linked ||
                              selectedSubgroups.includes(child.id);
                            return (
                              <label
                                key={child.id}
                                className={cn(
                                  "flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm",
                                  !whole &&
                                    !linked &&
                                    "cursor-pointer hover:bg-muted",
                                  checked && "bg-primary-light text-primary",
                                )}
                              >
                                <Checkbox
                                  checked={checked}
                                  disabled={whole || linked}
                                  onCheckedChange={() =>
                                    setSelectedSubgroups(
                                      toggle(selectedSubgroups, child.id),
                                    )
                                  }
                                />
                                <span className="min-w-0 flex-1 break-words">
                                  {child.name} · {child.members.length} студ.
                                  <span className="text-muted-foreground block text-xs">
                                    {child.members
                                      .map((user) => user.name)
                                      .join(", ")}
                                  </span>
                                </span>
                                {(linked || connected) && (
                                  <Badge variant="secondary">Підключено</Badge>
                                )}
                              </label>
                            );
                          })}
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
                {!visibleGroups.length && (
                  <p className="text-muted-foreground py-4 text-center text-sm">
                    Груп не знайдено
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 p-4">
                <span className="text-muted-foreground text-sm">
                  Вибрано: {selectedCount}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={close}>
                    Скасувати
                  </Button>
                  <Button
                    disabled={!selectedCount}
                    onClick={() => {
                      save({
                        ...state,
                        groups: [...state.groups, ...selectedGroups],
                        subgroups: [...state.subgroups, ...selectedSubgroups],
                      });
                      close();
                    }}
                  >
                    Підключити
                  </Button>
                </div>
              </div>
            </>
          )}
          {modal === "manual" && (
            <ManualEnrollmentPicker
              groups={syncGroups}
              subgroups={subgroups}
              teachers={users.filter(user => user.teacher)}
              enrollment={state}
              onCancel={close}
              onEnroll={ids => {
                save({ ...state, manual: [...new Set([...state.manual, ...ids])] });
                setExpanded(prev => ({ ...prev, manual: true }));
                close();
              }}
            />
          )}
          {modal === "self" && (
            <>
              <DialogTitle>Самореєстрація</DialogTitle>
              <DialogDescription>
                Після додавання цього способу користувачі зможуть самостійно
                записатися на курс.
              </DialogDescription>
              <div className="space-y-2">
                <label htmlFor="self-password" className="text-sm font-medium">
                  Пароль{" "}
                  <span className="text-muted-foreground font-normal">
                    (необов’язково)
                  </span>
                </label>
                <Input
                  id="self-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Без пароля"
                />
                <p className="text-muted-foreground text-xs">
                  Залиште поле порожнім, щоб дозволити запис без пароля.
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={close}>
                  Скасувати
                </Button>
                <Button
                  onClick={() => {
                    save({ ...state, self: true, password });
                    close();
                  }}
                >
                  Зберегти
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
