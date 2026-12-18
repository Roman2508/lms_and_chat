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

export function AssessmentQuestionSettingsBar({
  itemCount,
  totalPoints,
  maxTestPoints,
  onMaxTestPointsChange,
  perPage,
  onPerPageChange,
  shuffle,
  onShuffleChange,
  pagesEnabled,
  onPagesEnabledChange,
}: {
  itemCount: number;
  totalPoints: number;
  maxTestPoints: string;
  onMaxTestPointsChange: (value: string) => void;
  perPage: string;
  onPerPageChange: (value: string) => void;
  shuffle: boolean;
  onShuffleChange: (value: boolean) => void;
  pagesEnabled: boolean;
  onPagesEnabledChange: (value: boolean) => void;
}) {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-xl border bg-card px-4 py-3 sm:flex sm:flex-col sm:gap-4 xl:gap-6 md:flex-row">
      <div className="contents sm:flex sm:min-w-0 sm:flex-1 gap-4 xl:gap-8 md:flex-wrap items-center">
        <div className="min-w-0 w-[calc(50%_-_0.5rem)] space-y-1.5 sm:w-auto">
          <Label htmlFor="test-max-points" className="text-xs sm:text-sm">
            <span className="hidden xl:inline">Максимальна оцінка</span>
            <span className="inline xl:hidden">Макс. оцінка</span>
          </Label>
          <div className="flex min-w-0 items-center gap-2">
            <Input
              id="test-max-points"
              type="number"
              min="0.01"
              step="any"
              value={maxTestPoints}
              onChange={(event) => onMaxTestPointsChange(event.target.value)}
              className="h-9 min-w-0 flex-1 sm:w-24 sm:flex-none"
            />
            <span className="text-sm text-muted-foreground hidden lg:inline-flex">
              балів
            </span>
          </div>
        </div>

        <div className="min-w-0 w-[calc(50%_-_0.5rem)] space-y-1.5 sm:w-auto">
          <Label htmlFor="questions-per-page" className="text-xs sm:text-sm">
            На сторінці
          </Label>
          <Select value={perPage} onValueChange={onPerPageChange}>
            <SelectTrigger
              id="questions-per-page"
              className="!h-9 w-full sm:w-24"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[
                ["1", "1"],
                ["2", "2"],
                ["3", "3"],
                ["5", "5"],
                ["10", "10"],
                ["20", "20"],
                ["all", "Усі"],
              ].map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="min-w-0 w-full space-y-2 sm:w-auto">
          <div className="flex min-w-0 items-center gap-2 self-start pb-0 sm:self-end sm:pb-2 mt-2">
            <Switch
              id="shuffle-questions"
              className="h-6 w-[42px] shrink-0 md:h-[1.15rem] md:w-8"
              thumbClassName="size-[18px] data-[state=unchecked]:translate-x-[3px] data-[state=checked]:translate-x-[21px] md:size-4 md:data-[state=unchecked]:translate-x-0 md:data-[state=checked]:translate-x-[calc(100%-2px)]"
              checked={shuffle}
              onCheckedChange={onShuffleChange}
            />
            <Label htmlFor="shuffle-questions" className="min-w-0">
              Перемішувати питання
            </Label>
          </div>

          <div className="flex min-w-0 items-center gap-2 self-start pb-0 sm:self-end sm:pb-2 mt-2">
            <Switch
              id="pages-mode"
              className="h-6 w-[42px] shrink-0 md:h-[1.15rem] md:w-8"
              thumbClassName="size-[18px] data-[state=unchecked]:translate-x-[3px] data-[state=checked]:translate-x-[21px] md:size-4 md:data-[state=unchecked]:translate-x-0 md:data-[state=checked]:translate-x-[calc(100%-2px)]"
              checked={pagesEnabled}
              onCheckedChange={onPagesEnabledChange}
            />
            <Label htmlFor="pages-mode" className="min-w-0">
              Налаштувати сторінки
            </Label>
          </div>
        </div>
      </div>

      <div className="contents sm:flex sm:w-full sm:gap-6 sm:py-1 md:w-auto">
        <div className="flex w-full gap-2 md:w-auto">
          <div className="min-w-0 flex-1 rounded-lg border border-border bg-neutral-soft p-3 md:w-20 md:flex-none xl:w-35">
            <strong className="text-xl">{itemCount}</strong>
            <div className="text-sm text-muted-foreground">
              кількість питань
            </div>
          </div>
          <div className="min-w-0 flex-1 rounded-lg border border-border bg-neutral-soft p-3 md:w-20 md:flex-none xl:w-35">
            <strong className="text-xl">{totalPoints}</strong>
            <div className="text-sm text-muted-foreground">сума балів</div>
          </div>
        </div>
      </div>
    </section>
  );
}
