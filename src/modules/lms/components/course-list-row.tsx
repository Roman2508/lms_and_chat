import { ChevronRight, Users } from "lucide-react"
import { Link } from "react-router"

import { cn } from "@/lib/utils"

import type { Course } from "../model/types"

import { initialsOf } from "../model/transforms"
import { CourseCover } from "./course-cover"

/**
 * Рядок списку курсів — блок `.lr` референсу: обкладинка, назва, викладач,
 * категорія, смуга прогресу та кількість студентів.
 */
export function CourseListRow({
  course,
  compact = false,
  className,
}: {
  course: Course
  compact?: boolean
  className?: string
}) {
  return (
    <Link
      to={`/lms/courses/${course.id}`}
      className={cn(
        "hover:bg-neutral-light flex items-center gap-3 border-b px-3 py-2.5 transition-colors last:border-b-0",
        className,
      )}
    >
      <CourseCover
        icon={course.icon}
        accentIndex={course.accentIndex}
        compact
        className={cn("relative shrink-0 rounded-[10px]", compact ? "size-8" : "size-14")}
      />

      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{course.title}</span>
        <span className="text-muted-foreground block truncate text-xs">
          {course.teacherNames.join(", ")}
        </span>
      </span>

      <span className="text-muted-foreground hidden truncate text-xs md:block">
        {course.categoryPath.at(-1)}
      </span>

      <span className="text-muted-foreground hidden w-20 shrink-0 items-center gap-1.5 text-xs sm:inline-flex">
        <Users className="size-3.5" aria-hidden="true" />
        {course.studentCount}
      </span>

      <span className="flex w-28 shrink-0 items-center gap-2">
        <span className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
          <span
            className={cn(
              "block h-full rounded-full",
              course.progress === 100 ? "bg-success" : "bg-primary",
            )}
            style={{ width: `${course.progress}%` }}
          />
        </span>
        <span className="w-9 text-right text-xs font-medium">{course.progress}%</span>
      </span>

      {!compact ? (
        <span className="bg-primary-light text-primary hidden size-7 shrink-0 place-items-center rounded-full text-[10px] font-bold lg:grid">
          {initialsOf(course.teacherNames[0] ?? course.title)}
        </span>
      ) : null}

      <ChevronRight className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
    </Link>
  )
}
