import { Outlet, useLocation, useOutletContext, useParams } from "react-router"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { EmptyState, ErrorState, LoadingState } from "@/components/ui/custom/state-views"
import { useAsyncData } from "@/shared/use-async-data"
import { LMS_RESOURCES } from "../model/permissions"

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
  if (pathname.endsWith("/activities")) return "activities"
  if (pathname.endsWith("/grades")) return "grades"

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
    pathname.includes("/tasks/students/") ||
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
      <CourseTabs
        active={activeTab(pathname, courseId)}
        courseId={course.data.id}
        visibleTabs={[
          "course",
          ...(runtime.currentUser.roles.some((role) => role.key === "student")
            ? (["grades", "activities"] as const)
            : []),
          ...(!runtime.currentUser.roles.some((role) => role.key === "student") && runtime.can(LMS_RESOURCES.participant, "read") ? ["participants" as const] : []),
          ...(!runtime.currentUser.roles.some((role) => role.key === "student") && runtime.can(LMS_RESOURCES.assignment, "read") ? ["tasks" as const] : []),
          ...(!runtime.currentUser.roles.some((role) => role.key === "student") && runtime.can(LMS_RESOURCES.settings, "edit") ? ["settings" as const] : []),
          ...(!runtime.currentUser.roles.some((role) => role.key === "student") && runtime.can(LMS_RESOURCES.import, "edit") ? ["import" as const] : []),
          ...(!runtime.currentUser.roles.some((role) => role.key === "student") && runtime.can(LMS_RESOURCES.assessment, "read") ? ["questionBanks" as const] : []),
        ]}
      />
      <Outlet context={() => {
        course.reload()
        refreshBreadcrumbs()
      }} />
    </div>
  )
}
