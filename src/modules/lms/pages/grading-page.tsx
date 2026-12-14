import { CheckCircle2, ClipboardCheck, Clock, FileCheck2 } from "lucide-react"
import * as React from "react"
import { Link, useParams } from "react-router"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { Badge } from "@/components/ui/common/badge"
import { Button } from "@/components/ui/common/button"
import { EmptyState, ErrorState, ForbiddenState, LoadingState } from "@/components/ui/custom/state-views"
import { cn } from "@/lib/utils"
import { useAsyncData } from "@/shared/use-async-data"

import { LMS_RESOURCES } from "../model/permissions"

type Scope = "all" | "pending" | "graded"

/**
 * Екран «Перевірка робіт» — черга оцінювання за курсом.
 * Список робіт по завданнях із лічильниками зданих та оцінених.
 */
export function GradingPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>()
  const numericId = Number(courseId)
  const [scope, setScope] = React.useState<Scope>("all")

  const assignments = useAsyncData(() => runtime.repository.listAssignments(numericId), [runtime, numericId])

  if (!runtime.can(LMS_RESOURCES.grade, "read")) {
    return <ForbiddenState />
  }

  if (assignments.status === "loading") {
    return <LoadingState label="Завантаження робіт…" />
  }

  if (assignments.status === "error") {
    return <ErrorState description={assignments.error?.message} onRetry={assignments.reload} />
  }

  const all = assignments.data ?? []
  const pendingTotal = all.reduce((acc, item) => acc + (item.submissionCount - item.gradedCount), 0)
  const gradedTotal = all.reduce((acc, item) => acc + item.gradedCount, 0)
  const submittedTotal = all.reduce((acc, item) => acc + item.submissionCount, 0)

  const visible = all.filter((assignment) => {
    if (scope === "pending") {
      return assignment.submissionCount > assignment.gradedCount
    }

    if (scope === "graded") {
      return assignment.gradedCount > 0
    }

    return true
  })

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Перевірка робіт</h1>
          <p className="text-muted-foreground text-sm">
            Здано {submittedTotal} · оцінено {gradedTotal} · очікують {pendingTotal}
          </p>
        </div>

        <div className="bg-muted ms-auto flex items-center rounded-[10px] p-[3px]" role="group" aria-label="Фільтр">
          {(
            [
              ["all", "Усі"],
              ["pending", "Потрібно оцінити"],
              ["graded", "Оцінені"],
            ] as [Scope, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setScope(key)}
              aria-pressed={scope === key}
              className={cn(
                "rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors",
                scope === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </header>

      {visible.length === 0 ? (
        <EmptyState title="Робіт немає" description="У цій черзі поки немає робіт для перевірки." />
      ) : (
        <div className="bg-card overflow-hidden rounded-2xl border shadow-sm">
          {visible.map((assignment) => {
            const pending = assignment.submissionCount - assignment.gradedCount
            const progress =
              assignment.submissionCount === 0
                ? 0
                : Math.round((assignment.gradedCount / assignment.submissionCount) * 100)

            return (
              <div
                key={assignment.id}
                className="border-border hover:bg-muted/40 flex flex-wrap items-center gap-3 border-t px-4 py-3.5 transition-colors first:border-t-0"
              >
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/lms/courses/${numericId}/assignments/${assignment.id}`}
                    className="hover:text-primary block truncate font-medium"
                  >
                    {assignment.title}
                  </Link>
                  <p className="text-muted-foreground text-xs">
                    {assignment.sectionPath.join(" · ")} · {assignment.dueDateEnabled === false
                      ? "без терміну здачі"
                      : `термін ${new Date(assignment.dueAt).toLocaleDateString("uk-UA")}`}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <Badge variant="secondary">
                    <FileCheck2 aria-hidden="true" />
                    {assignment.submissionCount}
                  </Badge>
                  <Badge variant={pending > 0 ? "warning" : "success"}>
                    <ClipboardCheck aria-hidden="true" />
                    {pending}
                  </Badge>
                  <div className="w-28">
                    <div className="bg-muted h-1.5 overflow-hidden rounded-full">
                      <div className="bg-primary h-full rounded-full" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="text-muted-foreground mt-1 block text-[11px]">{progress}% оцінено</span>
                  </div>
                  <Button type="button" variant="outline" size="sm" asChild>
                    <Link to={`/lms/courses/${numericId}/assignments/${assignment.id}`}>
                      <CheckCircle2 aria-hidden="true" />
                      Перевірити
                    </Link>
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <Clock aria-hidden="true" />
        Останнє оновлення черги — щойно
      </div>
    </div>
  )
}
