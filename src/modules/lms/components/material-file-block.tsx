import * as React from "react";
import { Download, ExternalLink, FileText, Pencil } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/common/button";
import { Input } from "@/components/ui/common/input";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/common/dialog";

export function MaterialFileBlock({
  name,
  sizeLabel,
  url,
  action,
  onNameChange,
  openMode = "download",
}: {
  name: string;
  sizeLabel: string;
  url?: string;
  action?: ReactNode;
  onNameChange?: (name: string) => void;
  openMode?: "download" | "preview";
}) {
  const [nameDialogOpen, setNameDialogOpen] = React.useState(false);
  const [draftName, setDraftName] = React.useState(name);

  const openNameDialog = () => {
    setDraftName(name);
    setNameDialogOpen(true);
  };

  const saveName = () => {
    const nextName = draftName.trim();
    if (!nextName) return;
    onNameChange?.(nextName);
    setNameDialogOpen(false);
  };

  const fileButtonContent = (
    <>
      {openMode === "download" ? (
        <Download aria-hidden="true" />
      ) : (
        <ExternalLink aria-hidden="true" />
      )}
      <span className="hidden md:inline">
        {openMode === "download" ? "Завантажити" : "Відкрити"}
      </span>
    </>
  );

  return (
    <div
      className={cn(
        "bg-muted min-w-0 gap-3 rounded-[10px] border p-3",
        onNameChange
          ? "grid grid-cols-[auto_minmax(0,1fr)] items-center sm:flex sm:flex-wrap"
          : "flex flex-wrap items-center",
      )}
    >
      <FileText
        className="text-muted-foreground size-5 shrink-0"
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-center gap-1">
          <span className="min-w-0 flex-1">
            <b className="block truncate text-sm" title={name}>
              {name}
            </b>
            <span className="text-muted-foreground block text-xs">
              {sizeLabel}
            </span>
          </span>
          {onNameChange ? (
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="hidden sm:inline-flex"
              aria-label={`Змінити назву файлу ${name}`}
              title="Змінити назву"
              onClick={openNameDialog}
            >
              <Pencil aria-hidden="true" className="size-4" />
            </Button>
          ) : null}
        </span>
      </span>
      <div
        className={cn(
          "flex shrink-0 flex-nowrap items-center gap-2",
          onNameChange &&
            "col-span-2 justify-end border-t pt-2 sm:col-span-1 sm:ms-auto sm:border-0 sm:pt-0",
        )}
      >
        {onNameChange ? (
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="sm:hidden"
            aria-label={`Змінити назву файлу ${name}`}
            title="Змінити назву"
            onClick={openNameDialog}
          >
            <Pencil aria-hidden="true" className="size-4" />
          </Button>
        ) : null}
        {url ? (
          <Button asChild variant="outline" size="sm">
            <a
              href={url}
              target={openMode === "preview" ? "_blank" : undefined}
              rel={openMode === "preview" ? "noopener noreferrer" : undefined}
              download={openMode === "download" ? name : undefined}
              aria-label={
                openMode === "download" ? `Завантажити ${name}` : `Відкрити ${name}`
              }
            >
              {fileButtonContent}
            </a>
          </Button>
        ) : (
          <Button type="button" variant="outline" size="sm">
            {fileButtonContent}
          </Button>
        )}
        {action}
      </div>
      {onNameChange ? (
        <Dialog open={nameDialogOpen} onOpenChange={setNameDialogOpen}>
          <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
            <DialogHeader className="shrink-0 px-5 pt-5 pb-4 pr-14 text-left">
              <DialogTitle>Змінити назву файлу</DialogTitle>
              <DialogDescription>
                Назва відображатиметься здобувачам освіти біля файлу.
              </DialogDescription>
            </DialogHeader>
            <div className="border-y px-5 py-4">
              <Input
                aria-label="Назва файлу"
                autoFocus
                value={draftName}
                onChange={(event) => setDraftName(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    saveName();
                  }
                }}
              />
            </div>
            <DialogFooter className="shrink-0 border-t bg-background px-5 py-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => setNameDialogOpen(false)}
              >
                Скасувати
              </Button>
              <Button
                type="button"
                disabled={!draftName.trim()}
                onClick={saveName}
              >
                Зберегти
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
