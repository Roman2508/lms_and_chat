import { Users } from "lucide-react";
import { Link } from "react-router";

import { Badge } from "@/components/ui/common/badge";
import { cn } from "@/lib/utils";

import type { Course } from "../model/types";

import { COURSE_STATUS_LABELS, initialsOf } from "../model/transforms";
import { CourseCover } from "./course-cover";

/**
 * Картка курсу — блок `.cc` референсу: градієнтна обкладинка, статус,
 * назва, викладач, смуга прогресу та кількість студентів.
 */
export function CourseCard({
  course,
  compact = false,
  className,
}: {
  course: Course;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      to={`/lms/courses/${course.id}`}
      className={cn(
        "bg-card group block overflow-hidden rounded-2xl border shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg",
        className,
      )}
    >
      <div className="relative">
        <CourseCover
          icon={course.icon}
          accentIndex={course.accentIndex}
          compact={compact}
          className={compact ? "h-[78px]" : "h-[132px]"}
        />
        <span
          className={cn(
            "absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold",
            course.status === "archived"
              ? "bg-success text-white"
              : "bg-white/95 text-slate-800",
          )}
        >
          {COURSE_STATUS_LABELS[course.status]}
        </span>
      </div>

      <div className={cn("grid gap-2", compact ? "p-2.5" : "p-4")}>
        {/* <p className="text-muted-foreground text-xs">{course.categoryPath.join(" · ")}</p> */}
        <h3
          className={cn(
            "line-clamp-none font-semibold leading-snug md:line-clamp-2",
            compact ? "text-[14px]" : "min-h-[39px] text-[15px]",
          )}
        >
          {course.title}
        </h3>

        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          <span className="bg-primary-light text-primary grid size-[22px] shrink-0 place-items-center rounded-full text-[9.5px] font-bold">
            {initialsOf(course.teacherNames[0] ?? course.title)}
          </span>
          <span className="min-w-0 flex-1 truncate">
            {course.teacherNames.join(", ")}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="bg-muted h-1.5 flex-1 overflow-hidden rounded-full">
            <div
              className={cn(
                "h-full rounded-full",
                course.progress === 100 ? "bg-success" : "bg-primary",
              )}
              style={{ width: `${course.progress}%` }}
            />
          </div>
          <span className="text-xs font-medium">{course.progress}%</span>
        </div>

        {/* <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <Users className="size-3.5" aria-hidden="true" />
          {course.studentCount} студентів
        </div> */}

        {!compact && course.tags.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {course.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
          </div>
        ) : null}
      </div>
    </Link>
  );
}
