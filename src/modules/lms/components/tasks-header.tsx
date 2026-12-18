import { Link } from "react-router";
import { cn } from "@/lib/utils";

export function TasksHeader({ students, total, pending }: {
  students: boolean;
  total: number;
  pending: number;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Перевірка робіт</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {students ? "Студентів" : "Завдань"}: <b className="text-foreground">{total}</b>
          {" · "}Потрібно оцінити: <b className="text-foreground">{pending}</b>
        </p>
      </div>
      <nav aria-label="Перегляд робіт" className="bg-muted flex w-full sm:w-fit rounded-lg p-1 text-sm">
        {[["assignments", "За завданнями"], ["students", "За студентами"]].map(([key, label]) => {
          const active = students === (key === "students");
          return <Link key={key} to={key === "students" ? "?view=students" : "?view=assignments"}
            aria-current={active ? "page" : undefined}
            className={cn("flex-1 whitespace-nowrap rounded-md px-2 py-2 text-center font-medium sm:px-3", active ? "bg-card shadow-sm" : "text-muted-foreground hover:text-foreground")}>
            {label}
          </Link>;
        })}
      </nav>
    </header>
  );
}
