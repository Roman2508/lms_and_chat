import {
  LayoutGrid,
  List,
  Plus,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import * as React from "react";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Button } from "@/components/ui/common/button";
import { Input } from "@/components/ui/common/input";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/common/sheet";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import {
  CourseCategoryTree,
  type CatalogView,
} from "../components/course-category-tree";
import { LMS_RESOURCES } from "../model/permissions";
import { buildCategoryTree, countCourses } from "../model/transforms";

/**
 * Каталог курсів — екран `R.courses` референсу:
 * заголовок із пошуком, перемикачем карток/списку та кнопками
 * «Розгорнути все» / «Згорнути все», під ним — дерево категорій.
 */
export function CoursesPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const [search, setSearch] = React.useState("");
  const [view, setView] = React.useState<CatalogView>("list");
  const [expandedIds, setExpandedIds] = React.useState<Set<number>>(new Set());
  const [isFiltersSheetOpen, setIsFiltersSheetOpen] = React.useState(false);
  const [searchDraft, setSearchDraft] = React.useState(search);
  const [viewDraft, setViewDraft] = React.useState<CatalogView>(view);
  const [expandedIdsDraft, setExpandedIdsDraft] =
    React.useState<Set<number>>(expandedIds);

  const categories = useAsyncData(
    () => runtime.repository.listCategories(),
    [runtime],
  );
  const courses = useAsyncData(
    () => runtime.repository.listCourses({ search }),
    [runtime, search],
  );

  const tree = React.useMemo(
    () => buildCategoryTree(categories.data ?? [], courses.data?.items ?? []),
    [categories.data, courses.data],
  );

  /** Усі id категорій — для «Розгорнути все» / «Згорнути все». */
  const allIds = React.useMemo(() => {
    const ids: number[] = [];

    const walk = (nodes: ReturnType<typeof buildCategoryTree>) => {
      for (const node of nodes) {
        ids.push(node.id);
        walk(node.children);
      }
    };

    walk(tree);

    return ids;
  }, [tree]);

  if (!runtime.can(LMS_RESOURCES.course, "read")) {
    return <ForbiddenState />;
  }

  if (categories.status === "loading" || courses.status === "loading") {
    return <LoadingState label="Завантаження курсів…" />;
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

  const total = tree.reduce((sum, node) => sum + countCourses(node), 0);
  const allExpanded = allIds.length > 0 && expandedIds.size >= allIds.length;
  const allDraftExpanded =
    allIds.length > 0 && expandedIdsDraft.size >= allIds.length;

  const openFiltersSheet = () => {
    setSearchDraft(search);
    setViewDraft(view);
    setExpandedIdsDraft(new Set(expandedIds));
    setIsFiltersSheetOpen(true);
  };

  const applyFilters = () => {
    setSearch(searchDraft);
    setView(viewDraft);
    setExpandedIds(new Set(expandedIdsDraft));
    setIsFiltersSheetOpen(false);
  };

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
      <header className="flex flex-wrap items-center">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">
            Категорії курсів
          </h1>
          <p className="text-muted-foreground text-sm">
            {search
              ? `Знайдено курсів: ${total}`
              : `Усього ${total} курсів у ${categories.data?.length ?? 0} категоріях`}
          </p>
        </div>

        <div className="ms-auto flex flex-wrap items-center justify-end gap-2">
          <div className="hidden flex-wrap items-center gap-2 md:flex">
            <div className="relative w-44 2xl:w-64">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden="true"
              />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Пошук..."
                aria-label="Пошук курсів"
                className="h-9 pl-9"
              />
            </div>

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
              onClick={() =>
                setExpandedIds(
                  allExpanded ? new Set<number>() : new Set(allIds),
                )
              }
            >
              {allExpanded ? "Згорнути все" : "Розгорнути все"}
            </Button>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            className="w-10 h-10 md:hidden"
            aria-label="Відкрити фільтри та вигляд каталогу"
            title="Фільтри та вигляд"
            onClick={openFiltersSheet}
          >
            <SlidersHorizontal aria-hidden="true" />
          </Button>

          {runtime.can(LMS_RESOURCES.course, "edit") ? (
            <Button
              type="button"
              variant="default"
              className="w-10 h-10 2xs:w-auto 2xs:h-10 md:h-9"
            >
              <Plus aria-hidden="true" />
              <span className="hidden 2xs:inline">Створити</span>
            </Button>
          ) : null}
        </div>
      </header>

      <Sheet open={isFiltersSheetOpen} onOpenChange={setIsFiltersSheetOpen}>
        <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
          <SheetHeader className="border-b pr-14">
            <SheetTitle>Пошук і вигляд каталогу</SheetTitle>
          </SheetHeader>

          <SheetBody className="space-y-5 p-4">
            <section className="space-y-2">
              <label
                htmlFor="courses-mobile-search"
                className="text-sm font-semibold"
              >
                Пошук
              </label>
              <div className="relative">
                <Search
                  className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                  aria-hidden="true"
                />
                <Input
                  id="courses-mobile-search"
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder="Пошук..."
                  className="h-11 pl-9"
                />
              </div>
            </section>

            <section className="space-y-2">
              <p className="text-sm font-semibold">Вигляд каталогу</p>
              <div
                className="grid grid-cols-2 gap-1 rounded-lg border bg-muted p-1"
                role="group"
                aria-label="Вигляд каталогу"
              >
                {(
                  [
                    { value: "cards", label: "Картки", icon: LayoutGrid },
                    { value: "list", label: "Список", icon: List },
                  ] as const
                ).map(({ value, label, icon: Icon }) => {
                  const selected = viewDraft === value;

                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={selected}
                      className={cn(
                        "flex h-11 items-center justify-center gap-2 rounded-md text-sm font-medium transition-colors",
                        selected
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground",
                      )}
                      onClick={() => setViewDraft(value)}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {label}
                    </button>
                  );
                })}
              </div>
            </section>

            <Button
              type="button"
              variant="outline"
              className="h-11 w-full text-sm"
              onClick={() =>
                setExpandedIdsDraft(
                  allDraftExpanded ? new Set<number>() : new Set(allIds),
                )
              }
            >
              {allDraftExpanded
                ? "Згорнути всі категорії"
                : "Розгорнути всі категорії"}
            </Button>
          </SheetBody>

          <SheetFooter className="flex-row border-t px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setIsFiltersSheetOpen(false)}
            >
              Повернутись
            </Button>
            <Button type="button" className="flex-1" onClick={applyFilters}>
              Застосувати
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {tree.length === 0 ? (
        <EmptyState
          title="Курсів не знайдено"
          description="Спробуйте змінити пошуковий запит або створіть перший курс."
        />
      ) : (
        <CourseCategoryTree
          tree={tree}
          view={view}
          search={search}
          expandedIds={expandedIds}
          onToggle={toggleExpanded}
        />
      )}
    </div>
  );
}
