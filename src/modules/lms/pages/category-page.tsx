import { BookOpen, LayoutGrid, List } from "lucide-react";
import * as React from "react";
import { Link, useSearchParams } from "react-router";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Button } from "@/components/ui/common/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import type { CourseCategoryNode } from "../model/types";

import {
  CourseCategoryTree,
  type CatalogView,
} from "../components/course-category-tree";
import { LMS_RESOURCES } from "../model/permissions";
import {
  buildCategoryTree,
  countCourses,
  countTeachers,
} from "../model/transforms";

function findCategory(
  nodes: CourseCategoryNode[],
  id: number,
): CourseCategoryNode | null {
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }

    const found = findCategory(node.children, id);
    if (found) {
      return found;
    }
  }

  return null;
}

/**
 * Сторінка категорії — екран `R.category` референсу:
 * картка з назвою категорії, лічильниками й перемикачем вигляду,
 * під ним — дерево підкатегорій із курсами.
 */
export function CategoryPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const [view, setView] = React.useState<CatalogView>("list");
  const [expandedIds, setExpandedIds] = React.useState<Set<number>>(new Set());
  const [searchParams, setSearchParams] = useSearchParams();

  const categories = useAsyncData(
    () => runtime.repository.listCategories(),
    [runtime],
  );
  const courses = useAsyncData(
    () => runtime.repository.listCourses({}),
    [runtime],
  );

  const tree = React.useMemo(
    () => buildCategoryTree(categories.data ?? [], courses.data?.items ?? []),
    [categories.data, courses.data],
  );

  const selectedId = Number(searchParams.get("category"));
  const selected = findCategory(tree, selectedId) ?? tree[0] ?? null;

  /** Усі id підкатегорій — для «Розгорнути все» / «Згорнути все». */
  const allIds = React.useMemo(() => {
    const ids: number[] = [];

    const walk = (nodes: CourseCategoryNode[]) => {
      for (const node of nodes) {
        ids.push(node.id);
        walk(node.children);
      }
    };

    if (selected) {
      walk(selected.children);
    }

    return ids;
  }, [selected]);

  if (!runtime.can(LMS_RESOURCES.course, "read")) {
    return <ForbiddenState />;
  }

  if (categories.status === "loading" || courses.status === "loading") {
    return <LoadingState label="Завантаження категорій…" />;
  }

  if (categories.status === "error") {
    return (
      <ErrorState
        description={categories.error?.message}
        onRetry={categories.reload}
      />
    );
  }

  if (courses.status === "error") {
    return (
      <ErrorState
        description={courses.error?.message}
        onRetry={courses.reload}
      />
    );
  }

  if (!selected) {
    return (
      <EmptyState
        title="Категорій немає"
        description="Створіть першу категорію, щоб побачити її тут."
      />
    );
  }

  const allExpanded = allIds.length > 0 && expandedIds.size >= allIds.length;

  const toggleExpanded = (id: number) => {
    setExpandedIds((current) => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  return (
    <div className="space-y-4">
      <nav
        className="text-muted-foreground flex items-center gap-1.5 text-sm"
        aria-label="Хлібні крихти"
      >
        <Link to="/lms" className="hover:text-primary transition-colors">
          Курси
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground font-medium">{selected.name}</span>
      </nav>

      <div className="bg-card flex md:items-center gap-4 flex-col md:flex-row rounded-2xl border p-4 shadow-[var(--shadow-card)]">
        <span className="text-muted-foreground bg-muted hidden 2xl:grid size-[52px] shrink-0 place-items-center rounded-[14px]">
          <BookOpen className="size-[26px]" aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <p className="text-muted-foreground text-xs">Категорія</p>
          <h1 className="text-[18px] 2xs:text-[22px] sm:text-[24px] md:text-[26px] font-bold tracking-tight leading-tight">
            {selected.name}
          </h1>
          {/* <p className="hidden 2xs:inline-flex text-muted-foreground text-sm">
            {selected.children.length > 0
              ? `підкатегорій ${selected.children.length} · `
              : ""}
            курсів {countCourses(selected)}
          </p> */}
        </div>

        <div className="md:ms-auto flex items-center gap-2">
          <div
            className="bg-muted flex items-center rounded-[10px] p-[3px]"
            role="group"
            aria-label="Вигляд каталогу"
          >
            <button
              type="button"
              onClick={() => setView("cards")}
              aria-pressed={view === "cards"}
              aria-label="Картки"
              title="Картки"
              className={cn(
                "grid size-8 place-items-center rounded-lg transition-colors",
                view === "cards"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              <LayoutGrid className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setView("list")}
              aria-pressed={view === "list"}
              aria-label="Список"
              title="Список"
              className={cn(
                "grid size-8 place-items-center rounded-lg transition-colors",
                view === "list"
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              <List className="size-4" aria-hidden="true" />
            </button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9"
            onClick={() =>
              setExpandedIds(allExpanded ? new Set<number>() : new Set(allIds))
            }
          >
            {allExpanded ? "Згорнути все" : "Розгорнути все"}
          </Button>
        </div>
      </div>

      <CourseCategoryTree
        tree={selected.children}
        directCourses={selected.courses}
        view={view}
        expandedIds={expandedIds}
        onToggle={toggleExpanded}
      />
    </div>
  );
}
