import { CheckCircle2, ClipboardCheck, ListChecks } from "lucide-react";
import * as React from "react";
import { Link, useParams, useSearchParams } from "react-router";

import type { LmsModuleRuntime } from "@/integration/contracts";

import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { cn } from "@/lib/utils";
import { useAsyncData } from "@/shared/use-async-data";

import type { Assignment } from "../model/types";

import { TasksHeader } from "../components/tasks-header";
import { LMS_RESOURCES } from "../model/permissions";

const StudentWorkPage = React.lazy(() => import("./student-work-page"));

type Scope = "all" | "pending";

type AssignmentGroup = {
  path: string[];
  items: Assignment[];
};

/** Екран перевірки робіт за курсом — перенесена версія #tasks з референсу. */
export function TasksPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { learnerId } = useParams();
  const [params] = useSearchParams();
  if (!runtime.can(LMS_RESOURCES.grade, "read")) return <ForbiddenState />;
  const students = params.get("view") === "students";
  if (learnerId) return <StudentWorkPage runtime={runtime} />;
  return (
    <div className="pb-20">
      {students ? <StudentWorkPage runtime={runtime} /> : <AssignmentTasks runtime={runtime} />}
    </div>
  );
}

function AssignmentTasks({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId } = useParams<{ courseId: string }>();
  const numericId = Number(courseId);
  const [scope, setScope] = React.useState<Scope>("all");

  const course = useAsyncData(
    () => runtime.repository.getCourse(numericId),
    [runtime, numericId],
  );
  const assignments = useAsyncData(
    () => runtime.repository.listAssignments(numericId),
    [runtime, numericId],
  );

  if (!runtime.can(LMS_RESOURCES.assignment, "read")) {
    return <ForbiddenState />;
  }

  if (course.status === "loading" || assignments.status === "loading") {
    return <LoadingState label="Завантаження робіт…" />;
  }

  if (course.status === "error") {
    return (
      <ErrorState description={course.error?.message} onRetry={course.reload} />
    );
  }

  if (assignments.status === "error") {
    return (
      <ErrorState
        description={assignments.error?.message}
        onRetry={assignments.reload}
      />
    );
  }

  const all = assignments.data ?? [];
  const canEditAssignments = runtime.can(LMS_RESOURCES.assignment, "edit");
  const studentTotal = course.data?.studentCount ?? 0;
  const pendingTotal = all.reduce(
    (total, item) =>
      total + Math.max(0, item.submissionCount - item.gradedCount),
    0,
  );
  const visible = all.filter(
    (assignment) => {
      if (!canEditAssignments && assignment.showOnCoursePage === false) {
        return false;
      }
      return (
        scope === "all" ||
        (!assignment.hidden &&
          assignment.submissionCount > assignment.gradedCount)
      );
    },
  );
  const groups = new Map<string, AssignmentGroup>();

  for (const assignment of visible) {
    const path =
      assignment.sectionPath.length > 0 ? assignment.sectionPath : ["Курс"];
    const key = path.join("/");
    const group = groups.get(key);
    if (group) group.items.push(assignment);
    else groups.set(key, { path, items: [assignment] });
  }

  return (
    <div className="space-y-4">
      <TasksHeader students={false} total={all.length} pending={pendingTotal} />
      <div
        className="bg-muted flex w-full sm:w-fit rounded-lg p-1 text-sm"
        role="group"
        aria-label="Фільтр робіт"
      >
        {(
          [
            ["all", "Усі роботи"],
            ["pending", "Потрібно оцінити"],
          ] as [Scope, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setScope(key)}
            aria-pressed={scope === key}
            className={cn(
              "flex-1 whitespace-nowrap rounded-md px-2 py-2 text-center font-medium transition-colors sm:px-3",
              scope === key
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {groups.size === 0 ? (
        <EmptyState
          title={
            all.length > 0
              ? "Усі здані роботи оцінено"
              : "У курсі ще немає завдань"
          }
          description={
            all.length > 0
              ? "У черзі більше немає робіт, які потребують перевірки."
              : "У цьому курсі поки не створено діяльностей для оцінювання."
          }
        />
      ) : (
        [...groups.values()].map((group) => (
          <section
            key={group.path.join("/")}
            className="bg-card overflow-hidden rounded-2xl border shadow-sm"
          >
            <div className="border-border bg-muted/40 flex flex-wrap items-center 2xs:gap-2 border-b px-2 2xs:px-4 py-3">
              <ListChecks
                className="text-muted-foreground size-4 hidden 2xs:inline-flex"
                aria-hidden="true"
              />
              <h2 className="text-[15px] font-semibold leading-tight">
                {group.path[group.path.length - 1]}
              </h2>
              {group.path.length > 1 ? (
                <span className="text-muted-foreground text-xs">
                  {group.path.slice(0, -1).join(" › ")}
                </span>
              ) : null}
              <Badge variant="secondary" className="ms-auto">
                {group.items.length}
              </Badge>
            </div>

            <div>
              {group.items.map((assignment) => {
                const submitted = Math.min(
                  studentTotal,
                  assignment.submissionCount,
                );
                const graded = Math.min(submitted, assignment.gradedCount);
                const pending = Math.max(0, submitted - graded);
                const scaleTotal = submitted + pending + studentTotal;
                const isUnavailable = assignment.hidden || assignment.locked;

                return (
                  <div
                    key={assignment.id}
                    className={cn(
                      "border-border flex flex-col md:flex-row flex-wrap md:items-center gap-3 border-t px-2 lg:px-4 py-3.5 transition-colors",
                      !isUnavailable && "hover:bg-muted/40",
                      isUnavailable && "opacity-75",
                    )}
                  >
                    <div className="flex items-center gap-2 lg:gap-3 min-w-0 flex-1">
                      <span className="bg-orange-500/12 text-orange-600 hidden 2xs:grid size-9 shrink-0 place-items-center rounded-[10px] dark:text-orange-400">
                        <ListChecks className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        {isUnavailable ? (
                          <p className="truncate font-medium">
                            {assignment.title}
                          </p>
                        ) : (
                          <Link
                            to={
                              "/lms/courses/" +
                              numericId +
                              "/assignments/" +
                              assignment.id
                            }
                            className="hover:text-primary block font-medium leading-tight"
                          >
                            {assignment.title}
                          </Link>
                        )}
                        <p className="text-muted-foreground text-xs">
                          {assignment.sectionPath.slice(1).join(" · ") ||
                            "Без підрозділу"}{" "}
                          · {assignment.dueDateEnabled === false
                            ? "без терміну здачі"
                            : `термін ${new Date(assignment.dueAt).toLocaleDateString("uk-UA")}`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 lg:gap-4">
                      {isUnavailable ? (
                        <div className="flex w-full flex-nowrap items-center gap-2 md:w-auto">
                          <Badge variant="secondary">Приховано</Badge>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled
                          >
                            Немає робіт
                          </Button>
                        </div>
                      ) : (
                        <div className="w-full md:max-w-[250px] 2xl:max-w-[330px] w-[calc(100%-160px)] md:w-[250px] 2xl:w-[330px]">
                          <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
                            <div>
                              <b className="text-success block text-[14px] md:text-[18px] leading-[1.15] font-bold">
                                {submitted}
                              </b>
                              <span className="text-muted-foreground 2xs:whitespace-nowrap leading-tight inline-block">
                                здали
                              </span>
                            </div>
                            <div>
                              <b className="text-warning block text-[14px] md:text-[18px] leading-[1.15] font-bold">
                                {pending}
                              </b>
                              <span className="text-muted-foreground 2xs:whitespace-nowrap leading-tight inline-block">
                                потрібно оцінити
                              </span>
                            </div>
                            <div>
                              <b className="text-foreground block text-[14px] md:text-[18px] leading-[1.15] font-bold">
                                {studentTotal}
                              </b>
                              <span className="text-muted-foreground 2xs:whitespace-nowrap leading-tight inline-block">
                                не здали
                              </span>
                            </div>
                          </div>
                          <div
                            className="bg-muted mt-2 flex h-2 overflow-hidden rounded-full"
                            title={
                              "Здали: " +
                              submitted +
                              " · Потрібно оцінити: " +
                              pending +
                              " · Мають здати: " +
                              studentTotal
                            }
                          >
                            <span
                              className="bg-success h-full"
                              style={{
                                width:
                                  (scaleTotal
                                    ? (submitted / scaleTotal) * 100
                                    : 0) + "%",
                              }}
                            />
                            <span
                              className="bg-warning h-full"
                              style={{
                                width:
                                  (scaleTotal
                                    ? (pending / scaleTotal) * 100
                                    : 0) + "%",
                              }}
                            />
                            <span
                              className="bg-muted-foreground/25 h-full"
                              style={{
                                width:
                                  (scaleTotal
                                    ? (studentTotal / scaleTotal) * 100
                                    : 0) + "%",
                              }}
                            />
                          </div>
                        </div>
                      )}

                      {!isUnavailable && submitted === 0 ? (
                        <Button
                          type="button"
                          variant="outline"
                          // size="sm"
                          className="w-36"
                          disabled
                        >
                          Немає робіт
                        </Button>
                      ) : !isUnavailable ? (
                        <Button
                          type="button"
                          variant={pending > 0 ? "default" : "outline"}
                          className="w-36"
                          asChild
                        >
                          <Link
                            to={
                              "/lms/courses/" +
                              numericId +
                              "/assignments/" +
                              assignment.id
                            }
                          >
                            {pending > 0 ? (
                              <ClipboardCheck aria-hidden="true" />
                            ) : (
                              <CheckCircle2 aria-hidden="true" />
                            )}
                            {pending > 0
                              ? "Перевіряти · " + pending
                              : "Відкрити роботи"}
                          </Link>
                        </Button>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
