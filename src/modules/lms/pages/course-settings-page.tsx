import { zodResolver } from "@hookform/resolvers/zod"
import { Check, Image as ImageIcon, UploadCloud } from "lucide-react"
import * as React from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { useOutletContext, useParams } from "react-router"
import { toast } from "sonner"
import { z } from "zod"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/common/accordion"
import { Badge } from "@/components/ui/common/badge"
import { Button } from "@/components/ui/common/button"
import { Input } from "@/components/ui/common/input"
import { Label } from "@/components/ui/common/label"
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/common/dialog"
import type { CourseCategoryNode } from "../model/types"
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
  description: z.string().trim().min(10, "Опис має містити щонайменше 10 символів"),
  categoryId: z.number(),
  visibleToStudents: z.boolean(),
  startDate: z.string(),
  endDate: z.string(),
  startDateEnabled: z.boolean(),
  endDateEnabled: z.boolean(),
}).superRefine((values, ctx) => {
  if (values.startDateEnabled && !values.startDate) {
    ctx.addIssue({ code: "custom", path: ["startDate"], message: "Вкажіть дату початку" })
  }
  if (values.endDateEnabled && !values.endDate) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "Вкажіть дату завершення" })
  } else if (values.startDateEnabled && values.endDateEnabled && values.endDate < values.startDate) {
    ctx.addIssue({ code: "custom", path: ["endDate"], message: "Дата завершення не може передувати даті початку" })
  }
})

type SettingsFormValues = z.infer<typeof settingsSchema>

function categoryOptions(nodes: CourseCategoryNode[], path: string[] = []): { id: number; path: string[] }[] {
  return nodes.flatMap(({ id, name, children }) => {
    const current = [...path, name]
    return [{ id, path: current }, ...categoryOptions(children, current)]
  })
}

function CategoryPicker({ nodes, selected, onSelect }: {
  nodes: CourseCategoryNode[]
  selected: number
  onSelect: (id: number) => void
}) {
  return (
    <Accordion type="multiple" defaultValue={[]}>
      {nodes.map(({ id, name, children }) => {
        const hasChildren = children.length > 0
        const choice = (
          <label className={cn(
            "flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-muted",
            selected === id && "bg-primary-light text-primary",
            hasChildren && "font-semibold",
          )}>
            <input type="radio" name="course-category" className="size-4 shrink-0 accent-primary"
              checked={selected === id} onChange={() => onSelect(id)} />
            <span className="min-w-0 break-words">{name}</span>
          </label>
        )

        if (!hasChildren) return <div key={id}>{choice}</div>

        return (
          <AccordionItem key={id} value={String(id)} className="last:border-b-0">
            <div className="flex items-center gap-1">
              {choice}
              <AccordionTrigger aria-label={`Підкатегорії «${name}»`}
                className="size-11 items-center justify-center border-0 p-0 hover:bg-muted" />
            </div>
            <AccordionContent className="pb-0 pl-4">
              <CategoryPicker nodes={children} selected={selected} onSelect={onSelect} />
            </AccordionContent>
          </AccordionItem>
        )
      })}
    </Accordion>
  )
}

export function CourseSettingsPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>()
  const numericId = Number(courseId)

  const course = useAsyncData(() => runtime.repository.getCourse(numericId), [runtime, numericId])
  const [accent, setAccent] = React.useState(0)
  const [coverMode, setCoverMode] = React.useState<"color" | "image">("color")
  const [coverImage, setCoverImage] = React.useState<string | null>(null)
  const refreshCourse = useOutletContext<() => void>()
  const categories = useAsyncData(() => runtime.repository.getCategoryTree(), [runtime])
  const options = React.useMemo(() => categoryOptions(categories.data ?? []), [categories.data])
  const [pendingCategory, setPendingCategory] = React.useState<number | null>(null)
  const form = useForm<SettingsFormValues>({ resolver: zodResolver(settingsSchema) })

  React.useEffect(() => {
    if (!course.data) {
      return
    }

    form.reset({
      title: course.data.title,
      description: course.data.description,
      categoryId: course.data.categoryId,
      visibleToStudents: course.data.visibleToStudents ?? true,
      startDate: course.data.startDate,
      endDate: course.data.endDate,
      startDateEnabled: course.data.startDateEnabled ?? false,
      endDateEnabled: course.data.endDateEnabled ?? false,
    })
    setAccent(course.data.accentIndex)
    setCoverImage(course.data.coverImage ?? null)
    setCoverMode(course.data.coverImage ? "image" : "color")
  }, [course.data, form.reset])

  React.useEffect(() => {
    if (!coverImage?.startsWith("blob:") || coverImage === course.data?.coverImage) return
    return () => {
      if (coverImage !== savedImage.current) URL.revokeObjectURL(coverImage)
    }
  }, [coverImage, course.data])
  const savedImage = React.useRef<string | null>(null)
  const values = useWatch({ control: form.control })
  const hasUnsavedChanges = form.formState.isDirty || accent !== course.data?.accentIndex ||
    coverImage !== (course.data?.coverImage ?? null)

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
      const updated = await runtime.repository.updateCourseSettings({
        courseId: numericId, ...values, accentIndex: accent, coverImage,
      })
      savedImage.current = updated.coverImage ?? null
      form.reset(values)
      course.reload()
      refreshCourse()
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

      <div>
        <form id="course-settings-form" className="space-y-4 pb-10" onSubmit={onSubmit} noValidate>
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

          <section id="course-settings-2" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
            <h2 className="border-border border-b px-4 py-3 text-[15px] font-semibold">Категорія курсу</h2>
            <div className="flex flex-col items-start gap-3 p-4">
              <Badge variant="secondary" className="max-w-full whitespace-normal break-words px-3 py-1 text-sm font-semibold">
                {(options.find((item) => item.id === values.categoryId)?.path ?? course.data.categoryPath).join(" / ")}
              </Badge>
              <Button type="button" variant="default" onClick={() => setPendingCategory(form.getValues("categoryId"))}>
                Змінити категорію
              </Button>
            </div>
          </section>

          <section id="course-settings-3" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
            <h2 className="border-border border-b px-4 py-3 text-[15px] font-semibold">Період доступу до курсу</h2>
            <div className="grid gap-4 sm:grid-cols-2 p-4">
              {([
                ["startDate", "startDateEnabled", "Дата початку"],
                ["endDate", "endDateEnabled", "Дата завершення"],
              ] as const).map(([name, enabled, label]) => (
                <div key={name} className="min-w-0 space-y-2">
                  <div className="flex items-center gap-3">
                    <Controller control={form.control} name={enabled} render={({ field }) => (
                      <Switch id={enabled} checked={field.value ?? false} onCheckedChange={(checked) => {
                        field.onChange(checked)
                        void form.trigger(["startDate", "endDate"])
                      }} />
                    )} />
                    <Label htmlFor={enabled}>{label}</Label>
                  </div>
                  <Controller control={form.control} name={name} render={({ field }) => (
                    <ResponsiveDateTimeInput id={name} type="date" aria-label={label}
                      disabled={!values[enabled]} value={field.value ?? ""}
                      onChange={(value) => {
                        field.onChange(value)
                        void form.trigger(["startDate", "endDate"])
                      }} onBlur={field.onBlur} aria-invalid={Boolean(form.formState.errors[name])} />
                  )} />
                  {form.formState.errors[name] && (
                    <p className="text-destructive text-xs">{form.formState.errors[name]?.message}</p>
                  )}
                </div>
              ))}
            </div>
          </section>

          <section id="course-settings-4" className="bg-card scroll-mt-6 rounded-2xl border shadow-sm">
            <h2 className="border-border border-b px-4 py-3 text-[15px] font-semibold">Видимість курсу</h2>
            <div className="flex items-center gap-3 p-4">
              <Controller control={form.control} name="visibleToStudents" render={({ field }) => (
                <Switch id="visibleToStudents" checked={field.value ?? true} onCheckedChange={field.onChange} />
              )} />
              <Label htmlFor="visibleToStudents">Показувати курс студентам</Label>
            </div>
          </section>
        </form>
        <Dialog open={pendingCategory !== null} onOpenChange={(open) => !open && setPendingCategory(null)}>
          <DialogContent className="flex max-h-[85dvh] w-[calc(100%-2rem)] flex-col gap-0 rounded-xl p-0">
            <div className="space-y-2 p-5 pr-12">
              <DialogTitle>Змінити категорію курсу</DialogTitle>
              <DialogDescription className="text-muted-foreground">
                Курс переміститься після збереження змін у налаштуваннях.
              </DialogDescription>
            </div>
            <div className="min-h-0 overflow-y-auto border-y p-3">
              {categories.status === "loading" && <LoadingState label="Завантаження категорій…" />}
              {categories.status === "error" && <ErrorState onRetry={categories.reload} description={categories.error?.message} />}
              {pendingCategory !== null && categories.data && (
                <CategoryPicker nodes={categories.data} selected={pendingCategory} onSelect={setPendingCategory} />
              )}
            </div>
            <DialogFooter className="p-4">
              <Button type="button" variant="outline" onClick={() => setPendingCategory(null)}>Скасувати</Button>
              <Button type="button" disabled={pendingCategory === values.categoryId || !options.some(({ id }) => id === pendingCategory)}
                onClick={() => {
                  if (pendingCategory !== null) form.setValue("categoryId", pendingCategory, { shouldDirty: true })
                  setPendingCategory(null)
                }}>Вибрати категорію</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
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
              setAccent(course.data!.accentIndex)
              setCoverImage(course.data!.coverImage ?? null)
              setCoverMode(course.data!.coverImage ? "image" : "color")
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
