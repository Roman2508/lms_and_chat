import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/common/dropdown-menu";
import {
  MessageSquare,
  MoreHorizontal,
  Search,
  SlidersHorizontal,
  UserPlus,
} from "lucide-react";
import * as React from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Badge } from "@/components/ui/common/badge";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/common/avatar";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import { Input } from "@/components/ui/common/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/common/sheet";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";

import { LMS_RESOURCES } from "../model/permissions";
import { initialsOf } from "../model/transforms";

type RoleFilter = "all" | "student" | "teacher" | "assistant";
type GroupFilter = "all" | string;
type StatusFilter = "all" | "active" | "suspended";

/**
 * Екран учасників — `R.participants` референсу:
 * плитки статистики, панель фільтрів і таблиця учасників.
 */
export function ParticipantsPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>();
  const numericId = Number(courseId);
  const navigate = useNavigate();

  const [search, setSearch] = React.useState("");
  const [role, setRole] = React.useState<RoleFilter>("all");
  const [group, setGroup] = React.useState<GroupFilter>("all");
  const [status, setStatus] = React.useState<StatusFilter>("all");
  const [filtersOpen, setFiltersOpen] = React.useState(false);
  const [roleDraft, setRoleDraft] = React.useState<RoleFilter>(role);
  const [groupDraft, setGroupDraft] = React.useState<GroupFilter>(group);
  const [statusDraft, setStatusDraft] = React.useState<StatusFilter>(status);
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(
    () => new Set(),
  );

  const course = useAsyncData(
    () => runtime.repository.getCourse(numericId),
    [runtime, numericId],
  );
  const participants = useAsyncData(
    () => runtime.repository.listParticipants({ courseId: numericId, search }),
    [runtime, numericId, search],
  );

  if (!runtime.can(LMS_RESOURCES.participant, "read")) {
    return <ForbiddenState />;
  }

  if (course.status === "loading" || participants.status === "loading") {
    return <LoadingState label="Завантаження учасників…" />;
  }

  if (participants.status === "error") {
    return (
      <ErrorState
        description={participants.error?.message}
        onRetry={participants.reload}
      />
    );
  }

  if (!course.data) {
    return <EmptyState title="Курс не знайдено" />;
  }

  const all = participants.data?.items ?? [];
  const students = all.filter((user) => !user.teacher);
  const teachers = all.filter((user) => user.teacher);
  const groups = [
    ...new Set(
      students.map((user) => user.student?.group.name).filter(Boolean),
    ),
  ] as string[];

  const filtered = all.filter((user) => {
    const isAssistant = user.roles.some(
      (item) => item.key === "assistant" || item.key === "methodist",
    );
    const matchesRole =
      role === "all" ||
      (role === "student" && !user.teacher) ||
      (role === "teacher" && Boolean(user.teacher) && !isAssistant) ||
      (role === "assistant" && isAssistant);
    const matchesGroup = group === "all" || user.student?.group.name === group;
    const matchesStatus = status === "all" || status === "active";

    return matchesRole && matchesGroup && matchesStatus;
  });

  const allVisibleSelected =
    filtered.length > 0 && filtered.every((user) => selectedIds.has(user.id));
  const toggleSelected = (id: number) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllVisible = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      filtered.forEach((user) =>
        checked ? next.add(user.id) : next.delete(user.id),
      );
      return next;
    });
  };

  const openFilters = () => {
    setRoleDraft(role);
    setGroupDraft(group);
    setStatusDraft(status);
    setFiltersOpen(true);
  };

  const applyFilters = () => {
    setRole(roleDraft);
    setGroup(groupDraft);
    setStatus(statusDraft);
    setFiltersOpen(false);
  };

  const canEdit = runtime.can(LMS_RESOURCES.participant, "edit");

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Учасники</h1>
          <p className="text-muted-foreground text-sm">
            {course.data.title} · 2026/2027
          </p>
        </div>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="default"
              onClick={() =>
                navigate(`/lms/courses/${courseId}/participants/enrollment`)
              }
            >
              <UserPlus aria-hidden="true" />
              Зарахувати користувачів
            </Button>
          </div>
        ) : null}
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { value: all.length, label: "Усього учасників" },
          { value: students.length, label: "Студентів" },
          { value: teachers.length, label: "Викладачів та асистентів" },
          { value: students.length, label: "Активні за 7 днів" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-card rounded-[14px] border p-4 shadow-sm"
          >
            <p className="text-2xl leading-tight font-bold">{stat.value}</p>
            <p className="text-muted-foreground text-xs">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
        <div className="border-border flex items-center justify-between gap-2 border-b p-3 md:grid md:grid-cols-2 min-[840px]:grid-cols-4 2xl:flex 2xl:flex-wrap 2xl:justify-start">
          <div className="relative min-w-0 flex-1 md:w-full md:flex-none 2xl:w-64">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Пошук учасника…"
              aria-label="Пошук учасника"
              className="pl-9"
            />
          </div>

          <div className="hidden min-w-0 md:block 2xl:w-40">
            <Select
              value={role}
              onValueChange={(value) => setRole(value as RoleFilter)}
            >
              <SelectTrigger className="w-full" aria-label="Фільтр за роллю">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Усі ролі</SelectItem>
                <SelectItem value="student">Студенти</SelectItem>
                <SelectItem value="teacher">Викладачі</SelectItem>
                <SelectItem value="assistant">Асистенти</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="hidden min-w-0 md:block 2xl:w-40">
            <Select value={group} onValueChange={setGroup}>
              <SelectTrigger className="w-full" aria-label="Фільтр за групою">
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

          <div className="hidden min-w-0 md:block 2xl:w-40">
            <Select
              value={status}
              onValueChange={(value) => setStatus(value as StatusFilter)}
            >
              <SelectTrigger className="w-full" aria-label="Фільтр за статусом">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Усі статуси</SelectItem>
                <SelectItem value="active">Активні</SelectItem>
                <SelectItem value="suspended">Призупинені</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="md:hidden"
            aria-label="Відкрити фільтри учасників"
            title="Фільтри"
            onClick={openFilters}
          >
            <SlidersHorizontal aria-hidden="true" />
          </Button>
        </div>

        <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
          <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
            <SheetHeader className="border-b pr-14">
              <SheetTitle>Фільтри учасників</SheetTitle>
            </SheetHeader>
            <SheetBody className="space-y-4 p-4">
              <div className="space-y-2">
                <label htmlFor="participants-role-filter" className="text-sm font-medium">
                  Роль
                </label>
                <Select
                  value={roleDraft}
                  onValueChange={(value) => setRoleDraft(value as RoleFilter)}
                >
                  <SelectTrigger id="participants-role-filter" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Усі ролі</SelectItem>
                    <SelectItem value="student">Студенти</SelectItem>
                    <SelectItem value="teacher">Викладачі</SelectItem>
                    <SelectItem value="assistant">Асистенти</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <label htmlFor="participants-group-filter" className="text-sm font-medium">
                  Група
                </label>
                <Select value={groupDraft} onValueChange={setGroupDraft}>
                  <SelectTrigger id="participants-group-filter" className="w-full">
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
              <div className="space-y-2">
                <label htmlFor="participants-status-filter" className="text-sm font-medium">
                  Статус
                </label>
                <Select
                  value={statusDraft}
                  onValueChange={(value) => setStatusDraft(value as StatusFilter)}
                >
                  <SelectTrigger id="participants-status-filter" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Усі статуси</SelectItem>
                    <SelectItem value="active">Активні</SelectItem>
                    <SelectItem value="suspended">Призупинені</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </SheetBody>
            <SheetFooter className="flex-row border-t px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => setFiltersOpen(false)}
              >
                Повернутись
              </Button>
              <Button type="button" className="flex-1" onClick={applyFilters}>
                Застосувати
              </Button>
            </SheetFooter>
          </SheetContent>
        </Sheet>

        {selectedIds.size > 0 ? (
          <div className="bg-primary/5 text-primary flex flex-wrap items-center gap-2 border-b px-3 py-2 text-sm">
            <span>Вибрано: {selectedIds.size}</span>
            <span className="flex gap-2 sm:ms-auto">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Зміна ролі буде доступна пізніше")}
              >
                Змінити роль
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Призупинення буде доступне пізніше")}
              >
                Призупинити
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-destructive"
                onClick={() => toast.info("Відрахування буде доступне пізніше")}
              >
                Відрахувати
              </Button>
            </span>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState
            title="Нікого не знайдено"
            description="Змініть умови пошуку або фільтри."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-muted text-muted-foreground">
                  <th className="w-9 px-1 md:px-2 2xl:px-3 py-2.5 text-left">
                    <Checkbox
                      className="size-[18px] border-2 border-muted-foreground/60 bg-card shadow-sm"
                      checked={allVisibleSelected}
                      onCheckedChange={(checked) =>
                        toggleAllVisible(checked === true)
                      }
                      aria-label="Вибрати всіх видимих учасників"
                    />
                  </th>
                  <th className="w-full px-1 md:px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase 2xs:w-auto">
                    Учасник
                  </th>
                  <th className="hidden px-1 md:px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase sm:table-cell">
                    Група
                  </th>
                  <th className="hidden px-1 md:px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase sm:table-cell">
                    Роль
                  </th>
                  <th className="hidden px-1 md:px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase 3xl:table-cell">
                    Пошта
                  </th>
                  <th className="hidden px-1 md:px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase md:table-cell">
                    Спосіб зарахування
                  </th>
                  <th className="hidden px-1 md:px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase 2xs:table-cell">
                    Остання активність
                  </th>
                  {/* <th className="px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase">
                    Статус
                  </th> */}
                  <th className="w-px px-1 md:px-2 2xl:px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide whitespace-nowrap uppercase 2xs:w-auto">
                    Дії
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) =>
                  (() => {
                    const isAssistant = user.roles.some(
                      (item) =>
                        item.key === "assistant" || item.key === "methodist",
                    );

                    return (
                      <tr
                        key={user.id}
                        className="hover:bg-neutral-light border-border border-t"
                      >
                        <td className="px-2 2xl:px-3 py-2.5">
                          <Checkbox
                            className="size-[18px] border-2 border-muted-foreground/60 bg-card shadow-sm"
                            checked={selectedIds.has(user.id)}
                            onCheckedChange={() => toggleSelected(user.id)}
                            aria-label={`Вибрати ${user.name}`}
                          />
                        </td>
                        <td className="min-w-0 w-full px-1 md:px-2 2xl:px-3 py-2.5 whitespace-nowrap 2xs:min-w-[220px] 2xs:w-auto">
                          <span className="flex items-center gap-2.5">
                            <Avatar className="max-[399px]:hidden">
                              <AvatarImage
                                src={user.picture?.trim() || ""}
                                alt={user.name}
                              />
                              <AvatarFallback className="dark:bg-[linear-gradient(135deg,#334a7a,#7561b3)]">
                                {initialsOf(
                                  user.name.trim().replace(/\s+/g, " "),
                                ) || "КО"}
                              </AvatarFallback>
                            </Avatar>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate font-semibold">
                                {user.name}
                              </span>
                              <span className="text-muted-foreground block max-w-none truncate text-xs 2xs:max-w-44 3xl:hidden">
                                {user.email}
                              </span>
                              <span className="text-muted-foreground mt-0.5 flex min-w-0 items-center gap-2 text-xs sm:hidden">
                                <span className="min-w-0 truncate">
                                  {user.student?.group.name ?? "—"}
                                </span>
                                <Badge
                                  variant={user.teacher ? "tab" : "secondary"}
                                  className="shrink-0 text-[10px]"
                                >
                                  {user.teacher
                                    ? isAssistant
                                      ? "Асистент"
                                      : "Викладач"
                                    : "Студент"}
                                </Badge>
                                <span className="text-muted-foreground shrink-0 2xs:hidden">
                                  {user.teacher ? "Сьогодні" : "Нещодавно"}
                                </span>
                              </span>
                            </span>
                          </span>
                        </td>
                        <td className="text-muted-foreground hidden px-1 md:px-2 2xl:px-3 py-2.5 whitespace-nowrap sm:table-cell">
                          {user.student?.group.name ?? "—"}
                        </td>
                        <td className="hidden px-1 md:px-2 2xl:px-3 py-2.5 whitespace-nowrap sm:table-cell">
                          <Badge variant={user.teacher ? "tab" : "secondary"}>
                            {user.teacher
                              ? isAssistant
                                ? "Асистент"
                                : "Викладач"
                              : "Студент"}
                          </Badge>
                        </td>
                        <td className="text-muted-foreground hidden px-1 md:px-2 2xl:px-3 py-2.5 whitespace-nowrap 3xl:table-cell">
                          {user.email}
                        </td>
                        <td className="text-muted-foreground hidden px-1 md:px-2 2xl:px-3 py-2.5 whitespace-nowrap md:table-cell">
                          {user.teacher ? "Вручну" : "За групою"}
                        </td>
                        <td className="text-muted-foreground hidden px-1 md:px-2 2xl:px-3 py-2.5 whitespace-nowrap 2xs:table-cell">
                          {user.teacher ? "Сьогодні" : "Нещодавно"}
                        </td>
                        {/* <td className="px-2 2xl:px-3 py-2.5 whitespace-nowrap">
                      <Badge variant="success">Активний</Badge>
                    </td> */}
                        <td className="w-px pl-1 pr-2 md:px-2 2xl:px-3 py-2.5 text-right whitespace-nowrap 2xs:w-auto">
                          <span className="inline-flex gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              aria-label={`Написати ${user.name}`}
                              title="Написати в чаті"
                              onClick={() =>
                                runtime.openChat?.({ userId: user.id })
                              }
                            >
                              <MessageSquare aria-hidden="true" />
                            </Button>
                            {user.student &&
                              runtime.can(LMS_RESOURCES.grade, "read") && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      aria-label={`Дії для ${user.name}`}
                                    >
                                      <MoreHorizontal aria-hidden="true" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem
                                      onSelect={() =>
                                        navigate(
                                          `/lms/courses/${courseId}/tasks/students/${user.id}?from=participants`,
                                        )
                                      }
                                    >
                                      Переглянути роботи
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                          </span>
                        </td>
                      </tr>
                    );
                  })(),
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
