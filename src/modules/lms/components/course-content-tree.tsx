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
  Link2,
  ListChecks,
  MessageSquare,
  NotebookPen,
  Plus,
  Settings2,
  Trash2,
  X,
} from "lucide-react";
import * as React from "react";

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
import { cn } from "@/lib/utils";

import type { LessonMaterial, MaterialKind } from "../model/types";

import { countMaterials, MATERIAL_KINDS } from "../model/material-tree";

/** Палітра іконок матеріалів — відповідає набору `TYC` референсу. */
export const MATERIAL_KIND_META: Record<
  MaterialKind,
  { icon: typeof FileText; color: string; label: string }
> = {
  section: { icon: Folder, color: "#f59e0b", label: "Тема" },
  file: { icon: FileText, color: "#3b82f6", label: "Лекція / файл" },
  page: { icon: NotebookPen, color: "#14b8a6", label: "Сторінка" },
  assign: { icon: ListChecks, color: "#f97316", label: "Завдання" },
  quiz: { icon: ListChecks, color: "#8b5cf6", label: "Тест" },
  url: { icon: Link2, color: "#06b6d4", label: "Посилання" },
  forum: { icon: MessageSquare, color: "#ec4899", label: "Форум" },
  folder: { icon: Folder, color: "#f59e0b", label: "Папка" },
  label: { icon: NotebookPen, color: "#64748b", label: "Напис" },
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

function GripHandle({
  draggable,
  onDragStart,
  onDragEnd,
}: {
  draggable?: boolean;
  onDragStart?: (event: React.DragEvent<HTMLElement>) => void;
  onDragEnd?: () => void;
}) {
  return (
    <span
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="text-muted-foreground hover:bg-muted hover:text-foreground grid size-5 shrink-0 cursor-grab place-items-center rounded-md active:cursor-grabbing"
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
  handlers,
}: {
  material: LessonMaterial;
  depth: number;
  editing: boolean;
  handlers: CourseTreeHandlers;
}) {
  const meta = MATERIAL_KIND_META[material.kind];
  const Icon = meta.icon;
  const drag = useTreeDrag();
  const [renaming, setRenaming] = React.useState(false);

  if (material.kind === "label") {
    return (
      <div
        className={cn(
          "text-muted-foreground bg-muted flex items-center gap-2 border-t px-4 py-2.5 text-sm italic",
          material.hidden && "opacity-60",
          drag.draggingId === material.id && "opacity-40",
        )}
        style={{
          paddingLeft: drag.indentation.base + depth * drag.indentation.step,
        }}
      >
        {editing ? (
          <GripHandle
            draggable
            onDragStart={drag.startDrag(material.id, "mat")}
            onDragEnd={drag.endDrag}
          />
        ) : null}
        <EditableName
          material={material}
          renaming={renaming}
          mobile={drag.indentation.base !== 16}
          className="min-w-0 flex-1"
          onRename={handlers.onRename}
          onCancel={() => setRenaming(false)}
        />
        {material.hidden ? <Badge variant="secondary">Приховано</Badge> : null}
        {editing ? (
          <ItemActionMenu
            material={material}
            mobile={drag.indentation.base !== 16}
            onRename={() => setRenaming(true)}
            onAction={handlers.onAction}
          />
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "border-border hover:bg-muted/50 flex items-center gap-2 2xs:gap-3 border-t pr-2 sm:px-4 py-2.5 transition-colors",
        material.hidden && "opacity-60",
        drag.draggingId === material.id && "opacity-40",
      )}
      style={{
        paddingLeft: drag.indentation.base + depth * drag.indentation.step,
      }}
    >
      {editing ? (
        <GripHandle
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
            mobile={drag.indentation.base !== 16}
            className="font-medium"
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
      </div>

      {editing ? (
        <ItemActionMenu
          material={material}
          mobile={drag.indentation.base !== 16}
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
  mobile,
  onRename,
  onCancel,
  className,
}: {
  material: LessonMaterial;
  renaming: boolean;
  mobile: boolean;
  onRename?: (id: number, title: string) => void;
  onCancel: () => void;
  className?: string;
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
    return (
      <span
        className={cn("block text-sm sm:text-base leading-tight", className)}
      >
        {material.title}
      </span>
    );
  }

  if (mobile) {
    return (
      <Sheet open={renaming} onOpenChange={(open) => !open && cancelRename()}>
        <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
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
            <Button type="button" variant="outline" className="flex-1" onClick={cancelRename}>
              Скасувати
            </Button>
            <Button type="button" className="flex-1" onClick={save}>
              Зберегти
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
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

function ItemActionMenu({
  material,
  mobile,
  onRename,
  onAction,
}: {
  material: LessonMaterial;
  mobile: boolean;
  onRename: () => void;
  onAction?: (id: number, action: ItemAction) => void;
}) {
  const items: { action: ItemAction; label: string; icon: typeof Settings2 }[] =
    [
      { action: "settings", label: "Налаштування", icon: Settings2 },
      { action: "rename", label: "Змінити назву", icon: Edit3 },
      {
        action: material.hidden ? "show" : "hide",
        label: material.hidden ? "Показати" : "Приховати",
        icon: material.hidden ? Eye : EyeOff,
      },
      { action: "copy", label: "Копіювати", icon: Copy },
      { action: "delete", label: "Видалити", icon: Trash2 },
    ];

  const [mobileSheetOpen, setMobileSheetOpen] = React.useState(false);

  const selectAction = (action: ItemAction) => {
    setMobileSheetOpen(false);
    if (action === "rename") {
      onRename();
      return;
    }

    onAction?.(material.id, action);
  };

  return (
    <>
      <div className={mobile ? "hidden" : "block"}>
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
      </div>

      <div className={mobile ? "block" : "hidden"}>
        <button
          type="button"
          aria-label={`Дії для ${material.title}`}
          className="text-muted-foreground hover:border-primary hover:text-primary grid size-[30px] shrink-0 place-items-center rounded-lg border border-border"
          onClick={() => setMobileSheetOpen(true)}
        >
          <MoreHorizontal className="size-4" aria-hidden="true" />
        </button>
        <Sheet open={mobileSheetOpen} onOpenChange={setMobileSheetOpen}>
          <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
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
          </SheetContent>
        </Sheet>
      </div>
    </>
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
  collapsed,
  collapsedIds,
  onToggleCollapse,
  handlers,
}: {
  section: LessonMaterial;
  depth: number;
  editing: boolean;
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
      className={cn(
        "flex items-center gap-1 2xs:gap-2",
        isTop
          ? "px-2 2xs:px-4 py-[13px] text-base font-bold"
          : "bg-muted border-border border-t px-3 py-2 text-sm font-semibold",
      )}
      onDragOver={handleDragOverHeader}
      onDragLeave={clearExpandTimer}
    >
      {editing ? (
        <GripHandle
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
        renaming={renaming}
        mobile={drag.indentation.base !== 16}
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

      {editing ? (
        <ItemActionMenu
          material={section}
          mobile={drag.indentation.base !== 16}
          onRename={() => setRenaming(true)}
          onAction={handlers.onAction}
        />
      ) : null}
    </div>
  );

  const body = (
    <div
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
        empty ? "h-12" : "h-0",
        dragging && allowed && "pointer-events-auto",
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute inset-x-2 h-0.5 rounded-full transition-opacity",
          linePosition,
          empty && "hidden",
          showInsertion && "bg-primary opacity-0 group-hover/ins:opacity-100",
          showInsertion && over && "opacity-100",
          dragging && allowed && "opacity-50",
          dragging && allowed && over && "h-1 opacity-100",
        )}
      />
      <span
        className={cn(
          "absolute inset-x-0 z-[1] flex h-6 items-center justify-center transition-opacity",
          addZonePosition,
          !empty &&
            showInsertion &&
            (over ? "opacity-100" : "opacity-0 group-hover/ins:opacity-100"),
          dragging && "h-4 opacity-0",
          dragging && over && "opacity-100",
          !showInsertion && "pointer-events-none opacity-0",
          empty && "opacity-100",
        )}
      >
        <AddButton
          parentId={parentId}
          index={index}
          parentDepth={parentDepth}
          empty={empty}
          editing={editing}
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
  onAdd,
}: {
  parentId: string | null;
  index: number;
  parentDepth: number;
  empty?: boolean;
  editing: boolean;
  onAdd?: (parentId: string | null, index: number, kind: MaterialKind) => void;
}) {
  const [open, setOpen] = React.useState(false);

  if (!editing || !onAdd) {
    return null;
  }

  const sectionEntries =
    parentDepth < 1 ? [{ kind: "section" as const, label: "Розділ" }] : [];

  const renderEntry = (entry: { kind: MaterialKind; label: string }) => {
    const meta = MATERIAL_KIND_META[entry.kind];
    const Icon = meta.icon;

    return (
      <button
        key={entry.kind}
        type="button"
        onClick={() => {
          onAdd(parentId, index, entry.kind);
          setOpen(false);
        }}
        className="hover:bg-muted flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left text-sm font-medium transition-colors"
      >
        <span
          className="grid size-7 shrink-0 place-items-center rounded-lg"
          style={{ backgroundColor: `${meta.color}22`, color: meta.color }}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {entry.label}
      </button>
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Додати елемент"
          className={cn(
            "relative z-10 shrink-0 place-items-center transition-colors",
            empty
              ? "border-border text-muted-foreground hover:border-primary hover:bg-primary-light hover:text-primary flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border-2 border-dashed px-3 text-sm font-semibold"
              : "border-primary text-primary bg-card hover:bg-primary hover:text-primary-foreground grid size-[22px] place-items-center rounded-full border-2 shadow-[0_2px_6px_rgb(20_25_50/18%)]",
          )}
        >
          <Plus className="size-3" strokeWidth={3} aria-hidden="true" />
          {empty ? <span>Додати</span> : null}
        </button>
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
  collapsed,
  collapsedIds,
  onToggleCollapse,
  handlers,
}: {
  node: LessonMaterial;
  depth: number;
  editing: boolean;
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
        collapsed={collapsed}
        collapsedIds={collapsedIds}
        onToggleCollapse={onToggleCollapse}
        handlers={handlers}
      />
    );
  }

  return (
    <>
      <MaterialRow
        material={node}
        depth={depth}
        editing={editing}
        handlers={handlers}
      />
      {node.children.map((child) => (
        <TreeNode
          key={child.id}
          node={child}
          depth={depth + 1}
          editing={editing}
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
  collapsedIds,
  onToggleCollapse,
  handlers,
}: {
  materials: LessonMaterial[];
  editing?: boolean;
  collapsedIds: Set<number>;
  onToggleCollapse: (id: number) => void;
  handlers: CourseTreeHandlers;
}) {
  const [draggingId, setDraggingId] = React.useState<number | null>(null);
  const [dragKind, setDragKind] = React.useState<DragKind | null>(null);
  const indentation = useTreeIndentation();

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
      <div className="space-y-3">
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
    </TreeDragContext.Provider>
  );
}
