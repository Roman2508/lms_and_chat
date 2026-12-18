import {
  ArrowDown,
  ArrowUp,
  Copy,
  GripVertical,
  ListPlus,
  MoreHorizontal,
  Shuffle,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { Link } from "react-router";

import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import { Input } from "@/components/ui/common/input";
import { Label } from "@/components/ui/common/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/common/select";
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/common/sheet";
import { cn } from "@/lib/utils";
import type { AssessmentQuestionItem } from "./assessment-question-types";

export function AssessmentQuestionRow({
  item,
  index,
  itemCount,
  selectMode,
  selected,
  pagesEnabled,
  pageCount,
  page,
  dragged,
  courseId,
  assessmentId,
  onSelect,
  onPageChange,
  onPointsChange,
  onDragStart,
  onDrop,
  onDragEnd,
  onMove,
  onDuplicate,
  onRemove,
}: {
  item: AssessmentQuestionItem;
  index: number;
  itemCount: number;
  selectMode: boolean;
  selected: boolean;
  pagesEnabled: boolean;
  pageCount: number;
  page: number;
  dragged: boolean;
  courseId: string;
  assessmentId: string;
  onSelect: (id: string, checked: boolean) => void;
  onPageChange: (id: string, page: number) => void;
  onPointsChange: (id: string, points: number) => void;
  onDragStart: (index: number) => void;
  onDrop: (index: number) => void;
  onDragEnd: () => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (index: number) => void;
  onRemove: (index: number) => void;
}) {
  const [actionsOpen, setActionsOpen] = React.useState(false);

  return (
    <li
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(event) => event.preventDefault()}
      onDrop={() => onDrop(index)}
      onDragEnd={onDragEnd}
      className={cn(
        "flex min-w-0 items-center gap-2 rounded-lg border flex-wrap bg-card px-2 py-2.5 transition-shadow sm:gap-3 sm:px-3",
        dragged && "opacity-50 shadow-md",
      )}
    >
      <button
        type="button"
        draggable
        aria-label={`Перемістити елемент ${index + 1}`}
        title="Перетягніть для зміни порядку"
        className="cursor-grab rounded p-1 text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <GripVertical className="size-4" />
      </button>
      {selectMode && (
        <Checkbox
          aria-label={`Вибрати елемент ${index + 1}`}
          checked={selected}
          onCheckedChange={(checked) => onSelect(item.value.id, checked === true)}
        />
      )}
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold">
        {index + 1}
      </span>
      {pagesEnabled && (
        <Select
          value={String(page)}
          onValueChange={(value) => onPageChange(item.value.id, Number(value))}
        >
          <SelectTrigger
            aria-label="Сторінка питання"
            className="h-8 w-36 shrink-0"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: pageCount }, (_, pageIndex) => (
              <SelectItem key={pageIndex + 1} value={String(pageIndex + 1)}>
                Сторінка {pageIndex + 1}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      {item.kind === "question" ? (
        <>
          <div className="min-w-full 2xs:min-w-[360px] md:min-w-0 flex-1 w-full">
            <p className="line-clamp-2 text-sm font-medium">{item.value.prompt}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className="font-normal">
                {item.value.type}
              </Badge>
              <span className="text-xs text-muted-foreground">
                {item.value.bank}
              </span>
            </div>
          </div>
          <Input
            type="number"
            min="0.01"
            step="any"
            aria-label="Бали за питання"
            className="hidden w-[76px] md:block"
            value={item.value.points}
            onChange={(event) =>
              onPointsChange(item.value.id, Number(event.target.value))
            }
          />
        </>
      ) : (
        <div className="min-w-full sm:min-w-0 flex-1">
          <p className="flex flex-nowrap items-center gap-2 text-sm font-semibold">
            <Shuffle className="min-w-4 w-4 min-h-4 h-4 text-muted-foreground" />{" "}
            Випадкові питання · {item.value.amount} питань
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {item.value.bank} · {item.value.available} доступних
            <span className="hidden md:inline">
              {" · "}
              {item.value.amount} × {item.value.points} бал ={" "}
              {item.value.amount * item.value.points} балів
            </span>
          </p>
        </div>
      )}
      <div className="hidden shrink-0 items-center md:flex">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Перемістити вгору"
          title="Перемістити вгору"
          disabled={index === 0}
          onClick={() => onMove(index, index - 1)}
        >
          <ArrowUp />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Перемістити вниз"
          title="Перемістити вниз"
          disabled={index === itemCount - 1}
          onClick={() => onMove(index, index + 1)}
        >
          <ArrowDown />
        </Button>
        {item.kind === "question" && (
          <Button
            asChild
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Редагувати"
            title="Редагувати питання"
          >
            <Link
              to={`/lms/courses/${courseId}/assessments/${assessmentId}/questions/${item.value.id}/edit`}
            >
              <ListPlus />
            </Link>
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Дублювати"
          title={
            item.kind === "random"
              ? "Дублювати випадковий блок"
              : "Створити копію питання"
          }
          onClick={() => onDuplicate(index)}
        >
          <Copy />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Видалити"
          title={
            item.kind === "random"
              ? "Видалити випадковий блок"
              : "Видалити питання з тесту"
          }
          onClick={() => onRemove(index)}
        >
          <Trash2 className="text-muted-foreground" />
        </Button>
      </div>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="ms-auto md:hidden"
        aria-label={`Дії для елемента ${index + 1}`}
        title="Дії"
        onClick={() => setActionsOpen(true)}
      >
        <MoreHorizontal aria-hidden="true" />
      </Button>

      <Sheet open={actionsOpen} onOpenChange={setActionsOpen}>
        <SheetContent side="bottom" className="gap-0 rounded-t-xl p-0">
          <SheetHeader className="border-b pr-14">
            <SheetTitle>
              {item.kind === "question"
                ? "Дії з питанням"
                : "Дії з випадковим блоком"}
            </SheetTitle>
          </SheetHeader>
          <SheetBody className="space-y-4 p-4">
            <div className="space-y-1.5">
              <Label htmlFor={`mobile-question-points-${item.value.id}`}>
                Бали за питання
              </Label>
              <Input
                id={`mobile-question-points-${item.value.id}`}
                type="number"
                min="0.01"
                step="any"
                value={item.value.points}
                onChange={(event) =>
                  onPointsChange(item.value.id, Number(event.target.value))
                }
              />
            </div>
            <div className="divide-y border-y">
              <Button
                type="button"
                variant="ghost"
                className="h-11 w-full justify-start rounded-none px-2"
                disabled={index === 0}
                onClick={() => {
                  onMove(index, index - 1);
                  setActionsOpen(false);
                }}
              >
                <ArrowUp /> Перемістити вгору
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="h-11 w-full justify-start rounded-none px-2"
                disabled={index === itemCount - 1}
                onClick={() => {
                  onMove(index, index + 1);
                  setActionsOpen(false);
                }}
              >
                <ArrowDown /> Перемістити вниз
              </Button>
              {item.kind === "question" && (
                <Button
                  asChild
                  type="button"
                  variant="ghost"
                  className="h-11 w-full justify-start rounded-none px-2"
                >
                  <Link
                    to={`/lms/courses/${courseId}/assessments/${assessmentId}/questions/${item.value.id}/edit`}
                    onClick={() => setActionsOpen(false)}
                  >
                    <ListPlus /> Редагувати питання
                  </Link>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                className="h-11 w-full justify-start rounded-none px-2"
                onClick={() => {
                  onDuplicate(index);
                  setActionsOpen(false);
                }}
              >
                <Copy /> Створити копію
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="text-destructive h-11 w-full justify-start rounded-none px-2"
                onClick={() => {
                  onRemove(index);
                  setActionsOpen(false);
                }}
              >
                <Trash2 /> Видалити
              </Button>
            </div>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </li>
  );
}
