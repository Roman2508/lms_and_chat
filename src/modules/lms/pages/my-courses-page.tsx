import { LayoutGrid, List, Search, Star } from "lucide-react"
import * as React from "react"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { Input } from "@/components/ui/common/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select"
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@/components/ui/custom/state-views"
import { cn } from "@/lib/utils"
import { useAsyncData } from "@/shared/use-async-data"

import type { Course } from "../model/types"

import { CourseCard } from "../components/course-card"
import { CourseListRow } from "../components/course-list-row"
import { LMS_RESOURCES } from "../model/permissions"

type FilterKey = "all" | "active" | "archived" | "favorite"
type SortKey = "activity" | "name"

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Усі" },
  { key: "active", label: "В процесі" },
  { key: "archived", label: "Завершені" },
  { key: "favorite", label: "★ Обрані" },
]

/**
 * Екран «Мої курси» — `R.mycourses` референсу:
 * пошук, чіпси-фільтри, сортування та картки/список.
 */
export function MyCoursesPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const [search, setSearch] = React.useState("")
  const [filter, setFilter] = React.useState<FilterKey>("all")
  const [sort, setSort] = React.useState<SortKey>("activity")
  const [view, setView] = React.useState<"cards" | "list">("cards")
  const [favorites, setFavorites] = React.useState<number[]>([])

  const courses = useAsyncData(() => runtime.repository.listCourses({}), [runtime])

  if (!runtime.can(LMS_RESOURCES.course, "read")) {
    return <ForbiddenState />
  }

  if (courses.status === "loading") {
    return <LoadingState label="Завантаження моїх курсів…" />
  }

  if (courses.status === "error") {
    return <ErrorState description={courses.error?.message} onRetry={courses.reload} />
  }

  const all = courses.data?.items ?? []
  const normalized = search.trim().toLowerCase()

  const filtered = all
    .filter((course: Course) => {
      const matchesFilter =
        filter === "all" ||
        (filter === "favorite" ? favorites.includes(course.id) : course.status === filter)

      if (!matchesFilter) {
        return false
      }

      if (!normalized) {
        return true
      }

      return (
        course.title.toLowerCase().includes(normalized) ||
        course.categoryPath.join(" ").toLowerCase().includes(normalized)
      )
    })
    .sort((a, b) => (sort === "name" ? a.title.localeCompare(b.title, "uk") : b.progress - a.progress))

  const toggleFavorite = (courseId: number) => {
    setFavorites((current) =>
      current.includes(courseId) ? current.filter((id) => id !== courseId) : [...current, courseId],
    )
  }

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Мої курси</h1>
          <p className="text-muted-foreground text-sm">
            Курсів: {all.length} · в процесі: {all.filter((course) => course.status === "active").length}
          </p>
        </div>

        <div className="ms-auto flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Пошук серед моїх курсів…"
              aria-label="Пошук серед моїх курсів"
              className="pl-9"
            />
          </div>

          <div className="bg-muted flex items-center rounded-[10px] p-[3px]" role="group" aria-label="Вигляд">
            <button
              type="button"
              onClick={() => setView("cards")}
              aria-pressed={view === "cards"}
              aria-label="Картки"
              className={cn(
                "grid size-8 place-items-center rounded-lg transition-colors",
                view === "cards" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              aria-label="Список"
              className={cn(
                "grid size-8 place-items-center rounded-lg transition-colors",
                view === "list" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              <List className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setFilter(item.key)}
            aria-pressed={filter === item.key}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors",
              filter === item.key
                ? "border-primary bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </button>
        ))}

        <Select value={sort} onValueChange={(value) => setSort(value as SortKey)}>
          <SelectTrigger className="ms-auto w-52" aria-label="Сортування">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="activity">Остання активність</SelectItem>
            <SelectItem value="name">За назвою</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="Нічого не знайдено" description="Змініть умови пошуку або фільтри." />
      ) : (
        <>
          {view === "cards" ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {filtered.map((course) => (
                <div key={course.id} className="relative">
                  <CourseCard course={course} compact />
                  <button
                    type="button"
                    onClick={() => toggleFavorite(course.id)}
                    aria-label={favorites.includes(course.id) ? "Прибрати з обраних" : "Додати в обрані"}
                    aria-pressed={favorites.includes(course.id)}
                    className={cn(
                      "absolute top-2 right-2 grid size-7 place-items-center rounded-full bg-white/90 text-sm transition-colors",
                      favorites.includes(course.id) ? "text-amber-500" : "text-slate-300",
                    )}
                  >
                    <Star className="size-4" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
              {filtered.map((course) => (
                <CourseListRow key={course.id} course={course} compact />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
