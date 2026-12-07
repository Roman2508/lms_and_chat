import { Check, Search, Users, X } from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import type { ChatModuleRuntime, EmsUser } from "@/integration/contracts";
import { Button } from "@/components/ui/common/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/common/dialog";
import { Input } from "@/components/ui/common/input";
import { cn } from "@/lib/utils";

import { ChatAvatar } from "./conversation-list";
import { CHAT_COLORS } from "../model/transforms";

type UserFilter = "all" | "teacher" | "student";

export function NewChatDialog({
  runtime,
  users,
  open,
  onOpenChange,
  onCreated,
}: {
  runtime: ChatModuleRuntime;
  users: EmsUser[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (conversationId: number) => void;
}) {
  const [mode, setMode] = React.useState<"direct" | "group">("direct");
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<UserFilter>("all");
  const [title, setTitle] = React.useState("");
  const [color, setColor] = React.useState(CHAT_COLORS[0]);
  const [selected, setSelected] = React.useState<number[]>([]);
  const [pending, setPending] = React.useState(false);

  const reset = () => {
    setMode("direct");
    setSearch("");
    setFilter("all");
    setTitle("");
    setColor(CHAT_COLORS[0]);
    setSelected([]);
  };

  const filteredUsers = users
    .filter((user) => {
      const query = search.trim().toLowerCase();
      const matchesQuery =
        !query ||
        user.name.toLowerCase().includes(query) ||
        (user.student?.group.name.toLowerCase().includes(query) ?? false);
      const matchesFilter =
        filter === "all" ||
        (filter === "teacher" ? Boolean(user.teacher) : !user.teacher);
      return matchesQuery && matchesFilter;
    })
    .sort(
      (first, second) =>
        Number(Boolean(second.teacher)) - Number(Boolean(first.teacher)) ||
        first.name.localeCompare(second.name, "uk"),
    );

  const groupedUsers = filteredUsers.reduce<Record<string, EmsUser[]>>(
    (groups, user) => {
      const section = user.teacher
        ? "Викладачі"
        : (user.student?.group.name ?? "Студенти");
      groups[section] = [...(groups[section] ?? []), user];
      return groups;
    },
    {},
  );

  const createDirect = async (userId: number) => {
    setPending(true);
    try {
      const conversation = await runtime.repository.createConversation({
        type: "direct",
        memberIds: [userId],
      });
      toast.success("Чат створено");
      reset();
      onCreated(conversation.id);
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Не вдалося створити чат",
      );
    } finally {
      setPending(false);
    }
  };

  const createGroup = async () => {
    if (!title.trim() || selected.length < 2) return;
    setPending(true);
    try {
      const conversation = await runtime.repository.createConversation({
        type: "group",
        title: title.trim(),
        memberIds: selected,
      });
      toast.success("Групу створено");
      reset();
      onCreated(conversation.id);
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Не вдалося створити групу",
      );
    } finally {
      setPending(false);
    }
  };

  const toggleUser = (id: number) => {
    setSelected((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const filters = (
    <div className="flex gap-1 overflow-x-auto py-2" role="tablist">
      {(
        [
          ["all", "Усі"],
          ["teacher", "Викладачі"],
          ["student", "Студенти"],
        ] as [UserFilter, string][]
      ).map(([key, label]) => (
        <button
          key={key}
          type="button"
          role="tab"
          aria-selected={filter === key}
          onClick={() => setFilter(key)}
          className={cn(
            "rounded-lg px-2.5 py-1.5 text-[13px] font-semibold whitespace-nowrap",
            filter === key
              ? "bg-primary-light text-primary"
              : "text-muted-foreground hover:bg-muted",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        onOpenChange(value);
        if (!value) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Новий чат або група"
        >
          <Users aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent
        className={cn(
          "gap-0 overflow-hidden p-0",
          mode === "group" ? "sm:max-w-[980px]" : "sm:max-w-[420px]",
        )}
      >
        <DialogHeader
          className={cn(
            "flex flex-row items-center gap-3 px-4 py-3",
            mode === "group" && "border-border border-b",
          )}
        >
          <div className="min-w-0 flex-1">
            <DialogTitle>
              {mode === "group" ? "Нова група" : "Новий чат"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {mode === "group"
                ? "Оберіть учасників і налаштуйте нову групу."
                : "Оберіть користувача для особистого чату."}
            </DialogDescription>
          </div>
        </DialogHeader>

        {mode === "direct" ? (
          <div className="flex max-h-[70vh] min-h-0 flex-col">
            <div className="relative mx-4 mt-3">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Пошук за ім'ям або групою"
                className="pl-9"
                autoFocus
              />
            </div>
            <div className="px-4">{filters}</div>
            <div className="min-h-[120px] flex-1 overflow-y-auto border-t py-1">
              {!search ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode("group");
                    setSelected([]);
                  }}
                  className="hover:bg-muted flex w-full items-center gap-3 px-4 py-2.5 text-left"
                >
                  <span className="bg-primary-light text-primary grid size-10 place-items-center rounded-full">
                    <Users className="size-5" aria-hidden="true" />
                  </span>
                  <span>
                    <b className="block text-sm">Створити групу</b>
                    <span className="text-muted-foreground text-xs">
                      Додайте кількох учасників
                    </span>
                  </span>
                </button>
              ) : null}
              {Object.entries(groupedUsers).map(([section, sectionUsers]) => (
                <React.Fragment key={section}>
                  <p className="text-muted-foreground bg-muted px-4 py-1.5 text-[11px] font-semibold tracking-wide uppercase">
                    {section}
                  </p>
                  {sectionUsers.map((user) => (
                    <UserRow
                      key={user.id}
                      user={user}
                      onClick={() => void createDirect(user.id)}
                      disabled={pending}
                    />
                  ))}
                </React.Fragment>
              ))}
              {filteredUsers.length === 0 ? (
                <p className="text-muted-foreground p-8 text-center text-sm">
                  Нікого не знайдено
                </p>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="flex max-h-[74vh] min-h-0 flex-col">
            <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <section
                className="border-border min-h-0 overflow-y-auto border-b p-5 md:border-r md:border-b-0"
                aria-label="Налаштування групи"
              >
                <div className="flex items-center gap-3">
                  <span
                    className="grid min-w-9 min-h-9 place-items-center rounded-full text-xl font-bold text-white"
                    style={{ backgroundColor: color }}
                  >
                    ?
                  </span>
                  <Input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    placeholder="Назва групи"
                    maxLength={60}
                    aria-label="Назва групи"
                  />
                </div>
                <div
                  className="mt-4 flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label="Колір групи"
                >
                  {CHAT_COLORS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="radio"
                      aria-checked={color === item}
                      aria-label="Колір групи"
                      onClick={() => setColor(item)}
                      className={cn(
                        "grid size-7 place-items-center rounded-full",
                        color === item && "ring-primary ring-2 ring-offset-2",
                      )}
                      style={{ backgroundColor: item }}
                    >
                      {color === item ? (
                        <Check className="size-4 text-white" />
                      ) : null}
                    </button>
                  ))}
                </div>
                <details
                  className="border-border mt-6 rounded-xl border px-3 pt-3 pb-1"
                  open
                >
                  <summary className="cursor-pointer text-sm font-semibold">
                    Швидкий вибір · мої студенти
                  </summary>
                  <div className="mt-3">
                    {Array.from(
                      new Set(
                        users
                          .filter((user) => user.student)
                          .map((user) => user.student?.group.name),
                      ),
                    )
                      .filter(Boolean)
                      .map((group) => {
                        const ids = users
                          .filter((user) => user.student?.group.name === group)
                          .map((user) => user.id);
                        const selectedAll = ids.every((id) =>
                          selected.includes(id),
                        );
                        return (
                          <button
                            key={group}
                            type="button"
                            onClick={() =>
                              setSelected((current) =>
                                selectedAll
                                  ? current.filter((id) => !ids.includes(id))
                                  : Array.from(new Set([...current, ...ids])),
                              )
                            }
                            className={cn(
                              "flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left text-xs",
                              selectedAll
                                ? "bg-primary-light text-primary"
                                : "hover:bg-muted",
                            )}
                          >
                            {group}
                            <span>{ids.length}</span>
                          </button>
                        );
                      })}
                  </div>
                </details>
                <div className="mt-6">
                  <div className="mb-2 flex items-center justify-between text-sm font-semibold">
                    Обрані учасники
                    {selected.length ? (
                      <button
                        type="button"
                        className="text-primary text-xs"
                        onClick={() => setSelected([])}
                      >
                        Очистити
                      </button>
                    ) : null}
                  </div>
                  <div className="space-y-1">
                    {selected.length ? (
                      selected.map((id) => {
                        const user = users.find((item) => item.id === id);
                        return user ? (
                          <div
                            key={id}
                            className="bg-muted flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs"
                          >
                            <span className="min-w-0 flex-1 truncate">
                              {user.name}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleUser(id)}
                              aria-label={"Прибрати " + user.name}
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        ) : null;
                      })
                    ) : (
                      <p className="text-muted-foreground py-5 text-center text-xs">
                        Нікого не обрано.
                        <br />
                        Позначте людей у списку праворуч.
                      </p>
                    )}
                  </div>
                </div>
              </section>
              <section
                className="flex min-h-0 flex-col p-5"
                aria-label="Вибір учасників"
              >
                <div className="relative">
                  <Search
                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Пошук за ім'ям або групою"
                    className="pl-9"
                  />
                </div>
                {filters}
                <div className="min-h-0 flex-1 overflow-y-auto border-t pt-1">
                  {Object.entries(groupedUsers).map(
                    ([section, sectionUsers]) => (
                      <React.Fragment key={section}>
                        <p className="text-muted-foreground bg-muted px-3 py-1.5 text-[11px] font-semibold tracking-wide uppercase">
                          {section}
                        </p>
                        {sectionUsers.map((user) => (
                          <label
                            key={user.id}
                            className="hover:bg-muted flex cursor-pointer items-center gap-3 px-3 py-2"
                          >
                            <input
                              type="checkbox"
                              checked={selected.includes(user.id)}
                              onChange={() => toggleUser(user.id)}
                            />
                            <ChatAvatar name={user.name} size="sm" />
                            <span className="min-w-0 flex-1">
                              <b className="block truncate text-sm">
                                {user.name}
                              </b>
                              <span className="text-muted-foreground block truncate text-xs">
                                {user.teacher
                                  ? "Викладач"
                                  : "Студент · " +
                                    (user.student?.group.name ?? "—")}
                              </span>
                            </span>
                          </label>
                        ))}
                      </React.Fragment>
                    ),
                  )}
                </div>
              </section>
            </div>
            <div className="border-border flex items-center gap-3 border-t px-5 py-3">
              <span className="text-muted-foreground text-xs">
                {selected.length
                  ? "Обрано: " + selected.length
                  : "Оберіть учасників (мінімум 2)"}
              </span>
              <div className="ms-auto flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onOpenChange(false)}
                >
                  Скасувати
                </Button>
                <Button
                  type="button"
                  variant="default"
                  disabled={pending || !title.trim() || selected.length < 2}
                  onClick={() => void createGroup()}
                >
                  {pending ? "Створення…" : "Створити"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function UserRow({
  user,
  onClick,
  disabled,
}: {
  user: EmsUser;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="hover:bg-muted flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors"
    >
      <ChatAvatar name={user.name} size="sm" online={user.teacher !== null} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">
          {user.name}
        </span>
        <span className="text-muted-foreground block truncate text-[13px]">
          {user.teacher
            ? "Викладач"
            : "Студент · " + (user.student?.group.name ?? "—")}
        </span>
      </span>
    </button>
  );
}
