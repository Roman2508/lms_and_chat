import { zodResolver } from "@hookform/resolvers/zod"
import { Check, Image as ImageIcon, UploadCloud } from "lucide-react"
import * as React from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { Button } from "@/components/ui/common/button"
import { Input } from "@/components/ui/common/input"
import { Label } from "@/components/ui/common/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select"
import { Switch } from "@/components/ui/common/switch"
import { Textarea } from "@/components/ui/common/textarea"
import { ErrorState, ForbiddenState, LoadingState } from "@/components/ui/custom/state-views"
import { cn } from "@/lib/utils"
import { useAsyncData } from "@/shared/use-async-data"

import { LMS_RESOURCES } from "../model/permissions"
import { coverGradient } from "../model/transforms"
import { CourseCover } from "../components/course-cover"
import { ResponsiveDateTimeInput } from "../components/responsive-date-time-input"

const settingsSchema = z.object({
  title: z.string().trim().min(3, "Назва має містити щонайменше 3 символи"),
  shortTitle: z.string().trim().min(2, "Коротка назва має містити щонайменше 2 символи"),
  description: z.string().trim().min(10, "Опис має містити щонайменше 10 символів"),
  format: z.enum(["topics", "weeks"]),
  startDate: z.string().min(1, "Вкажіть дату початку"),
  endDate: z.string().min(1, "Вкажіть дату завершення"),
  tags: z.string().trim(),
  showGrades: z.boolean(),
  trackCompletion: z.boolean(),
})

type SettingsFormValues = z.infer<typeof settingsSchema>

const SECTIONS = ["Загальні", "Опис і зображення", "Формат курсу", "Вигляд", "Завершення", "Групи"]

/**
 * Екран налаштувань — `R.settings` референсу:
 * бокове меню секцій, картки форм і липка панель збереження.
 */
export function CourseSettingsPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>()
  const numericId = Number(courseId)

  const course = useAsyncData(() => runtime.repository.getCourse(numericId), [runtime, numericId])
  const [accent, setAccent] = React.useState(0)
  const [coverMode, setCoverMode] = React.useState<"color" | "image">("color")
  const [coverImage, setCoverImage] = React.useState<string | null>(null)
  const [dirty, setDirty] = React.useState(false)
  const [activeSection, setActiveSection] = React.useState(0)

  const form = useForm<SettingsFormValues>({
    resolver: zodResolver(settingsSchema),
    defaultValues: {
      title: "",
      shortTitle: "",
      description: "",
      format: "topics",
      startDate: "",
      endDate: "",
      tags: "",
      showGrades: true,
      trackCompletion: true,
    },
  })

  React.useEffect(() => {
    if (!course.data) {
      return
    }

    form.reset({
      title: course.data.title,
      shortTitle: course.data.shortTitle,
      description: course.data.description,
      format: course.data.format,
      startDate: course.data.startDate,
      endDate: course.data.endDate,
      tags: course.data.tags.join(", "),
      showGrades: true,
      trackCompletion: true,
    })
    setAccent(course.data.accentIndex)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course.data])

  const watchedFormat = useWatch({ control: form.control, name: "format" })
  const watchedShowGrades = useWatch({ control: form.control, name: "showGrades" })
  const watchedTrackCompletion = useWatch({ control: form.control, name: "trackCompletion" })
  const hasUnsavedChanges = dirty || form.formState.isDirty

  React.useEffect(() => {
    const sectionElements = SECTIONS.map((_, index) => document.getElementById(`course-settings-${index}`)).filter(
      (element): element is HTMLElement => Boolean(element),
    )

    if (sectionElements.length === 0) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)
        const current = visible[0]?.target

        if (current) {
          const index = sectionElements.indexOf(current as HTMLElement)
          if (index >= 0) {
            setActiveSection(index)
          }
        }
      },
      { rootMargin: "-96px 0px -55% 0px", threshold: 0 },
    )

    sectionElements.forEach((element) => observer.observe(element))

    return () => observer.disconnect()
  }, [course.status])

  if (!runtime.can(LMS_RESOURCES.settings, "edit")) {
    return <ForbiddenState />
  }

  if (course.status === "loading") {
    return <LoadingState label="Завантаження налаштувань…" />
  }

  if (course.status === "error") {
    return <ErrorState description={course.error?.message} onRetry={course.reload} />
  }

  if (!course.data) {
    return <ErrorState title="Курс не знайдено" />
  }

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await runtime.repository.updateCourseSettings({
        courseId: numericId,
        title: values.title,
        shortTitle: values.shortTitle,
        description: values.description,
        format: values.format,
        startDate: values.startDate,
        endDate: values.endDate,
        tags: values.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
      })
      form.reset(values)
      setDirty(false)
      toast.success("Налаштування збережено")
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Не вдалося зберегти налаштування")
    }
  })

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Налаштування курсу</h1>
        <p className="text-muted-foreground text-sm">
          {course.data.title} · зміни застосовуються після збереження
        </p>
      </header>

      <div className="grid gap-4 2xl:grid-cols-[200px_minmax(0,_1fr)]">
        <nav
          aria-label="Розділи налаштувань"
          className="bg-card hidden h-fit rounded-2xl border p-2 shadow-sm 2xl:sticky 2xl:top-20 2xl:block"
        >
          {SECTIONS.map((name, index) => (
            <a
              key={name}
              href={`#course-settings-${index}`}
              aria-current={activeSection === index ? "location" : undefined}
              onClick={(event) => {
                event.preventDefault()
                document.getElementById(`course-settings-${index}`)?.scrollIntoView({ behavior: "smooth", block: "start" })
                window.history.replaceState(null, "", `#course-settings-${index}`)
              }}
              className={cn(
                "hover:bg-neutral-light block w-full rounded-[10px] px-3 py-2 text-left text-sm transition-colors",
                activeSection === index && "bg-primary-light text-primary font-semibold",
              )}
            >
              {name}
            </a>
          ))}
        </nav>

        <form id="course-settings-form" className="space-y-4" onSubmit={onSubmit} noValidate>
          <div id="course-settings-0" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
              <div className="border-border border-b px-4 py-3">
                <h2 className="text-[15px] font-semibold">Загальні</h2>
              </div>
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="title">Повна назва курсу</Label>
                  <Input
                    id="title"
                    aria-invalid={Boolean(form.formState.errors.title)}
                    {...form.register("title")}
                  />
                  {form.formState.errors.title ? (
                    <p className="text-destructive text-xs">{form.formState.errors.title.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="shortTitle">Коротка назва</Label>
                  <Input
                    id="shortTitle"
                    aria-invalid={Boolean(form.formState.errors.shortTitle)}
                    {...form.register("shortTitle")}
                  />
                  {form.formState.errors.shortTitle ? (
                    <p className="text-destructive text-xs">{form.formState.errors.shortTitle.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="startDate">Дата початку</Label>
                  <Controller
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <ResponsiveDateTimeInput
                        id="startDate"
                        type="date"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        aria-invalid={Boolean(form.formState.errors.startDate)}
                      />
                    )}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="endDate">Дата завершення</Label>
                  <Controller
                    control={form.control}
                    name="endDate"
                    render={({ field }) => (
                      <ResponsiveDateTimeInput
                        id="endDate"
                        type="date"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        aria-invalid={Boolean(form.formState.errors.endDate)}
                      />
                    )}
                  />
                </div>

                <div className="flex items-center justify-between gap-4 sm:col-span-2">
                  <Label htmlFor="showCatalog">Показувати курс у каталозі</Label>
                  <Switch
                    id="showCatalog"
                    checked={watchedShowGrades}
                    onCheckedChange={(checked) => {
                      form.setValue("showGrades", checked)
                      setDirty(true)
                    }}
                  />
                </div>
              </div>
          </div>
          <div id="course-settings-1" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
              <div className="border-border border-b px-4 py-3">
                <h2 className="text-[15px] font-semibold">Опис і зображення</h2>
              </div>
              <div className="grid gap-4 p-4">
                <div className="space-y-1.5">
                  <Label htmlFor="description">Опис курсу</Label>
                  <Textarea
                    id="description"
                    rows={5}
                    aria-invalid={Boolean(form.formState.errors.description)}
                    {...form.register("description")}
                  />
                  {form.formState.errors.description ? (
                    <p className="text-destructive text-xs">{form.formState.errors.description.message}</p>
                  ) : null}
                </div>

                <div className="space-y-1.5">
                  <Label>Обкладинка курсу</Label>
                  <div className="flex flex-col sm:flex-row flex-wrap items-start gap-5">
                    {coverImage ? (
                      <img src={coverImage} alt="Попередній перегляд обкладинки" className="h-[124px] w-[230px] shrink-0 rounded-[14px] object-cover" />
                    ) : (
                      <CourseCover
                        icon={course.data.icon}
                        accentIndex={accent}
                        className="relative h-[124px] w-[230px] shrink-0 overflow-hidden rounded-[14px]"
                      />
                    )}
                    <div className="w-full w-auto sm:min-w-60 flex-1">
                      <div className="bg-muted mb-3 flex w-fit items-center rounded-[10px] p-1" role="tablist" aria-label="Тип обкладинки">
                        <button
                          type="button"
                          role="tab"
                          aria-selected={coverMode === "color"}
                          onClick={() => setCoverMode("color")}
                          className={cn("rounded-lg px-3 py-1.5 text-xs font-medium", coverMode === "color" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}
                        >
                          Кольоровий шаблон
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={coverMode === "image"}
                          onClick={() => setCoverMode("image")}
                          className={cn("rounded-lg px-3 py-1.5 text-xs font-medium", coverMode === "image" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground")}
                        >
                          Власне зображення
                        </button>
                      </div>

                      {coverMode === "color" ? (
                        <div className="grid grid-cols-[repeat(auto-fill,minmax(46px,_1fr))] 2xs:grid-cols-[repeat(auto-fill,minmax(54px,_1fr))] gap-2 2xs:gap-2.5">
                          {Array.from({ length: 20 }, (_, index) => (
                            <button
                              key={index}
                              type="button"
                              onClick={() => {
                                setAccent(index)
                                setCoverImage(null)
                                setDirty(true)
                              }}
                              aria-label={`Шаблон ${index + 1}`}
                              aria-pressed={accent === index && !coverImage}
                              className={cn(
                                "bg-gradient-to-br relative aspect-[1.4] rounded-xl border-0 transition-transform hover:-translate-y-px",
                                coverGradient(index),
                                accent === index && !coverImage && "ring-primary ring-offset-background ring-2 ring-offset-2",
                              )}
                            >
                              {accent === index && !coverImage ? <Check className="absolute inset-0 m-auto size-5 text-white" /> : null}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <label htmlFor="course-cover-upload" className="border-border bg-muted/30 text-muted-foreground hover:border-primary hover:bg-primary-light hover:text-primary flex min-h-[110px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[14px] border-2 border-dashed p-[22px] text-center transition-colors">
                          {coverImage ? <ImageIcon className="text-primary size-6" aria-hidden="true" /> : <UploadCloud className="text-muted-foreground size-6" aria-hidden="true" />}
                          <span className="text-sm font-semibold">Перетягніть зображення або натисніть</span>
                          <span className="text-muted-foreground text-[11.5px]">PNG, JPG · рекомендовано 1200×600</span>
                          <input
                            id="course-cover-upload"
                            type="file"
                            accept="image/png,image/jpeg"
                            className="sr-only"
                            onChange={(event) => {
                              const file = event.target.files?.[0]
                              if (!file) return
                              setCoverImage(URL.createObjectURL(file))
                              setDirty(true)
                            }}
                          />
                        </label>
                      )}
                      <p className="text-muted-foreground mt-2 text-[11.5px]">
                        Колір використовується, коли власне зображення не завантажено
                      </p>
                    </div>
                  </div>
                </div>
              </div>
          </div>

          <div id="course-settings-2" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
              <div className="border-border border-b px-4 py-3">
                <h2 className="text-[15px] font-semibold">Формат курсу</h2>
              </div>
              <div className="grid gap-4 p-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="format">Формат курсу</Label>
                  <Select
                    value={watchedFormat}
                    onValueChange={(value) => {
                      form.setValue("format", value as "topics" | "weeks")
                      setDirty(true)
                    }}
                  >
                    <SelectTrigger id="format">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="topics">Теми</SelectItem>
                      <SelectItem value="weeks">Тижні</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
          </div>

          <div id="course-settings-3" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
            <div className="border-border border-b px-4 py-3">
              <h2 className="text-[15px] font-semibold">Вигляд</h2>
            </div>
            <div className="grid gap-4 p-4">
                <div className="flex items-center justify-between gap-4 sm:col-span-2">
                  <Label htmlFor="showGrades">Показувати оцінки студентам</Label>
                  <Switch
                    id="showGrades"
                    checked={watchedShowGrades}
                    onCheckedChange={(checked) => {
                      form.setValue("showGrades", checked)
                      setDirty(true)
                    }}
                  />
                </div>
            </div>
          </div>

          <div id="course-settings-4" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
              <div className="border-border border-b px-4 py-3">
                <h2 className="text-[15px] font-semibold">Завершення</h2>
              </div>
              <div className="grid gap-4 p-4">
                <div className="flex items-center justify-between gap-4 sm:col-span-2">
                  <Label htmlFor="track">Відстеження виконання елементів</Label>
                  <Switch
                    id="track"
                    checked={watchedTrackCompletion}
                    onCheckedChange={(checked) => {
                      form.setValue("trackCompletion", checked)
                      setDirty(true)
                    }}
                  />
                </div>
              </div>
          </div>

          <div id="course-settings-5" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
            <div className="border-border border-b px-4 py-3">
              <h2 className="text-[15px] font-semibold">Групи</h2>
            </div>
            <div className="grid gap-4 p-4">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="tags">Теги</Label>
                  <Input
                    id="tags"
                    placeholder="фармація, 2 курс"
                    {...form.register("tags")}
                  />
                  <p className="text-muted-foreground text-[11.5px]">Розділіть теги комою.</p>
                </div>
              </div>
          </div>
        </form>
      </div>
      <div
        className={cn(
          "bg-foreground text-background sticky bottom-3 z-20 flex flex-wrap items-center justify-between gap-3 rounded-[14px] px-4 py-3 shadow-lg transition-all",
          hasUnsavedChanges ? "flex" : "hidden",
        )}
      >
        <span className="text-sm">Є незбережені зміни</span>
        <span className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="border-background/35 bg-transparent text-background hover:bg-background/10 hover:text-background"
            onClick={() => {
              form.reset()
              setDirty(false)
            }}
          >
            Скасувати
          </Button>
          <Button
            type="submit"
            form="course-settings-form"
            variant="default"
            size="sm"
            className="bg-primary text-primary-foreground hover:bg-primary-hover"
            disabled={form.formState.isSubmitting}
          >
            {form.formState.isSubmitting ? "Збереження…" : "Зберегти зміни"}
          </Button>
        </span>
      </div>
    </div>
  )
}
