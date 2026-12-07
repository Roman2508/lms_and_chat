import { Bell, BellOff, Check, Pin, Trash2 } from "lucide-react"
import * as React from "react"

import { cn } from "@/lib/utils"

import type { ConversationSummary } from "../model/types"

import { buildMessagePreview, colorForKey, initialsOf } from "../model/transforms"

/** Круглий аватар учасника — блок `.lc-av` референсу. */
export function ChatAvatar({
  name,
  color,
  size = "md",
  online = false,
}: {
  name: string
  color?: string | null
  size?: "sm" | "md" | "lg"
  online?: boolean
}) {
  const sizeClass =
    size === "lg" ? "size-[84px] text-2xl" : size === "sm" ? "size-[30px] text-[11px]" : "size-[46px] text-[15px]"

  return (
    <span className="relative shrink-0">
      <span
        className={cn(
          "grid place-items-center rounded-full font-bold text-white",
          sizeClass,
        )}
        style={{ backgroundColor: color ?? colorForKey(name) }}
        aria-hidden="true"
      >
        {initialsOf(name)}
      </span>
      {online ? (
        <span className="bg-success border-card absolute right-0 bottom-0 size-3 rounded-full border-2" />
      ) : null}
    </span>
  )
}

/**
 * Список діалогів — блок `.lc-list`/`.lc-row` референсу:
 * аватар, назва, попереднє повідомлення, час і лічильник непрочитаних.
 */
export function ConversationList({
  summaries,
  activeId,
  currentUserId,
  onSelect,
  onUpdate,
  onMarkRead,
  onLeave,
}: {
  summaries: ConversationSummary[]
  activeId: number | null
  currentUserId: number
  onSelect: (conversationId: number) => void
  onUpdate: (conversationId: number, values: { pinned?: boolean; muted?: boolean }) => void
  onMarkRead: (conversationId: number) => void
  onLeave: (conversationId: number) => void
}) {
  const [menu, setMenu] = React.useState<{ summary: ConversationSummary; x: number; y: number } | null>(null)

  React.useEffect(() => {
    const close = () => setMenu(null)
    window.addEventListener("click", close)
    return () => window.removeEventListener("click", close)
  }, [])

  return (
    <ul className="divide-border relative divide-y" role="listbox" aria-label="Діалоги">
      {summaries.map((summary) => {
        const isActive = summary.conversation.id === activeId
        const online = summary.participants.some(
          (participant) => participant.id !== currentUserId && participant.teacher,
        )

        return (
          <li
            key={summary.conversation.id}
            onContextMenu={(event) => {
              event.preventDefault()
              setMenu({
                summary,
                x: Math.min(event.clientX, window.innerWidth - 230),
                y: Math.min(event.clientY, window.innerHeight - 180),
              })
            }}
          >
            <button
              type="button"
              role="option"
              aria-selected={isActive}
              onClick={() => onSelect(summary.conversation.id)}
              className={cn(
                "hover:bg-neutral-light flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition-colors",
                isActive && "bg-primary-light",
              )}
            >
              <ChatAvatar
                name={summary.title}
                color={summary.conversation.color}
                online={online}
                size="sm"
              />

              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1">
                  <span className="truncate font-semibold">{summary.title}</span>
                  {summary.conversation.pinned ? (
                    <Pin className="text-muted-foreground size-3 shrink-0" aria-label="Закріплено" />
                  ) : null}
                  {summary.conversation.muted ? (
                    <BellOff
                      className="text-muted-foreground size-3 shrink-0"
                      aria-label="Сповіщення вимкнено"
                    />
                  ) : null}
                </span>
                <span className="text-muted-foreground block truncate text-[13px]">
                  {buildMessagePreview(summary, currentUserId)}
                </span>
              </span>

              <span className="flex shrink-0 flex-col items-end gap-1">
                {summary.lastMessage ? (
                  <span className="text-muted-foreground text-[11px]">
                    {new Date(summary.lastMessage.createdAt).toLocaleTimeString("uk-UA", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                ) : null}
                {summary.unreadCount > 0 ? (
                  <span
                    className={cn(
                      "grid h-[18px] min-w-[18px] place-items-center rounded-full px-1 text-[11px] font-bold text-white",
                      summary.muted ? "bg-muted-foreground" : "bg-primary",
                    )}
                  >
                    {summary.unreadCount}
                  </span>
                ) : null}
              </span>
            </button>
          </li>
        )
      })}
      {menu ? (
        <li
          className="bg-popover text-popover-foreground fixed z-50 w-[220px] rounded-xl border p-1.5 shadow-xl"
          style={{ left: menu.x, top: menu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
            onClick={() => {
              onUpdate(menu.summary.conversation.id, { pinned: !menu.summary.conversation.pinned })
              setMenu(null)
            }}
          >
            <Pin className="size-4" /> {menu.summary.conversation.pinned ? "Відкріпити" : "Закріпити"}
          </button>
          <button
            type="button"
            className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
            onClick={() => {
              onUpdate(menu.summary.conversation.id, { muted: !menu.summary.conversation.muted })
              setMenu(null)
            }}
          >
            {menu.summary.conversation.muted ? <Bell className="size-4" /> : <BellOff className="size-4" />}
            {menu.summary.conversation.muted ? "Увімкнути сповіщення" : "Вимкнути сповіщення"}
          </button>
          <button
            type="button"
            className="hover:bg-muted flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
            onClick={() => {
              onMarkRead(menu.summary.conversation.id)
              setMenu(null)
            }}
          >
            <Check className="size-4" /> Позначити прочитаним
          </button>
          <button
            type="button"
            className="text-destructive hover:bg-destructive-surface flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm"
            onClick={() => {
              onLeave(menu.summary.conversation.id)
              setMenu(null)
            }}
          >
            <Trash2 className="size-4" /> Видалити чат
          </button>
        </li>
      ) : null}
    </ul>
  )
}
