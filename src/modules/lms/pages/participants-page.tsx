import { MessageSquare, MoreHorizontal, Search, UserPlus } from "lucide-react"
import * as React from "react"
import { useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { Badge } from "@/components/ui/common/badge"
import { Button } from "@/components/ui/common/button"
import { Checkbox } from "@/components/ui/common/checkbox"
import { Input } from "@/components/ui/common/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select"
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@/components/ui/custom/state-views"
import { useAsyncData } from "@/shared/use-async-data"

import { LMS_RESOURCES } from "../model/permissions"
import { initialsOf } from "../model/transforms"

type RoleFilter = "all" | "student" | "teacher" | "assistant"
type GroupFilter = "all" | string
type StatusFilter = "all" | "active" | "suspended"

/**
 * Екран учасників — `R.participants` референсу:
 * плитки статистики, панель фільтрів і таблиця учасників.
 */
export function ParticipantsPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>()
  const numericId = Number(courseId)
  const navigate = useNavigate()

  const [search, setSearch] = React.useState("")
  const [role, setRole] = React.useState<RoleFilter>("all")
  const [group, setGroup] = React.useState<GroupFilter>("all")
  const [status, setStatus] = React.useState<StatusFilter>("all")
  const [selectedIds, setSelectedIds] = React.useState<Set<number>>(() => new Set())


  const course = useAsyncData(() => runtime.repository.getCourse(numericId), [runtime, numericId])
  const participants = useAsyncData(
    () => runtime.repository.listParticipants({ courseId: numericId, search }),
    [runtime, numericId, search],
  )

  if (!runtime.can(LMS_RESOURCES.participant, "read")) {
    return <ForbiddenState />
  }

  if (course.status === "loading" || participants.status === "loading") {
    return <LoadingState label="Завантаження учасників…" />
  }

  if (participants.status === "error") {
    return <ErrorState description={participants.error?.message} onRetry={participants.reload} />
  }

  if (!course.data) {
    return <EmptyState title="Курс не знайдено" />
  }

  const all = participants.data?.items ?? []
  const students = all.filter((user) => !user.teacher)
  const teachers = all.filter((user) => user.teacher)
  const groups = [...new Set(students.map((user) => user.student?.group.name).filter(Boolean))] as string[]

  const filtered = all.filter((user) => {
    const isAssistant = user.roles.some((item) => item.key === "assistant" || item.key === "methodist")
    const matchesRole =
      role === "all" ||
      (role === "student" && !user.teacher) ||
      (role === "teacher" && Boolean(user.teacher) && !isAssistant) ||
      (role === "assistant" && isAssistant)
    const matchesGroup = group === "all" || user.student?.group.name === group
    const matchesStatus = status === "all" || status === "active"

    return matchesRole && matchesGroup && matchesStatus
  })

  const allVisibleSelected = filtered.length > 0 && filtered.every((user) => selectedIds.has(user.id))
  const toggleSelected = (id: number) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleAllVisible = (checked: boolean) => {
    setSelectedIds((current) => {
      const next = new Set(current)
      filtered.forEach((user) => (checked ? next.add(user.id) : next.delete(user.id)))
      return next
    })
  }

  const canEdit = runtime.can(LMS_RESOURCES.participant, "edit")

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Учасники</h1>
          <p className="text-muted-foreground text-sm">
            {course.data.title} · 2026/2027
          </p>
        </div>
        {canEdit ? (
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={() => navigate(`/lms/courses/${courseId}/participants/enrollment`)}>
              Способи зарахування
            </Button>
            <Button type="button" variant="default" onClick={() => navigate(`/lms/courses/${courseId}/participants/enrollment?add=manual`)}>
              <UserPlus aria-hidden="true" />
              Зарахувати користувачів
            </Button>
          </div>
        ) : null}
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { value: all.length, label: "Усього учасників" },
          { value: students.length, label: "Студентів" },
          { value: teachers.length, label: "Викладачів та асистентів" },
          { value: students.length, label: "Активні за 7 днів" },
        ].map((stat) => (
          <div key={stat.label} className="bg-card rounded-[14px] border p-4 shadow-sm">
            <p className="text-2xl leading-tight font-bold">{stat.value}</p>
            <p className="text-muted-foreground text-xs">{stat.label}</p>
          </div>
        ))}
      </div>
      <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
        <div className="border-border flex flex-wrap items-center gap-2 border-b p-3">
          <div className="relative w-full sm:w-64">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Пошук учасника…"
              aria-label="Пошук учасника"
              className="pl-9"
            />
          </div>

          <Select value={role} onValueChange={(value) => setRole(value as RoleFilter)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Фільтр за роллю">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Усі ролі</SelectItem>
              <SelectItem value="student">Студенти</SelectItem>
              <SelectItem value="teacher">Викладачі</SelectItem>
              <SelectItem value="assistant">Асистенти</SelectItem>
            </SelectContent>
          </Select>

          <Select value={group} onValueChange={setGroup}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Фільтр за групою">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Усі групи</SelectItem>
              {groups.map((name) => (
                <SelectItem key={name} value={name}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={status} onValueChange={(value) => setStatus(value as StatusFilter)}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Фільтр за статусом">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Усі статуси</SelectItem>
              <SelectItem value="active">Активні</SelectItem>
              <SelectItem value="suspended">Призупинені</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {selectedIds.size > 0 ? (
          <div className="bg-primary/5 text-primary flex flex-wrap items-center gap-2 border-b px-3 py-2 text-sm">
            <span>Вибрано: {selectedIds.size}</span>
            <span className="flex gap-2 sm:ms-auto">
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info("Зміна ролі буде доступна пізніше")}>Змінити роль</Button>
              <Button type="button" variant="outline" size="sm" onClick={() => toast.info("Призупинення буде доступне пізніше")}>Призупинити</Button>
              <Button type="button" variant="outline" size="sm" className="text-destructive" onClick={() => toast.info("Відрахування буде доступне пізніше")}>Відрахувати</Button>
            </span>
          </div>
        ) : null}

        {filtered.length === 0 ? (
          <EmptyState title="Нікого не знайдено" description="Змініть умови пошуку або фільтри." />
        ) : (
          <div className="participants-table overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-muted text-muted-foreground">
                  <th className="w-9 px-2 2xl:px-3 py-2.5 text-left">
                    <Checkbox
                      className="size-[18px] border-2 border-muted-foreground/60 bg-card shadow-sm"
                      checked={allVisibleSelected}
                      onCheckedChange={(checked) => toggleAllVisible(checked === true)}
                      aria-label="Вибрати всіх видимих учасників"
                    />
                  </th>
                  <th className="w-full px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase 2xs:w-auto">
                    Учасник
                  </th>
                  <th className="hidden px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase sm:table-cell">
                    Група
                  </th>
                  <th className="hidden px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase sm:table-cell">
                    Роль
                  </th>
                  <th className="hidden px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase 3xl:table-cell">
                    Пошта
                  </th>
                  <th className="hidden px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase md:table-cell">
                    Спосіб зарахування
                  </th>
                  <th className="hidden px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase 2xs:table-cell">
                    Остання активність
                  </th>
                  {/* <th className="px-2 2xl:px-3 py-2.5 text-left text-[11.5px] font-semibold tracking-wide uppercase">
                    Статус
                  </th> */}
                  <th className="w-px px-2 2xl:px-3 py-2.5 text-right text-[11.5px] font-semibold tracking-wide whitespace-nowrap uppercase 2xs:w-auto">
                    Дії
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  (() => {
                    const isAssistant = user.roles.some((item) => item.key === "assistant" || item.key === "methodist")

                    return (
                  <tr key={user.id} className="hover:bg-neutral-light border-border border-t">
                    <td className="px-2 2xl:px-3 py-2.5">
                      <Checkbox
                        className="size-[18px] border-2 border-muted-foreground/60 bg-card shadow-sm"
                        checked={selectedIds.has(user.id)}
                        onCheckedChange={() => toggleSelected(user.id)}
                        aria-label={`Вибрати ${user.name}`}
                      />
                    </td>
                    <td className="min-w-0 w-full px-2 2xl:px-3 py-2.5 whitespace-nowrap 2xs:min-w-[220px] 2xs:w-auto">
                      <span className="flex items-center gap-2.5">
                        <span className="bg-primary-light text-primary grid size-[22px] place-items-center rounded-full text-[9.5px] font-bold max-[399px]:hidden">
                          {initialsOf(user.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{user.name}</span>
                          <span className="text-muted-foreground block max-w-none truncate text-xs 2xs:max-w-44 3xl:hidden">
                            {user.email}
                          </span>
                          <span className="text-muted-foreground mt-0.5 flex min-w-0 items-center gap-2 text-xs sm:hidden">
                            <span className="min-w-0 truncate">
                              {user.student?.group.name ?? "—"}
                            </span>
                            <Badge variant={user.teacher ? "tab" : "secondary"} className="shrink-0 text-[10px]">
                              {user.teacher ? (isAssistant ? "Асистент" : "Викладач") : "Студент"}
                            </Badge>
                            <span className="text-muted-foreground shrink-0 2xs:hidden">
                              {user.teacher ? "Сьогодні" : "Нещодавно"}
                            </span>
                          </span>
                        </span>
                      </span>
                    </td>
                    <td className="text-muted-foreground hidden px-2 2xl:px-3 py-2.5 whitespace-nowrap sm:table-cell">
                      {user.student?.group.name ?? "—"}
                    </td>
                    <td className="hidden px-2 2xl:px-3 py-2.5 whitespace-nowrap sm:table-cell">
                      <Badge variant={user.teacher ? "tab" : "secondary"}>
                        {user.teacher ? (isAssistant ? "Асистент" : "Викладач") : "Студент"}
                      </Badge>
                    </td>
                    <td className="text-muted-foreground hidden px-2 2xl:px-3 py-2.5 whitespace-nowrap 3xl:table-cell">
                      {user.email}
                    </td>
                    <td className="text-muted-foreground hidden px-2 2xl:px-3 py-2.5 whitespace-nowrap md:table-cell">
                      {user.teacher ? "Вручну" : "За групою"}
                    </td>
                    <td className="text-muted-foreground hidden px-2 2xl:px-3 py-2.5 whitespace-nowrap 2xs:table-cell">
                      {user.teacher ? "Сьогодні" : "Нещодавно"}
                    </td>
                    {/* <td className="px-2 2xl:px-3 py-2.5 whitespace-nowrap">
                      <Badge variant="success">Активний</Badge>
                    </td> */}
                    <td className="w-px px-2 2xl:px-3 py-2.5 text-right whitespace-nowrap 2xs:w-auto">
                      <span className="inline-flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          aria-label={`Написати ${user.name}`}
                          title="Написати в чаті"
                          onClick={() => runtime.openChat?.({ userId: user.id })}
                        >
                          <MessageSquare aria-hidden="true" />
                        </Button>
                        <Button type="button" variant="outline" size="icon" aria-label={`Дії для ${user.name}`} title="Інші дії">
                          <MoreHorizontal aria-hidden="true" />
                        </Button>
                      </span>
                    </td>
                  </tr>
                    )
                  })()
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
