import { Eye } from "lucide-react";
import * as React from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Button } from "@/components/ui/common/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/common/dialog";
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
import { RichTextEditor } from "../components/rich-text-editor";
import { useAsyncData } from "@/shared/use-async-data";

import type { LessonMaterial, MaterialKind } from "../model/types";

import {
  CourseContentTree,
  type ItemAction,
} from "../components/course-content-tree";
import { ProgressRing } from "../components/progress-ring";
import {
  countMaterials,
  findMaterial,
  insertMaterial,
  MATERIAL_TEMPLATES,
  moveMaterial,
  removeMaterial,
  renameMaterial,
  toggleMaterialHidden,
  toggleMaterial,
} from "../model/material-tree";
import { LMS_RESOURCES } from "../model/permissions";

/**
 * Екран курсу — `R.course` референсу:
 * hero, вкладки, дерево тем із матеріалами, сайдбар із прогресом і змістом курсу.
 */
export function CoursePage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>();
  const numericId = Number(courseId);
  const navigate = useNavigate();

  const detail = useAsyncData(
    () => runtime.repository.getCourseDetail(numericId),
    [runtime, numericId],
  );

  const [tree, setTree] = React.useState<LessonMaterial[]>([]);
  const treeRef = React.useRef<LessonMaterial[]>([]);
  const [editing, setEditing] = React.useState(false);
  const [editingLabel, setEditingLabel] = React.useState<LessonMaterial | null>(null);
  const [collapsedIds, setCollapsedIds] = React.useState<Set<number>>(
    new Set(),
  );

  React.useEffect(() => {
    if (detail.data) {
      treeRef.current = detail.data.materials;
      setTree(detail.data.materials);
    }
  }, [detail.data]);

  /** Усі id розділів дерева — для «Згорнути/Розгорнути все». */
  const allSectionIds = React.useMemo(() => {
    const ids: number[] = [];

    const walk = (nodes: LessonMaterial[]) => {
      for (const node of nodes) {
        if (node.kind === "section") {
          ids.push(node.id);
          walk(node.children);
        }
      }
    };

    walk(tree);

    return ids;
  }, [tree]);

  if (!runtime.can(LMS_RESOURCES.course, "read")) {
    return <ForbiddenState />;
  }

  if (detail.status === "loading") {
    return <LoadingState label="Завантаження курсу…" />;
  }

  if (detail.status === "error") {
    return (
      <ErrorState description={detail.error?.message} onRetry={detail.reload} />
    );
  }

  if (!detail.data) {
    return (
      <EmptyState
        title="Курс не знайдено"
        description="Курс могло бути видалено або перейменовано."
      />
    );
  }

  const { course } = detail.data;
  const canEdit = runtime.can(LMS_RESOURCES.course, "edit");

  const totals = tree.reduce(
    (acc, node) => {
      const counts = countMaterials(node);

      acc.done += counts.done;
      acc.total += counts.total;

      return acc;
    },
    { done: 0, total: 0 },
  );
  const percent =
    totals.total === 0 ? 0 : Math.round((totals.done / totals.total) * 100);

  const indexSections = tree.filter((node) => node.kind === "section");

  const allCollapsed =
    allSectionIds.length > 0 && collapsedIds.size >= allSectionIds.length;

  const toggleCollapse = (id: number) => {
    setCollapsedIds((current) => {
      const next = new Set(current);

      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }

      return next;
    });
  };

  const toggleCollapseAll = () => {
    setCollapsedIds(allCollapsed ? new Set<number>() : new Set(allSectionIds));
  };

  const onToggle = (id: number, completed: boolean) => {
    updateTree((current) => toggleMaterial(current, id, completed));
  };

  const onRename = (id: number, title: string) => {
    updateTree((current) => renameMaterial(current, id, title));
  };

  const updateTree = (update: (current: LessonMaterial[]) => LessonMaterial[]) => {
    const next = update(treeRef.current);
    treeRef.current = next;
    setTree(next);
    void runtime.repository.updateMaterials(numericId, next);
  };

  const onAdd = (
    parentId: string | null,
    index: number,
    kind: MaterialKind,
  ) => {
    const template =
      kind === "section"
        ? { title: "Новий розділ", meta: "", url: null }
        : MATERIAL_TEMPLATES[kind as keyof typeof MATERIAL_TEMPLATES];

    if (!template) {
      return;
    }

    const material: LessonMaterial = {
      id: Date.now(),
      courseId: numericId,
      kind,
      title: template.title,
      meta: template.meta,
      url: template.url,
      completed: false,
      published: true,
      hidden: false,
      locked: false,
      children: [],
    };

    updateTree((current) => insertMaterial(current, parentId, index, material));
  };

  const onMove = (
    id: number,
    targetParentId: string | null,
    targetIndex: number,
  ) => {
    updateTree((current) =>
      moveMaterial(current, id, targetParentId, targetIndex),
    );
  };

  const onAction = (id: number, action: ItemAction) => {
    if (action === "settings") {
      const material = findMaterial(tree, id)?.node;

      if (material?.kind === "label") {
        setEditingLabel(material);
        return;
      }

      if (material?.kind === "assign") {
        navigate(`/lms/courses/${numericId}/assignments/${id}?tab=settings`);
        return;
      }

      if (material?.kind === "quiz") {
        const assessmentId =
          material.url?.match(/\/assessments\/(\d+)/)?.[1] ?? id;
        navigate(
          `/lms/courses/${numericId}/assessments/${assessmentId}/task?tab=settings`,
        );
        return;
      }

      if (material && ["file", "page", "folder", "url"].includes(material.kind)) {
        navigate(`/lms/courses/${numericId}/materials/${id}?tab=settings`);
        return;
      }

      navigate(`/lms/courses/${numericId}/settings`);
      return;
    }

    if (action === "hide" || action === "show") {
      updateTree((current) => toggleMaterialHidden(current, id));
      return;
    }

    if (action === "delete") {
      updateTree((current) => removeMaterial(current, id));
      return;
    }

    if (action === "copy") {
      updateTree((current) => {
        const location = findMaterial(current, id);

        if (!location) {
          return current;
        }

        let nextId = Date.now();
        const clone = (node: LessonMaterial): LessonMaterial => ({
          ...node,
          id: nextId++,
          title: `${node.title} (копія)`,
          children: node.children.map(clone),
        });

        return insertMaterial(
          current,
          location.parentId,
          location.index + 1,
          clone(location.node),
        );
      });
    }
  };

  return (
    <>
    <div className="bg-background min-h-[calc(100vh-8rem)] md:-m-6 md:p-4 lg:p-6 !pt-0">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,310px)]">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleCollapseAll}
            >
              <Eye aria-hidden="true" />
              {allCollapsed ? "Розгорнути все" : "Згорнути все"}
            </Button>

            {canEdit ? <>
            <span className="text-muted-foreground ms-auto text-xs">
              Режим редагування
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={editing}
              aria-label="Режим редагування"
              disabled={!canEdit}
              onClick={() => setEditing((value) => !value)}
              className={cn(
                "relative h-6 w-[42px] shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                editing ? "bg-primary" : "bg-input",
              )}
            >
              <span
                className={cn(
                  "absolute top-[3px] size-[18px] rounded-full bg-white shadow transition-transform",
                  editing ? "left-[21px]" : "left-[3px]",
                )}
              />
            </button>
            </> : null}
          </div>

          <CourseContentTree
            materials={tree}
            editing={editing}
            canEdit={canEdit}
            collapsedIds={collapsedIds}
            onToggleCollapse={toggleCollapse}
            handlers={{ onToggle, onRename, onAdd, onMove, onAction }}
          />
        </div>

        <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <div className="bg-card rounded-2xl border p-5 text-center shadow-[var(--shadow-card)]">
            <h3 className="mb-3 font-semibold">Ваш прогрес</h3>
            <ProgressRing value={percent} />
            <p className="text-muted-foreground mt-2.5 text-xs">
              Виконано {totals.done} з {totals.total} елементів
            </p>
          </div>

          <div className="bg-card hidden overflow-hidden rounded-2xl border shadow-[var(--shadow-card)] lg:block">
            <div className="border-border flex items-center gap-2.5 border-b px-[18px] py-[13px]">
              <h2 className="text-[15px] font-semibold">Зміст курсу</h2>
            </div>
            <div className="max-h-[340px] overflow-auto p-2">
              {indexSections.length === 0 ? (
                <p className="text-muted-foreground px-2 py-3 text-sm">
                  Розділів ще немає
                </p>
              ) : (
                indexSections.map((section) => (
                  <div key={section.id}>
                    <a
                      href={`#section-${section.id}`}
                      onClick={(event) => {
                        event.preventDefault();
                        setCollapsedIds((current) => {
                          const next = new Set(current);
                          next.delete(section.id);

                          return next;
                        });
                        document
                          .getElementById(`section-${section.id}`)
                          ?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                          });
                      }}
                      className="text-muted-foreground hover:bg-muted hover:text-primary block cursor-pointer rounded-lg px-2 py-[5px] text-[13px]"
                    >
                      {section.title}
                    </a>
                    {section.children
                      .filter((child) => child.kind === "section")
                      .map((child) => (
                        <a
                          key={child.id}
                          href={`#section-${child.id}`}
                          onClick={(event) => {
                            event.preventDefault();
                            setCollapsedIds((current) => {
                              const next = new Set(current);
                              next.delete(child.id);

                              return next;
                            });
                            document
                              .getElementById(`section-${child.id}`)
                              ?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                              });
                          }}
                          className="text-muted-foreground hover:bg-muted hover:text-primary block cursor-pointer rounded-lg py-[5px] pr-2 pl-[22px] text-[12.5px]"
                        >
                          {child.title}
                        </a>
                      ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
    <LabelMaterialEditor
      material={editingLabel}
      onOpenChange={(open) => !open && setEditingLabel(null)}
      onSave={async (materialId, contentHtml) => {
        try {
          const updated = await runtime.repository.updateMaterial(numericId, materialId, { contentHtml });
          if (!updated) throw new Error("Напис не знайдено");
          updateTree((current) => updateMaterialContent(current, materialId, contentHtml));
          setEditingLabel(null);
          toast.success("Напис збережено");
        } catch (cause) {
          toast.error(cause instanceof Error ? cause.message : "Не вдалося зберегти напис");
        }
      }}
    />
    </>
  );
}

function updateMaterialContent(nodes: LessonMaterial[], id: number, contentHtml: string): LessonMaterial[] {
  return nodes.map((node) => ({
    ...node,
    ...(node.id === id ? { contentHtml } : {}),
    children: updateMaterialContent(node.children, id, contentHtml),
  }));
}

function LabelMaterialEditor({
  material,
  onOpenChange,
  onSave,
}: {
  material: LessonMaterial | null;
  onOpenChange: (open: boolean) => void;
  onSave: (materialId: number, contentHtml: string) => Promise<void>;
}) {
  const [content, setContent] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [useSheet, setUseSheet] = React.useState(false);

  React.useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const updateLayout = () => setUseSheet(mediaQuery.matches);
    updateLayout();

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updateLayout);
      return () => mediaQuery.removeEventListener("change", updateLayout);
    }

    mediaQuery.addListener(updateLayout);
    return () => mediaQuery.removeListener(updateLayout);
  }, []);

  React.useEffect(() => {
    const initial = material?.contentHtml ?? material?.title ?? "";
    setContent(initial.startsWith("<") ? initial : `<p>${initial.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</p>`);
  }, [material]);

  const save = async () => {
    if (!material) return;
    setSaving(true);
    await onSave(material.id, content);
    setSaving(false);
  };

  if (useSheet) {
    return (
      <Sheet open={Boolean(material)} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="max-h-[90dvh] gap-0 rounded-t-xl p-0"
        >
          <SheetHeader className="shrink-0 border-b px-5 pt-5 pb-4 pr-14 text-left">
            <SheetTitle>Налаштування напису</SheetTitle>
          </SheetHeader>
          <SheetBody className="min-h-0 px-4 py-4">
            <RichTextEditor value={content} onChange={setContent} compact />
          </SheetBody>
          <SheetFooter className="shrink-0 flex-row border-t bg-background px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Скасувати
            </Button>
            <Button
              type="button"
              className="flex-1"
              disabled={saving}
              onClick={() => void save()}
            >
              {saving ? "Збереження…" : "Зберегти"}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Dialog open={Boolean(material)} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Налаштування напису</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <RichTextEditor value={content} onChange={setContent} compact />
          </div>
        </div>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            Скасувати
          </Button>
          <Button type="button" disabled={saving} onClick={() => void save()}>
            {saving ? "Збереження…" : "Зберегти"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
