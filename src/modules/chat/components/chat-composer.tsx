import { Mic, Send, Smile, Square, X } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/common/button"
import { Textarea } from "@/components/ui/common/textarea"
import { cn } from "@/lib/utils"

import type { Message, VoiceMessage } from "../model/types"

const QUICK_REACTIONS = [
  "😀", "😂", "😍", "😊", "😉", "😎", "🤔", "😮", "😢", "😡",
  "👍", "👎", "👏", "🙏", "❤️", "🔥", "🎉", "✅", "💯", "✨",
  "📚", "💬", "🙌", "🤝", "🚀", "🥳", "😴", "🤗",
]

/**
 * Композер повідомлень — блок `.lc-cmw` референсу:
 * плаваюча округла панель з полем вводу, смайликами та кнопкою надсилання.
 */
export function ChatComposer({
  disabled,
  replyTo,
  onCancelReply,
  onSend,
  onSendVoice,
}: {
  disabled?: boolean
  replyTo: Message | null
  onCancelReply: () => void
  onSend: (text: string) => void
  onSendVoice: (voice: VoiceMessage) => void
}) {
  const [text, setText] = React.useState("")
  const [emojisOpen, setEmojisOpen] = React.useState(false)
  const [recording, setRecording] = React.useState(false)
  const [recordingSeconds, setRecordingSeconds] = React.useState(0)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const recorderRef = React.useRef<MediaRecorder | null>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const chunksRef = React.useRef<Blob[]>([])
  const startedAtRef = React.useRef(0)

  React.useLayoutEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = "auto"
    const contentHeight = textarea.scrollHeight
    const maxHeight = 260
    textarea.style.height = `${Math.min(contentHeight, maxHeight)}px`
    textarea.style.overflowY = contentHeight > maxHeight ? "auto" : "hidden"
  }, [recording, text])

  React.useEffect(() => {
    if (!recording) {
      return
    }
    const timer = window.setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - startedAtRef.current) / 1000))
    }, 250)
    return () => window.clearInterval(timer)
  }, [recording])

  React.useEffect(
    () => () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    },
    [],
  )

  const submit = () => {
    const value = text.trim()

    if (!value || disabled) {
      return
    }

    onSend(value)
    setText("")
    setEmojisOpen(false)
  }

  const stopRecording = () => {
    recorderRef.current?.stop()
  }

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      return
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const recorder = new MediaRecorder(stream)
      streamRef.current = stream
      recorderRef.current = recorder
      chunksRef.current = []
      startedAtRef.current = Date.now()
      setRecordingSeconds(0)
      setRecording(true)

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data)
        }
      }
      recorder.onstop = () => {
        const duration = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000))
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" })
        const waveform = Array.from({ length: 28 }, (_, index) =>
          0.25 + ((Math.sin(index * 1.7) + 1) / 2) * 0.65,
        )
        onSendVoice({ duration, waveform, url: URL.createObjectURL(blob) })
        stream.getTracks().forEach((track) => track.stop())
        recorderRef.current = null
        streamRef.current = null
        setRecording(false)
      }
      recorder.start()
    } catch {
      setRecording(false)
    }
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-4 z-10 flex justify-center px-2.5">
      <div className="pointer-events-auto relative w-full px-2 max-w-[696px]">
        {replyTo ? (
          <div className="mb-1.5 flex items-center gap-2.5 border-primary-soft bg-primary-light text-primary rounded-lg border-l-[3px] px-3 py-2">
            <span className="min-w-0 flex-1 text-[13px]">
              <b className="block">Відповідь {replyTo.authorName}</b>
              <span className="block truncate opacity-80">{replyTo.text}</span>
            </span>
            <button
              type="button"
              onClick={onCancelReply}
              aria-label="Скасувати відповідь"
              className="hover:text-primary grid size-6 shrink-0 place-items-center rounded-full"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : null}

        {emojisOpen ? (
          <div className="bg-card border-border absolute bottom-full left-0 mb-1.5 grid w-[260px] grid-cols-7 gap-0.5 rounded-xl border p-2 shadow-lg">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setText((current) => current + emoji)
                  setEmojisOpen(false)
                }}
                className="hover:bg-neutral-light grid size-8 place-items-center rounded-lg text-lg"
                aria-label={`Додати ${emoji}`}
              >
                {emoji}
              </button>
            ))}
          </div>
        ) : null}

        <div className="bg-card border-border flex items-end gap-2 rounded-[40px] border p-2 shadow-lg">
          <button
            type="button"
            onClick={() => setEmojisOpen((value) => !value)}
            aria-label="Смайли"
            aria-expanded={emojisOpen}
            className="text-muted-foreground hover:text-primary grid size-10 shrink-0 place-items-center rounded-full transition-colors"
          >
            <Smile className="size-5" aria-hidden="true" />
          </button>

          {recording ? (
            <div className="bg-muted flex h-10 flex-1 items-center gap-2 rounded-[20px] px-4">
              <span className="bg-destructive size-2 animate-pulse rounded-full" />
              <span className="text-sm tabular-nums">Запис голосового · {Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, "0")}</span>
            </div>
          ) : (
            <Textarea
              id="chat-draft"
              ref={textareaRef}
              value={text}
              rows={1}
              disabled={disabled}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault()
                  submit()
                }
              }}
              placeholder="Напишіть повідомлення…"
              aria-label="Текст повідомлення"
              className={cn(
                "max-h-[260px] min-h-10 flex-1 resize-none overflow-y-hidden rounded-[20px] border-0 bg-muted px-4 py-2.5 transition-[height] duration-100 ease-out focus-visible:ring-0",
              )}
            />
          )}

          <Button
            type="button"
            size="icon"
            variant="default"
            disabled={disabled}
            onClick={() => (recording ? stopRecording() : text.trim() ? submit() : void startRecording())}
            aria-label={recording ? "Завершити запис" : text.trim() ? "Надіслати" : "Записати голосове повідомлення"}
            className="size-10 shrink-0 rounded-full"
          >
            {recording ? <Square className="size-4" aria-hidden="true" /> : text.trim() ? <Send className="size-5" aria-hidden="true" /> : <Mic className="size-5" aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </div>
  )
}
