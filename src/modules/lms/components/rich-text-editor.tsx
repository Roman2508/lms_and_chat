import { Bold, Heading2, ImagePlus, Italic, Link2, List, Table2, Underline } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/common/button"
import { Input } from "@/components/ui/common/input"
import { cn } from "@/lib/utils"

import { sanitizeRichTextHtml } from "../model/rich-text"

const TEXT_TOOLS = [
  { label: "Жирний", command: "bold", icon: Bold },
  { label: "Курсив", command: "italic", icon: Italic },
  { label: "Підкреслений", command: "underline", icon: Underline },
  { label: "Маркований список", command: "insertUnorderedList", icon: List },
] as const

export function RichTextEditor({
  value,
  onChange,
  compact = false,
}: {
  value: string
  onChange: (value: string) => void
  compact?: boolean
}) {
  const editorRef = React.useRef<HTMLDivElement>(null)
  const savedSelectionRef = React.useRef<Range | null>(null)
  const [imageUrl, setImageUrl] = React.useState("")
  const [linkUrl, setLinkUrl] = React.useState("")

  React.useEffect(() => {
    const editor = editorRef.current
    if (editor && document.activeElement !== editor && editor.innerHTML !== value) {
      editor.innerHTML = sanitizeRichTextHtml(value)
    }
  }, [value])

  const runCommand = (command: string, argument?: string) => {
    const editor = editorRef.current
    if (!editor) return
    editor.focus()
    const selection = window.getSelection()
    if (savedSelectionRef.current && selection) {
      selection.removeAllRanges()
      selection.addRange(savedSelectionRef.current)
    }
    document.execCommand(command, false, argument)
    onChange(editor.innerHTML)
    saveSelection()
  }

  const saveSelection = () => {
    const editor = editorRef.current
    const selection = window.getSelection()
    if (!editor || !selection?.rangeCount) return
    const range = selection.getRangeAt(0)
    if (editor.contains(range.commonAncestorContainer)) {
      savedSelectionRef.current = range.cloneRange()
    }
  }

  const insertTable = () => {
    runCommand(
      "insertHTML",
      "<table><tbody><tr><th>Заголовок</th><th>Заголовок</th></tr><tr><td>Текст</td><td>Текст</td></tr></tbody></table><p><br></p>",
    )
  }

  const insertImage = () => {
    const url = imageUrl.trim()
    if (!/^https?:\/\//i.test(url)) return
    runCommand("insertHTML", `<img src="${url.replaceAll('"', "&quot;")}" alt="Зображення">`)
    setImageUrl("")
  }

  const insertLink = () => {
    const url = linkUrl.trim()
    if (!/^https?:\/\//i.test(url)) return
    runCommand("createLink", url)
    setLinkUrl("")
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-1 border-b p-2">
        {TEXT_TOOLS.map(({ label, command, icon: Icon }) => (
          <Button
            key={command}
            type="button"
            variant="outline"
            size="icon"
            aria-label={label}
            title={label}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand(command)}
          >
            <Icon className="size-4" aria-hidden="true" />
          </Button>
        ))}
        {!compact ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Заголовок"
            title="Заголовок"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => runCommand("formatBlock", "<h2>")}
          >
            <Heading2 className="size-4" aria-hidden="true" />
          </Button>
        ) : null}
        {!compact ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Вставити таблицю"
              title="Вставити таблицю"
              onMouseDown={(event) => event.preventDefault()}
              onClick={insertTable}
            >
              <Table2 className="size-4" aria-hidden="true" />
            </Button>
            <div className="ms-auto flex min-w-0 flex-1 items-center gap-1 sm:max-w-sm">
              <Input
                aria-label="Адреса зображення"
                placeholder="URL зображення"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                onMouseDown={saveSelection}
                className="h-9"
              />
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Вставити зображення"
                title="Вставити зображення"
                disabled={!imageUrl.trim()}
                onMouseDown={(event) => event.preventDefault()}
                onClick={insertImage}
              >
                <ImagePlus className="size-4" aria-hidden="true" />
              </Button>
            </div>
          </>
        ) : null}
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:max-w-sm">
          <Input
            aria-label="Адреса посилання"
            placeholder="URL посилання"
            value={linkUrl}
            onChange={(event) => setLinkUrl(event.target.value)}
            onMouseDown={saveSelection}
            className="h-9"
          />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Додати посилання до виділеного тексту"
            title="Додати посилання до виділеного тексту"
            disabled={!linkUrl.trim()}
            onMouseDown={(event) => event.preventDefault()}
            onClick={insertLink}
          >
            <Link2 className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        role="textbox"
        aria-label={compact ? "Текст напису" : "Вміст сторінки"}
        aria-multiline="true"
        onInput={(event) => onChange(event.currentTarget.innerHTML)}
        onKeyUp={saveSelection}
        onMouseUp={saveSelection}
        onBlur={saveSelection}
        className={cn(
          "rich-text-content min-h-48 p-4 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
          compact && "min-h-40",
        )}
      />
    </div>
  )
}
