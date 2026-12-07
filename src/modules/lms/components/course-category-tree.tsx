import { ChevronDown } from "lucide-react";
import * as React from "react";
import { Link } from "react-router";

import { cn } from "@/lib/utils";

import type { Course, CourseCategoryNode } from "../model/types";

import { countCourses, coverGradient } from "../model/transforms";
import { CourseCard } from "./course-card";
import { CourseCoverIcon } from "./course-cover";

export type CatalogView = "cards" | "list";

/**
 * Каталог курсів — блок `.card` референсу:
 * таблиця категорій із розгортанням, у якій показані курси категорії.
 */
export function CourseCategoryTree({
  tree,
  view,
  search,
  directCourses = [],
  expandedIds,
  onToggle,
}: {
  tree: CourseCategoryNode[];
  view: CatalogView;
  search?: string;
  /** Курси, що належать самій категорії (показуються перед підкатегоріями). */
  directCourses?: Course[];
  expandedIds: Set<number>;
  onToggle: (id: number) => void;
}) {
  const normalized = search?.trim().toLowerCase() ?? "";

  const matches = (course: Course) =>
    !normalized ||
    course.title.toLowerCase().includes(normalized) ||
    course.teacherNames.some((name) => name.toLowerCase().includes(normalized));

  const hasMatch = (node: CourseCategoryNode): boolean =>
    node.courses.some(matches) || node.children.some(hasMatch);

  const hasExpandedAccordion = (nodes: CourseCategoryNode[]): boolean =>
    nodes.some((node) => {
      if (!expandedIds.has(node.id)) return false;
      return true;
    });

  const anyAccordionExpanded = hasExpandedAccordion(tree);

  const renderCourses = (courses: Course[], depth: number) => {
    if (courses.length === 0) {
      return null;
    }

    if (view === "cards") {
      return (
        <div
          className="grid grid-cols-1 gap-2.5 px-3 pt-1.5 pb-3 md:grid-cols-[repeat(auto-fill,minmax(260px,1fr))] md:pl-[var(--course-depth-indent)]"
          style={{ "--course-depth-indent": `${12 + depth * 22}px` } as React.CSSProperties}
        >
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} compact />
          ))}
        </div>
      );
    }

    return (
      <div
        className="md:pl-[var(--course-depth-indent)]"
        style={{ "--course-depth-indent": `${depth * 22}px` } as React.CSSProperties}
      >
        {courses.map((course) => (
          <div
            key={course.id}
            className="border-border hover:bg-muted/60 flex flex-col gap-1 border-t px-3 py-2 transition-colors md:flex-row md:items-center md:gap-3 md:pr-3 md:pl-[var(--course-row-depth-indent)]"
            style={{ "--course-row-depth-indent": `${12 + depth * 22}px` } as React.CSSProperties}
          >
            <span className="min-w-0 flex-1">
              <span className="flex min-w-0 items-start gap-2 md:items-center">
                <span
                  className={cn(
                    "bg-gradient-to-br grid size-6 shrink-0 place-items-center rounded-[7px] text-white",
                    coverGradient(course.accentIndex),
                  )}
                >
                  <CourseCoverIcon icon={course.icon} className="size-3.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <Link
                    to={`/lms/courses/${course.id}`}
                    className="hover:text-primary block min-w-0 break-words text-sm 2xs:text-[15px] font-medium hover:underline md:truncate"
                  >
                    {course.title}
                  </Link>
                  <span className="text-muted-foreground mt-0.5 block text-xs md:hidden">
                    {course.teacherNames.join(", ")}
                  </span>
                </span>
              </span>
            </span>
            <span className="text-muted-foreground hidden w-[260px] shrink-0 truncate text-xs md:block">
              {course.teacherNames.join(", ")}
            </span>
          </div>
        ))}
      </div>
    );
  };

  const renderNode = (
    node: CourseCategoryNode,
    depth: number,
  ): React.ReactNode => {
    const visibleCourses = node.courses.filter(matches);
    const childMatches = node.children.some(hasMatch);

    if (normalized && !visibleCourses.length && !childMatches) {
      return null;
    }

    const expanded = expandedIds.has(node.id);
    const total = countCourses(node);

    return (
      <div key={node.id}>
        <div
          className={cn(
            "border-border flex min-w-0 items-center gap-2 border-t pl-2 pr-3 transition-colors md:pl-[var(--category-depth-indent)]",
            depth === 0
              ? cn(
                  anyAccordionExpanded ? "bg-muted hover:bg-neutral" : "bg-card hover:bg-muted/70",
                  "min-h-11 text-[15px] font-semibold",
                )
              : depth === 1
                ? "py-2 text-sm font-semibold hover:bg-muted"
                : "py-2 text-[13.5px] font-semibold hover:bg-muted",
          )}
          style={{ "--category-depth-indent": `${10 + depth * 22}px` } as React.CSSProperties}
        >
          <span className="flex min-w-0 flex-1 items-center gap-2">
            <button
              type="button"
              onClick={() => onToggle(node.id)}
              aria-expanded={expanded}
              aria-label={
                expanded ? "Згорнути категорію" : "Розгорнути категорію"
              }
              className="text-muted-foreground hover:text-foreground grid size-4 shrink-0 place-items-center"
            >
              <ChevronDown
                className={cn(
                  "text-muted-foreground size-4 shrink-0 transition-transform",
                  !expanded && "-rotate-90",
                )}
                aria-hidden="true"
              />
            </button>
            <Link
              to={`/lms/categories?category=${node.id}`}
              className="min-w-0 truncate text-sm 2xs:text-[15px] hover:text-primary hover:underline"
            >
              {node.name}
            </Link>
            <span className="bg-muted text-muted-foreground shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold">
              {total}
            </span>
          </span>
          <span className="ms-auto hidden w-[260px] shrink-0 md:block" />
        </div>

        {expanded ? (
          <div>
            {node.children.map((child) => renderNode(child, depth + 1))}
            {renderCourses(visibleCourses, depth + 1)}
          </div>
        ) : null}
      </div>
    );
  };

  if (tree.length === 0 && directCourses.length === 0) {
    return (
      <p className="text-muted-foreground bg-card rounded-2xl border p-10 text-center text-sm shadow-[var(--shadow-card)]">
        Курсів не знайдено
      </p>
    );
  }

  return (
    <div className="bg-card overflow-hidden rounded-2xl border shadow-[var(--shadow-card)]">
      {view === "list" ? (
        <div className="bg-muted text-muted-foreground sticky top-0 z-[1] hidden items-center gap-2 border-b px-3 py-2 text-[11.5px] font-semibold tracking-[0.05em] uppercase md:flex">
          <span className="flex-1">Назва</span>
          <span className="w-[260px] shrink-0">Викладачі</span>
        </div>
      ) : null}

      {renderCourses(directCourses.filter(matches), 0)}

      {tree.map((node) => renderNode(node, 0))}
    </div>
  );
}
