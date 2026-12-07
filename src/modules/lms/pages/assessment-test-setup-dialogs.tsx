import { Radio } from "lucide-react";
import * as React from "react";

import { Button } from "@/components/ui/common/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/common/dialog";
import { Input } from "@/components/ui/common/input";
import { Label } from "@/components/ui/common/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/common/select";
import { Switch } from "@/components/ui/common/switch";

export type LiveSettings = {
  score: string;
  shuffleQuestions: boolean;
  shuffleAnswers: boolean;
  immediateFeedback: boolean;
  fullscreen: boolean;
};

export type HomeworkSchedule = {
  open: string;
  close: string;
  periodOn: boolean;
  attemptsOn: boolean;
  attempts: string;
  limitOn: boolean;
  limit: string;
};

type SettingsProps = {
  liveSettings: LiveSettings;
  setLiveSettings: React.Dispatch<React.SetStateAction<LiveSettings>>;
  error: string;
};

const settingOptions = [
  [
    "shuffleQuestions",
    "Перемішати запитання",
    "У кожного здобувача освіти буде випадковий порядок запитань.",
  ],
  [
    "shuffleAnswers",
    "Перемішати варіанти відповідей",
    "У кожного здобувача освіти буде випадковий порядок варіантів відповіді",
  ],
  [
    "immediateFeedback",
    "Одразу показувати, правильно чи ні",
    "Інакше учень дізнається результат лише наприкінці",
  ],
  [
    "fullscreen",
    "Повноекранний режим",
    "Тест відкривається на весь екран; виходи з нього й перемикання вкладок ви побачите в результатах. На iPhone рахуються лише перемикання",
  ],
] as const;

function TestSettingsFields({
  liveSettings,
  setLiveSettings,
  error,
  prefix,
}: SettingsProps & { prefix: "homework" | "live" }) {
  return (
    <>
      <section>
        <div className="space-y-2">
          <Label htmlFor={`${prefix}-score`} className="inline-block">
            Максимальна оцінка за тест
          </Label>
          <div className="flex max-w-40 items-center gap-2">
            <Input
              id={`${prefix}-score`}
              type="number"
              min="1"
              step="any"
              value={liveSettings.score}
              onChange={(event) =>
                setLiveSettings((value) => ({
                  ...value,
                  score: event.target.value,
                }))
              }
            />
            <span className="text-sm text-muted-foreground">балів</span>
          </div>
        </div>
      </section>
      <section className="space-y-1">
        <h3 className="mb-2 font-semibold">Налаштування</h3>
        {settingOptions.map(([key, label, help]) => (
          <div
            key={key}
            className="flex items-start justify-between gap-4 border-t py-3 first:border-t-0"
          >
            <div className="space-y-1">
              <Label htmlFor={`${prefix}-${key}`} className="cursor-pointer">
                {label}
              </Label>
              {help && (
                <p className="max-w-md text-xs text-muted-foreground">{help}</p>
              )}
            </div>
            <Switch
              id={`${prefix}-${key}`}
              checked={liveSettings[key]}
              onCheckedChange={(checked) =>
                setLiveSettings((value) => ({ ...value, [key]: checked }))
              }
            />
          </div>
        ))}
      </section>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}

type HomeworkDialogProps = SettingsProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
  schedule: HomeworkSchedule;
  setSchedule: React.Dispatch<React.SetStateAction<HomeworkSchedule>>;
  onClearPeriod: () => void;
  recipients: { id: string; label: string }[];
  selectedRecipient: string;
  onRecipientChange: (recipientId: string) => void;
};

export function HomeworkSetupDialog({
  open,
  onOpenChange,
  onSubmit,
  schedule,
  setSchedule,
  onClearPeriod,
  recipients,
  selectedRecipient,
  onRecipientChange,
  liveSettings,
  setLiveSettings,
  error,
}: HomeworkDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl px-0">
        <form onSubmit={onSubmit} className="space-y-5">
          <DialogHeader className="border-b pb-4 px-4">
            <DialogTitle>
              {schedule.open && schedule.close
                ? "Налаштування доступу до тесту"
                : "Запланувати доступ до тесту"}
            </DialogTitle>
          </DialogHeader>
          <div className="max-h-[calc(90vh-150px)] space-y-5 overflow-y-auto px-4 py-4 !mt-0">
            <section className="space-y-2">
              <Label htmlFor="homework-recipient">Відкрити доступ для</Label>
              <Select value={selectedRecipient} onValueChange={onRecipientChange}>
                <SelectTrigger id="homework-recipient" className="w-full">
                  <SelectValue placeholder="Оберіть отримувачів" />
                </SelectTrigger>
                <SelectContent>
                  {recipients.map((recipient) => (
                    <SelectItem key={recipient.id} value={recipient.id}>
                      {recipient.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </section>
            <TestSettingsFields
              liveSettings={liveSettings}
              setLiveSettings={setLiveSettings}
              error=""
              prefix="homework"
            />
            <section className="space-y-1 border-t pt-4 !m-0">
              <h3 className="my-2 font-semibold">Доступність і спроби</h3>
              <div className="flex items-start justify-between gap-4 border-t py-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="homework-attempts-toggle"
                    className="cursor-pointer"
                  >
                    Обмежити спроби
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Якщо вимкнено, кількість спроб необмежена.
                  </p>
                </div>
                <Switch
                  id="homework-attempts-toggle"
                  checked={schedule.attemptsOn}
                  onCheckedChange={(checked) =>
                    setSchedule((value) => ({ ...value, attemptsOn: checked }))
                  }
                />
              </div>
              {schedule.attemptsOn && (
                <div className="space-y-2 pb-3">
                  <Label htmlFor="homework-attempts">Кількість спроб</Label>
                  <Input
                    id="homework-attempts"
                    type="number"
                    min="1"
                    step="1"
                    className="max-w-40"
                    value={schedule.attempts}
                    onChange={(event) =>
                      setSchedule((value) => ({
                        ...value,
                        attempts: event.target.value,
                      }))
                    }
                  />
                </div>
              )}
              <div className="flex items-start justify-between gap-4 border-t py-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="homework-limit-toggle"
                    className="cursor-pointer"
                  >
                    Обмежити час на одну спробу
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Кожна спроба матиме окремий ліміт часу.
                  </p>
                </div>
                <Switch
                  id="homework-limit-toggle"
                  checked={schedule.limitOn}
                  onCheckedChange={(checked) =>
                    setSchedule((value) => ({ ...value, limitOn: checked }))
                  }
                />
              </div>
              {schedule.limitOn && (
                <div className="space-y-2 pb-3">
                  <Label htmlFor="homework-time-limit">
                    Час на одну спробу, хвилин
                  </Label>
                  <Input
                    id="homework-time-limit"
                    type="number"
                    min="1"
                    step="1"
                    className="max-w-40"
                    value={schedule.limit}
                    onChange={(event) =>
                      setSchedule((value) => ({
                        ...value,
                        limit: event.target.value,
                      }))
                    }
                  />
                </div>
              )}
              <div className="flex items-start justify-between gap-4 border-t py-3">
                <div className="space-y-1">
                  <Label
                    htmlFor="homework-period-toggle"
                    className="cursor-pointer"
                  >
                    Обмежити період доступу
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Тест буде доступний лише у вибраний проміжок часу.
                  </p>
                </div>
                <Switch
                  id="homework-period-toggle"
                  checked={schedule.periodOn}
                  onCheckedChange={(checked) =>
                    setSchedule((value) => ({ ...value, periodOn: checked }))
                  }
                />
              </div>
              {schedule.periodOn && (
                <div className="grid gap-3 border-t pt-3 pb-6 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="homework-open">Відкрити з</Label>
                    <Input
                      id="homework-open"
                      type="datetime-local"
                      value={schedule.open}
                      onChange={(event) =>
                        setSchedule((value) => ({
                          ...value,
                          open: event.target.value,
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="homework-close">Закрити після</Label>
                    <Input
                      id="homework-close"
                      type="datetime-local"
                      value={schedule.close}
                      onChange={(event) =>
                        setSchedule((value) => ({
                          ...value,
                          close: event.target.value,
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </section>
          </div>
          {error && (
            <p role="alert" className="px-4 text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="border-t pt-4 px-4 !mt-0">
            {schedule.open && schedule.close && (
              <Button
                type="button"
                variant="destructiveOutline"
                className="me-auto"
                onClick={onClearPeriod}
              >
                Прибрати період
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Скасувати
            </Button>
            <Button type="submit">Зберегти налаштування</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

type LiveDialogProps = SettingsProps & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: React.FormEventHandler<HTMLFormElement>;
};

export function LiveSetupDialog({
  open,
  onOpenChange,
  onSubmit,
  liveSettings,
  setLiveSettings,
  error,
}: LiveDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl px-0">
        <form onSubmit={onSubmit} className="space-y-5">
          <DialogHeader className="border-b pb-4 px-4">
            <DialogTitle>Налаштування тестування в реальному часі</DialogTitle>
          </DialogHeader>
          <div className="p-4 max-h-[calc(90vh-150px)] space-y-5 overflow-y-auto !m-0">
            {/* <h3 className="font-semibold">Оцінка</h3> */}
            <TestSettingsFields
              liveSettings={liveSettings}
              setLiveSettings={setLiveSettings}
              error={error}
              prefix="live"
            />
          </div>
          <DialogFooter className="border-t pt-4 px-4 !mt-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Скасувати
            </Button>
            <Button type="submit">
              <Radio /> Почати тестування
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
