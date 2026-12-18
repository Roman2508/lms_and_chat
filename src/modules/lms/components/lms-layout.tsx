import { Link, Outlet, useLocation, useParams } from "react-router"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { useAsyncData } from "@/shared/use-async-data"

import { readQuestionBankState } from "../model/question-banks"

type Crumb = { label: string; to?: string }

function getBreadcrumbs(pathname: string, course: { id: number; title: string; categoryPath: string[] } | null): Crumb[] {
  if (pathname === "/lms") {
    return [{ label: "Курси" }]
  }

  if (pathname === "/lms/my") {
    return [{ label: "Мої курси" }]
  }

  if (pathname === "/lms/categories") {
    return [{ label: "Категорії" }]
  }

  if (pathname.includes("/courses/")) {
    const courseId = pathname.match(/\/courses\/(\d+)/)?.[1] ?? "1"
    const crumbs: Crumb[] = [{ label: "Курси", to: "/lms" }]
    const categoryPath = course?.categoryPath ?? []

    categoryPath.forEach((category) => {
      crumbs.push({ label: category, to: "/lms/categories" })
    })
    crumbs.push({ label: course?.title ?? "Курс", to: `/lms/courses/${courseId}` })

    if (pathname.includes("/participants")) {
      crumbs.push({ label: "Учасники", to: pathname.includes("/enrollment") ? `/lms/courses/${courseId}/participants` : undefined })
      if (pathname.includes("/enrollment")) crumbs.push({ label: "Способи зарахування" })
    } else if (pathname.includes("/tasks")) {
      if (pathname.includes("/tasks/students/")) {
        crumbs.push({ label: "Перевірка робіт", to: `/lms/courses/${courseId}/tasks?view=students` })
        crumbs.push({ label: "Роботи студента" })
      } else crumbs.push({ label: "Перевірка робіт" })
    } else if (pathname.includes("/question-banks")) {
      const banksUrl = `/lms/courses/${courseId}/question-banks`
      crumbs.push({ label: "Банки питань", to: banksUrl })
      const bankId = pathname.match(/\/question-banks\/([^/]+)/)?.[1]
      if (bankId) {
        const bankName = typeof window === "undefined" ? "Банк" : readQuestionBankState(courseId).banks.find((bank) => bank.id === bankId)?.name ?? "Банк"
        crumbs.push({ label: bankName, to: `${banksUrl}/${bankId}` })
        if (pathname.includes("/questions/")) crumbs.push({ label: pathname.endsWith("/edit") ? "Редагування питання" : "Нове питання" })
      }
    } else if (pathname.includes("/assessments/")) {
      const assessmentId = pathname.match(/\/assessments\/(\d+)/)?.[1] ?? "3001"
      let assessmentName = "Тестування"
      if (typeof window !== "undefined") {
        try {
          const settings = JSON.parse(window.localStorage.getItem(`ems-assessment-settings-${assessmentId}`) ?? "{}") as { name?: string }
          assessmentName = settings.name?.trim() || assessmentName
        } catch { /* Use the generic test label when local settings are unavailable. */ }
      }
      crumbs.push({ label: assessmentName, to: `/lms/courses/${courseId}/assessments/${assessmentId}` })
      if (pathname.includes("/task")) {
        crumbs.push({ label: "Тестове завдання" })
      } else if (pathname.includes("/settings")) {
        crumbs.push({ label: "Налаштування тесту" })
      } else if (pathname.includes("/questions")) {
        crumbs.push({ label: "Питання тесту" })
      }
    } else if (pathname.includes("/settings")) {
      crumbs.push({ label: "Налаштування" })
    } else if (pathname.includes("/import")) {
      crumbs.push({ label: "Імпорт" })
    } else if (pathname.includes("/assignments/")) {
      crumbs.push({ label: "Перевірка робіт", to: "/lms/courses/1/tasks" })
      crumbs.push({ label: "Практична робота" })
    }

    return crumbs
  }

  return [{ label: "LMS" }]
}

export function LmsLayout({ runtime }: { runtime: LmsModuleRuntime }) {
  const { pathname } = useLocation()
  const { courseId } = useParams<{ courseId?: string }>()
  const isReview = pathname.includes("/review/") || (pathname.includes("/assignments/") && pathname.endsWith("/review"))
  const course = useAsyncData(
    () => (courseId ? runtime.repository.getCourse(Number(courseId)) : Promise.resolve(null)),
    [runtime, courseId],
  )
  const crumbs = getBreadcrumbs(pathname, course.data ?? null)

  return (
    <>
      {!isReview ? (
        <nav aria-label="Хлібні крихти" className="text-muted-foreground mb-4 hidden flex-wrap items-center gap-1.5 text-[12.5px] md:flex">
          {crumbs.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`} className="flex min-w-0 max-w-full items-center gap-0.5 md:gap-1.5">
              {index > 0 ? <span aria-hidden="true">/</span> : null}
              {crumb.to ? (
                <Link to={crumb.to} title={crumb.label} className="max-w-60 truncate hover:text-primary xl:max-w-80">
                  {crumb.label}
                </Link>
              ) : (
                <b title={crumb.label} className="text-foreground max-w-60 truncate font-semibold xl:max-w-80">{crumb.label}</b>
              )}
            </span>
          ))}
        </nav>
      ) : null}
      <Outlet context={course.reload} />
    </>
  )
}
