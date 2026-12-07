import { cn } from "@/lib/utils"

export function Progress({
  value,
  label,
  className,
}: {
  value: number
  label?: string
  className?: string
}) {
  const safeValue = Math.min(100, Math.max(0, Math.round(value)))

  return (
    <div className={cn("space-y-1.5", className)}>
      <div
        className="bg-muted h-1.5 w-full overflow-hidden rounded-full"
        role="progressbar"
        aria-valuenow={safeValue}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? "Виконання"}
      >
        <div className="bg-primary h-full rounded-full transition-[width]" style={{ width: `${safeValue}%` }} />
      </div>
      {label ? <p className="text-muted-foreground text-xs">{label}</p> : null}
    </div>
  )
}
