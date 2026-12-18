import { Download, FileText } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/common/button"
import { TextViewer } from "./text-viewer"
import { getMediaKind, MediaViewer } from "./media-viewer"
import { lazy, Suspense, type ReactNode } from "react"

const ImageViewer = lazy(() => import("./image-viewer"))
const PdfViewer = lazy(() => import("./pdf-viewer"))
const WordViewer = lazy(() => import("./word-viewer"))
const SpreadsheetViewer = lazy(() => import("./spreadsheet-viewer"))

type PreviewFile = { name: string; url?: string }

export function PreviewToolbar({ name, url, icon, className, iconOnly }: PreviewFile & {
  icon?: ReactNode
  className?: string
  iconOnly?: boolean
}) {
  return (
    <div className={cn("flex shrink-0 items-center gap-2 border-b bg-card px-3 py-2", className)}>
      {icon ?? <FileText className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
      <span className="min-w-0 flex-auto truncate text-sm font-medium" title={name}>{name}</span>
      {url && (
        <Button asChild variant="outline" size={iconOnly ? "icon" : "sm"}>
          <a href={url} download={name} aria-label="Завантажити оригінал" title="Завантажити оригінал">
            <Download aria-hidden />
            {!iconOnly && <span className="hidden sm:inline">Завантажити оригінал</span>}
          </a>
        </Button>
      )}
    </div>
  )
}

function PreviewContent({ file }: { file?: PreviewFile }) {
  if (!file) return "Виберіть файл для перегляду."
  if (!file.url) return "Вміст файлу недоступний. У прикладі збережені лише назва та розмір."
  if (/\.(txt|css|html|js|json|md|py|xml)$/i.test(file.name)) {
    return <TextViewer key={file.url} url={file.url} extension={file.name.split(".").pop()!.toLowerCase()} />
  }
  return "Попередній перегляд цього формату поки недоступний. Ви можете завантажити оригінал."
}

export function FilePreview({ file, toolbarClassName }: { file?: PreviewFile; toolbarClassName?: string }) {
  const mediaKind = file && getMediaKind(file.name)
  return (
    <section aria-label="Попередній перегляд файлу" className="flex h-full min-h-0 min-w-0 flex-1 flex-col">
      {file && <PreviewToolbar {...file} className={toolbarClassName} />}
      {file?.url && mediaKind ? (
        <MediaViewer key={file.url} kind={mediaKind} url={file.url} name={file.name} />
      ) : file?.url && /\.(xlsx|xls|xlsm|csv|ods)$/i.test(file.name) ? (
        <Suspense fallback={<p className="m-auto">Завантаження таблиці…</p>}>
          <SpreadsheetViewer key={file.url} url={file.url} name={file.name} />
        </Suspense>
      ) : file?.url && /\.docx$/i.test(file.name) ? (
        <Suspense fallback={<p className="m-auto">Завантаження Word…</p>}>
          <WordViewer key={file.url} url={file.url} name={file.name} />
        </Suspense>
      ) : file?.url && /\.pdf$/i.test(file.name) ? (
        <Suspense fallback={<p className="m-auto">Завантаження PDF…</p>}>
          <PdfViewer key={file.url} url={file.url} />
        </Suspense>
      ) : file?.url && /\.(bmp|gif|jpe?g|png|svg|webp|avif)$/i.test(file.name) ? (
        <Suspense fallback={<p className="m-auto">Завантаження зображення…</p>}>
          <ImageViewer key={file.url} url={file.url} name={file.name} />
        </Suspense>
      ) : (
      <div className="flex min-h-0 flex-1 overflow-auto p-3 md:overscroll-contain md:p-6">
        <div className="m-auto min-w-0 w-full max-w-3xl rounded-xl border bg-card p-5 text-center text-sm shadow-sm" aria-live="polite">
          <PreviewContent file={file} />
        </div>
      </div>
      )}
    </section>
  )
}
