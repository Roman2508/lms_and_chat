import { Check, FileUp, Upload } from "lucide-react"
import * as React from "react"
import { Link, useParams } from "react-router"
import { toast } from "sonner"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { Badge } from "@/components/ui/common/badge"
import { Button } from "@/components/ui/common/button"
import { Checkbox } from "@/components/ui/common/checkbox"
import { Input } from "@/components/ui/common/input"
import { Label } from "@/components/ui/common/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/common/radio-group"
import { ForbiddenState, LoadingState } from "@/components/ui/custom/state-views"
import { useAsyncData } from "@/shared/use-async-data"

import { LMS_RESOURCES } from "../model/permissions"

const IMPORT_OPTIONS = [
  "Структура курсу (теми та їхні елементи)",
  "Матеріали та файли",
  "Тести та банк питань",
  "Завдання",
  "Форуми",
  "Налаштування курсу",
]

const PREVIEW_SECTIONS = [
  { title: "Вступ", items: 3 },
  { title: "Тема 1. Загальна фармакологія", items: 14, note: "є підтеми: 2" },
  { title: "Тема 2. Протизапальні засоби", items: 11 },
  { title: "Тема 3. Антибактеріальні засоби", items: 9, note: "є підтеми: 1" },
  { title: "Тема 4. Серцево-судинні засоби", items: 3 },
  { title: "Підсумковий контроль", items: 2 },
]

const IMPORT_STEPS = ["Читання архіву", "Створення тем", "Імпорт елементів", "Перенесення файлів"]

/**
 * Екран імпорту — `R.import` референсу:
 * три кроки (джерело, що імпортувати, попередній перегляд) та пояснення.
 */
export function ImportPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>()
  const numericId = Number(courseId)

  const course = useAsyncData(() => runtime.repository.getCourse(numericId), [runtime, numericId])

  const [source, setSource] = React.useState<"file" | "moodle">("file")
  const [options, setOptions] = React.useState<string[]>(IMPORT_OPTIONS)
  const [nestedMode, setNestedMode] = React.useState("inline")
  const [progress, setProgress] = React.useState<number | null>(null)

  if (!runtime.can(LMS_RESOURCES.import, "edit")) {
    return <ForbiddenState />
  }

  if (course.status === "loading") {
    return <LoadingState label="Завантаження курсу…" />
  }

  if (!course.data) {
    return <ForbiddenState />
  }

  const toggleOption = (option: string) => {
    setOptions((current) =>
      current.includes(option) ? current.filter((item) => item !== option) : [...current, option],
    )
  }

  const onImport = () => {
    setProgress(0)
    const timer = window.setInterval(() => {
      setProgress((value) => {
        const next = (value ?? 0) + 4

        if (next >= 100) {
          window.clearInterval(timer)
          window.setTimeout(() => setProgress(null), 1400)
          toast.success("Імпорт завершено — лише UI-макет")
        }

        return Math.min(100, next)
      })
    }, 90)
  }

  const currentStep = progress === null ? 0 : Math.min(3, Math.floor(progress / 26))
  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Імпорт</h1>
        <p className="text-muted-foreground text-sm">
          {course.data.title} · перенесення структури курсу та матеріалів
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,_1fr)_320px]">
        <div className="space-y-4">
          <div className="bg-card rounded-2xl border shadow-sm">
            <div className="border-border border-b px-4 py-3">
              <h2 className="text-[15px] font-semibold">1. Джерело</h2>
            </div>
            <div className="space-y-4 p-4">
              <RadioGroup
                value={source}
                onValueChange={(value) => setSource(value as "file" | "moodle")}
                className="flex-wrap gap-4"
              >
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="file" id="source-file" />
                  <Label htmlFor="source-file">Файл резервної копії (.mbz)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <RadioGroupItem value="moodle" id="source-moodle" />
                  <Label htmlFor="source-moodle">Напряму з Moodle</Label>
                </div>
              </RadioGroup>

              {source === "file" ? (
                <button
                  type="button"
                  onClick={() => toast.info("Вибір файлу — лише UI")}
                  className="border-border hover:border-primary hover:bg-primary-light flex w-full flex-col items-center gap-2 rounded-[14px] border-2 border-dashed px-4 py-6 text-center transition-colors"
                >
                  <Upload className="text-muted-foreground size-7" aria-hidden="true" />
                  <span className="font-semibold">Перетягніть файл .mbz</span>
                  <span className="text-muted-foreground text-xs">
                    або натисніть, щоб вибрати · до 500 МБ
                  </span>
                </button>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="moodle-url">Адреса курсу в Moodle</Label>
                    <Input
                      id="moodle-url"
                      placeholder="https://moodle.example.edu/course/view.php?id=123"
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <Label htmlFor="moodle-token">Токен доступу (веб-сервіс Moodle)</Label>
                    <Input id="moodle-token" type="password" placeholder="••••••••••••" />
                  </div>
                </div>
              )}
            </div>
          </div>
          <div className="bg-card rounded-2xl border shadow-sm">
            <div className="border-border border-b px-4 py-3">
              <h2 className="text-[15px] font-semibold">2. Що імпортувати</h2>
            </div>
            <div className="p-4">
              <div className="divide-border divide-y">
                {IMPORT_OPTIONS.map((option) => (
                  <div key={option} className="flex items-center gap-3 py-3">
                    <Checkbox
                      id={`option-${option}`}
                      checked={options.includes(option)}
                      onCheckedChange={() => toggleOption(option)}
                    />
                    <Label htmlFor={`option-${option}`}>{option}</Label>
                  </div>
                ))}
              </div>

              <div className="mt-4 space-y-2">
                <p className="text-sm font-semibold">Вкладені розділи (підтеми) з Moodle</p>
                <RadioGroup value={nestedMode} onValueChange={setNestedMode}>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="inline" id="nested-inline" />
                    <Label htmlFor="nested-inline">
                      Перенести елементи в тему, назву підтеми зберегти як текстовий напис
                    </Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <RadioGroupItem value="separate" id="nested-separate" />
                    <Label htmlFor="nested-separate">Створити з кожної підтеми окрему тему</Label>
                  </div>
                </RadioGroup>
              </div>
            </div>
          </div>

          <div className="bg-card rounded-2xl border shadow-sm">
            <div className="border-border flex flex-wrap items-center gap-2 border-b px-4 py-3">
              <h2 className="text-[15px] font-semibold">3. Попередній перегляд</h2>
              <Badge variant="tab">6 тем · 42 елементи · 87 файлів</Badge>
            </div>
            <div className="divide-border divide-y">
              {PREVIEW_SECTIONS.map((section) => (
                <div key={section.title} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="min-w-0 flex-1">
                    <b className="block truncate text-sm">{section.title}</b>
                    {section.note ? (
                      <span className="text-muted-foreground text-xs">{section.note}</span>
                    ) : null}
                  </span>
                  <Badge variant="secondary">{section.items} елем.</Badge>
                </div>
              ))}
            </div>
          </div>

          {progress !== null ? (
            <div className="bg-card rounded-2xl border p-4 shadow-sm">
              {progress >= 100 ? (
                <div className="flex items-center gap-3">
                  <span className="bg-success-background text-success grid size-9 place-items-center rounded-full">
                    <Check className="size-5" aria-hidden="true" />
                  </span>
                  <div>
                    <b>Імпорт завершено</b>
                    <p className="text-muted-foreground text-xs">
                      Додано 6 тем, 42 елементи, 87 файлів
                    </p>
                  </div>
                  <Button asChild variant="primary" size="sm" className="ms-auto">
                    <Link to={`/lms/courses/${numericId}`}>До курсу</Link>
                  </Button>
                </div>
              ) : (
                <div>
                  <div className="mb-2 flex items-center gap-2">
                    <b className="flex-1">{IMPORT_STEPS[currentStep]}…</b>
                    <span className="text-muted-foreground text-xs">{progress}%</span>
                  </div>
                  <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                    <div className="bg-primary h-full" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap justify-end gap-2">
            <Button asChild variant="outline">
              <Link to={`/lms/courses/${numericId}`}>Скасувати</Link>
            </Button>
            <Button type="button" variant="primary" onClick={onImport} disabled={progress !== null}>
              <FileUp aria-hidden="true" />
              Імпортувати
            </Button>
          </div>
        </div>

        <aside className="h-fit lg:sticky lg:top-20">
          <div className="bg-card rounded-2xl border shadow-sm">
            <div className="border-border border-b px-4 py-3">
              <h2 className="text-[15px] font-semibold">Як це працює</h2>
            </div>
            <div className="text-muted-foreground grid gap-3 p-4 text-sm">
              <p>
                Структура курсу в системі має <b>два рівні</b>: теми (акордіони) та їхні елементи.
                Підтеми з Moodle переносяться згідно з обраним правилом.
              </p>
              <p>Папки Moodle імпортуються як окремі елементи «Папка».</p>
              <p>Наявний вміст курсу не видаляється: імпортовані теми додаються в кінець.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
