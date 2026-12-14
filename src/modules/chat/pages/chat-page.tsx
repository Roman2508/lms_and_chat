import {
  Bell,
  BellOff,
  ChevronLeft,
  LogOut,
  MessageSquare,
  Pencil,
  Pin,
  Search,
  X,
} from "lucide-react";
import * as React from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";

import type { ChatModuleRuntime } from "@/integration/contracts";

import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/common/dialog";
import { Input } from "@/components/ui/common/input";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/common/tooltip";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import type { ConversationFilter, Message } from "../model/types";

import { ChatComposer } from "../components/chat-composer";
import { ChatAvatar, ConversationList } from "../components/conversation-list";
import { MessageFeed } from "../components/message-feed";
import { NewChatDialog } from "../components/new-chat-dialog";
import { CHAT_RESOURCES } from "../model/permissions";

const FILTERS: { key: ConversationFilter; label: string }[] = [
  { key: "all", label: "Усі" },
  { key: "unread", label: "Непрочитані" },
  { key: "direct", label: "Особисті" },
  { key: "group", label: "Групи" },
];

/**
 * Сторінка чату — `R.chat` референсу:
 * список діалогів ліворуч (340 px), область листування праворуч із плаваючим композером.
 */
export function ChatPage({ runtime }: { runtime: ChatModuleRuntime }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = React.useState("");
  const [filter, setFilter] = React.useState<ConversationFilter>("all");
  const [replyTo, setReplyTo] = React.useState<Message | null>(null);
  const [sending, setSending] = React.useState(false);
  const [newChatOpen, setNewChatOpen] = React.useState(false);
  const [infoOpen, setInfoOpen] = React.useState(false);
  const [forwardMessages, setForwardMessages] = React.useState<Message[]>([]);
  const [forwarding, setForwarding] = React.useState(false);
  const [selectedMessages, setSelectedMessages] = React.useState<Message[]>([]);
  const [clearSelectionToken, setClearSelectionToken] = React.useState(0);
  const [localMessages, setLocalMessages] = React.useState<Message[]>([]);
  const messagesPaneRef = React.useRef<HTMLDivElement | null>(null);

  const activeParam = searchParams.get("conversation");
  const activeId = activeParam ? Number(activeParam) : null;

  const conversations = useAsyncData(
    () => runtime.repository.listConversations({ search, filter }),
    [runtime, search, filter],
  );
  const allConversations = useAsyncData(
    () => runtime.repository.listConversations({ filter: "all", page: 1, limit: 200 }),
    [runtime],
  );

  const active = useAsyncData(
    () =>
      activeId
        ? runtime.repository.getConversation(activeId)
        : Promise.resolve(null),
    [runtime, activeId],
  );

  const messages = useAsyncData(
    () =>
      activeId
        ? runtime.repository.listMessages({
            conversationId: activeId,
            page: 1,
            limit: 200,
          })
        : Promise.resolve(null),
    [runtime, activeId],
  );

  React.useEffect(() => {
    setSelectedMessages([]);
    setLocalMessages([]);
    setClearSelectionToken((value) => value + 1);
  }, [activeId]);

  React.useEffect(() => {
    if (!messages.data) return;
    const loadedIds = new Set(messages.data.items.map((message) => message.id));
    setLocalMessages((current) => current.filter((message) => !loadedIds.has(message.id)));
  }, [messages.data]);

  React.useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const pane = messagesPaneRef.current;
      if (pane) {
        pane.scrollTop = pane.scrollHeight;
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [activeId, messages.data?.items.length, localMessages.length]);

  const users = useAsyncData(() => runtime.repository.listUsers(), [runtime]);

  React.useEffect(() => {
    if (!activeId) {
      return;
    }

    void runtime.repository.markRead(activeId);
  }, [runtime, activeId, conversations.data]);

  React.useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (
        (event.key.toLowerCase() === "k" && (event.ctrlKey || event.metaKey)) ||
        (event.key === "/" && !isTyping)
      ) {
        event.preventDefault();
        const searchInput = document.getElementById(
          "chat-search",
        ) as HTMLInputElement | null;
        searchInput?.focus();
        searchInput?.select();
      }
    };

    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, []);

  if (!runtime.can(CHAT_RESOURCES.conversation, "read")) {
    return <ForbiddenState />;
  }

  const summaries = conversations.data?.items ?? [];
  const activeSummary =
    summaries.find((summary) => summary.conversation.id === activeId) ?? null;
  const canSend = runtime.can(CHAT_RESOURCES.message, "edit");
  const unreadTotal = summaries.reduce(
    (total, summary) => total + summary.unreadCount,
    0,
  );
  const activeParticipants = activeSummary?.participants ?? [];
  const isActiveGroup = active.data?.type === "group";
  const visibleMessages = React.useMemo(() => {
    const loaded = messages.data?.items ?? [];
    return [
      ...loaded,
      ...localMessages.filter((localMessage) => !loaded.some((message) => message.id === localMessage.id)),
    ];
  }, [localMessages, messages.data]);

  const onSelect = (conversationId: number) => {
    const next = new URLSearchParams(searchParams);

    next.set("conversation", String(conversationId));
    setSearchParams(next);
  };

  const onSend = async (text: string) => {
    if (!activeId) {
      return;
    }

    setSending(true);

    try {
      const sent = await runtime.repository.sendMessage({
        conversationId: activeId,
        text,
        replyToId: replyTo?.id ?? null,
      });
      setLocalMessages((current) => [...current, sent]);
      setReplyTo(null);
      conversations.reload();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Не вдалося надіслати повідомлення",
      );
    } finally {
      setSending(false);
    }
  };

  const onSendVoice = async (voice: NonNullable<Message["voice"]>) => {
    if (!activeId) {
      return;
    }

    try {
      const sent = await runtime.repository.sendMessage({
        conversationId: activeId,
        text: "",
        voice,
        replyToId: replyTo?.id ?? null,
      });
      setLocalMessages((current) => [...current, sent]);
      setReplyTo(null);
      conversations.reload();
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Не вдалося надіслати голосове повідомлення",
      );
    }
  };

  const onDelete = async (message: Message) => {
    try {
      await runtime.repository.deleteMessage(message.id);
      toast.success("Повідомлення видалено");
      messages.reload();
      conversations.reload();
    } catch (cause) {
      toast.error(
        cause instanceof Error
          ? cause.message
          : "Не вдалося видалити повідомлення",
      );
    }
  };

  const onReact = async (message: Message, emoji: string) => {
    try {
      await runtime.repository.reactToMessage(message.id, emoji, runtime.currentUser.id);
      messages.reload();
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Не вдалося додати реакцію",
      );
    }
  };

  const onForwardTo = async (targetConversationId: number) => {
    if (forwardMessages.length === 0) {
      return;
    }

    setForwarding(true);
    try {
      for (const message of forwardMessages) {
        await runtime.repository.sendMessage({
          conversationId: targetConversationId,
          text: message.text,
          voice: message.voice,
          forwardedFrom: { authorName: message.authorName },
        });
      }
      toast.success("Повідомлення переслано");
      setForwardMessages([]);
      conversations.reload();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Не вдалося переслати повідомлення");
    } finally {
      setForwarding(false);
    }
  };

  const onUpdateConversation = async (
    conversationId: number,
    values: { pinned?: boolean; muted?: boolean },
  ) => {
    try {
      await runtime.repository.updateConversation({ conversationId, ...values });
      conversations.reload();
      allConversations.reload();
      if (conversationId === activeId) {
        active.reload();
      }
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Не вдалося оновити чат");
    }
  };

  const onMarkRead = async (conversationId: number) => {
    await runtime.repository.markRead(conversationId);
    conversations.reload();
  };

  const onLeave = async (conversationId: number) => {
    try {
      await runtime.repository.leaveConversation(conversationId);
      if (conversationId === activeId) {
        const next = new URLSearchParams(searchParams);
        next.delete("conversation");
        setSearchParams(next);
      }
      conversations.reload();
      allConversations.reload();
      toast.success("Чат видалено зі списку");
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Не вдалося видалити чат");
    }
  };

  return (
    <div className="border-border bg-card -mx-2 -my-5 grid h-[calc(100dvh-65px)] min-h-0 grid-cols-1 overflow-hidden border-y 2xs:-mx-4 md:-mx-6 md:-my-6 md:grid-cols-[340px_minmax(0,_1fr)]">
      <aside
        className={cn(
          "border-border flex min-h-0 flex-col border-b md:border-r md:border-b-0 px-4 md:px-0",
          activeId ? "hidden md:flex" : "flex",
        )}
      >
        <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2">
          <h1 className="text-[17px] font-semibold">Чат</h1>
          <NewChatDialog
            runtime={runtime}
            users={users.data ?? []}
            open={newChatOpen}
            onOpenChange={setNewChatOpen}
            onCreated={(conversationId) => {
              setNewChatOpen(false);
              onSelect(conversationId);
            }}
          />
        </div>

        <div className="relative mx-3 mb-2">
          <Search
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden="true"
          />
          <Input
            id="chat-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Пошук (Ctrl+K)"
            aria-label="Пошук діалогів"
            className="h-9 pl-9"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto px-3 pb-2">
          {FILTERS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              aria-pressed={filter === item.key}
              className={cn(
                "flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-semibold whitespace-nowrap transition-colors",
                filter === item.key
                  ? "bg-primary-light text-primary"
                  : "text-muted-foreground hover:bg-neutral-light hover:text-foreground",
              )}
            >
              {item.label}
              {item.key === "unread" && unreadTotal > 0 ? (
                <span className="bg-primary grid h-4 min-w-4 place-items-center rounded-full px-1 text-[10px] font-bold text-white">
                  {unreadTotal}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="border-border min-h-0 flex-1 overflow-y-auto border-t">
          {conversations.status === "loading" ? (
            <LoadingState label="Завантаження чатів…" />
          ) : null}

          {conversations.status === "error" ? (
            <ErrorState
              description={conversations.error?.message}
              onRetry={conversations.reload}
            />
          ) : null}

          {conversations.status === "success" && summaries.length === 0 ? (
            <p className="text-muted-foreground p-8 text-center text-sm">
              {search
                ? "Нічого не знайдено"
                : filter === "unread"
                  ? "Непрочитаних чатів немає"
                  : "Чатів поки немає"}
            </p>
          ) : null}

          {summaries.length > 0 ? (
            <ConversationList
              summaries={summaries}
              activeId={activeId}
              currentUserId={runtime.currentUser.id}
              onSelect={onSelect}
              onUpdate={onUpdateConversation}
              onMarkRead={onMarkRead}
              onLeave={onLeave}
            />
          ) : null}
        </div>
      </aside>
      <section
        className={cn(
          "relative flex min-h-0 flex-col",
          activeId ? "flex" : "hidden md:flex",
        )}
        aria-label="Область листування"
      >
        {!activeId ? (
          <div className="bg-muted/30 flex flex-1 items-center justify-center">
            <EmptyState
              title="Оберіть чат, щоб почати спілкування"
              description="Оберіть діалог у списку ліворуч або створіть новий чат."
              action={
                <Button
                  type="button"
                  variant="default"
                  onClick={() => setNewChatOpen(true)}
                >
                  <MessageSquare aria-hidden="true" />
                  Новий чат
                </Button>
              }
            />
          </div>
        ) : (
          <>
            <header className="bg-card border-border flex min-h-[60px] items-center gap-3 border-b px-4 py-2">
              {selectedMessages.length > 0 ? (
                <>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Скасувати вибір"
                    onClick={() => {
                      setSelectedMessages([]);
                      setClearSelectionToken((value) => value + 1);
                    }}
                  >
                    <X />
                  </Button>
                  <span className="font-semibold">Вибрано: {selectedMessages.length}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-primary ml-auto"
                    onClick={() => setForwardMessages(selectedMessages)}
                  >
                    Переслати
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setSelectedMessages([]);
                      setClearSelectionToken((value) => value + 1);
                    }}
                  >
                    Скасувати
                  </Button>
                </>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Назад до списку чатів"
                className={cn("md:hidden", selectedMessages.length > 0 && "hidden")}
                onClick={() => {
                  const next = new URLSearchParams(searchParams);

                  next.delete("conversation");
                  setSearchParams(next);
                }}
              >
                <ChevronLeft aria-hidden="true" />
              </Button>

              <button
                type="button"
                className={cn("hover:bg-muted/60 -m-1 flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1 text-left transition-colors", selectedMessages.length > 0 && "hidden")}
                onClick={() => setInfoOpen(true)}
                aria-label={
                  isActiveGroup
                    ? "Відкрити інформацію про групу"
                    : "Відкрити інформацію про чат"
                }
              >
                <ChatAvatar
                  name={activeSummary?.title ?? "Чат"}
                  color={active.data?.color ?? null}
                  size="sm"
                />

                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {activeSummary?.title ?? "Чат"}
                  </span>
                  <span className="text-muted-foreground block truncate text-[12.5px]">
                    {isActiveGroup
                      ? `${activeParticipants.length} учасників`
                      : "Особистий діалог"}
                  </span>
                </span>
              </button>
              {selectedMessages.length === 0 ? (
                <div className="ml-auto flex items-center gap-1">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={active.data?.pinned ? "Відкріпити чат" : "Закріпити чат"}
                        onClick={() => activeId && void onUpdateConversation(activeId, { pinned: !active.data?.pinned })}
                      >
                        <Pin className={cn("size-4", active.data?.pinned && "text-primary fill-primary/15")} />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{active.data?.pinned ? "Відкріпити чат" : "Закріпити чат"}</TooltipContent>
                  </Tooltip>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={active.data?.muted ? "Увімкнути сповіщення" : "Вимкнути сповіщення"}
                        onClick={() => activeId && void onUpdateConversation(activeId, { muted: !active.data?.muted })}
                      >
                        {active.data?.muted ? (
                          <BellOff className="text-muted-foreground size-4" />
                        ) : (
                          <Bell className="size-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{active.data?.muted ? "Увімкнути сповіщення" : "Вимкнути сповіщення"}</TooltipContent>
                  </Tooltip>
                </div>
              ) : null}
            </header>

            <div
              ref={messagesPaneRef}
              className="chat-message-pattern relative min-h-0 flex-1 overflow-y-auto pb-24"
            >
              {messages.status === "loading" ? (
                <LoadingState label="Завантаження повідомлень…" />
              ) : null}

              {messages.status === "error" ? (
                <ErrorState
                  description={messages.error?.message}
                  onRetry={messages.reload}
                />
              ) : null}

              {messages.data && visibleMessages.length === 0 ? (
                <p className="text-muted-foreground py-16 text-center text-sm">
                  Повідомлень ще немає. Напишіть перше повідомлення.
                </p>
              ) : null}

              {messages.data &&
              visibleMessages.length > 0 &&
              active.data ? (
                <MessageFeed
                  messages={visibleMessages}
                  conversation={active.data}
                  currentUserId={runtime.currentUser.id}
                  onReply={setReplyTo}
                  onDelete={onDelete}
                  onReact={onReact}
                  onForward={(messages) =>
                    setForwardMessages(Array.isArray(messages) ? messages : [messages])
                  }
                  onSelectionChange={setSelectedMessages}
                  clearSelectionToken={clearSelectionToken}
                />
              ) : null}
            </div>

            {canSend ? (
              <ChatComposer
                disabled={sending}
                replyTo={replyTo}
                onCancelReply={() => setReplyTo(null)}
                onSend={onSend}
                onSendVoice={onSendVoice}
              />
            ) : (
              <p className="text-muted-foreground bg-card border-border border-t px-4 py-3 text-sm">
                Ваша роль не дозволяє надсилати повідомлення.
              </p>
            )}
          </>
        )}
      </section>

      <Dialog open={forwardMessages.length > 0} onOpenChange={(open) => !open && setForwardMessages([])}>
        <DialogContent className="max-h-[80vh] gap-0 overflow-hidden p-0 sm:max-w-[420px]">
          <div className="border-border border-b px-4 py-3">
            <DialogTitle>Переслати повідомлення</DialogTitle>
            <DialogDescription className="mt-1">
              Оберіть чат, у який потрібно переслати {forwardMessages.length > 1 ? `${forwardMessages.length} повідомлення` : "повідомлення"}.
            </DialogDescription>
          </div>
          <div className="min-h-0 overflow-y-auto p-2">
            {(allConversations.data?.items ?? summaries)
              .filter((summary) => summary.conversation.id !== activeId)
              .map((summary) => (
                <button
                  key={summary.conversation.id}
                  type="button"
                  disabled={forwarding}
                  onClick={() => void onForwardTo(summary.conversation.id)}
                  className="hover:bg-muted flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors disabled:opacity-50"
                >
                  <ChatAvatar name={summary.title} color={summary.conversation.color} size="sm" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{summary.title}</span>
                  <span className="text-muted-foreground text-xs">
                    {summary.conversation.type === "group" ? "Група" : "Чат"}
                  </span>
                </button>
              ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
        <DialogContent className="max-h-[85vh] gap-0 overflow-hidden p-0 sm:max-w-[420px]">
          <div className="flex items-center gap-3 px-4 pt-3.5 pb-2">
            <DialogTitle className="flex-1 text-[17px]">
              {isActiveGroup ? "Група" : "Інформація"}
            </DialogTitle>
          </div>

          <div className="max-h-[calc(85vh-120px)] overflow-y-auto">
            <div className="flex flex-col items-center gap-2 px-4 pt-4 pb-3 text-center">
              <ChatAvatar
                name={activeSummary?.title ?? "Чат"}
                color={active.data?.color ?? null}
                size="lg"
              />
              <p className="text-lg font-semibold">
                {activeSummary?.title ?? "Чат"}
              </p>
              <DialogDescription>
                {isActiveGroup
                  ? `${activeParticipants.length} учасників`
                  : "Особистий діалог"}
              </DialogDescription>
            </div>

            <div className="flex flex-wrap justify-center gap-2 px-4 pb-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Стан закріплення оновлено")}
              >
                {active.data?.pinned ? "Відкріпити" : "Закріпити"}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => toast.info("Налаштування сповіщень оновлено")}
              >
                {active.data?.muted
                  ? "Увімкнути сповіщення"
                  : "Вимкнути сповіщення"}
              </Button>
            </div>

            {isActiveGroup ? (
              <>
                <div className="text-muted-foreground border-border flex items-center justify-between border-t px-4 pt-3 pb-2 text-[11px] font-bold tracking-[0.06em] uppercase">
                  <span>Учасники</span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="px-2.5 py-1 text-xs normal-case tracking-normal"
                    onClick={() =>
                      toast.info("Додавання учасників буде доступне пізніше")
                    }
                  >
                    + Додати
                  </Button>
                </div>
                <div className="max-h-[260px] overflow-y-auto">
                  {activeParticipants.map((participant) => (
                    <div
                      key={participant.id}
                      className="flex items-center gap-3 px-4 py-1.5"
                    >
                      <ChatAvatar name={participant.name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {participant.name}
                          {participant.id === runtime.currentUser.id
                            ? " (Ви)"
                            : ""}
                        </p>
                        <p className="text-muted-foreground text-xs">
                          {participant.teacher ? "Викладач" : "Студент"}
                        </p>
                      </div>
                      {active.data?.ownerId === participant.id ? (
                        <Badge variant="secondary">власник</Badge>
                      ) : null}
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>

          <div className="border-border flex justify-end gap-2 border-t px-4 py-3">
            {isActiveGroup ? (
              <Button
                type="button"
                variant="ghost"
                className="text-destructive hover:text-destructive"
                onClick={() =>
                  toast.info("Вихід із групи буде доступний пізніше")
                }
              >
                <LogOut aria-hidden="true" />
                Вийти з групи
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={() => setInfoOpen(false)}
            >
              Закрити
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
