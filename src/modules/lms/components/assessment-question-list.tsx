import type { ReactNode } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/common/button";
import type { AssessmentQuestionItem } from "./assessment-question-types";

export function AssessmentQuestionList({
  items,
  pagesEnabled,
  pageCount,
  pageById,
  renderItem,
  onMergePage,
  onAddToPage,
  onAddPage,
}: {
  items: AssessmentQuestionItem[];
  pagesEnabled: boolean;
  pageCount: number;
  pageById: Record<string, number>;
  renderItem: (item: AssessmentQuestionItem, index: number) => ReactNode;
  onMergePage: (page: number) => void;
  onAddToPage: (page: number) => void;
  onAddPage: () => void;
}) {
  if (!pagesEnabled) {
    return <ol className="space-y-2">{items.map(renderItem)}</ol>;
  }

  return (
    <div className="space-y-4">
      {Array.from({ length: pageCount }, (_, pageIndex) => {
        const page = pageIndex + 1;
        const pageItems = items
          .map((item, index) => ({ item, index }))
          .filter(({ item }) => (pageById[item.value.id] ?? 1) === page);
        return (
          <section key={page} className="rounded-xl border bg-card p-3">
            <div className="mb-2 flex items-center gap-2">
              <h3 className="font-semibold">Сторінка {page}</h3>
              <span className="flex-1" />
              {page < pageCount && (
                <Button
                  className="bg-card"
                  size="sm"
                  variant="outline"
                  onClick={() => onMergePage(page)}
                >
                  Об'єднати з наступною
                </Button>
              )}
            </div>
            {pageItems.length ? (
              <ol className="space-y-2">
                {pageItems.map(({ item, index }) => renderItem(item, index))}
              </ol>
            ) : (
              <p className="rounded-lg border border-dashed bg-card px-3 py-5 text-center text-sm text-muted-foreground">
                На цій сторінці ще немає питань
              </p>
            )}
            <Button
              className="mt-3 bg-card"
              size="sm"
              variant="outline"
              onClick={() => onAddToPage(page)}
            >
              <Plus /> Додати
            </Button>
          </section>
        );
      })}
      <div className="flex justify-center">
        <Button className="bg-card" variant="outline" onClick={onAddPage}>
          <Plus /> Додати сторінку
        </Button>
      </div>
    </div>
  );
}
