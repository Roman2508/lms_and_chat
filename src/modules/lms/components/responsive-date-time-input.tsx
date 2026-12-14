import * as React from "react"
import { CalendarDays, ChevronDown } from "lucide-react"

import { Button } from "@/components/ui/common/button"
import { Calendar } from "@/components/ui/common/calendar"
import { Input } from "@/components/ui/common/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/common/popover"
import { cn } from "@/lib/utils"

type DateInputMode = "date" | "datetime-local"

type ResponsiveDateTimeInputProps = {
  id?: string
  type: DateInputMode
  value: string
  onChange: (value: string) => void
  onBlur?: () => void
  disabled?: boolean
  required?: boolean
  "aria-label"?: string
  "aria-invalid"?: boolean
  className?: string
}

function parseLocalValue(value: string) {
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/,
  )
  if (!match) return undefined

  return new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(match[4] ?? 0),
    Number(match[5] ?? 0),
  )
}

function formatLocalValue(date: Date, mode: DateInputMode, hours = 0, minutes = 0) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  const dateValue = `${year}-${month}-${day}`
  if (mode === "date") return dateValue

  return `${dateValue}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

function formatDateLabel(date: Date) {
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date)
}

export function ResponsiveDateTimeInput({
  id,
  type,
  value,
  onChange,
  onBlur,
  disabled,
  required,
  "aria-label": ariaLabel,
  "aria-invalid": ariaInvalid,
  className,
}: ResponsiveDateTimeInputProps) {
  const isAndroid =
    typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent)
  const [useNativePicker, setUseNativePicker] = React.useState(false)
  const [popoverOpen, setPopoverOpen] = React.useState(false)
  const selectedDate = parseLocalValue(value)
  const [hours, setHours] = React.useState(
    String(selectedDate?.getHours() ?? 9).padStart(2, "0"),
  )
  const [minutes, setMinutes] = React.useState(
    String(selectedDate?.getMinutes() ?? 0).padStart(2, "0"),
  )

  React.useEffect(() => {
    const mediaQuery = window.matchMedia(
      "(pointer: coarse) and (hover: none), (max-width: 767px)",
    )
    const updatePicker = () => setUseNativePicker(mediaQuery.matches)
    updatePicker()
    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener("change", updatePicker)
      return () => mediaQuery.removeEventListener("change", updatePicker)
    }

    mediaQuery.addListener(updatePicker)
    return () => mediaQuery.removeListener(updatePicker)
  }, [])

  React.useEffect(() => {
    setHours(String(selectedDate?.getHours() ?? 9).padStart(2, "0"))
    setMinutes(String(selectedDate?.getMinutes() ?? 0).padStart(2, "0"))
  }, [value])

  if (useNativePicker) {
    return (
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel}
        aria-invalid={ariaInvalid}
        className={cn(
          "box-border w-full min-w-0 max-w-full px-0",
          isAndroid && "android-native-date-time-input",
          className,
        )}
      />
    )
  }

  const updateTime = (nextHours: string, nextMinutes: string) => {
    setHours(nextHours)
    setMinutes(nextMinutes)
    if (!selectedDate) return

    onChange(formatLocalValue(selectedDate, type, Number(nextHours), Number(nextMinutes)))
  }

  const selectDate = (date?: Date) => {
    if (!date) return
    onChange(formatLocalValue(date, type, Number(hours), Number(minutes)))
    if (type === "date") setPopoverOpen(false)
  }

  return (
    <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-invalid={ariaInvalid}
          aria-haspopup="dialog"
          aria-expanded={popoverOpen}
          onBlur={onBlur}
          className={`w-full min-w-0 justify-start gap-2 text-left font-normal ${className ?? ""}`}
        >
          <CalendarDays className="text-muted-foreground size-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0 truncate">
            {selectedDate
              ? type === "date"
                ? formatDateLabel(selectedDate)
                : `${formatDateLabel(selectedDate)} · ${hours}:${minutes}`
              : type === "date"
                ? "Оберіть дату"
                : "Оберіть дату й час"}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto max-w-[calc(100vw-2rem)] p-3">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={selectDate}
          initialFocus
        />
        {type === "datetime-local" ? (
          <div className="space-y-3 border-t pt-3">
            <p className="text-sm font-medium">Час</p>
            <div className="grid grid-cols-2 gap-3">
              <label className="relative block">
                <span className="sr-only">Година</span>
                <select
                  aria-label="Година"
                  value={hours}
                  onChange={(event) => updateTime(event.target.value, minutes)}
                  className="bg-neutral-light hover:bg-neutral-soft border-border focus-visible:border-primary focus-visible:ring-primary-soft dark:bg-input-soft dark:hover:bg-input-soft-hover flex h-10 w-full cursor-pointer appearance-none items-center justify-between gap-2 rounded-md border px-3 py-2 pr-9 text-sm outline-none focus-visible:ring-4"
                >
                  {Array.from({ length: 24 }, (_, hour) =>
                    String(hour).padStart(2, "0"),
                  ).map((hour) => (
                    <option key={hour} value={hour}>
                      {hour}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
                />
              </label>
              <label className="relative block">
                <span className="sr-only">Хвилина</span>
                <select
                  aria-label="Хвилина"
                  value={minutes}
                  onChange={(event) => updateTime(hours, event.target.value)}
                  className="bg-neutral-light hover:bg-neutral-soft border-border focus-visible:border-primary focus-visible:ring-primary-soft dark:bg-input-soft dark:hover:bg-input-soft-hover flex h-10 w-full cursor-pointer appearance-none items-center justify-between gap-2 rounded-md border px-3 py-2 pr-9 text-sm outline-none focus-visible:ring-4"
                >
                  {Array.from({ length: 60 }, (_, minute) =>
                    String(minute).padStart(2, "0"),
                  ).map((minute) => (
                    <option key={minute} value={minute}>
                      {minute}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
                />
              </label>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={() => {
                  onChange("")
                  setPopoverOpen(false)
                }}
              >
                Очистити
              </Button>
              <Button
                type="button"
                className="flex-1"
                onClick={() => setPopoverOpen(false)}
              >
                Готово
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="mt-2 w-full"
            onClick={() => {
              onChange("")
              setPopoverOpen(false)
            }}
          >
            Очистити дату
          </Button>
        )}
      </PopoverContent>
    </Popover>
  )
}
