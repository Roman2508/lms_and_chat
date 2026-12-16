import { Outlet, useLocation, useOutletContext, useParams } from "react-router"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { EmptyState, ErrorState, LoadingState } from "@/components/ui/custom/state-views"
import { useAsyncData } from "@/shared/use-async-data"

import { CourseHero, CourseTabs, type CourseTabKey } from "./course-hero"

function activeTab(pathname: string, courseId: string): CourseTabKey {
  if (pathname === `/lms/courses/${courseId}`) {
    return "course"
  }

  if (pathname.includes("/participants")) {
    return "participants"
  }

  if (pathname.includes("/tasks")) {
    return "tasks"
  }

  if (pathname.includes("/settings")) {
    return "settings"
  }

  if (pathname.includes("/import")) {
    return "import"
  }

  if (pathname === `/lms/courses/${courseId}/question-banks`) {
    return "questionBanks"
  }

  return "course"
}

/** Shared course chrome stays mounted while only the nested tab content changes. */
export function CourseLayout({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId = "" } = useParams<{ courseId: string }>()
  const { pathname } = useLocation()
  const refreshBreadcrumbs = useOutletContext<() => void>()
  const numericId = Number(courseId)
  const isStandaloneContentRoute =
    pathname.endsWith(`/courses/${courseId}/access`) ||
    pathname.includes(`/courses/${courseId}/assignments/`) ||
    pathname.includes(`/courses/${courseId}/materials/`) ||
    pathname.includes(`/courses/${courseId}/assessments/`) ||
    (pathname.includes(`/courses/${courseId}/question-banks`) &&
      pathname !== `/lms/courses/${courseId}/question-banks`) ||
    pathname.includes(`/courses/${courseId}/grading`)
  const course = useAsyncData(() => runtime.repository.getCourse(numericId), [runtime, numericId])

  if (course.status === "loading") {
    return <LoadingState label="Завантаження курсу…" />
  }

  if (course.status === "error") {
    return <ErrorState description={course.error?.message} onRetry={course.reload} />
  }

  if (!course.data) {
    return <EmptyState title="Курс не знайдено" />
  }

  if (isStandaloneContentRoute) {
    return <Outlet />
  }

  return (
    <div className="space-y-4">
      <CourseHero course={course.data} />
      <CourseTabs active={activeTab(pathname, courseId)} courseId={course.data.id} />
      <Outlet context={() => {
        course.reload()
        refreshBreadcrumbs()
      }} />
    </div>
  )
}
