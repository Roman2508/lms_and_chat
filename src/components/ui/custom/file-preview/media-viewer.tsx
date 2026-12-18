import { useState } from "react"
import { AudioLines } from "lucide-react"
import { Button } from "@/components/ui/common/button"

type MediaKind = "audio" | "video"

export function getMediaKind(name: string): MediaKind | undefined {
  if (/\.(aac|flac|m4a|mp3|ogg|wav)$/i.test(name)) return "audio"
  if (/\.(avi|mov|mp4|mpeg|webm)$/i.test(name)) return "video"
}

export function MediaViewer({ kind, url, name }: { kind: MediaKind; url: string; name: string }) {
  const [error, setError] = useState("")
  const player = {
    src: url,
    controls: true,
    preload: "metadata" as const,
    "aria-label": name,
    onError: (event: React.SyntheticEvent<HTMLMediaElement>) => {
      const code = event.currentTarget.error?.code
      setError(code === 3 || code === 4
        ? "Браузер не може відтворити цей файл. Спробуйте завантажити оригінал."
        : "Не вдалося завантажити медіафайл.")
    },
  }

  if (error) return (
    <div role="alert" className="m-auto max-w-md space-y-3 overflow-auto p-4 text-center text-sm">
      <p>{error}</p>
      <Button variant="outline" onClick={() => setError("")}>Спробувати ще раз</Button>
    </div>
  )

  if (kind === "video") return (
    <video {...player} playsInline className="min-h-0 w-full flex-1 bg-black object-contain" />
  )

  return (
    <div className="flex min-h-0 flex-1 overflow-auto p-3">
      <div className="m-auto flex w-full min-w-0 max-w-xl flex-col items-center gap-4 rounded-xl border bg-card p-4 shadow-sm">
        <AudioLines aria-hidden className="size-10 text-primary" />
        <audio {...player} className="w-full min-w-0" />
      </div>
    </div>
  )
}
