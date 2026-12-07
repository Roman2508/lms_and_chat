import { Book, Bug, Code, Dna, FlaskConical, Globe, Leaf, Pill, Users } from "lucide-react"

import { cn } from "@/lib/utils"

import type { CourseIcon } from "../model/types"

import { coverGradient } from "../model/transforms"

const ICONS = {
  book: Book,
  pill: Pill,
  flask: FlaskConical,
  leaf: Leaf,
  dna: Dna,
  bug: Bug,
  code: Code,
  globe: Globe,
  users: Users,
} as const

export function CourseCoverIcon({
  icon,
  className,
}: {
  icon: CourseIcon
  className?: string
}) {
  const Icon = ICONS[icon]

  return <Icon className={cn("size-6", className)} strokeWidth={1.6} aria-hidden="true" />
}

/**
 * Градієнтна обкладинка курсу — відповідає блоку `.cv` референсу.
 */
export function CourseCover({
  icon,
  accentIndex,
  className,
  iconClassName,
  compact = false,
  iconPlacement = "center",
}: {
  icon: CourseIcon
  accentIndex: number
  className?: string
  iconClassName?: string
  compact?: boolean
  iconPlacement?: "center" | "above-title"
}) {
  return (
    <div
      className={cn(
        "bg-gradient-to-br text-white",
        coverGradient(accentIndex),
        className,
      )}
    >
      <svg
        viewBox="0 0 200 120"
        preserveAspectRatio={compact ? "none" : "xMidYMid slice"}
        className="absolute inset-0 size-full"
        aria-hidden="true"
      >
        <circle cx="175" cy="18" r="60" fill="#fff" opacity="0.13" />
        <circle cx="15" cy={compact ? 112 : 104} r="48" fill="#fff" opacity="0.1" />
      </svg>
      <svg
        viewBox="0 0 200 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 size-full"
        aria-hidden="true"
      >
        <path d="M0 92Q50 62 100 86T200 72V120H0Z" fill="#fff" opacity="0.12" />
      </svg>
      {iconPlacement === "center" ? (
        <CourseCoverIcon
          icon={icon}
          className={cn(
            "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-white/90",
            compact ? "size-6" : "size-11",
            iconClassName,
          )}
        />
      ) : null}
    </div>
  )
}
