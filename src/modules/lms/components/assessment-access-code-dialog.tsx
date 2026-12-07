import * as React from "react";

import { Button } from "@/components/ui/common/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/common/dialog";

function isFinderCell(row: number, col: number, top: number, left: number) {
  const y = row - top;
  const x = col - left;
  if (x < 0 || y < 0 || x > 6 || y > 6) return null;
  return x === 0 || y === 0 || x === 6 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4);
}

function qrPattern(value: string) {
  return Array.from({ length: 21 * 21 }, (_, index) => {
    const row = Math.floor(index / 21);
    const col = index % 21;
    const finder = isFinderCell(row, col, 0, 0) ?? isFinderCell(row, col, 0, 14) ?? isFinderCell(row, col, 14, 0);
    if (finder !== null) return finder;
    const seed = value.charCodeAt((row * 7 + col * 11) % Math.max(value.length, 1)) || 0;
    return (seed + row * 13 + col * 17 + row * col) % 3 === 0;
  });
}

export function AssessmentAccessCodeDialog({
  open,
  onOpenChange,
  title,
  description,
  code,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  code: string;
}) {
  const pattern = qrPattern(code);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="mx-auto grid aspect-square w-52 grid-cols-[repeat(21,minmax(0,1fr))] gap-[2px] rounded-md border bg-white p-2" aria-label="Демонстраційне зображення QR-коду">
          {pattern.map((filled, index) => <span key={index} className={filled ? "bg-slate-950" : "bg-white"} />)}
        </div>
        <div className="rounded-lg border bg-muted/40 px-4 py-3 text-center">
          <p className="text-xs text-muted-foreground">Код приєднання</p>
          <p className="mt-1 font-mono text-4xl font-extrabold tracking-wide">{code}</p>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Закрити</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
