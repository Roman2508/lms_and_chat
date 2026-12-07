import { cn } from "@/lib/utils"

/**
 * Кільце прогресу — блок `.ring` референсу.
 */
export function ProgressRing({
  value,
  className,
}: {
  value: number
  className?: string
}) {
  const safe = Math.min(100, Math.max(0, Math.round(value)))

  return (
    <div
      className={cn(
        "bg-muted mx-auto grid size-24 place-items-center rounded-full",
        className,
      )}
      style={{
        background: `conic-gradient(rgb(var(--primary)) ${safe * 1}%, rgb(var(--muted)) 0)`,
      }}
      role="img"
      aria-label={`Виконано ${safe}%`}
    >
      <span className="bg-card grid size-[74px] place-items-center rounded-full text-xl font-bold">
        {safe}%
      </span>
    </div>
  )
}
