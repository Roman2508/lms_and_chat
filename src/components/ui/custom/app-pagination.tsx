import * as React from "react"
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"

import { Button } from "@/components/ui/common/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/common/select"
import { Input } from "@/components/ui/common/input"
import { cn } from "@/lib/utils"
import { Pagination, PaginationContent, PaginationItem } from "@/components/ui/common/pagination"

export interface AppPaginationProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  pageSize?: number
  pageSizeOptions?: number[]
  onPageSizeChange?: (size: number) => void
  showPageInfo?: boolean
  showGoToPage?: boolean
  showPageSize?: boolean
  showFirstLastButtons?: boolean
  disabled?: boolean
  className?: string
}

export function AppPagination({
  currentPage,
  totalPages,
  onPageChange,
  pageSize = 10,
  pageSizeOptions = [10, 20, 50, 100],
  onPageSizeChange,
  showPageInfo = true,
  showGoToPage = true,
  showPageSize = true,
  showFirstLastButtons = true,
  disabled = false,
  className,
}: AppPaginationProps) {
  const [goToPage, setGoToPage] = React.useState(currentPage.toString())

  React.useEffect(() => {
    setGoToPage(currentPage.toString())
  }, [currentPage])

  const safeTotalPages = Math.max(1, totalPages)

  const handleGoToPage = (e: React.FormEvent | React.FocusEvent) => {
    e.preventDefault()

    if (disabled) {
      setGoToPage(currentPage.toString())
      return
    }

    const page = parseInt(goToPage, 10)
    if (!isNaN(page) && page >= 1 && page <= safeTotalPages) {
      onPageChange(page)
    } else {
      setGoToPage(currentPage.toString())
    }
  }

  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-4 py-3", className)}>
      <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
        {showPageInfo ? (
          <div className="flex items-center">
            Сторінка <strong className="mx-1 text-foreground">{currentPage}</strong> з {safeTotalPages}
          </div>
        ) : null}

        {showPageSize && onPageSizeChange ? (
          <div className="flex items-center gap-2">
            <span className="hidden whitespace-nowrap sm:inline-block">Показувати по</span>
            <Select
              disabled={disabled}
              value={pageSize.toString()}
              onValueChange={(value) => {
                if (disabled) {
                  return
                }

                onPageSizeChange(Number(value))
              }}
            >
              <SelectTrigger className="h-8 w-[80px]">
                <SelectValue placeholder={pageSize.toString()} />
              </SelectTrigger>
              <SelectContent>
                {pageSizeOptions.map((size) => (
                  <SelectItem key={size} value={size.toString()}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {showGoToPage ? (
          <form onSubmit={handleGoToPage} className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className="hidden whitespace-nowrap sm:inline-block">Перейти на</span>
            <Input
              type="number"
              min={1}
              max={safeTotalPages}
              value={goToPage}
              disabled={disabled}
              onChange={(event) => setGoToPage(event.target.value)}
              onBlur={handleGoToPage}
              className="h-8 w-16 text-center"
            />
          </form>
        ) : null}

        <Pagination className="mx-0 w-auto !h-10">
          <PaginationContent className="gap-1 rounded-md border bg-card p-1 shadow-xs">
            {showFirstLastButtons ? (
              <PaginationItem>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  disabled={disabled || currentPage <= 1}
                  onClick={() => onPageChange(1)}
                  title="Перша сторінка"
                >
                  <ChevronsLeft className="size-4" />
                </Button>
              </PaginationItem>
            ) : null}

            <PaginationItem>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={disabled || currentPage <= 1}
                onClick={() => onPageChange(currentPage - 1)}
                title="Попередня сторінка"
              >
                <ChevronLeft className="size-4" />
              </Button>
            </PaginationItem>

            <PaginationItem>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                disabled={disabled || currentPage >= safeTotalPages}
                onClick={() => onPageChange(currentPage + 1)}
                title="Наступна сторінка"
              >
                <ChevronRight className="size-4" />
              </Button>
            </PaginationItem>

            {showFirstLastButtons ? (
              <PaginationItem>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  disabled={disabled || currentPage >= safeTotalPages}
                  onClick={() => onPageChange(safeTotalPages)}
                  title="Остання сторінка"
                >
                  <ChevronsRight className="size-4" />
                </Button>
              </PaginationItem>
            ) : null}
          </PaginationContent>
        </Pagination>
      </div>
    </div>
  )
}
