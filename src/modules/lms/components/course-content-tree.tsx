import {
  Check,
  ChevronDown,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  MoreHorizontal,
  FileText,
  Folder,
  GripVertical,
  Info,
  Link2,
  ListChecks,
  NotebookPen,
  Plus,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import * as React from "react";
import { Link, useNavigate } from "react-router";

import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import { Input } from "@/components/ui/common/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/common/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/common/popover";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/common/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/common/tooltip";
import { cn } from "@/lib/utils";

import type { LessonMaterial, MaterialKind } from "../model/types";

import { countMaterials, findMaterial, MATERIAL_KINDS } from "../model/material-tree";
import { sanitizeRichTextHtml } from "../model/rich-text";

/** Палітра іконок матеріалів — відповідає набору `TYC` референсу. */
export const MATERIAL_KIND_META: Record<
  MaterialKind,
  { icon: typeof FileText; color: string; label: string }
> = {
  section: { icon: Folder, color: "#f59e0b", label: "Тема" },
  file: { icon: FileText, color: "#3b82f6", label: "Файл" },
  page: { icon: NotebookPen, color: "#14b8a6", label: "Сторінка" },
  assign: { icon: ListChecks, color: "#f97316", label: "Завдання" },
  quiz: { icon: ListChecks, color: "#8b5cf6", label: "Тест" },
  url: { icon: Link2, color: "#06b6d4", label: "Посилання" },
  folder: { icon: Folder, color: "#f59e0b", label: "Папка" },
  label: { icon: NotebookPen, color: "#64748b", label: "Напис" },
};

const MATERIAL_KIND_DESCRIPTIONS: Record<MaterialKind, string> = {
  section: "Створює окремий розділ курсу, у якому можна згрупувати матеріали.",
  file: "Додає лекцію або файл, який здобувачі освіти зможуть переглянути чи завантажити.",
  page: "Створює сторінку з форматованим текстом, таблицями та зображеннями.",
  assign: "Створює завдання, яке здобувачі освіти мають виконати й подати на перевірку.",
  quiz: "Створює тест із питаннями та автоматичним збереженням результатів.",
  url: "Додає посилання на зовнішній ресурс або сторінку.",
  folder: "Створює папку для групування матеріалів курсу.",
  label: "Додає короткий форматований текст між елементами структури курсу.",
};

/**
 * Тип вузла для правил перетягування (референс: `okFor`).
 * `topic` — тема верхнього рівня, `sub` — підкатегорія, `mat` — матеріал.
 */
export type DragKind = "topic" | "sub" | "mat";
export type ItemAction =
  | "settings"
  | "rename"
  | "hide"
  | "show"
  | "copy"
  | "delete";

export type CourseTreeHandlers = {
  onToggle: (id: number, completed: boolean) => void;
  onRename?: (id: number, title: string) => void;
  onAction?: (id: number, action: ItemAction) => void;
  onAdd?: (parentId: string | null, index: number, kind: MaterialKind) => void;
  onMove?: (
    id: number,
    targetParentId: string | null,
    targetIndex: number,
  ) => void;
};

type TreeIndentation = { base: number; step: number };

function getTreeIndentation(width: number): TreeIndentation {
  if (width < 640) return { base: 4, step: 4 };
  if (width < 768) return { base: 10, step: 10 };
  return { base: 16, step: 20 };
}

function useLongPressMenu(enabled: boolean, onLongPress: (id: number) => void) {
  const timer = React.useRef<number | null>(null);
  const startPoint = React.useRef<{ x: number; y: number } | null>(null);
  const triggered = React.useRef(false);
  const treeRef = React.useRef<HTMLDivElement>(null);

  const clearTimer = React.useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  const startLongPress = (id: number, x: number, y: number) => {
    clearTimer();
    triggered.current = false;
    startPoint.current = { x, y };
    timer.current = window.setTimeout(() => {
      timer.current = null;
      triggered.current = true;
      onLongPress(id);
    }, 500);
  };

  const cancelForMovement = (x: number, y: number) => {
    const point = startPoint.current;
    if (!point) return;

    if (Math.hypot(x - point.x, y - point.y) > 18) {
      clearTimer();
      startPoint.current = null;
    }
  };

  const finishLongPress = () => {
    clearTimer();
    startPoint.current = null;
  };

  const getMenuTarget = (target: EventTarget | null) => {
    if (!(target instanceof Element)) return null;
    if (target.closest("button, input, [role='checkbox'], [data-drag-kind], [draggable='true']")) {
      return null;
    }
    const row = target.closest<HTMLElement>("[data-course-tree-menu-id]");
    const id = Number(row?.dataset.courseTreeMenuId);
    return Number.isFinite(id) ? id : null;
  };

  const handleStart = (target: EventTarget | null, x: number, y: number) => {
    if (!enabled) return;
    const id = getMenuTarget(target);
    if (id !== null) startLongPress(id, x, y);
  };

  React.useEffect(() => {
    const tree = treeRef.current;
    if (!enabled || !tree) return;

    // Cancel the compatibility click at its source, even if the sheet now covers the row.
    const endTouch = (event: TouchEvent) => {
      if (triggered.current && event.cancelable) event.preventDefault();
      clearTimer();
      startPoint.current = null;
    };

    tree.addEventListener("touchend", endTouch, { capture: true, passive: false });
    return () => {
      tree.removeEventListener("touchend", endTouch, true);
      clearTimer();
      triggered.current = false;
      startPoint.current = null;
    };
  }, [enabled, clearTimer]);

  return {
    ref: treeRef,
    onPointerDown: (event: React.PointerEvent<HTMLElement>) => {
      triggered.current = false;
      // Touch Events are more reliable for long presses in iOS Chrome.
      if (!enabled || event.pointerType === "mouse" || event.pointerType === "touch") return;
      handleStart(event.target, event.clientX, event.clientY);
    },
    onPointerMove: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      cancelForMovement(event.clientX, event.clientY);
    },
    onPointerUp: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch") finishLongPress();
    },
    onPointerLeave: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType === "touch") return;
      clearTimer();
      startPoint.current = null;
    },
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) => {
      if (event.pointerType !== "touch") finishLongPress();
    },
    onTouchStartCapture: (event: React.TouchEvent<HTMLElement>) => {
      if (!enabled || !event.currentTarget.contains(event.target as Node)) return;
      finishLongPress();
      triggered.current = false;
      if (event.touches.length !== 1) return;
      const touch = event.touches[0];
      if (touch) handleStart(event.target, touch.clientX, touch.clientY);
    },
    onTouchMoveCapture: (event: React.TouchEvent<HTMLElement>) => {
      const touch = event.touches[0];
      if (touch) cancelForMovement(touch.clientX, touch.clientY);
    },
    onTouchCancelCapture: finishLongPress,
    onClickCapture: (event: React.MouseEvent<HTMLElement>) => {
      if (!triggered.current || event.detail === 0) return;
      if (!event.currentTarget.contains(event.target as Node)) return;
      event.preventDefault();
      event.stopPropagation();
      triggered.current = false;
    },
    onContextMenu: (event: React.MouseEvent<HTMLElement>) => {
      if (enabled && getMenuTarget(event.target) !== null) event.preventDefault();
    },
  };
}

function useTreeIndentation() {
  const [indentation, setIndentation] = React.useState<TreeIndentation>(() =>
    typeof window === "undefined"
      ? { base: 16, step: 20 }
      : getTreeIndentation(window.innerWidth),
  );

  React.useEffect(() => {
    const updateIndentation = () => {
      const next = getTreeIndentation(window.innerWidth);
      setIndentation((current) =>
        current.base === next.base && current.step === next.step
          ? current
          : next,
      );
    };

    window.addEventListener("resize", updateIndentation);
    return () => window.removeEventListener("resize", updateIndentation);
  }, []);

  return indentation;
}

/** Спільний стан перетягування для дерева структури. */
type TreeDragState = {
  draggingId: number | null;
  dragKind: DragKind | null;
  indentation: TreeIndentation;
  startDrag: (
    id: number,
    kind: DragKind,
  ) => (event: React.DragEvent<HTMLElement>) => void;
  endDrag: () => void;
  onDrop?: (id: number, parentId: string | null, index: number) => void;
};

const TreeDragContext = React.createContext<TreeDragState>({
  draggingId: null,
  dragKind: null,
  indentation: { base: 16, step: 20 },
  startDrag: () => () => undefined,
  endDrag: () => undefined,
});

function useTreeDrag() {
  return React.useContext(TreeDragContext);
}

/**
 * Правила допустимих зон вставки (референс: `okFor`).
 * Тему можна переносити лише на верхній рівень, підкатегорію — лише всередину
 * теми, матеріал — у тему або підкатегорію.
 */
function canDropInto(
  dragKind: DragKind | null,
  parentId: string | null,
  parentDepth: number,
): boolean {
  if (!dragKind) {
    return false;
  }

  if (dragKind === "topic") {
    return parentId === null;
  }

  if (dragKind === "sub") {
    // Підкатегорію можна переносити лише всередину теми верхнього рівня.
    return parentId !== null && parentDepth === 0;
  }

  // Матеріал можна переносити в тему або підкатегорію.
  return parentId !== null;
}

function useTouchReorder(
  treeRef: React.RefObject<HTMLDivElement | null>,
  enabled: boolean,
  onMove: CourseTreeHandlers["onMove"],
  onExpand: (id: number) => void,
) {
  const move = React.useEffectEvent((id: number, parent: string | null, index: number) =>
    onMove?.(id, parent, index),
  );
  const expand = React.useEffectEvent(onExpand);

  React.useEffect(() => {
    const tree = treeRef.current;
    if (!tree || !enabled) return;

    let cancel: (() => void) | undefined;
    const start = (event: TouchEvent) => {
      cancel?.();
      if (event.touches.length !== 1 || !(event.target instanceof Element)) return;
      const grip = event.target.closest<HTMLElement>("[data-drag-kind]");
      const row = grip?.closest<HTMLElement>("[data-course-tree-menu-id]");
      if (!grip || !row) return;

      // Only the grip owns this touch. Keep native mouse dragging and row scrolling.
      event.preventDefault();
      grip.draggable = false;
      const kind = grip.dataset.dragKind as DragKind;
      const id = Number(row.dataset.courseTreeMenuId);
      const first = event.touches[0];
      let x = first.clientX;
      let y = first.clientY;
      let frame = 0;
      let active = false;
      let target: HTMLElement | null = null;
      let hovering: HTMLElement | null = null;
      let expandTimer = 0;
      const preview = document.createElement("div");
      preview.className = "pointer-events-none fixed left-0 top-0 z-50 max-w-[75vw] truncate rounded-lg border bg-card px-3 py-2 text-sm font-medium shadow-lg";
      preview.textContent = grip.dataset.dragTitle ?? "";

      const locate = () => {
        const hit = document.elementFromPoint(x, y);
        const header = hit?.closest<HTMLElement>("[data-expand-section]") ?? null;
        if (header !== hovering) {
          window.clearTimeout(expandTimer);
          hovering = header;
          if (header && kind !== "topic" && (kind === "mat" || header.dataset.depth === "0")) {
            const sectionId = Number(header.dataset.expandSection);
            expandTimer = window.setTimeout(() => {
              if (header.hasAttribute("data-expand-section")) expand(sectionId);
            }, 500);
          }
        }

        let next: HTMLElement | null = null;
        let distance = 32;
        if (hit && tree.contains(hit)) {
          for (const slot of tree.querySelectorAll<HTMLElement>("[data-drop-index]")) {
            if (slot.closest("[data-collapsed]")) continue;
            const parent = slot.dataset.dropParent || null;
            if (!canDropInto(kind, parent, Number(slot.dataset.dropDepth))) continue;
            const rect = slot.getBoundingClientRect();
            const delta = Math.abs(y - (rect.top + rect.height / 2));
            if (delta < distance) {
              distance = delta;
              next = slot;
            }
          }
        }
        if (target !== next) {
          target?.removeAttribute("data-touch-over");
          next?.setAttribute("data-touch-over", "");
          target = next;
        }
      };

      const draw = () => {
        const left = Math.max(4, Math.min(x + 12, window.innerWidth - preview.offsetWidth - 4));
        preview.style.transform = `translate3d(${left}px, ${Math.max(0, y - 58)}px, 0)`;
        const speed = y < 60 ? -10 : y > window.innerHeight - 60 ? 10 : 0;
        if (speed) window.scrollBy(0, speed);
        locate();
        frame = window.requestAnimationFrame(draw);
      };

      const update = (e: TouchEvent) => {
        if (e.touches.length !== 1) return stop();
        x = e.touches[0].clientX;
        y = e.touches[0].clientY;
        if (active || Math.hypot(x - first.clientX, y - first.clientY) < 6) return;
        active = true;
        row.setAttribute("data-touch-moving", "");
        document.body.append(preview);
        draw();
      };

      const finish = (e: TouchEvent) => {
        const touch = e.changedTouches[0];
        if (active && touch?.identifier === first.identifier) {
          x = touch.clientX;
          y = touch.clientY;
          locate();
          if (e.cancelable) e.preventDefault();
        }
        const slot = target;
        stop();
        if (slot && touch?.identifier === first.identifier) {
          move(id, slot.dataset.dropParent || null, Number(slot.dataset.dropIndex));
        }
      };

      const stop = () => {
        cancel = undefined;
        window.cancelAnimationFrame(frame);
        window.clearTimeout(expandTimer);
        grip.draggable = true;
        preview.remove();
        row.removeAttribute("data-touch-moving");
        target?.removeAttribute("data-touch-over");
        window.removeEventListener("touchmove", update);
        window.removeEventListener("touchend", finish);
        window.removeEventListener("touchcancel", stop);
        window.removeEventListener("blur", stop);
      };
      cancel = stop;
      window.addEventListener("touchmove", update, { passive: true });
      window.addEventListener("touchend", finish, { passive: false });
      window.addEventListener("touchcancel", stop);
      window.addEventListener("blur", stop);
    };

    tree.addEventListener("touchstart", start, { passive: false });
    return () => {
      cancel?.();
      tree.removeEventListener("touchstart", start);
    };
  }, [enabled, treeRef]);
}

function GripHandle({
  kind,
  title,
  draggable,
  onDragStart,
  onDragEnd,
}: {
  kind: DragKind;
  title: string;
  draggable?: boolean;
  onDragStart?: (event: React.DragEvent<HTMLElement>) => void;
  onDragEnd?: () => void;
}) {
  return (
    <span
      data-drag-kind={kind}
      data-drag-title={title}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-5 touch-none select-none [-webkit-touch-callout:none] [@media(pointer:coarse)]:size-10 shrink-0 cursor-grab place-items-center rounded-md active:cursor-grabbing"
      title="Перетягнути"
      aria-hidden="true"
    >
      <GripVertical className="size-4" />
    </span>
  );
}
/** Матеріал — рядок `.it` референсу. */
function MaterialRow({
  material,
  depth,
  editing,
  canEdit,
  handlers,
}: {
  material: LessonMaterial;
  depth: number;
  editing: boolean;
  canEdit: boolean;
  handlers: CourseTreeHandlers;
}) {
  const meta = MATERIAL_KIND_META[material.kind];
  const Icon = meta.icon;
  const navigate = useNavigate();
  const drag = useTreeDrag();
  const [renaming, setRenaming] = React.useState(false);
  const mobile = drag.indentation.base !== 16;
  const materialHref = getMaterialHref(material);

  const openMaterial = () => {
    if (material.kind === "file" && material.openFileDirectly !== false) {
      const file = material.files?.[0]

      if (file?.url) {
        if (material.downloadFileOnOpen) {
          const downloadLink = document.createElement("a")
          downloadLink.href = file.url
          downloadLink.download = file.name
          downloadLink.rel = "noopener noreferrer"
          document.body.append(downloadLink)
          downloadLink.click()
          downloadLink.remove()
        } else {
          window.open(file.url, "_blank", "noopener,noreferrer")
        }
        return
      }
    }

    if (material.kind === "url" && material.url && /^https?:\/\//i.test(material.url)) {
      if (material.openInNewTab === false) window.location.assign(material.url);
      else window.open(material.url, "_blank", "noopener,noreferrer");
      return;
    }
    navigate(materialHref);
  };

  if (material.kind === "label") {
    const labelHtml = sanitizeRichTextHtml(material.contentHtml);

    return (
      <div
        data-course-tree-menu-id={material.id}
        className={cn(
          "text-muted-foreground bg-muted flex items-center gap-2 border-t px-4 py-2.5 text-sm italic",
          mobile && canEdit && "select-none [-webkit-touch-callout:none] [&_a]:[-webkit-touch-callout:none] [&_a]:[-webkit-user-drag:none]",
          material.hidden && "opacity-60",
          drag.draggingId === material.id && "opacity-40",
        )}
        style={{
          paddingLeft: drag.indentation.base + depth * drag.indentation.step,
        }}
      >
        {editing ? (
          <GripHandle
            kind="mat"
            title={material.title}
            draggable
            onDragStart={drag.startDrag(material.id, "mat")}
            onDragEnd={drag.endDrag}
          />
        ) : null}
        {labelHtml && !renaming ? (
          <div className="rich-text-content min-w-0 flex-1" dangerouslySetInnerHTML={{ __html: labelHtml }} />
        ) : (
          <EditableName
            material={material}
            renaming={renaming}
            className="min-w-0 flex-1"
            onRename={handlers.onRename}
            onCancel={() => setRenaming(false)}
          />
        )}
        {material.hidden ? <Badge variant="secondary">Приховано</Badge> : null}
        {canEdit && !mobile ? (
          <ItemActionMenu
            material={material}
            onRename={() => setRenaming(true)}
            onAction={handlers.onAction}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div
      data-course-tree-menu-id={material.id}
      className={cn(
        "border-border hover:bg-muted/50 flex items-center gap-2 2xs:gap-3 border-t pr-2 sm:px-4 py-2.5 transition-colors",
        mobile && canEdit && "select-none [-webkit-touch-callout:none] [&_a]:[-webkit-touch-callout:none] [&_a]:[-webkit-user-drag:none]",
        !editing && "cursor-pointer",
        material.hidden && "opacity-60",
        drag.draggingId === material.id && "opacity-40",
      )}
      onClick={(event) => {
        // React portal events bubble through the row even when the sheet is outside its DOM.
        if (!event.currentTarget.contains(event.target as Node)) return;
        if (editing || renaming || material.kind === "label") return;
        if (event.target instanceof Element && event.target.closest("button, a, input, [role='checkbox']")) return;
        openMaterial();
      }}
      style={{
        paddingLeft: drag.indentation.base + depth * drag.indentation.step,
      }}
    >
      {editing ? (
        <GripHandle
          kind="mat"
          title={material.title}
          draggable
          onDragStart={drag.startDrag(material.id, "mat")}
          onDragEnd={drag.endDrag}
        />
      ) : null}

      <span
        className="grid size-7 2xs:size-9 shrink-0 place-items-center rounded-[6px] 2xs:rounded-[10px]"
        style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
      >
        <Icon className="size-3.5 2xs:size-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1 flex gap-1 flex-col sm:flex-row sm:items-center">
        <span className="min-w-0 flex-1">
          <EditableName
            material={material}
            renaming={renaming}
            className={cn("font-medium", mobile && canEdit && "pointer-events-none")}
            linkEnabled={!editing}
            onOpen={material.kind === "file" ? openMaterial : undefined}
            onRename={handlers.onRename}
            onCancel={() => setRenaming(false)}
          />
          {material.meta ? (
            <span className="text-muted-foreground block truncate text-xs mt-0.5 sm:mt-0">
              {material.meta}
            </span>
          ) : null}
        </span>

        {material.hidden ? <Badge variant="secondary">Приховано</Badge> : null}
        {canEdit && ["file", "page", "assign", "url", "folder"].includes(material.kind) && material.showOnCoursePage === false ? (
          <Badge variant="secondary">Приховано від здобувачів</Badge>
        ) : null}
      </div>

      {canEdit && !mobile ? (
        <ItemActionMenu
          material={material}
          onRename={() => setRenaming(true)}
          onAction={handlers.onAction}
        />
      ) : null}

      <Checkbox
        checked={material.completed}
        onCheckedChange={(checked) =>
          handlers.onToggle(material.id, checked === true)
        }
        aria-label={"Позначити " + material.title + " як виконаний"}
        className="size-6 rounded-full border-2 data-[state=checked]:border-success data-[state=checked]:bg-success data-[state=checked]:text-white dark:data-[state=checked]:border-success dark:data-[state=checked]:bg-success"
      />
    </div>
  );
}

function EditableName({
  material,
  renaming,
  onRename,
  onCancel,
  className,
  linkEnabled = true,
  onOpen,
}: {
  material: LessonMaterial;
  renaming: boolean;
  onRename?: (id: number, title: string) => void;
  onCancel: () => void;
  className?: string;
  linkEnabled?: boolean;
  onOpen?: () => void;
}) {
  const [value, setValue] = React.useState(material.title);

  React.useEffect(() => {
    if (renaming) {
      setValue(material.title);
    }
  }, [material.title, renaming]);

  const save = () => {
    onRename?.(material.id, value.trim() || material.title);
    onCancel();
  };

  const cancelRename = () => {
    onCancel();
  };

  if (!renaming) {
    if (material.kind !== "label" && linkEnabled) {
      const href = getMaterialHref(material)

      if (material.kind === "file" && onOpen) {
        const file = material.files?.[0]
        const directFileUrl =
          material.openFileDirectly !== false ? file?.url : undefined

        return (
          <a
            href={directFileUrl ?? href}
            target={directFileUrl && !material.downloadFileOnOpen ? "_blank" : undefined}
            rel={directFileUrl && !material.downloadFileOnOpen ? "noopener noreferrer" : undefined}
            download={directFileUrl && material.downloadFileOnOpen ? file?.name : undefined}
            className={cn("block text-sm leading-tight hover:text-primary sm:text-base", className)}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              onOpen()
            }}
          >
            {material.title}
          </a>
        )
      }

      if (material.kind === "url" && material.url && /^https?:\/\//i.test(material.url)) {
        return (
          <a
            href={material.url}
            target={material.openInNewTab === false ? "_self" : "_blank"}
            rel={material.openInNewTab === false ? undefined : "noopener noreferrer"}
            className={cn("block text-sm leading-tight hover:text-primary sm:text-base", className)}
            onClick={(event) => event.stopPropagation()}
          >
            {material.title}
          </a>
        );
      }

      return (
        <Link
          to={href}
          className={cn("block text-sm leading-tight hover:text-primary sm:text-base", className)}
          onClick={(event) => event.stopPropagation()}
        >
          {material.title}
        </Link>
      );
    }

    return (
      <span
        className={cn("block text-sm sm:text-base leading-tight", className)}
      >
        {material.title}
      </span>
    );
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-1", className)}>
      <input
        autoFocus
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            save();
          }

          if (event.key === "Escape") {
            event.preventDefault();
            onCancel();
          }
        }}
        aria-label="Нова назва"
        className="border-primary focus-visible:ring-primary-soft h-6 min-w-0 flex-1 rounded-lg border px-2 text-base leading-5 outline-none focus-visible:ring-4"
      />
      <button
        type="button"
        onClick={save}
        aria-label="Зберегти назву"
        className="text-success hover:bg-success-background grid size-6 shrink-0 place-items-center rounded-md"
      >
        <Check className="size-4" aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onCancel}
        aria-label="Скасувати перейменування"
        className="text-muted-foreground hover:bg-muted grid size-6 shrink-0 place-items-center rounded-md"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

function getMaterialHref(material: LessonMaterial) {
  if (material.kind === "assign") {
    return material.url?.startsWith("/lms/")
      ? material.url
      : `/lms/courses/${material.courseId}/assignments/${material.id}`
  }
  if (material.kind === "quiz") {
    if (material.url?.startsWith("/lms/")) {
      return /\/assessments\/[^/]+$/.test(material.url) ? `${material.url}/task` : material.url
    }
    return `/lms/courses/${material.courseId}/assessments/${material.id}/task`
  }
  const base = `/lms/courses/${material.courseId}/materials/${material.id}`
  return material.kind === "url" && !/^https?:\/\//i.test(material.url ?? "")
    ? `${base}?tab=settings`
    : base
}

function getItemActions(material: LessonMaterial) {
  const items: { action: ItemAction; label: string; icon: typeof Settings2 }[] =
    [
      { action: "settings", label: "Налаштування", icon: Settings2 },
      ...(material.kind === "label" ? [] : [{ action: "rename" as const, label: "Змінити назву", icon: Edit3 }]),
      {
        action: material.hidden ? "show" : "hide",
        label: material.hidden ? "Показати" : "Приховати",
        icon: material.hidden ? Eye : EyeOff,
      },
      { action: "copy", label: "Копіювати", icon: Copy },
      { action: "delete", label: "Видалити", icon: Trash2 },
    ];

  return items;
}

function ItemActionMenu({
  material,
  onRename,
  onAction,
}: {
  material: LessonMaterial;
  onRename: () => void;
  onAction: CourseTreeHandlers["onAction"];
}) {
  const items = getItemActions(material);
  const selectAction = (action: ItemAction) => {
    if (action === "rename") onRename();
    else onAction?.(material.id, action);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Дії для ${material.title}`}
          className="text-muted-foreground hover:border-primary hover:text-primary grid size-[30px] shrink-0 place-items-center rounded-lg border border-border"
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {items.map(({ action, label, icon: Icon }) => (
          <DropdownMenuItem
            key={action}
            variant={action === "delete" ? "destructive" : "default"}
            onSelect={() => selectAction(action)}
          >
            <Icon
              className={action === "delete" ? "text-destructive" : undefined}
              aria-hidden="true"
            />
            {label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileItemSheet({
  material,
  handlers,
  onClose,
}: {
  material: LessonMaterial;
  handlers: CourseTreeHandlers;
  onClose: () => void;
}) {
  const [renaming, setRenaming] = React.useState(false);
  const [value, setValue] = React.useState(material.title);
  const items = getItemActions(material);

  const save = () => {
    handlers.onRename?.(material.id, value.trim() || material.title);
    onClose();
  };

  const selectAction = (action: ItemAction) => {
    if (action === "rename") {
      setRenaming(true);
      return;
    }
    onClose();
    handlers.onAction?.(material.id, action);
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
        {renaming ? (
          <>
            <SheetHeader className="border-b pr-14">
              <SheetTitle>Змінити назву</SheetTitle>
            </SheetHeader>
            <SheetBody className="space-y-2 p-4">
              <label htmlFor={`rename-material-${material.id}`} className="text-sm font-medium">
                Назва діяльності або категорії
              </label>
              <Input
                id={`rename-material-${material.id}`}
                autoFocus
                value={value}
                onChange={(event) => setValue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    save();
                  }
                }}
                aria-label="Нова назва"
                className="h-11"
              />
            </SheetBody>
            <SheetFooter className="flex-row border-t px-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
                Скасувати
              </Button>
              <Button type="button" className="flex-1" onClick={save}>
                Зберегти
              </Button>
            </SheetFooter>
          </>
        ) : (
          <>
            <SheetHeader className="border-b pr-14">
              <SheetTitle>Дії з елементом</SheetTitle>
            </SheetHeader>
            <SheetBody className="divide-y divide-border p-2">
              {items.map(({ action, label, icon: Icon }) => (
                <button
                  key={action}
                  type="button"
                  className={cn(
                    "flex min-h-12 w-full items-center gap-3 px-3 text-left text-sm font-medium transition-colors hover:bg-muted active:bg-muted",
                    action === "delete" && "text-destructive",
                  )}
                  onClick={() => selectAction(action)}
                >
                  <Icon
                    className={cn("size-5", action === "delete" && "text-destructive")}
                    aria-hidden="true"
                  />
                  {label}
                </button>
              ))}
            </SheetBody>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
/**
 * Тема або підкатегорія — блок `.cs` референсу.
 * Верхній рівень (`.cs.d0`) — картка; підкатегорія (`.cs.d1`) — рядок
 * з рамкою зліва, як у референсі.
 */
function SectionBlock({
  section,
  depth,
  editing,
  canEdit,
  collapsed,
  collapsedIds,
  onToggleCollapse,
  handlers,
}: {
  section: LessonMaterial;
  depth: number;
  editing: boolean;
  canEdit: boolean;
  collapsed: boolean;
  collapsedIds: Set<number>;
  onToggleCollapse: (id: number) => void;
  handlers: CourseTreeHandlers;
}) {
  const counts = countMaterials(section);
  const drag = useTreeDrag();
  const parentId = `section:${section.id}`;
  const isTop = depth === 0;
  const [renaming, setRenaming] = React.useState(false);
  const mobile = drag.indentation.base !== 16;
  const expandTimer = React.useRef<number | null>(null);
  const dragCollapsesTopics =
    isTop && drag.dragKind === "topic" && drag.draggingId !== null;

  React.useEffect(() => {
    return () => {
      if (expandTimer.current !== null) {
        window.clearTimeout(expandTimer.current);
      }
    };
  }, []);

  const clearExpandTimer = () => {
    if (expandTimer.current !== null) {
      window.clearTimeout(expandTimer.current);
      expandTimer.current = null;
    }
  };

  const handleDragOverHeader = () => {
    const canExpand =
      editing &&
      collapsed &&
      drag.draggingId !== null &&
      drag.dragKind !== "topic" &&
      (drag.dragKind === "mat" || isTop);

    if (!canExpand || expandTimer.current !== null) {
      return;
    }

    expandTimer.current = window.setTimeout(() => {
      expandTimer.current = null;
      onToggleCollapse(section.id);
    }, 500);
  };

  const header = (
    <div
      data-expand-section={collapsed ? section.id : undefined}
      data-depth={depth}
      data-course-tree-menu-id={section.id}
      className={cn(
        "flex items-center gap-1 2xs:gap-2",
        mobile && canEdit && "select-none [-webkit-touch-callout:none] [&_a]:[-webkit-touch-callout:none] [&_a]:[-webkit-user-drag:none]",
        isTop
          ? "px-2 2xs:px-4 py-[13px] text-base font-bold"
          : "bg-muted border-border border-t px-3 py-2 text-sm font-semibold",
      )}
      onDragOver={handleDragOverHeader}
      onDragLeave={clearExpandTimer}
    >
      {editing ? (
        <GripHandle
          kind={isTop ? "topic" : "sub"}
          title={section.title}
          draggable
          onDragStart={drag.startDrag(section.id, isTop ? "topic" : "sub")}
          onDragEnd={drag.endDrag}
        />
      ) : null}

      <button
        type="button"
        onClick={() => onToggleCollapse(section.id)}
        aria-expanded={!collapsed}
        aria-label={collapsed ? "Розгорнути" : "Згорнути"}
        className="text-muted-foreground hover:text-foreground hover:bg-muted grid size-6 shrink-0 place-items-center rounded-lg transition-colors"
      >
        <ChevronDown
          className={cn(
            "size-4 transition-transform",
            collapsed && "-rotate-90",
          )}
          aria-hidden="true"
        />
      </button>

      <EditableName
        material={section}
        linkEnabled={false}
        renaming={renaming}
        className="min-w-0 flex-1 font-semibold"
        onRename={handlers.onRename}
        onCancel={() => setRenaming(false)}
      />

      {section.hidden ? <Badge variant="secondary">Приховано</Badge> : null}

      <Badge
        variant={
          counts.total > 0 && counts.done === counts.total
            ? "success"
            : "secondary"
        }
        className="rounded-full border-0 px-2.5 py-0.5 text-[11.5px]"
      >
        {counts.done}/{counts.total}
      </Badge>

      {canEdit && !mobile ? (
        <ItemActionMenu
          material={section}
          onRename={() => setRenaming(true)}
          onAction={handlers.onAction}
        />
      ) : null}
    </div>
  );

  const body = (
    <div
      data-collapsed={collapsed ? "" : undefined}
      className={cn(
        "grid transition-[grid-template-rows] duration-200",
        collapsed || dragCollapsesTopics
          ? "grid-rows-[0fr]"
          : "grid-rows-[1fr]",
      )}
    >
      <div
        className={cn(
          "min-h-0",
          collapsed || dragCollapsesTopics
            ? "overflow-hidden"
            : "overflow-visible",
        )}
      >
        <div className={cn(isTop ? "" : "border-border ml-5 border-l-2")}>
          {section.children.length > 0 ? (
            <AddSlot
              parentId={parentId}
              index={0}
              parentDepth={depth}
              isStart
              editing={editing}
              onAdd={handlers.onAdd}
            />
          ) : null}

          {section.children.map((child, index) => (
            <React.Fragment key={child.id}>
              <TreeNode
                node={child}
                depth={depth + 1}
                editing={editing}
                canEdit={canEdit}
                collapsed={collapsedIds.has(child.id)}
                collapsedIds={collapsedIds}
                onToggleCollapse={onToggleCollapse}
                handlers={handlers}
              />
              {index < section.children.length - 1 ? (
                <AddSlot
                  parentId={parentId}
                  index={index + 1}
                  parentDepth={depth}
                  editing={editing}
                  onAdd={handlers.onAdd}
                />
              ) : null}
            </React.Fragment>
          ))}

          {section.children.length === 0 ? (
            <p className="text-muted-foreground border-border border-t px-4 py-3 text-sm">
              У розділі ще немає матеріалів.
            </p>
          ) : null}

          <AddSlot
            parentId={parentId}
            parentDepth={depth}
            index={section.children.length}
            isEnd
            empty={section.children.length === 0}
            editing={editing}
            onAdd={handlers.onAdd}
          />
        </div>
      </div>
    </div>
  );

  if (!isTop) {
    return (
      <div
        id={"section-" + section.id}
        className={cn(
          section.hidden && "opacity-60",
          drag.draggingId === section.id && "opacity-40",
        )}
      >
        {header}
        {body}
      </div>
    );
  }

  return (
    <div
      id={"section-" + section.id}
      className={cn(
        "bg-card border-border rounded-2xl border shadow-[var(--shadow-card)]",
        editing ? "overflow-visible" : "overflow-hidden",
        section.hidden && "opacity-60",
        drag.draggingId === section.id && "opacity-40",
      )}
    >
      {header}
      {body}
    </div>
  );
}
function AddSlot({
  parentId,
  index,
  editing,
  parentDepth,
  isStart = false,
  isEnd = false,
  empty = false,
  onAdd,
}: {
  parentId: string | null;
  index: number;
  editing: boolean;
  /** Глибина контейнера: `-1` — корінь, `0` — тема верхнього рівня. */
  parentDepth: number;
  isStart?: boolean;
  isEnd?: boolean;
  empty?: boolean;
  onAdd?: (parentId: string | null, index: number, kind: MaterialKind) => void;
}) {
  const [over, setOver] = React.useState(false);
  const drag = useTreeDrag();
  const mobile = drag.indentation.base !== 16;
  const allowed = canDropInto(drag.dragKind, parentId, parentDepth);
  const dragging = drag.draggingId !== null;
  const showInsertion = !dragging || allowed;
  const addZonePosition = empty
    ? "top-1/2 -translate-y-1/2"
    : isStart
      ? "top-0 translate-y-0"
      : isEnd
        ? "top-0 -translate-y-full"
        : "top-1/2 -translate-y-1/2";
  const linePosition = isStart
    ? "top-0 translate-y-[11px]"
    : isEnd
      ? "top-0 -translate-y-[11px]"
      : "top-1/2 -translate-y-1/2";
  if (!editing) {
    return null;
  }

  return (
    <div
      data-drop-index={index}
      data-drop-parent={parentId ?? ""}
      data-drop-depth={parentDepth}
      onDragOver={(event) => {
        if (!allowed) {
          return;
        }

        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOver(false);
        }
      }}
      onDrop={(event) => {
        if (!allowed || drag.draggingId === null) {
          return;
        }

        event.preventDefault();
        setOver(false);
        drag.onDrop?.(drag.draggingId, parentId, index);
        drag.endDrag();
      }}
      className={cn(
        "group/ins relative z-[6] flex items-center justify-center",
        empty ? "h-12" : mobile && !dragging ? "h-11" : "h-0",
        dragging && allowed && "pointer-events-auto",
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute inset-x-2 h-0.5 rounded-full transition-opacity",
          mobile && !dragging ? "top-1/2 -translate-y-1/2" : linePosition,
          empty && "hidden",
          mobile && !dragging
            ? "bg-border opacity-100"
            : showInsertion && "bg-primary opacity-0 group-hover/ins:opacity-100",
          showInsertion && over && "opacity-100",
          mobile && !dragging && over && "bg-primary",
          dragging && allowed && "opacity-50",
          dragging && allowed && over && "h-1 opacity-100",
        )}
      />
      <span
        className={cn(
          "absolute inset-x-0 z-[1] flex h-6 items-center justify-center transition-opacity",
          mobile && !dragging ? "inset-0 h-full translate-y-0" : addZonePosition,
          !empty &&
            showInsertion &&
            (over ? "opacity-100" : "opacity-0 group-hover/ins:opacity-100"),
          dragging && "h-4 opacity-0",
          dragging && over && "opacity-100",
          !showInsertion && "pointer-events-none opacity-0",
          mobile && !dragging && "pointer-events-auto opacity-100",
          empty && "opacity-100",
        )}
      >
        <AddButton
          parentId={parentId}
          index={index}
          parentDepth={parentDepth}
          empty={empty}
          editing={editing}
          mobile={mobile}
          onAdd={onAdd}
        />
      </span>
    </div>
  );
}

/** Кнопка «+» — блок `.ib2` референсу. */
function AddButton({
  parentId,
  index,
  parentDepth,
  empty = false,
  editing,
  mobile,
  onAdd,
}: {
  parentId: string | null;
  index: number;
  parentDepth: number;
  empty?: boolean;
  editing: boolean;
  mobile: boolean;
  onAdd?: (parentId: string | null, index: number, kind: MaterialKind) => void;
}) {
  const [open, setOpen] = React.useState(false);
  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);
  const [mobileInfoEntry, setMobileInfoEntry] = React.useState<{
    kind: MaterialKind;
    label: string;
  } | null>(null);

  if (!editing || !onAdd) {
    return null;
  }

  const sectionEntries =
    parentDepth < 1 ? [{ kind: "section" as const, label: "Розділ" }] : [];

  const renderEntry = (entry: { kind: MaterialKind; label: string }) => {
    const meta = MATERIAL_KIND_META[entry.kind];
    const Icon = meta.icon;

    const infoButton = (
      <button
        type="button"
        aria-label={`Про елемент «${entry.label}»`}
        className="text-muted-foreground hover:text-foreground grid size-9 shrink-0 place-items-center rounded-md"
        onClick={() => {
          if (mobile) {
            setMobileSheetOpen(false);
            setMobileInfoEntry(entry);
          }
        }}
      >
        <Info className="size-4" aria-hidden="true" />
      </button>
    );

    return (
      <div
        key={entry.kind}
        className={cn(
          "flex w-full items-center gap-1.5 rounded-lg text-sm font-medium",
          mobile &&
            "min-h-12 rounded-none border-b border-border px-1 text-base last:border-b-0",
        )}
      >
        <button
          type="button"
          onClick={() => {
            onAdd(parentId, index, entry.kind);
            setOpen(false);
            setMobileSheetOpen(false);
            setMobileInfoEntry(null);
          }}
          className="hover:bg-muted flex min-h-10 min-w-0 flex-1 items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors"
        >
          <span
            className="grid size-7 shrink-0 place-items-center rounded-lg"
            style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">{entry.label}</span>
        </button>
        {mobile ? (
          infoButton
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>{infoButton}</TooltipTrigger>
            <TooltipContent side="left" className="max-w-64 text-left">
              {MATERIAL_KIND_DESCRIPTIONS[entry.kind]}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    );
  };

  const trigger = (
    <button
      type="button"
      aria-label="Додати елемент"
      title="Додати елемент"
      className={cn(
        "relative z-10 shrink-0 place-items-center transition-colors",
        empty && !mobile
          ? "border-border text-muted-foreground hover:border-primary hover:bg-primary-light hover:text-primary flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-3 text-sm font-semibold"
          : cn(
              "border-primary text-primary bg-card hover:bg-primary hover:text-primary-foreground grid place-items-center rounded-full border-2 shadow-[0_2px_6px_rgb(20_25_50/18%)]",
              mobile ? "size-11" : "size-[22px]",
            ),
      )}
    >
      <Plus className={cn(mobile ? "size-4" : "size-3")} strokeWidth={3} aria-hidden="true" />
      {empty && !mobile ? <span>Додати</span> : null}
    </button>
  );

  if (mobile) {
    return (
      <>
        <button
          type="button"
          aria-label="Додати елемент"
          title="Додати елемент"
          onClick={() => setMobileSheetOpen(true)}
          className="relative z-10 grid size-11 shrink-0 place-items-center rounded-full bg-transparent text-primary"
        >
          <span className="bg-card border-primary grid size-[22px] place-items-center rounded-full border-2 shadow-[0_2px_6px_rgb(20_25_50/18%)]">
            <Plus className="size-3" strokeWidth={3} aria-hidden="true" />
          </span>
        </button>
        <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
          <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
            <SheetHeader className="border-b pr-14">
              <SheetTitle>Додати елемент</SheetTitle>
            </SheetHeader>
            <SheetBody className="max-h-[65dvh] overflow-y-auto p-2">
              {sectionEntries.length > 0 ? (
                <>
                  <p className="text-muted-foreground px-3 py-2 text-xs font-semibold tracking-wide uppercase">Структура</p>
                  {sectionEntries.map(renderEntry)}
                </>
              ) : null}
              {parentDepth >= 0 ? (
                <>
                  {sectionEntries.length > 0 ? <div className="bg-border my-1 h-px" /> : null}
                  <p className="text-muted-foreground px-3 py-2 text-xs font-semibold tracking-wide uppercase">Матеріал</p>
                  {MATERIAL_KINDS.map(renderEntry)}
                </>
              ) : null}
            </SheetBody>
          </SheetContent>
        </Sheet>
        <Sheet
          open={mobileInfoEntry !== null}
          onOpenChange={(open) => {
            if (!open && mobileInfoEntry) {
              setMobileInfoEntry(null);
              setMobileSheetOpen(true);
            }
          }}
        >
          <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
            <SheetHeader className="border-b pr-14">
              <SheetTitle>{mobileInfoEntry?.label}</SheetTitle>
            </SheetHeader>
            <SheetBody className="p-4">
              {mobileInfoEntry ? (
                <p className="text-muted-foreground text-sm leading-relaxed">
                  {MATERIAL_KIND_DESCRIPTIONS[mobileInfoEntry.kind]}
                </p>
              ) : null}
            </SheetBody>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {trigger}
      </PopoverTrigger>
      <PopoverContent align="center" className="w-60 p-1.5">
        {sectionEntries.length > 0 ? (
          <>
            <p className="text-muted-foreground px-2.5 py-1.5 text-[11px] font-semibold tracking-wide uppercase">
              Структура
            </p>
            {sectionEntries.map(renderEntry)}
          </>
        ) : null}
        {parentDepth >= 0 ? (
          <>
            {sectionEntries.length > 0 ? (
              <div className="bg-border my-1 h-px" />
            ) : null}
            <p className="text-muted-foreground px-2.5 py-1.5 text-[11px] font-semibold tracking-wide uppercase">
              Матеріал
            </p>
            {MATERIAL_KINDS.map(renderEntry)}
          </>
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
function TreeNode({
  node,
  depth,
  editing,
  canEdit,
  collapsed,
  collapsedIds,
  onToggleCollapse,
  handlers,
}: {
  node: LessonMaterial;
  depth: number;
  editing: boolean;
  canEdit: boolean;
  collapsed: boolean;
  collapsedIds: Set<number>;
  onToggleCollapse: (id: number) => void;
  handlers: CourseTreeHandlers;
}) {
  if (node.kind === "section") {
    return (
      <SectionBlock
        section={node}
        depth={depth}
        editing={editing}
        canEdit={canEdit}
        collapsed={collapsed}
        collapsedIds={collapsedIds}
        onToggleCollapse={onToggleCollapse}
        handlers={handlers}
      />
    );
  }

  if (!canEdit && ["file", "page", "assign", "url", "folder"].includes(node.kind) && node.showOnCoursePage === false) {
    return null;
  }

  return (
    <>
      <MaterialRow
        material={node}
        depth={depth}
        editing={editing}
        canEdit={canEdit}
        handlers={handlers}
      />
      {node.children.map((child) => (
        node.kind === "folder" && node.showChildrenOnCoursePage === false ? null :
        <TreeNode
          key={child.id}
          node={child}
          depth={depth + 1}
          editing={editing}
          canEdit={canEdit}
          collapsed={collapsedIds.has(child.id)}
          collapsedIds={collapsedIds}
          onToggleCollapse={onToggleCollapse}
          handlers={handlers}
        />
      ))}
    </>
  );
}

/**
 * Структура курсу — блок `.cs` референсу.
 * Підтримує режим редагування: перейменування, додавання елементів,
 * перетягування матеріалів і тем між контейнерами.
 */
export function CourseContentTree({
  materials,
  editing = false,
  canEdit = false,
  collapsedIds,
  onToggleCollapse,
  handlers,
}: {
  materials: LessonMaterial[];
  editing?: boolean;
  canEdit?: boolean;
  collapsedIds: Set<number>;
  onToggleCollapse: (id: number) => void;
  handlers: CourseTreeHandlers;
}) {
  const [draggingId, setDraggingId] = React.useState<number | null>(null);
  const [dragKind, setDragKind] = React.useState<DragKind | null>(null);
  const [mobileMenuItemId, setMobileMenuItemId] = React.useState<number | null>(null);
  const indentation = useTreeIndentation();
  const mobileMenuLongPressHandlers = useLongPressMenu(
    indentation.base !== 16 && canEdit,
    setMobileMenuItemId,
  );
  useTouchReorder(mobileMenuLongPressHandlers.ref, editing && canEdit, handlers.onMove, onToggleCollapse);
  const selectedMaterial = mobileMenuItemId === null
    ? null
    : findMaterial(materials, mobileMenuItemId)?.node;

  const dragState = React.useMemo<TreeDragState>(
    () => ({
      draggingId,
      dragKind,
      indentation,
      startDrag:
        (id: number, kind: DragKind) =>
        (event: React.DragEvent<HTMLElement>) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("text/plain", String(id));
          const dragPreview = event.currentTarget.parentElement;
          if (dragPreview) {
            event.dataTransfer.setDragImage(dragPreview, 20, 20);
          }
          setDraggingId(id);
          setDragKind(kind);
        },
      endDrag: () => {
        setDraggingId(null);
        setDragKind(null);
      },
      onDrop: handlers.onMove,
    }),
    [draggingId, dragKind, handlers.onMove, indentation],
  );

  return (
    <TreeDragContext.Provider value={dragState}>
      <div
        {...mobileMenuLongPressHandlers}
        inert={Boolean(canEdit && indentation.base !== 16 && selectedMaterial)}
        className="space-y-3"
      >
        <AddSlot
          parentId={null}
          index={0}
          editing={editing}
          parentDepth={-1}
          empty={materials.length === 0}
          onAdd={handlers.onAdd}
        />

        {materials.map((node, index) => (
          <React.Fragment key={node.id}>
            <TreeNode
              node={node}
              depth={0}
              editing={editing}
              canEdit={canEdit}
              collapsed={collapsedIds.has(node.id)}
              collapsedIds={collapsedIds}
              onToggleCollapse={onToggleCollapse}
              handlers={handlers}
            />
            <AddSlot
              parentId={null}
              index={index + 1}
              editing={editing}
              parentDepth={-1}
              onAdd={handlers.onAdd}
            />
          </React.Fragment>
        ))}
      </div>
      {canEdit && indentation.base !== 16 && selectedMaterial && (
        <MobileItemSheet
          key={selectedMaterial.id}
          material={selectedMaterial}
          handlers={handlers}
          onClose={() => setMobileMenuItemId(null)}
        />
      )}
    </TreeDragContext.Provider>
  );
}
