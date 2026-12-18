import {
  ChevronLeft,
  Download,
  ExternalLink,
  Save,
  Trash2,
} from "lucide-react";
import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Switch } from "@/components/ui/common/switch";
import { Button } from "@/components/ui/common/button";
import { Checkbox } from "@/components/ui/common/checkbox";
import { Input } from "@/components/ui/common/input";
import { Label } from "@/components/ui/common/label";
import { Textarea } from "@/components/ui/common/textarea";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import type { LessonMaterial } from "../model/types";

import { RichTextEditor } from "../components/rich-text-editor";
import { MaterialFileBlock } from "../components/material-file-block";
import { findMaterial } from "../model/material-tree";
import { sanitizeRichTextHtml } from "../model/rich-text";
import { LMS_RESOURCES } from "../model/permissions";

type MaterialTab = "content" | "settings";

function isExternalUrl(value: string | null): value is string {
  return Boolean(value && /^(https?:)?\/\//i.test(value));
}

function formatFileSize(size: number) {
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} КБ`;
  return `${(size / (1024 * 1024)).toFixed(1).replace(".", ",")} МБ`;
}

function listMaterialFiles(material: LessonMaterial) {
  return [
    ...(material.files ?? []),
    ...material.children.flatMap(listMaterialFiles),
  ];
}

function LectureMaterialContent({ material }: { material: LessonMaterial }) {
  return (
    <section className="bg-card overflow-hidden rounded-2xl border shadow-sm">
      <div className="border-b px-4 py-3">
        <h2 className="text-[15px] font-semibold">Лекція</h2>
      </div>
      <div className="space-y-3 p-4">
        {material.description ? (
          <p className="whitespace-pre-wrap text-sm">{material.description}</p>
        ) : null}
        {(material.files ?? []).map((file) => (
          <MaterialFileBlock
            key={file.id}
            name={file.name}
            sizeLabel={file.sizeLabel}
            url={file.url}
          />
        ))}
        {!material.description && !material.files?.length ? (
          <p className="text-muted-foreground text-sm">
            Опис і файли лекції ще не додані.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function LectureMaterialSettings({
  material,
  onSave,
}: {
  material: LessonMaterial;
  onSave: (changes: Partial<LessonMaterial>) => Promise<void>;
}) {
  const [title, setTitle] = React.useState(material.title);
  const [description, setDescription] = React.useState(
    material.description ?? "",
  );
  const [files, setFiles] = React.useState(material.files ?? []);
  const [openFileDirectly, setOpenFileDirectly] = React.useState(
    material.openFileDirectly !== false,
  );
  const [downloadFileOnOpen, setDownloadFileOnOpen] = React.useState(
    material.downloadFileOnOpen === true,
  );
  const [showOnCoursePage, setShowOnCoursePage] = React.useState(
    material.showOnCoursePage !== false,
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setTitle(material.title);
    setDescription(material.description ?? "");
    setFiles(material.files ?? []);
    setOpenFileDirectly(material.openFileDirectly !== false);
    setDownloadFileOnOpen(material.downloadFileOnOpen === true);
    setShowOnCoursePage(material.showOnCoursePage !== false);
  }, [material]);

  const addFiles = (selected: FileList | null) => {
    const file = selected?.[0];
    if (!file) return;
    setFiles([
      {
        id: Date.now() + Math.floor(Math.random() * 100000),
        name: file.name,
        sizeLabel: formatFileSize(file.size),
        url: URL.createObjectURL(file),
      },
    ]);
  };

  const save = async () => {
    setSaving(true);
    await onSave({
      title,
      description,
      files,
      openFileDirectly,
      downloadFileOnOpen,
      showOnCoursePage,
    });
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="space-y-2">
          <Label htmlFor="material-title">Назва лекції</Label>
          <Input
            id="material-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="material-description">Опис</Label>
          <Textarea
            id="material-description"
            rows={4}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Додайте короткий опис лекції"
          />
        </div>
      </section>
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-semibold">Прикріплені файли</h2>
            <p className="text-muted-foreground mt-1 text-sm">
              Студенти зможуть переглядати та завантажувати ці файли.
            </p>
          </div>
          {files.length === 0 ? (
            <Label
              htmlFor="lecture-files"
              className="bg-background hover:bg-muted inline-flex h-10 cursor-pointer items-center rounded-md border px-3 text-sm font-medium"
            >
              Додати файл
            </Label>
          ) : (
            <p className="text-muted-foreground text-sm italic">
              До цього матеріалу можна прикріпити лише один файл.
            </p>
          )}
          <input
            id="lecture-files"
            type="file"
            className="sr-only"
            onChange={(event) => {
              addFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
        {files.length ? (
          <div className="space-y-3">
            {files.map((file) => (
              <MaterialFileBlock
                key={file.id}
                name={file.name}
                sizeLabel={file.sizeLabel}
                url={file.url}
                action={
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    aria-label={`Видалити ${file.name}`}
                    onClick={() =>
                      setFiles((current) =>
                        current.filter((item) => item.id !== file.id),
                      )
                    }
                  >
                    <Trash2 aria-hidden="true" />
                    <span className="hidden md:inline">Видалити</span>
                  </Button>
                }
              />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-6 text-center text-sm">
            Прикріплених файлів поки немає.
          </p>
        )}
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">Вигляд матеріалу</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Визначте, що відкриватиметься після натискання на матеріал у курсі.
          </p>
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox
            checked={openFileDirectly}
            onCheckedChange={(checked) => setOpenFileDirectly(checked === true)}
            className="mt-0.5"
          />
          <span>
            <span className="block text-sm font-medium">
              Одразу відкривати файл для перегляду
            </span>
            <span className="text-muted-foreground mt-1 block text-sm">
              Після натискання на матеріал файл одразу відкриється в окремій
              вкладці. Якщо вимкнути, спочатку відкриється сторінка матеріалу з
              описом і файлами.
            </span>
          </span>
        </label>
        <label
          className={cn(
            "flex items-start gap-3",
            openFileDirectly
              ? "cursor-pointer"
              : "cursor-not-allowed opacity-50",
          )}
        >
          <Checkbox
            checked={downloadFileOnOpen}
            disabled={!openFileDirectly}
            onCheckedChange={(checked) =>
              setDownloadFileOnOpen(checked === true)
            }
            className="mt-0.5"
          />
          <span>
            <span className="block text-sm font-medium">
              Примусове завантаження
            </span>
            <span className="text-muted-foreground mt-1 block text-sm">
              Файл завантажиться на пристрій замість відкриття в режимі
              попереднього перегляду.
            </span>
          </span>
        </label>
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox
            checked={showOnCoursePage}
            onCheckedChange={(checked) => setShowOnCoursePage(checked === true)}
            className="mt-0.5"
          />
          <span>
            <span className="block text-sm font-medium">
              Показувати на сторінці курсу
            </span>
            <span className="text-muted-foreground mt-1 block text-sm">
              Якщо вимкнути, файл зникне зі структури курсу для здобувачів
              освіти, але буде доступним викладачам і адміністраторам.{" "}
            </span>
          </span>
        </label>
      </section>
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={saving || !title.trim()}
          onClick={() => void save()}
        >
          <Save className="size-4" aria-hidden="true" />
          Зберегти
        </Button>
      </div>
    </div>
  );
}

function RichTextMaterialContent({ material }: { material: LessonMaterial }) {
  const html = sanitizeRichTextHtml(material.contentHtml);
  return html ? (
    <article
      className="rich-text-content rounded-xl border bg-card p-5"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <EmptyState
      title="Сторінка ще не має вмісту"
      description="Викладач може додати його в налаштуваннях сторінки."
    />
  );
}

function RichTextMaterialSettings({
  material,
  onSave,
}: {
  material: LessonMaterial;
  onSave: (changes: Partial<LessonMaterial>) => Promise<void>;
}) {
  const [title, setTitle] = React.useState(material.title);
  const [content, setContent] = React.useState(material.contentHtml ?? "");
  const [showOnCoursePage, setShowOnCoursePage] = React.useState(
    material.showOnCoursePage !== false,
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setTitle(material.title);
    setContent(material.contentHtml ?? "");
    setShowOnCoursePage(material.showOnCoursePage !== false);
  }, [material]);

  const save = async () => {
    setSaving(true);
    await onSave({ title, contentHtml: content, showOnCoursePage });
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <section className="space-y-2 rounded-xl border bg-card p-5">
        <Label htmlFor="page-title">Назва сторінки</Label>
        <Input
          id="page-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </section>
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <div>
          <h2 className="font-semibold">Вміст сторінки</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Додавайте форматований текст, списки, таблиці та зображення за
            посиланням.
          </p>
        </div>
        <RichTextEditor value={content} onChange={setContent} />
      </section>
      <section className="space-y-3 rounded-xl border bg-card p-5">
        <h2 className="font-semibold">Доступність</h2>
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox
            checked={showOnCoursePage}
            onCheckedChange={(checked) => setShowOnCoursePage(checked === true)}
            className="mt-0.5"
          />
          <span>
            <span className="block text-sm font-medium">
              Показувати на сторінці курсу
            </span>
            <span className="text-muted-foreground mt-1 block text-sm">
              Якщо вимкнути, сторінка не відображатиметься в структурі курсу для
              здобувачів освіти, але залишиться видимою викладачам і
              адміністраторам.
            </span>
          </span>
        </label>
      </section>
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={saving || !title.trim()}
          onClick={() => void save()}
        >
          <Save className="size-4" aria-hidden="true" />
          Зберегти
        </Button>
      </div>
    </div>
  );
}

function FolderMaterialContent({
  material,
  courseId,
}: {
  material: LessonMaterial;
  courseId: number;
}) {
  const filesInFolder = listMaterialFiles(material);

  const downloadFolder = () => {
    filesInFolder.forEach((file) => {
      if (!file.url) return;
      const link = document.createElement("a");
      link.href = file.url;
      link.download = file.name;
      link.rel = "noopener noreferrer";
      document.body.append(link);
      link.click();
      link.remove();
    });
  };

  return (
    <div className="space-y-4">
      {material.description ? (
        <section className="rounded-xl border bg-card p-5">
          <p className="text-muted-foreground whitespace-pre-wrap text-sm leading-6">
            {material.description}
          </p>
        </section>
      ) : null}
      <section className="overflow-hidden rounded-xl border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
          <h2 className="font-semibold">Вміст папки</h2>
          {material.showFolderDownloadButton !== false ? (
            <Button
              type="button"
              variant="outline"
              disabled={!filesInFolder.some((file) => file.url)}
              onClick={downloadFolder}
            >
              <Download aria-hidden="true" />
              Завантажити папку
            </Button>
          ) : null}
        </div>
        {material.files?.length || material.children.length ? (
          <div className="space-y-3 p-4">
            {(material.files ?? []).map((file) => (
              <MaterialFileBlock
                key={file.id}
                name={file.name}
                sizeLabel={file.sizeLabel}
                url={file.url}
                openMode={material.forceDownloadFiles ? "download" : "preview"}
              />
            ))}
            {material.children.map((child) =>
              child.files?.length ? (
                child.files.map((file) => (
                  <MaterialFileBlock
                    key={file.id}
                    name={file.name}
                    sizeLabel={file.sizeLabel}
                    url={file.url}
                    openMode={
                      material.forceDownloadFiles ? "download" : "preview"
                    }
                  />
                ))
              ) : (
                <MaterialFileBlock
                  key={child.id}
                  name={child.title}
                  sizeLabel={child.meta || "Файл"}
                />
              ),
            )}
          </div>
        ) : (
          <p className="text-muted-foreground p-6 text-center text-sm">
            У папці поки немає файлів.
          </p>
        )}
      </section>
    </div>
  );
}

function FolderMaterialSettings({
  material,
  onSave,
}: {
  material: LessonMaterial;
  onSave: (changes: Partial<LessonMaterial>) => Promise<void>;
}) {
  const [title, setTitle] = React.useState(material.title);
  const [description, setDescription] = React.useState(
    material.description ?? "",
  );
  const [showInline, setShowInline] = React.useState(
    material.showChildrenOnCoursePage !== false,
  );
  const [files, setFiles] = React.useState(material.files ?? []);
  const [showOnCoursePage, setShowOnCoursePage] = React.useState(
    material.showOnCoursePage !== false,
  );
  const [showFolderDownloadButton, setShowFolderDownloadButton] =
    React.useState(material.showFolderDownloadButton !== false);
  const [forceDownloadFiles, setForceDownloadFiles] = React.useState(
    material.forceDownloadFiles === true,
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setTitle(material.title);
    setDescription(material.description ?? "");
    setShowInline(material.showChildrenOnCoursePage !== false);
    setFiles(material.files ?? []);
    setShowOnCoursePage(material.showOnCoursePage !== false);
    setShowFolderDownloadButton(material.showFolderDownloadButton !== false);
    setForceDownloadFiles(material.forceDownloadFiles === true);
  }, [material]);

  const addFiles = (selected: FileList | null) => {
    if (!selected) return;
    const additions = Array.from(selected).map((file) => ({
      id: Date.now() + Math.floor(Math.random() * 100000),
      name: file.name,
      sizeLabel: formatFileSize(file.size),
      url: URL.createObjectURL(file),
    }));
    setFiles((current) => [...current, ...additions]);
  };

  const save = async () => {
    setSaving(true);
    try {
      await onSave({
        title,
        description,
        files: files.map((file) => ({ ...file, name: file.name.trim() })),
        showOnCoursePage,
        showChildrenOnCoursePage: showInline,
        showFolderDownloadButton,
        forceDownloadFiles,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="space-y-2">
          <Label htmlFor="folder-title">Назва папки</Label>
          <Input
            id="folder-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="folder-description">Опис</Label>
          <Textarea
            id="folder-description"
            rows={3}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Вміст папки</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Додайте файли, якими здобувачі зможуть користуватися в папці.
          </p>
        </div>
        <div className="space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-muted-foreground text-sm">
              Можна завантажити кілька файлів і змінити їхні назви.
            </p>
            <Label
              htmlFor="folder-files"
              className="bg-background hover:bg-muted inline-flex h-10 cursor-pointer items-center rounded-md border px-3 text-sm font-medium"
            >
              Додати файли
            </Label>
            <input
              id="folder-files"
              type="file"
              multiple
              className="sr-only"
              onChange={(event) => {
                addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </div>
          {files.length ? (
            <div className="space-y-3">
              {files.map((file) => (
                <MaterialFileBlock
                  key={file.id}
                  name={file.name}
                  sizeLabel={file.sizeLabel}
                  url={file.url}
                  onNameChange={(name) =>
                    setFiles((current) =>
                      current.map((item) =>
                        item.id === file.id ? { ...item, name } : item,
                      ),
                    )
                  }
                  action={
                    <Button
                      type="button"
                      variant="destructive"
                      size="sm"
                      aria-label={`Видалити ${file.name}`}
                      onClick={() =>
                        setFiles((current) =>
                          current.filter((item) => item.id !== file.id),
                        )
                      }
                    >
                      <Trash2 aria-hidden="true" />
                      <span className="hidden md:inline">Видалити</span>
                    </Button>
                  }
                />
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground rounded-lg border border-dashed px-4 py-6 text-center text-sm">
              Файли до папки ще не додані.
            </p>
          )}
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="border-b px-4 py-3">
          <h2 className="text-[15px] font-semibold">Відображення папки</h2>
        </div>
        <div className="space-y-4 p-4">
          <label className="flex cursor-pointer items-start gap-3">
            <Checkbox
              checked={showInline}
              onCheckedChange={(checked) => setShowInline(checked === true)}
            />
            <span>
              <span className="block text-sm font-medium">
                Показувати вміст папки на сторінці курсу
              </span>
              <span className="text-muted-foreground mt-1 block text-sm">
                Дочірні матеріали будуть видимі під рядком папки. Рядок папки в
                будь-якому разі відкриває окрему сторінку.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <Checkbox
              checked={showFolderDownloadButton}
              onCheckedChange={(checked) =>
                setShowFolderDownloadButton(checked === true)
              }
            />
            <span>
              <span className="block text-sm font-medium">
                Показувати кнопку для завантаження папки
              </span>
              <span className="text-muted-foreground mt-1 block text-sm">
                Кнопка дасть змогу завантажити всі файли папки.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3">
            <Checkbox
              checked={forceDownloadFiles}
              onCheckedChange={(checked) =>
                setForceDownloadFiles(checked === true)
              }
            />
            <span>
              <span className="block text-sm font-medium">
                Примусове завантаження файлів
              </span>
              <span className="text-muted-foreground mt-1 block text-sm">
                Файли завантажуватимуться на пристрій замість відкриття в новій
                вкладці для попереднього перегляду.
              </span>
            </span>
          </label>
        </div>
      </section>
      <section className="space-y-3 rounded-2xl border bg-card p-4 shadow-sm">
        <h2 className="text-[15px] font-semibold">Видимість матеріалу</h2>
        <label className="flex cursor-pointer items-start gap-3">
          <Checkbox
            checked={showOnCoursePage}
            onCheckedChange={(checked) => setShowOnCoursePage(checked === true)}
            className="mt-0.5"
          />
          <span>
            <span className="block text-sm font-medium">
              Показувати на сторінці курсу
            </span>
            <span className="text-muted-foreground mt-1 block text-sm">
              Якщо вимкнути, папка не відображатиметься в структурі курсу для
              здобувачів освіти, але залишиться видимою викладачам і
              адміністраторам.
            </span>
          </span>
        </label>
      </section>
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={saving || !title.trim()}
          onClick={() => void save()}
        >
          <Save className="size-4" aria-hidden="true" />
          Зберегти
        </Button>
      </div>
    </div>
  );
}

function UrlMaterialContent({ material }: { material: LessonMaterial }) {
  const url = isExternalUrl(material.url) ? material.url : null;
  return (
    <section className="space-y-3 rounded-xl border bg-card p-5">
      {material.description ? (
        <p className="text-muted-foreground text-base leading-6">
          {material.description}
        </p>
      ) : null}
      {url ? (
        <a
          href={url}
          target={material.openInNewTab === false ? "_self" : "_blank"}
          rel={
            material.openInNewTab === false ? undefined : "noopener noreferrer"
          }
          className="inline-flex h-10 items-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          Відкрити посилання{" "}
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      ) : (
        <p className="text-muted-foreground text-sm">
          Додайте адресу в налаштуваннях цього матеріалу.
        </p>
      )}
    </section>
  );
}

function UrlMaterialSettings({
  material,
  onSave,
}: {
  material: LessonMaterial;
  onSave: (changes: Partial<LessonMaterial>) => Promise<void>;
}) {
  const [title, setTitle] = React.useState(material.title);
  const [description, setDescription] = React.useState(
    material.description ?? "",
  );
  const [url, setUrl] = React.useState(material.url ?? "");
  const [openInNewTab, setOpenInNewTab] = React.useState(
    material.openInNewTab !== false,
  );
  const [showOnCoursePage, setShowOnCoursePage] = React.useState(
    material.showOnCoursePage !== false,
  );
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    setTitle(material.title);
    setDescription(material.description ?? "");
    setUrl(material.url ?? "");
    setOpenInNewTab(material.openInNewTab !== false);
    setShowOnCoursePage(material.showOnCoursePage !== false);
  }, [material]);

  const save = async () => {
    setSaving(true);
    await onSave({
      title,
      description,
      url: url.trim() || null,
      openInNewTab,
      showOnCoursePage,
    });
    setSaving(false);
  };

  return (
    <div className="space-y-4">
      <section className="overflow-hidden rounded-xl border bg-card">
        <h2 className="border-b px-5 py-3 font-semibold">Загальні</h2>
        <div className="space-y-4 p-5">
          <div className="space-y-2">
            <Label htmlFor="url-title">Назва посилання</Label>
            <Input
              id="url-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="url-description">Опис</Label>
            <Textarea
              id="url-description"
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="url-address">Адреса</Label>
            <Input
              id="url-address"
              type="url"
              placeholder="https://example.edu"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <Switch
                id="url-new-tab"
                checked={openInNewTab}
                onCheckedChange={setOpenInNewTab}
              />
              <Label htmlFor="url-new-tab">Відкривати в новій вкладці</Label>
            </div>
          </div>
        </div>
      </section>
      <section className="overflow-hidden rounded-xl border bg-card">
        <h2 className="border-b px-5 py-3 font-semibold">
          Видимість посилання
        </h2>
        <div className="space-y-3 p-5">
          <div className="flex items-center gap-3">
            <Switch
              id="url-visible"
              checked={showOnCoursePage}
              onCheckedChange={setShowOnCoursePage}
            />
            <Label htmlFor="url-visible">
              Показувати посилання на сторінці курсу
            </Label>
          </div>
          <p className="text-muted-foreground text-sm">
            Приховане посилання бачитимуть лише викладачі й адміністратори.
          </p>
        </div>
      </section>
      <div className="flex justify-end">
        <Button
          type="button"
          disabled={saving || !title.trim()}
          onClick={() => void save()}
        >
          <Save className="size-4" aria-hidden="true" />
          Зберегти
        </Button>
      </div>
    </div>
  );
}

export function CourseMaterialPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId = "", materialId = "" } = useParams<{
    courseId: string;
    materialId: string;
  }>();
  const numericCourseId = Number(courseId);
  const numericMaterialId = Number(materialId);
  const [searchParams, setSearchParams] = useSearchParams();
  const detail = useAsyncData(
    () => runtime.repository.getCourseDetail(numericCourseId),
    [runtime, numericCourseId],
  );
  const [material, setMaterial] = React.useState<LessonMaterial | null>(null);
  const canEdit = runtime.can(LMS_RESOURCES.course, "edit");
  const activeTab: MaterialTab =
    searchParams.get("tab") === "settings" && canEdit ? "settings" : "content";

  React.useEffect(() => {
    setMaterial(
      detail.data
        ? (findMaterial(detail.data.materials, numericMaterialId)?.node ?? null)
        : null,
    );
  }, [detail.data, numericMaterialId]);

  if (!runtime.can(LMS_RESOURCES.course, "read")) return <ForbiddenState />;
  if (detail.status === "loading")
    return <LoadingState label="Завантаження матеріалу…" />;
  if (detail.status === "error")
    return (
      <ErrorState description={detail.error?.message} onRetry={detail.reload} />
    );
  if (!detail.data || !material)
    return (
      <EmptyState
        title="Матеріал не знайдено"
        description="Можливо, його видалили або перемістили."
      />
    );
  if (!["file", "page", "folder", "url"].includes(material.kind)) {
    return <EmptyState title="Непідтримуваний тип матеріалу" />;
  }

  if (
    !canEdit &&
    ["folder", "url"].includes(material.kind) &&
    material.showOnCoursePage === false
  ) {
    return <ForbiddenState />;
  }

  const saveMaterial = async (changes: Partial<LessonMaterial>) => {
    try {
      const updated = await runtime.repository.updateMaterial(
        numericCourseId,
        numericMaterialId,
        changes,
      );
      if (!updated) throw new Error("Матеріал не знайдено");
      setMaterial(updated);
      toast.success("Матеріал збережено");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Не вдалося зберегти матеріал",
      );
    }
  };

  const changeTab = (tab: MaterialTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === "content") next.delete("tab");
    else next.set("tab", tab);
    setSearchParams(next);
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] space-y-4">
      <header className="flex flex-wrap items-start gap-2">
        <div className="flex flex-col items-start md:flex-row md:gap-2">
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label="До курсу"
            className="w-auto"
          >
            <Link to={`/lms/courses/${numericCourseId}`}>
              <ChevronLeft aria-hidden="true" />
              <span className="inline md:hidden">До курсу</span>
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-xl font-bold tracking-tight">
              {material.title}
            </h1>
            <p className="text-muted-foreground min-w-0 text-sm">
              {detail.data.course.title}
            </p>
          </div>
        </div>
      </header>

      {canEdit ? (
        <div
          className="assignment-tabs touch-pan-x overscroll-x-contain border-border flex h-10 gap-1 overflow-x-auto overflow-y-hidden border-b"
          role="tablist"
          aria-label="Вкладки матеріалу"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "content"}
            onClick={() => changeTab("content")}
            className={cn(
              "text-muted-foreground -mb-px flex h-10 shrink-0 items-center border-b-[3px] border-transparent px-4 text-sm font-semibold whitespace-nowrap",
              activeTab === "content"
                ? "border-primary text-primary"
                : "hover:text-foreground",
            )}
          >
            {material.kind === "folder"
              ? "Вміст папки"
              : material.kind === "url"
                ? "Посилання"
                : "Матеріал"}
          </button>
          {canEdit ? (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "settings"}
              onClick={() => changeTab("settings")}
              className={cn(
                "text-muted-foreground -mb-px flex h-10 shrink-0 items-center border-b-[3px] border-transparent px-4 text-sm font-semibold whitespace-nowrap",
                activeTab === "settings"
                  ? "border-primary text-primary"
                  : "hover:text-foreground",
              )}
            >
              Налаштування
            </button>
          ) : null}
        </div>
      ) : null}

      <div role="tabpanel">
        {activeTab === "settings" && canEdit ? (
          material.kind === "file" ? (
            <LectureMaterialSettings
              material={material}
              onSave={saveMaterial}
            />
          ) : material.kind === "page" ? (
            <RichTextMaterialSettings
              material={material}
              onSave={saveMaterial}
            />
          ) : material.kind === "folder" ? (
            <FolderMaterialSettings material={material} onSave={saveMaterial} />
          ) : (
            <UrlMaterialSettings material={material} onSave={saveMaterial} />
          )
        ) : material.kind === "file" ? (
          <LectureMaterialContent material={material} />
        ) : material.kind === "page" ? (
          <RichTextMaterialContent material={material} />
        ) : material.kind === "folder" ? (
          <FolderMaterialContent
            material={material}
            courseId={numericCourseId}
          />
        ) : (
          <UrlMaterialContent material={material} />
        )}
      </div>
    </div>
  );
}
