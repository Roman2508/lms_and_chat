import { ArrowLeft, Check, Save } from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";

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
import { Switch } from "@/components/ui/common/switch";
import { Textarea } from "@/components/ui/common/textarea";
import { ResponsiveDateTimeInput } from "../components/responsive-date-time-input";

type ReviewKey =
  | "attempt"
  | "right"
  | "marks"
  | "specific"
  | "general"
  | "answers";
type Settings = {
  name: string;
  description: string;
  showToStudents: boolean;
  openOn: boolean;
  closeOn: boolean;
  open: string;
  close: string;
  limitOn: boolean;
  limit: string;
  limitUnit: "min" | "h";
  overdue: "auto" | "grace" | "zero";
  grace: string;
  max: string;
  pass: string;
  attempts: string;
  method: "best" | "avg" | "first" | "last";
  perPage: string;
  navigation: "free" | "seq";
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  behavior: "deferred" | "immediate" | "adaptive";
  penalty: string;
  review: Record<ReviewKey, boolean[]>;
  fullscreen: boolean;
  proctoring: boolean;
  maxViolations: string;
};

const REVIEW_ROWS: { key: ReviewKey; label: string }[] = [
  { key: "attempt", label: "Спроба" },
  { key: "right", label: "Правильно / неправильно" },
  { key: "marks", label: "Бали" },
  { key: "specific", label: "Відгук до відповіді" },
  { key: "general", label: "Загальний відгук" },
  { key: "answers", label: "Правильна відповідь" },
];
const REVIEW_COLS = [
  "Під час спроби",
  "Одразу після",
  "Пізніше, поки тест відкритий",
  "Після закриття",
];
const initialSettings = (): Settings => ({
  name: "Основи інформатики",
  description:
    "Підсумковий тест до теми 1. Перевірте знання основ інформатики.",
  showToStudents: false,
  openOn: false,
  closeOn: false,
  open: "",
  close: "",
  limitOn: false,
  limit: "30",
  limitUnit: "min",
  overdue: "auto",
  grace: "5",
  max: "100",
  pass: "60",
  attempts: "1",
  method: "best",
  perPage: "10",
  navigation: "free",
  shuffleQuestions: false,
  shuffleAnswers: true,
  behavior: "deferred",
  penalty: "0.33",
  review: {
    attempt: [true, true, true, true],
    right: [false, true, true, true],
    marks: [false, true, true, true],
    specific: [false, true, true, true],
    general: [false, true, true, true],
    answers: [false, false, false, true],
  },
  fullscreen: false,
  proctoring: false,
  maxViolations: "3",
});

export function AssessmentSettingsPage({
  embedded = false,
  onContinue,
}: {
  embedded?: boolean;
  onContinue?: () => void;
} = {}) {
  const { courseId = "1", assessmentId = "3001" } = useParams<{
    courseId: string;
    assessmentId: string;
  }>();
  const navigate = useNavigate();
  const navigateQuestions = `/lms/courses/${courseId}/assessments/${assessmentId}/questions`;
  const [settings, setSettings] = React.useState<Settings>(initialSettings);
  const [savedSettings, setSavedSettings] =
    React.useState<Settings>(initialSettings);
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const dirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  const setField = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
  };
  const setReview = (key: ReviewKey, column: number, checked: boolean) => {
    setSettings((current) => ({
      ...current,
      review: {
        ...current.review,
        [key]: current.review[key].map((value, index) =>
          index === column ? checked : value,
        ),
      },
    }));
  };
  const setReviewColumn = (column: number, checked: boolean) => {
    setSettings((current) => ({
      ...current,
      review: Object.fromEntries(
        Object.entries(current.review).map(([key, values]) => [
          key,
          values.map((value, index) => (index === column ? checked : value)),
        ]),
      ) as Settings["review"],
    }));
  };
  const validate = () => {
    const next: Record<string, string> = {};
    if (!settings.name.trim()) next.name = "Вкажіть назву тесту.";
    if (
      settings.openOn &&
      settings.closeOn &&
      settings.open &&
      settings.close &&
      settings.close <= settings.open
    )
      next.close = "Час закриття має бути пізніше за час відкриття.";
    if (
      settings.limitOn &&
      (!Number.isFinite(Number(settings.limit)) || Number(settings.limit) < 1)
    )
      next.limit = "Тривалість має бути не менше 1.";
    if (
      settings.proctoring &&
      (!Number.isFinite(Number(settings.maxViolations)) ||
        Number(settings.maxViolations) < 1)
    )
      next["max-violations"] = "Вкажіть щонайменше одне порушення.";
    if (!Number.isFinite(Number(settings.max)) || Number(settings.max) < 1)
      next.max = "Максимальна оцінка має бути не менше 1.";
    if (!Number.isFinite(Number(settings.pass)) || Number(settings.pass) < 0)
      next.pass = "Прохідний бал не може бути від’ємним.";
    if (Number(settings.pass) > Number(settings.max))
      next.pass = "Прохідний бал не може перевищувати максимальну оцінку.";
    if (
      settings.behavior === "adaptive" &&
      (!Number.isFinite(Number(settings.penalty)) ||
        Number(settings.penalty) < 0 ||
        Number(settings.penalty) > 100)
    )
      next.penalty = "Вкажіть значення від 0 до 100%.";
    setErrors(next);
    return next;
  };
  const save = () => {
    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      const firstError = Object.keys(validationErrors)[0];
      if (firstError)
        document
          .getElementById(firstError)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      toast.error("Перевірте поля з помилками");
      return false;
    }
    setSavedSettings(settings);
    window.localStorage.setItem(
      `ems-assessment-settings-${assessmentId}`,
      JSON.stringify(settings),
    );
    toast.success("Налаштування тесту збережено локально");
    return true;
  };
  const saveAndContinue = () => {
    if (!save()) return;
    if (embedded) onContinue?.();
    else navigate(navigateQuestions);
  };
  const cancelChanges = () => {
    setSettings(savedSettings);
    setErrors({});
  };
  React.useEffect(() => {
    const stored = window.localStorage.getItem(
      `ems-assessment-settings-${assessmentId}`,
    );
    if (!stored) return;
    try {
      const {
        showDescription: legacyShowDescription,
        ...storedSettings
      } = JSON.parse(stored) as Partial<Settings> & {
        showDescription?: boolean;
      };
      const parsed = {
        ...initialSettings(),
        ...storedSettings,
        showToStudents:
          storedSettings.showToStudents ?? legacyShowDescription ?? false,
        openOn: storedSettings.openOn ?? Boolean(storedSettings.open),
        closeOn: storedSettings.closeOn ?? Boolean(storedSettings.close),
      } as Settings;
      setSettings(parsed);
      setSavedSettings(parsed);
    } catch {
      window.localStorage.removeItem(`ems-assessment-settings-${assessmentId}`);
    }
  }, [assessmentId]);

  const fieldError = (key: string) =>
    errors[key] ? (
      <p className="text-sm text-destructive">{errors[key]}</p>
    ) : null;
  const selectField = (
    id: string,
    label: string,
    value: string,
    onValueChange: (value: string) => void,
    options: [string, string][],
    errorKey?: string,
  ) => (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger
          id={id}
          aria-invalid={Boolean(errorKey && errors[errorKey])}
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([key, text]) => (
            <SelectItem key={key} value={key}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {errorKey && fieldError(errorKey)}
    </div>
  );
  const toggleField = (
    id: string,
    label: string,
    checked: boolean,
    onCheckedChange: (checked: boolean) => void,
    help?: string,
  ) => (
    <div className="flex items-start gap-2">
      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className="mt-0.5 shrink-0"
      />
      <div>
        <Label htmlFor={id} className="cursor-pointer">
          {label}
        </Label>
        {help && <p className="mt-0.5 text-xs text-muted-foreground">{help}</p>}
      </div>
    </div>
  );

  const PageContainer = embedded ? "div" : "main";
  return (
    <PageContainer
      className={embedded ? "w-full space-y-5" : "w-full space-y-5 pb-10"}
    >
      {!embedded && (
        <>
          <header className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight">
                  {settings.name}
                </h1>
                <BadgeStatus />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">
                Фармакологія · Тема 1
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link to={`/lms/courses/${courseId}`}>
                <ArrowLeft /> До курсу
              </Link>
            </Button>
          </header>
          <nav aria-label="Сторінки тесту" className="flex gap-1 border-b">
            <span className="border-primary text-primary -mb-px border-b-2 px-3 py-2 text-sm font-medium">
              Налаштування
            </span>
            <Link
              to={navigateQuestions}
              className="text-muted-foreground hover:text-foreground px-3 py-2 text-sm"
            >
              Питання
            </Link>
            <Link
              to={`/lms/courses/${courseId}/assessments/${assessmentId}`}
              className="text-muted-foreground hover:text-foreground px-3 py-2 text-sm"
            >
              Попередній перегляд
            </Link>
          </nav>
        </>
      )}
      <div className="min-w-0">
        <form
          className="min-w-0 space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <section
            id="settings-general"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Загальні</h2>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="name">Назва тесту</Label>
                <Input
                  id="name"
                  value={settings.name}
                  onChange={(e) => setField("name", e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                />
                {fieldError("name")}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="description">Опис</Label>
                <Textarea
                  id="description"
                  rows={3}
                  value={settings.description}
                  onChange={(e) => setField("description", e.target.value)}
                />
              </div>
            </div>
          </section>

          <section
            id="settings-visibility"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Видимість курсу</h2>
            </div>
            <div className="p-4">
              {toggleField(
                "show-course-to-students",
                "Показувати курс студентам",
                settings.showToStudents,
                (value) => setField("showToStudents", value),
              )}
            </div>
          </section>

          <section
            id="settings-time"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Час</h2>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-2 text-sm font-medium">
                  <Switch
                    id="open-enabled"
                    checked={settings.openOn}
                    onCheckedChange={(value) => setField("openOn", value)}
                  />
                  <span>Відкрити з</span>
                </label>
                <ResponsiveDateTimeInput
                  id="open"
                  type="datetime-local"
                  value={settings.open}
                  onChange={(value) => setField("open", value)}
                  disabled={!settings.openOn}
                />
              </div>
              <div className="space-y-1.5">
                <label className="inline-flex items-center gap-2 text-sm font-medium">
                  <Switch
                    id="close-enabled"
                    checked={settings.closeOn}
                    onCheckedChange={(value) => setField("closeOn", value)}
                  />
                  <span>Закрити після</span>
                </label>
                <ResponsiveDateTimeInput
                  id="close"
                  type="datetime-local"
                  value={settings.close}
                  onChange={(value) => setField("close", value)}
                  disabled={!settings.closeOn}
                  aria-invalid={Boolean(errors.close)}
                />
                {fieldError("close")}
              </div>
              <div className="sm:col-span-2">
                <label className="inline-flex items-center gap-2">
                  <Switch
                    id="limit-on"
                    checked={settings.limitOn}
                    onCheckedChange={(value) => setField("limitOn", value)}
                  />
                  <span className="text-sm font-medium">
                    Обмежити час на спробу
                  </span>
                </label>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="time-limit">Тривалість</Label>
                <div className="flex gap-2">
                  <Input
                    id="time-limit"
                    type="number"
                    min="1"
                    value={settings.limit}
                    disabled={!settings.limitOn}
                    onChange={(e) => setField("limit", e.target.value)}
                    aria-invalid={Boolean(errors.limit)}
                    className="max-w-36"
                  />
                  <Select
                    value={settings.limitUnit}
                    onValueChange={(value) =>
                      setField("limitUnit", value as Settings["limitUnit"])
                    }
                    disabled={!settings.limitOn}
                  >
                    <SelectTrigger aria-label="Одиниця часу" className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="min">хвилин</SelectItem>
                      <SelectItem value="h">годин</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {fieldError("limit")}
              </div>
              {selectField(
                "overdue",
                "Коли час вичерпано",
                settings.overdue,
                (value) => setField("overdue", value as Settings["overdue"]),
                [
                  ["auto", "Спроба надсилається автоматично"],
                  ["grace", "Додатковий час для надсилання"],
                  ["zero", "Незавершена спроба не зараховується"],
                ],
              )}
              {settings.overdue === "grace" && (
                <div className="space-y-1.5">
                  <Label htmlFor="grace">Додатковий час, хвилин</Label>
                  <Input
                    id="grace"
                    type="number"
                    min="1"
                    value={settings.grace}
                    onChange={(e) => setField("grace", e.target.value)}
                    className="max-w-36"
                  />
                </div>
              )}
            </div>
          </section>

          <section
            id="settings-grade"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Оцінка</h2>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="max">Максимальна оцінка</Label>
                <Input
                  id="max"
                  type="number"
                  min="1"
                  value={settings.max}
                  onChange={(e) => setField("max", e.target.value)}
                  aria-invalid={Boolean(errors.max)}
                />
                {fieldError("max")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pass">Прохідний бал</Label>
                <Input
                  id="pass"
                  type="number"
                  min="0"
                  value={settings.pass}
                  onChange={(e) => setField("pass", e.target.value)}
                  aria-invalid={Boolean(errors.pass)}
                />
                <p className="text-xs text-muted-foreground">
                  Поріг, нижче якого тест не зараховується.
                </p>
                {fieldError("pass")}
              </div>
              {selectField(
                "attempts",
                "Кількість спроб",
                settings.attempts,
                (value) => setField("attempts", value),
                [
                  ["0", "Необмежено"],
                  ["1", "1"],
                  ["2", "2"],
                  ["3", "3"],
                  ["5", "5"],
                ],
              )}
              {selectField(
                "method",
                "Підсумкова оцінка за спроби",
                settings.method,
                (value) => setField("method", value as Settings["method"]),
                [
                  ["best", "Найвища оцінка"],
                  ["avg", "Середня оцінка"],
                  ["first", "Перша спроба"],
                  ["last", "Остання спроба"],
                ],
              )}
            </div>
          </section>

          <section
            id="settings-structure"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Структура</h2>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              {selectField(
                "per-page",
                "Питань на сторінці",
                settings.perPage,
                (value) => setField("perPage", value),
                [
                  ["1", "1"],
                  ["2", "2"],
                  ["3", "3"],
                  ["5", "5"],
                  ["10", "10"],
                  ["0", "Усі на одній"],
                ],
              )}
              {selectField(
                "navigation",
                "Навігація",
                settings.navigation,
                (value) =>
                  setField("navigation", value as Settings["navigation"]),
                [
                  ["free", "Вільна — можна повертатися до питань"],
                  ["seq", "Послідовна — без повернення назад"],
                ],
              )}
              <div className="sm:col-span-2">
                {toggleField(
                  "shuffle-question-order",
                  "Перемішувати порядок питань",
                  settings.shuffleQuestions,
                  (value) => setField("shuffleQuestions", value),
                  "Кожен студент бачитиме питання в іншому порядку.",
                )}
              </div>
            </div>
          </section>

          <section
            id="settings-behavior"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Поведінка питань</h2>
            </div>
            <div className="grid gap-4 p-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                {toggleField(
                  "shuffle-answers",
                  "Перемішувати варіанти відповідей",
                  settings.shuffleAnswers,
                  (value) => setField("shuffleAnswers", value),
                  "Працює для питань із вибором та встановленням відповідності.",
                )}
              </div>
              <div className="sm:col-span-2">
                {selectField(
                  "behavior",
                  "Режим оцінювання",
                  settings.behavior,
                  (value) =>
                    setField("behavior", value as Settings["behavior"]),
                  [
                    [
                      "deferred",
                      "Відкладене оцінювання (результат після завершення)",
                    ],
                    ["immediate", "Негайний відгук після кожної відповіді"],
                    ["adaptive", "Адаптивний режим (кілька спроб на питання)"],
                  ],
                )}
              </div>
              {settings.behavior === "adaptive" && (
                <div className="space-y-1.5">
                  <Label htmlFor="penalty">
                    Штраф за кожну повторну спробу, %
                  </Label>
                  <Input
                    id="penalty"
                    type="number"
                    min="0"
                    max="100"
                    value={settings.penalty}
                    onChange={(e) => setField("penalty", e.target.value)}
                    aria-invalid={Boolean(errors.penalty)}
                  />
                  {fieldError("penalty")}
                </div>
              )}
            </div>
          </section>

          <section
            id="settings-review"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Перегляд результатів</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Що студент може бачити в різні моменти після спроби.
              </p>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr>
                    <th className="border-b p-2 text-left font-medium">
                      Що показувати
                    </th>
                    {REVIEW_COLS.map((column) => (
                      <th
                        key={column}
                        className="border-b p-1 2xs:p-2 text-center text-xs font-medium text-muted-foreground"
                      >
                        {column}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {REVIEW_ROWS.map((row) => (
                    <tr key={row.key}>
                      <th className="border-b p-2 font-medium">
                        <p className="text-left">{row.label}</p>
                      </th>
                      {REVIEW_COLS.map((column, index) => (
                        <td
                          key={`${row.key}-${column}`}
                          className="border-b p-2 text-center"
                        >
                          <Checkbox
                            aria-label={`${row.label}: ${column}`}
                            checked={settings.review[row.key][index]}
                            onCheckedChange={(checked) =>
                              setReview(row.key, index, checked === true)
                            }
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <th className="p-2 text-left font-medium text-muted-foreground">
                      <p className="text-left">Усі в колонці</p>
                    </th>
                    {REVIEW_COLS.map((column, index) => (
                      <td key={`all-${column}`} className="p-2 text-center">
                        <Checkbox
                          aria-label={`${settings.review.attempt[index] && settings.review.right[index] && settings.review.marks[index] && settings.review.specific[index] && settings.review.general[index] && settings.review.answers[index] ? "Вимкнути" : "Увімкнути"} всі параметри: ${column}`}
                          checked={REVIEW_ROWS.every(
                            (row) => settings.review[row.key][index],
                          )}
                          onCheckedChange={(checked) =>
                            setReviewColumn(index, checked === true)
                          }
                        />
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section
            id="settings-proctoring"
            className="scroll-mt-24 rounded-xl border bg-card"
          >
            <div className="border-b px-4 py-3">
              <h2 className="font-semibold">Прокторинг</h2>
            </div>
            <div className="space-y-5 p-4">
              <div>
                {toggleField(
                  "fullscreen",
                  "Повноекранний режим",
                  settings.fullscreen,
                  (value) => setField("fullscreen", value),
                  "Тест відкривається на весь екран; виходи з нього й перемикання вкладок відображатимуться в результатах. На iPhone враховуються лише перемикання вкладок.",
                )}
              </div>
              <div>
                {toggleField(
                  "proctoring",
                  "Увімкнути прокторинг",
                  settings.proctoring,
                  (value) => setField("proctoring", value),
                  "Прокторинг відстежує виходи зі сторінки тесту. Якщо здобувач освіти перевищить дозволений ліміт порушень, тест завершиться автоматично.",
                )}
              </div>
              {settings.proctoring && (
                <div className="max-w-sm space-y-1.5">
                  <Label htmlFor="max-violations">
                    Максимально дозволена кількість порушень
                  </Label>
                  <Input
                    id="max-violations"
                    type="number"
                    min="1"
                    step="1"
                    value={settings.maxViolations}
                    onChange={(event) =>
                      setField("maxViolations", event.target.value)
                    }
                    aria-invalid={Boolean(errors["max-violations"])}
                  />
                  {fieldError("max-violations")}
                </div>
              )}
            </div>
          </section>
        </form>
      </div>
      {dirty && (
        <footer className="bg-foreground text-background sticky bottom-3 z-20 flex w-full flex-wrap items-center justify-between gap-3 rounded-[14px] px-4 py-3 shadow-lg transition-all">
          <span className="text-sm">Є незбережені зміни</span>
          <span className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="bg-card text-card-foreground hover:bg-muted"
              onClick={cancelChanges}
            >
              Скасувати
            </Button>
            <Button
              type="button"
              variant="outline"
              className="bg-card text-card-foreground hover:bg-muted"
              onClick={save}
            >
              <Save /> Зберегти
            </Button>
            <Button type="button" onClick={saveAndContinue}>
              <Check />{" "}
              {embedded
                ? "Зберегти й перейти до питань"
                : "Зберегти й перейти до питань"}
            </Button>
          </span>
        </footer>
      )}
    </PageContainer>
  );
}

function BadgeStatus() {
  return (
    <span className="inline-flex items-center rounded-full border border-warning-border bg-warning-background px-2 py-0.5 text-xs font-medium text-warning">
      Сховано від студентів
    </span>
  );
}
