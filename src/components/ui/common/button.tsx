import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm md:text-xs 2xl:text-sm font-medium cursor-pointer disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary-soft aria-invalid:ring-destructive-ring dark:aria-invalid:ring-destructive-ring-strong aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover active:bg-primary-hover",
        primary: "bg-primary active:bg-primary text-primary-foreground",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive-hover active:bg-destructive-hover dark:bg-destructive-solid",
        destructiveOutline:
          "border border-input bg-background text-destructive hover:bg-muted active:bg-muted dark:bg-input-soft dark:hover:bg-input-soft-hover dark:active:bg-input-soft-hover",
        outline:
          "border bg-card hover:bg-primary-light hover:text-accent-foreground active:bg-primary-light active:text-accent-foreground dark:border-input dark:hover:bg-input-soft-hover dark:active:bg-input-soft-hover",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary-hover active:bg-secondary-hover",
        ghost:
          "hover:bg-neutral hover:text-accent-foreground dark:hover:bg-accent-hover active:bg-neutral active:text-accent-foreground dark:active:bg-accent-hover",
        link: "text-primary underline-offset-4 hover:underline active:underline",
        accent:
          "border border-primary bg-transparent text-primary hover:bg-primary-light hover:text-primary active:bg-primary-light active:text-primary",
        surface:
          "border border-primary-border-strong bg-background text-primary shadow-sm hover:bg-primary-light hover:text-primary active:bg-primary-light active:text-primary",
        select:
          "bg-neutral-light border border-border !h-11 md:!h-10 hover:bg-neutral-soft active:bg-neutral-soft focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary-soft",
      },
      size: {
        default: "h-11 min-w-11 px-4 py-2 md:h-9 md:min-w-0 md:px-2 md:py-1 2xl:px-4 2xl:py-2",
        xs: "h-11 min-w-11 rounded-md gap-1 px-3 text-sm md:h-6 md:min-w-0 md:px-1.5 md:text-[11px] 2xl:h-7 2xl:px-2 2xl:text-xs",
        sm: "h-11 min-w-11 rounded-md gap-1.5 px-3 md:h-7 md:min-w-0 md:px-2 2xl:h-8 2xl:px-3",
        lg: "h-11 min-w-11 rounded-md px-6 md:h-10 md:min-w-0",
        icon: "size-11 md:size-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
)

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>["variant"]>
export type ButtonSize = NonNullable<VariantProps<typeof buttonVariants>["size"]>

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button"

  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />
}

export { Button, buttonVariants, type ButtonProps }
