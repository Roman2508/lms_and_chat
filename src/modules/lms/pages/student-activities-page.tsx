import { Link, useParams } from "react-router";

import type { LmsModuleRuntime } from "@/integration/contracts";
import { Badge } from "@/components/ui/common/badge";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";
import { LMS_RESOURCES } from "../model/permissions";
import { MATERIAL_KIND_META } from "../components/course-content-tree";

export function StudentActivitiesPage({
  runtime,
}: {
  runtime: LmsModuleRuntime;
}) {
  const { courseId = "" } = useParams<{ courseId: string }>();
  const id = Number(courseId);
  const detail = useAsyncData(
    () => runtime.repository.getCourseDetail(id),
    [runtime, id],
  );

  if (!runtime.can(LMS_RESOURCES.course, "read")) return <ForbiddenState />;
  if (detail.status === "loading")
    return <LoadingState label="Завантаження діяльностей…" />;
  if (detail.status === "error")
    return (
      <ErrorState description={detail.error?.message} onRetry={detail.reload} />
    );
  if (!detail.data) return <EmptyState title="Курс не знайдено" />;

  const demoStates = [
    "Виконано без оцінки",
    "Виконано й оцінено",
    "Не здано",
  ] as const;
  const assignments = detail.data.assignments.filter((item) => !item.hidden);
  const assessments = detail.data.assessments.filter((item) => item.published);
  const activities = [
    ...Array.from({ length: Math.max(assignments.length, 3) }, (_, index) => {
      const item = assignments[index % assignments.length];
      if (!item) return null;
      return {
        id: `assignment-${item.id}-demo-${index}`,
        title:
          index >= assignments.length
            ? `${item.title} · ${demoStates[index % 3]}`
            : item.title,
        kind: "Завдання",
        status: ["Виконано", "Виконано", "Не здано"][index % 3],
        due:
          item.dueDateEnabled === false
            ? "Термін не встановлено"
            : `Термін здачі: ${new Date(item.dueAt).toLocaleString("uk-UA")}`,
        score:
          index % 3 === 1
            ? `Оцінка: ${Math.round(item.maxScore * 0.9)}/${item.maxScore}`
            : "Не оцінено",
        href: `/lms/courses/${id}/assignments/${item.id}`,
        kindKey: "assign" as const,
      };
    }).filter((item) => item !== null),
    ...Array.from({ length: Math.max(assessments.length, 3) }, (_, index) => {
      const item = assessments[index % assessments.length];
      if (!item) return null;
      return {
        id: `assessment-${item.id}-demo-${index}`,
        title:
          index >= assessments.length
            ? `${item.title} · ${demoStates[index % 3]}`
            : item.title,
        kind: "Тест",
        status: ["Виконано", "Виконано", "Не пройдено"][index % 3],
        due: `${item.questionCount} питань · ${item.maxScore} балів`,
        score:
          index % 3 === 1
            ? `Оцінка: ${Math.round(item.maxScore * 0.9)}/${item.maxScore}`
            : "Не оцінено",
        href: `/lms/courses/${id}/assessments/${item.id}/task`,
        kindKey: "quiz" as const,
      };
    }).filter((item) => item !== null),
  ];

  return (
    <section className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Види діяльності</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          Завдання та тести курсу, їхні терміни й результати.
        </p>
      </div>
      {activities.length ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          {activities.map((item, index) => {
            const { icon: Icon, color } = MATERIAL_KIND_META[item.kindKey];
            return (
              <Link
                key={item.id}
                to={item.href}
                className={`flex items-center gap-2.5 px-3 py-2.5 hover:bg-muted/50 sm:gap-3 sm:px-4 sm:py-3 ${index ? "border-t" : ""}`}
              >
                <span
                  className="flex size-8 shrink-0 justify-center items-center rounded-md"
                  style={{ color, backgroundColor: `${color}1a` }}
                >
                  <Icon className="size-4" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5 md:flex-row md:items-center md:gap-4">
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="block truncate text-sm font-medium">
                    {item.title}
                  </span>
                  <span className="text-muted-foreground text-xs sm:text-sm">
                    {item.kind} · {item.due}
                  </span>
                  </span>
                  <span className="hidden shrink-0 flex-col items-end gap-1 text-xs sm:text-sm md:flex">
                    <Badge
                      variant={
                        item.status === "Виконано" ? "success" : "outline"
                      }
                      className={
                        item.status === "Не здано" ||
                        item.status === "Не пройдено"
                          ? "border-0 bg-destructive/10 text-destructive"
                          : item.status !== "Виконано"
                            ? "border-border bg-muted text-muted-foreground"
                            : undefined
                      }
                    >
                      {item.status}
                    </Badge>
                    <span
                      className={
                        item.score === "Не оцінено"
                          ? "text-muted-foreground"
                          : "text-success font-semibold"
                      }
                    >
                      {item.score}
                    </span>
                  </span>
                  <span className="flex flex-wrap items-center justify-between gap-x-2 text-xs sm:text-sm md:hidden">
                    <Badge variant={item.status === "Виконано" ? "success" : "outline"} className={item.status === "Не здано" || item.status === "Не пройдено" ? "border-0 bg-destructive/10 text-destructive" : item.status !== "Виконано" ? "border-border bg-muted text-muted-foreground" : undefined}>{item.status}</Badge>
                    <span className={item.score === "Не оцінено" ? "text-muted-foreground" : "text-success font-semibold"}>{item.score}</span>
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="Діяльностей поки немає"
          description="Коли в курсі з'являться завдання або тести, вони відобразяться тут."
        />
      )}
    </section>
  );
}
