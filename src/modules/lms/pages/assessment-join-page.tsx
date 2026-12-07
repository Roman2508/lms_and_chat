import { ArrowRight, LockKeyhole } from "lucide-react";
import * as React from "react";
import { useNavigate, useParams, useSearchParams } from "react-router";

import type { LmsModuleRuntime } from "@/integration/contracts";
import { Button } from "@/components/ui/common/button";
import { ErrorState, LoadingState } from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";

import { assessmentAccessCode, getAssessmentAccessIssue } from "../model/assessment-access";

function readLiveSession(assessmentId: number) {
  try {
    return JSON.parse(window.localStorage.getItem(`ems-assessment-live-session-${assessmentId}`) ?? "null") as { code?: string } | null;
  } catch {
    return null;
  }
}

export function AssessmentJoinPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId = "", accessCode = "" } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const idMatch = /^TEST-(\d+)$/.exec(accessCode);
  const assessmentId = idMatch ? Number(idMatch[1]) : 0;
  const sessionCode = searchParams.get("session");
  const access = useAsyncData(
    () => assessmentId
      ? getAssessmentAccessIssue(runtime, courseId, assessmentId, sessionCode ?? undefined)
      : Promise.resolve("Код тестового завдання не знайдено."),
    [runtime, courseId, assessmentId, sessionCode],
  );
  const liveSession = sessionCode && assessmentId ? readLiveSession(assessmentId) : null;
  const issue = access.status === "success"
    ? access.data ?? (sessionCode && liveSession?.code !== sessionCode ? "Сесію в реальному часі завершено або код приєднання неправильний." : null)
    : null;

  if (access.status === "loading") return <LoadingState label="Перевіряємо доступ до тесту…" />;
  if (access.status === "error") return <ErrorState description={access.error?.message} onRetry={access.reload} />;

  return (
    <div className="mx-auto flex min-h-[50vh] max-w-lg items-center justify-center py-10">
      <section className="bg-card w-full rounded-2xl border p-6 text-center shadow-sm sm:p-8">
        <div className={`mx-auto grid size-14 place-items-center rounded-2xl ${issue ? "bg-destructive/10 text-destructive" : "bg-primary/10 text-primary"}`}>
          <LockKeyhole className="size-6" aria-hidden="true" />
        </div>
        <h1 className="mt-5 text-xl font-bold">{issue ? "Не вдалося відкрити тест" : "Доступ до тесту підтверджено"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{issue ?? (sessionCode ? "Ви можете приєднатися до активного тестування в реальному часі." : "Тест доступний для проходження.")}</p>
        {!issue && (
          <Button className="mt-5" onClick={() => navigate(`/lms/courses/${courseId}/assessments/${assessmentId}/task${sessionCode ? `?session=${encodeURIComponent(sessionCode)}` : ""}`)}>
            {sessionCode ? "Приєднатися до тестування" : "Відкрити тест"} <ArrowRight />
          </Button>
        )}
        <p className="mt-4 font-mono text-xs text-muted-foreground">{assessmentId ? assessmentAccessCode(assessmentId) : accessCode}</p>
      </section>
    </div>
  );
}

export function AssessmentStudentAccessGate({
  runtime,
  children,
}: {
  runtime: LmsModuleRuntime;
  children: React.ReactNode;
}) {
  const { courseId = "", assessmentId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const liveSessionCode = searchParams.get("session") ?? undefined;
  const isStudent = runtime.currentUser.roles.some((role) => role.key === "student");
  const parsedAssessmentId = Number(assessmentId);
  const access = useAsyncData(
    () => isStudent
      ? getAssessmentAccessIssue(runtime, courseId, parsedAssessmentId, liveSessionCode)
      : Promise.resolve(null),
    [runtime, courseId, parsedAssessmentId, isStudent, liveSessionCode],
  );

  if (!isStudent) return children;
  if (access.status === "loading") return <LoadingState label="Перевіряємо доступ до тесту…" />;
  if (access.status === "error") return <ErrorState description={access.error?.message} onRetry={access.reload} />;
  if (access.data) {
    return (
      <div className="mx-auto max-w-lg py-10">
        <section className="bg-card rounded-2xl border p-6 text-center shadow-sm">
          <h1 className="text-xl font-bold">Немає доступу до тесту</h1>
          <p className="mt-2 text-sm text-muted-foreground">{access.data}</p>
        </section>
      </div>
    );
  }
  return children;
}
