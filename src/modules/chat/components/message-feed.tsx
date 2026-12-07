import { Check, CheckCheck, Copy, Forward, MoreVertical, Pause, Play, Reply, Trash2 } from "lucide-react"
import * as React from "react"

import { cn } from "@/lib/utils"

import type { Conversation, Message } from "../model/types"

import { colorForKey, initialsOf, isGroupedWith } from "../model/transforms"

function formatTime(value: string): string {
  return new Date(value).toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })
}

function formatDay(value: string): string {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date(Date.now() - 86400000)

  if (date.toDateString() === today.toDateString()) {
    return "Сьогодні"
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return "Вчора"
  }

  return date.toLocaleDateString("uk-UA", { day: "numeric", month: "long" })
}

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "🎉"]

function formatDuration(value: number): string {
  const seconds = Math.max(0, Math.round(value))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`
}

/** Системна картка — блок `.lc-sy` референсу. */
function SystemMessage({ message }: { message: Message }) {
  return (
    <div className="my-2.5 flex justify-center">
      <span className="bg-card border-border text-muted-foreground rounded-full border px-3 py-1 text-[12.5px] font-semibold">
        {message.text}
      </span>
    </div>
  )
}

function MessageBubble({
  message,
  isOwn,
  isGrouped,
  showAuthor,
  isLast,
  conversation,
  currentUserId,
  replyTarget,
  onReply,
  onDelete,
  onReact,
  onOpenMenu,
}: {
  message: Message
  isOwn: boolean
  isGrouped: boolean
  showAuthor: boolean
  isLast: boolean
  conversation: Conversation
  currentUserId: number
  replyTarget?: Message
  onReply: (message: Message) => void
  onDelete: (message: Message) => void
  onReact: (message: Message, emoji: string) => void
  onOpenMenu: (message: Message, event: React.MouseEvent) => void
}) {
  const authorColor = colorForKey(message.authorName)
  const [playing, setPlaying] = React.useState(false)
  const audioRef = React.useRef<HTMLAudioElement | null>(null)

  const toggleVoice = () => {
    if (!message.voice?.url) {
      setPlaying((value) => !value)
      return
    }

    if (!audioRef.current) {
      audioRef.current = new Audio(message.voice.url)
      audioRef.current.onended = () => setPlaying(false)
    }

    if (playing) {
      audioRef.current.pause()
      setPlaying(false)
    } else {
      void audioRef.current.play().then(() => setPlaying(true)).catch(() => setPlaying(false))
    }
  }

  return (
    <div
      className={cn(
        "flex items-end gap-2",
        isOwn ? "flex-row-reverse justify-start" : "justify-start",
      )}
    >
      {!isOwn && conversation.type === "group" ? (
        <span className="w-[30px] shrink-0">
          {isLast ? (
            <span
              className="grid size-[30px] place-items-center rounded-full text-[11px] font-bold text-white"
              style={{ backgroundColor: authorColor }}
              aria-hidden="true"
            >
              {initialsOf(message.authorName)}
            </span>
          ) : null}
        </span>
      ) : null}

      <div
        className={cn(
          "relative rounded-[14px] border px-2.5 py-1.5",
          message.deleted ? "max-w-full" : "max-w-[min(540px,78%)]",
          isOwn ? "border-primary-border bg-primary-light text-foreground" : "bg-card border-border",
          message.deleted && "whitespace-nowrap",
          !isGrouped && (isOwn ? "rounded-br-[4px]" : "rounded-bl-[4px]"),
        )}
      >
        {showAuthor && conversation.type === "group" ? (
          <span className="text-primary block text-[13px] font-bold">
            {message.authorLabel}
          </span>
        ) : null}

        {message.forwardedFrom ? (
          <div className="text-primary mb-1 text-xs font-semibold">
            Переслано від {message.forwardedFrom.authorName}
          </div>
        ) : null}

        {replyTarget ? (
          <div
            className={cn(
              "border-primary mb-1.5 rounded-r-md border-l-2 px-2 py-1 text-xs",
              isOwn ? "bg-card" : "bg-primary-light",
            )}
          >
            <span className="text-primary block font-semibold">{replyTarget.authorName}</span>
            <span className="text-muted-foreground block truncate">
              {replyTarget.deleted
                ? "Повідомлення видалено"
                : replyTarget.kind === "voice"
                  ? "Голосове повідомлення"
                  : replyTarget.text}
            </span>
          </div>
        ) : null}

        {message.deleted ? (
          <span className="text-muted-foreground text-sm italic">Повідомлення видалено</span>
        ) : message.kind === "voice" && message.voice ? (
          <div className="flex min-w-[190px] items-center gap-2 py-0.5">
            <button
              type="button"
              onClick={toggleVoice}
              className="bg-primary-light text-primary grid size-8 shrink-0 place-items-center rounded-full"
              aria-label={playing ? "Поставити на паузу" : "Відтворити голосове повідомлення"}
            >
              {playing ? <Pause className="size-4" /> : <Play className="ml-0.5 size-4" />}
            </button>
            <div className="flex h-7 flex-1 items-center gap-0.5">
              {message.voice.waveform.map((height, index) => (
                <i
                  key={`${message.id}-wave-${index}`}
                  className="bg-primary/70 w-1 rounded-full"
                  style={{ height: `${Math.max(5, Math.round(height * 100))}%` }}
                />
              ))}
            </div>
            <span className="text-muted-foreground text-[11px] tabular-nums">
              {formatDuration(message.voice.duration)}
            </span>
          </div>
        ) : (
          <span className="text-sm whitespace-pre-wrap break-words">{message.text}</span>
        )}

        <span
          className={cn(
            "text-muted-foreground inline-flex items-center gap-1 text-[11.5px] leading-none",
            message.deleted ? "ml-2 align-middle" : "float-right mt-1.5 ml-2.5",
          )}
        >
          {formatTime(message.createdAt)}
          {isOwn ? (
            <CheckCheck className="text-primary size-3.5" aria-label="Прочитано" />
          ) : (
            <Check className="size-3.5" aria-hidden="true" />
          )}
        </span>

        {!message.deleted && Object.entries(message.reactions ?? {}).length > 0 ? (
          <div className="clear-both mt-1 flex gap-1">
            {Object.entries(message.reactions ?? {}).map(([emoji, users]) => (
              <button
                key={emoji}
                type="button"
                onClick={() => onReact(message, emoji)}
                className={cn(
                  "bg-card border-border rounded-full border px-1.5 py-0.5 text-xs shadow-sm",
                  users.includes(currentUserId) && "border-primary-border",
                )}
                title={`${users.length} реакцій`}
              >
                {emoji} {users.length > 1 ? users.length : ""}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {!message.deleted ? (
        <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
          <button
            type="button"
            onClick={() => onReply(message)}
            aria-label="Відповісти"
            className="text-muted-foreground hover:text-primary grid size-7 place-items-center rounded-full border border-border bg-card"
          >
            <Reply className="size-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={(event) => onOpenMenu(message, event)}
            aria-label="Ще"
            className="text-muted-foreground hover:text-primary grid size-7 place-items-center rounded-full border border-border bg-card"
          >
            <MoreVertical className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  )
}

/**
 * Стрічка повідомлень — блок `.lc-feed` референсу:
 * роздільники днів, бульбашки з автором, часом і гачками дій.
 */
export function MessageFeed({
  messages,
  conversation,
  currentUserId,
  onReply,
  onDelete,
  onReact,
  onForward,
  onSelectionChange,
  clearSelectionToken,
}: {
  messages: Message[]
  conversation: Conversation
  currentUserId: number
  onReply: (message: Message) => void
  onDelete: (message: Message) => void
  onReact: (message: Message, emoji: string) => void
  onForward: (message: Message | Message[]) => void
  onSelectionChange: (messages: Message[]) => void
  clearSelectionToken: number
}) {
  const [menu, setMenu] = React.useState<{ message: Message; x: number; y: number } | null>(null)
  const [selectedIds, setSelectedIds] = React.useState<number[]>([])

  React.useEffect(() => {
    setSelectedIds([])
  }, [clearSelectionToken])

  React.useEffect(() => {
    onSelectionChange(messages.filter((message) => selectedIds.includes(message.id)))
  }, [messages, onSelectionChange, selectedIds])

  React.useEffect(() => {
    const close = () => setMenu(null)
    window.addEventListener("click", close)
    window.addEventListener("scroll", close, true)
    return () => {
      window.removeEventListener("click", close)
      window.removeEventListener("scroll", close, true)
    }
  }, [])

  const openMenu = (message: Message, event: React.MouseEvent) => {
    event.stopPropagation()
    setMenu({
      message,
      x: Math.min(event.clientX, window.innerWidth - 230),
      y: Math.min(event.clientY, window.innerHeight - 260),
    })
  }

  const toggleSelected = (message: Message) => {
    setSelectedIds((current) =>
      current.includes(message.id)
        ? current.filter((id) => id !== message.id)
        : [...current, message.id],
    )
    setMenu(null)
  }
  const days = React.useMemo(
    () => messages.map((message) => new Date(message.createdAt).toDateString()),
    [messages],
  )

  return (
    <ol
      className="mx-auto flex max-w-[696px] flex-col gap-0.5 px-4 py-3"
      role="log"
      aria-live="polite"
      aria-label="Повідомлення"
    >
      {messages.map((message, index) => {
        if (message.kind === "system") {
          return <SystemMessage key={message.id} message={message} />
        }

        const showDay = days[index] !== days[index - 1]
        const previous = messages[index - 1]
        const next = messages[index + 1]
        const grouped = !showDay && isGroupedWith(previous, message)
        const isLast = !isGroupedWith(message, next ?? message)
        const isOwn = message.authorId === currentUserId

        return (
          <React.Fragment key={message.id}>
            {showDay ? (
              <li className="my-2.5 flex justify-center">
                <span className="bg-card border-border text-muted-foreground rounded-full border px-3 py-0.5 text-xs font-semibold">
                  {formatDay(message.createdAt)}
                </span>
              </li>
            ) : null}

            <li
              className={cn(
                "group flex",
                selectedIds.length > 0 && "grid grid-cols-[24px_minmax(0,1fr)] items-center gap-2",
                isOwn && selectedIds.length === 0 && "justify-end",
                grouped ? "mt-0.5" : "mt-2",
                selectedIds.includes(message.id) && "bg-primary-light rounded-lg",
              )}
              onClick={(event) => {
                if (selectedIds.length > 0 && !(event.target as HTMLElement).closest("button")) {
                  toggleSelected(message)
                }
              }}
              onContextMenu={(event) => {
                if (message.kind !== "system") {
                  event.preventDefault()
                  openMenu(message, event)
                }
              }}
            >
              {selectedIds.length > 0 ? (
                <button
                  type="button"
                  aria-label={selectedIds.includes(message.id) ? "Зняти вибір" : "Вибрати повідомлення"}
                  aria-pressed={selectedIds.includes(message.id)}
                  onClick={() => toggleSelected(message)}
                  className={cn(
                    "border-primary bg-card grid size-5 shrink-0 place-items-center rounded-full border-2",
                    selectedIds.includes(message.id) && "border-primary bg-primary",
                  )}
                >
                  {selectedIds.includes(message.id) ? <Check className="text-primary-foreground size-3.5" /> : null}
                </button>
              ) : null}
              <div className={cn("min-w-0", selectedIds.length > 0 && "col-start-2")}>
                <MessageBubble
                  message={message}
                  isOwn={isOwn}
                  isGrouped={grouped}
                  showAuthor={!grouped}
                  isLast={isLast}
                  conversation={conversation}
                  currentUserId={currentUserId}
                  replyTarget={message.replyToId ? messages.find((item) => item.id === message.replyToId) : undefined}
                  onReply={onReply}
                  onDelete={onDelete}
                  onReact={onReact}
                  onOpenMenu={openMenu}
                />
              </div>
            </li>
          </React.Fragment>
        )
      })}
      {menu ? (
        <li
          className="bg-popover text-popover-foreground fixed z-50 w-[220px] rounded-xl border p-1.5 shadow-xl"
          style={{ left: menu.x, top: menu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          {!menu.message.deleted ? (
            <div className="border-border mb-1 flex items-center justify-between border-b px-1 pb-1">
              {QUICK_REACTIONS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="hover:bg-muted grid size-7 place-items-center rounded-md text-base"
                  onClick={() => {
                    onReact(menu.message, emoji)
                    setMenu(null)
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          ) : null}
          {!menu.message.deleted ? (
            <button
              type="button"
              className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
              onClick={() => {
                onReply(menu.message)
                setMenu(null)
              }}
            >
              <Reply className="size-4" /> Відповісти
            </button>
          ) : null}
          {!menu.message.deleted && menu.message.kind !== "voice" ? (
            <button
              type="button"
              className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
              onClick={() => {
                void navigator.clipboard?.writeText(menu.message.text)
                setMenu(null)
              }}
            >
              <Copy className="size-4" /> Копіювати
            </button>
          ) : null}
          {!menu.message.deleted ? (
            <button
              type="button"
              className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
              onClick={() => toggleSelected(menu.message)}
            >
              <Check className="size-4" /> Вибрати
            </button>
          ) : null}
          {!menu.message.deleted ? (
            <button
              type="button"
              className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
              onClick={() => {
                onForward(menu.message)
                setMenu(null)
              }}
            >
              <Forward className="size-4" /> Переслати
            </button>
          ) : null}
          {!menu.message.deleted && menu.message.authorId === currentUserId ? (
            <button
              type="button"
              className="text-destructive hover:bg-destructive-surface flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
              onClick={() => {
                onDelete(menu.message)
                setMenu(null)
              }}
            >
              <Trash2 className="size-4" /> Видалити
            </button>
          ) : null}
        </li>
      ) : null}
    </ol>
  )
}
