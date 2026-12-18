import { Link } from "react-router";

import { Avatar, AvatarFallback } from "@/components/ui/common/avatar";
import { cn } from "@/lib/utils";

import type { Course } from "../model/types";

import { initialsOf } from "../model/transforms";
import { CourseCover, CourseCoverIcon } from "./course-cover";

/**
 * Шапка курсу — блок `.hero` референсу: градієнтна обкладинка з назвою й викладачами.
 */
export function CourseHero({ course }: { course: Course }) {
  const teachers =
    course.teacherNames.length > 0 ? course.teacherNames : [course.title];

  return (
    <div className="bg-card text-card-foreground relative mb-4 overflow-hidden rounded-[20px] border shadow-sm">
      <CourseCover
        icon={course.icon}
        accentIndex={course.accentIndex}
        iconPlacement="above-title"
        className="h-[170px]"
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/40 to-transparent p-5 text-white md:p-6">
        <CourseCoverIcon
          icon={course.icon}
          className="mb-2 size-10 self-start text-white/90"
        />
        <h1 className="text-2xl font-bold tracking-tight md:text-[28px]">
          {course.title}
        </h1>
        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
          <span className="flex items-center pl-0.5">
            {teachers.map((teacher, index) => (
              <Avatar
                key={`${teacher}-${index}`}
                title={teacher}
                aria-hidden="true"
                className={cn(
                  "size-6 border-2 border-white",
                  index > 0 && "-ml-2",
                )}
              >
                <AvatarFallback className="text-primary text-[9px] sm:text-[9px]">
                  {initialsOf(teacher)}
                </AvatarFallback>
              </Avatar>
            ))}
          </span>
          <span className="opacity-95">{course.teacherNames.join(", ")}</span>
        </div>
      </div>
    </div>
  );
}

const COURSE_TABS = [
  { key: "course", label: "Курс" },
  { key: "participants", label: "Учасники" },
  { key: "tasks", label: "Перевірка робіт" },
  { key: "settings", label: "Налаштування" },
  { key: "import", label: "Імпорт" },
  { key: "questionBanks", label: "Банк питань" },
  { key: "grades", label: "Журнал оцінок" },
  { key: "activities", label: "Види діяльності" },
] as const;

export type CourseTabKey = (typeof COURSE_TABS)[number]["key"];

/** Вкладки курсу — блок `.tabs` референсу. */
export function CourseTabs({
  active,
  courseId,
  visibleTabs,
  className,
}: {
  active: CourseTabKey;
  courseId: number;
  visibleTabs?: CourseTabKey[];
  className?: string;
}) {
  const href: Record<CourseTabKey, string> = {
    course: `/lms/courses/${courseId}`,
    participants: `/lms/courses/${courseId}/participants`,
    tasks: `/lms/courses/${courseId}/tasks`,
    settings: `/lms/courses/${courseId}/settings`,
    import: `/lms/courses/${courseId}/import`,
    questionBanks: `/lms/courses/${courseId}/question-banks`,
    grades: `/lms/courses/${courseId}/grades`,
    activities: `/lms/courses/${courseId}/activities`,
  };

  return (
    <div
      className={cn(
        "course-tabs touch-pan-x overscroll-x-contain border-border mb-4 flex h-10 gap-1 overflow-x-auto overflow-y-hidden border-b",
        className,
      )}
    >
      {COURSE_TABS.filter(
        (tab) => !visibleTabs || visibleTabs.includes(tab.key),
      ).map((tab) => (
        <Link
          key={tab.key}
          to={href[tab.key]}
          aria-current={active === tab.key ? "page" : undefined}
          className={cn(
            "focus-visible:ring-primary-soft -mb-px shrink-0 border-b-2 border-transparent px-4 py-2.5 text-sm font-semibold whitespace-nowrap outline-none focus-visible:ring-4",
            active === tab.key
              ? "border-primary border-b-[3px] text-primary"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {tab.label}
        </Link>
      ))}
    </div>
  );
}
