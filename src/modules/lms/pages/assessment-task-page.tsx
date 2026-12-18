import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Copy,
  Eye,
  FileQuestion,
  Radio,
} from "lucide-react";
import * as React from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { toast } from "sonner";

import type { LmsModuleRuntime } from "@/integration/contracts";
import { Badge } from "@/components/ui/common/badge";
import { Button } from "@/components/ui/common/button";
import {
  EmptyState,
  ErrorState,
  ForbiddenState,
  LoadingState,
} from "@/components/ui/custom/state-views";
import { useAsyncData } from "@/shared/use-async-data";

import { AssessmentOverridesPanel } from "../components/assessment-overrides-panel";
import { AssessmentAccessCodeDialog } from "../components/assessment-access-code-dialog";
import {
  assessmentAccessCode,
  assessmentJoinPath,
  getEffectiveAssessmentConditions,
  isEnrolled,
} from "../model/assessment-access";
import { readEnrollment } from "../model/enrollment-preview";
import {
  finishLiveSession,
  readStoredAssessmentAttempts,
  saveLiveSession,
  saveStoredAssessmentAttempt,
  type StoredLiveSession,
} from "../model/assessment-attempts";
import { LMS_RESOURCES } from "../model/permissions";
import {
  HomeworkSetupDialog,
  LiveSetupDialog,
  type HomeworkSchedule,
  type LiveSettings,
} from "./assessment-test-setup-dialogs";

type TabKey = "test" | "settings" | "questions" | "results" | "overrides";
const AssessmentSettingsPanel = React.lazy(() =>
  import("./assessment-settings-page").then((module) => ({
    default: module.AssessmentSettingsPage,
  })),
);
const AssessmentQuestionsPanel = React.lazy(() =>
  import("./assessment-questions-page").then((module) => ({
    default: module.AssessmentQuestionsPage,
  })),
);
const AssessmentResultsPanel = React.lazy(() =>
  import("./assessment-results-panel").then((module) => ({
    default: module.AssessmentResultsPanel,
  })),
);
type AssessmentAttempt = {
  id: string;
  status: "started" | "completed";
  startedAt: string;
  completedAt?: string;
  durationSeconds?: number;
  score?: number;
  mode?: "scheduled" | "live";
  sessionId?: string;
  sessionCode?: string;
};
type LiveSession = StoredLiveSession & { settings?: LiveSettings };
type AccessDialogDetails = { title: string; description: string; code: string };
const TABS: { key: TabKey; label: string }[] = [
  { key: "test", label: "Тест" },
  { key: "settings", label: "Налаштування" },
  { key: "questions", label: "Питання" },
  { key: "results", label: "Результати" },
  { key: "overrides", label: "Перевизначення" },
];

import { readTestSettings } from "../model/assessment-results";
const liveSessionKey = (assessmentId: string) =>
  `ems-assessment-live-session-${assessmentId}`;
const livePreferencesKey = "ems-assessment-live-preferences";
const homeworkAccessKey = (assessmentId: string) =>
  `ems-assessment-homework-access-v1-${assessmentId}`;
const homeworkRecipientKey = (assessmentId: string) =>
  `ems-assessment-homework-recipient-v1-${assessmentId}`;
const readHomeworkSchedule = (assessmentId: string): HomeworkSchedule => {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(homeworkAccessKey(assessmentId)) ?? "{}",
    ) as Partial<HomeworkSchedule>;
    return {
      open: saved.open ?? "",
      close: saved.close ?? "",
      periodOn: saved.periodOn ?? false,
      attemptsOn: saved.attemptsOn ?? false,
      attempts: saved.attempts ?? "3",
      limitOn: saved.limitOn ?? false,
      limit: saved.limit ?? "30",
    };
  } catch {
    return {
      open: "",
      close: "",
      periodOn: false,
      attemptsOn: false,
      attempts: "3",
      limitOn: false,
      limit: "30",
    };
  }
};
function defaultLiveSettings(maxScore: number): LiveSettings {
  return {
    score: String(maxScore),
    shuffleQuestions: true,
    shuffleAnswers: true,
    immediateFeedback: false,
    fullscreen: true,
  };
}
function readLivePreferences(): LiveSettings | null {
  try {
    const saved = JSON.parse(
      window.localStorage.getItem(livePreferencesKey) ?? "null",
    ) as (Partial<LiveSettings> & { fullScore?: string }) | null;
    if (!saved) return null;
    return {
      score: saved.score ?? saved.fullScore ?? "100",
      shuffleQuestions: saved.shuffleQuestions ?? true,
      shuffleAnswers: saved.shuffleAnswers ?? true,
      immediateFeedback: saved.immediateFeedback ?? false,
      fullscreen: saved.fullscreen ?? true,
    };
  } catch {
    return null;
  }
}
function readLiveSession(assessmentId: string): LiveSession | null {
  try {
    return JSON.parse(
      window.localStorage.getItem(liveSessionKey(assessmentId)) ?? "null",
    ) as LiveSession | null;
  } catch {
    return null;
  }
}

function formatDate(value: string | undefined) {
  if (!value) return "Не обмежено";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Не обмежено"
    : new Intl.DateTimeFormat("uk-UA", {
        dateStyle: "long",
        timeStyle: "short",
      }).format(date);
}

const attemptsKey = (assessmentId: string) =>
  `ems-assessment-student-attempts-${assessmentId}`;
const activeAttemptKey = (assessmentId: string) =>
  `ems-assessment-active-attempt-${assessmentId}`;
const progressKey = (assessmentId: string) =>
  `ems-assessment-quiz-progress-${assessmentId}`;
function readAttempts(assessmentId: string): AssessmentAttempt[] {
  const stored = window.localStorage.getItem(attemptsKey(assessmentId));
  if (stored !== null) {
    try {
      return JSON.parse(stored) as AssessmentAttempt[];
    } catch {
      return [];
    }
  }
  const now = Date.now();
  const startedAt = new Date(
    now - 2 * 24 * 60 * 60 * 1000 - 22 * 60 * 1000,
  ).toISOString();
  const completedAt = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();
  const demo: AssessmentAttempt[] = [
    {
      id: "demo-attempt-completed",
      status: "completed",
      startedAt,
      completedAt,
      durationSeconds: 22 * 60,
      score: 78,
    },
    {
      id: "demo-attempt-active",
      status: "started",
      startedAt: new Date(now - 5 * 60 * 1000).toISOString(),
    },
  ];
  window.localStorage.setItem(attemptsKey(assessmentId), JSON.stringify(demo));
  window.localStorage.setItem(
    activeAttemptKey(assessmentId),
    "demo-attempt-active",
  );
  window.localStorage.setItem(
    progressKey(assessmentId),
    JSON.stringify({
      attemptId: "demo-attempt-active",
      current: 2,
      answers: [[0], [0, 2], [], [], [], [], []],
      textAnswers: ["", "", "", "", "", "", ""],
      matchingAnswers: [
        [],
        [],
        [],
        ["Надходження речовини в кров", "", ""],
        [],
        [],
        [],
      ],
      flagged: [false, false, false, true, false, false, false],
      secondsLeft: 14 * 60 + 30,
    }),
  );
  return demo;
}
function formatElapsed(seconds: number) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  if (hours) return `${hours} год ${minutes} хв`;
  if (minutes) return `${minutes} хв ${remainder} с`;
  return `${remainder} с`;
}
function formatAttemptDate(value: string | undefined) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("uk-UA", {
        dateStyle: "short",
        timeStyle: "short",
      }).format(date);
}

export function AssessmentTaskPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId = "1", assessmentId = "3001" } = useParams<{
    courseId: string;
    assessmentId: string;
  }>();
  const numericCourseId = Number(courseId);
  const numericAssessmentId = Number(assessmentId);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const liveSessionCode = searchParams.get("session");
  const learner = Number(searchParams.get("learner"));
  const studentWork = learner > 0 && runtime.can(LMS_RESOURCES.grade, "read")
    ? `/lms/courses/${courseId}/tasks/students/${learner}?${searchParams.get("context") ?? ""}`
    : null;
  const course = useAsyncData(
    () => runtime.repository.getCourse(numericCourseId),
    [runtime, numericCourseId],
  );
  const assessments = useAsyncData(
    () => runtime.repository.listAssessments(numericCourseId),
    [runtime, numericCourseId],
  );
  const participants = useAsyncData(
    () =>
      runtime.repository.listParticipants({
        courseId: numericCourseId,
        limit: 1000,
      }),
    [runtime, numericCourseId],
  );
  const role = runtime.currentUser.roles.some((item) => item.key === "student")
    ? "student"
    : "teacher";
  const requestedTab = searchParams.get("tab");
  const isTabKey = (value: string | null): value is TabKey =>
    TABS.some((tab) => tab.key === value);
  const initialTab: TabKey =
    role === "student"
      ? "test"
      : isTabKey(requestedTab) &&
          (requestedTab !== "results" ||
            runtime.can(LMS_RESOURCES.grade, "read"))
        ? requestedTab
        : "test";
  const [activeTab, setActiveTab] = React.useState<TabKey>(initialTab);
  const [visitedTabs, setVisitedTabs] = React.useState<TabKey[]>([initialTab]);
  const selectTab = (tab: TabKey) => {
    if (role === "student" && tab !== "test") return;
    setActiveTab(tab);
    setVisitedTabs((current) =>
      current.includes(tab) ? current : [...current, tab],
    );
    const currentTab = searchParams.get("tab");
    if (currentTab === tab || (!currentTab && tab === "test")) return;
    const nextSearchParams = new URLSearchParams(searchParams);
    nextSearchParams.set("tab", tab);
    setSearchParams(nextSearchParams);
  };

  React.useEffect(() => {
    setActiveTab(initialTab);
    setVisitedTabs((current) =>
      current.includes(initialTab) ? current : [...current, initialTab],
    );
  }, [initialTab]);
  const [studentAttempts, setStudentAttempts] = React.useState<
    AssessmentAttempt[]
  >(() => readAttempts(assessmentId));
  const [liveSession, setLiveSession] = React.useState<LiveSession | null>(() =>
    readLiveSession(assessmentId),
  );
  const [liveSettings, setLiveSettings] = React.useState<LiveSettings>(
    () => readLivePreferences() ?? defaultLiveSettings(100),
  );
  const [liveSetupOpen, setLiveSetupOpen] = React.useState(false);
  const [liveSettingsError, setLiveSettingsError] = React.useState("");
  const [homeworkSchedule, setHomeworkSchedule] =
    React.useState<HomeworkSchedule>(() => readHomeworkSchedule(assessmentId));
  const [homeworkDialogOpen, setHomeworkDialogOpen] = React.useState(false);
  const [homeworkError, setHomeworkError] = React.useState("");
  const [homeworkRecipientId, setHomeworkRecipientId] = React.useState(
    () => window.localStorage.getItem(homeworkRecipientKey(assessmentId)) ?? "",
  );
  const [accessDialog, setAccessDialog] =
    React.useState<AccessDialogDetails | null>(null);

  React.useEffect(() => {
    setLiveSession(readLiveSession(assessmentId));
    setStudentAttempts(readAttempts(assessmentId));
    setHomeworkSchedule(readHomeworkSchedule(assessmentId));
  }, [assessmentId]);

  React.useEffect(() => {
    if (role === "student") {
      setActiveTab("test");
      setVisitedTabs((current) =>
        current.includes("test") ? current : [...current, "test"],
      );
      setLiveSetupOpen(false);
      if (searchParams.get("tab") && searchParams.get("tab") !== "test") {
        const nextSearchParams = new URLSearchParams(searchParams);
        nextSearchParams.set("tab", "test");
        setSearchParams(nextSearchParams, { replace: true });
      }
    }
  }, [role, searchParams, setSearchParams]);

  if (!runtime.can(LMS_RESOURCES.assessment, "read")) return <ForbiddenState />;
  if (
    course.status === "loading" ||
    assessments.status === "loading" ||
    participants.status === "loading"
  )
    return <LoadingState label="Завантаження тесту…" />;
  if (course.status === "error")
    return (
      <ErrorState description={course.error?.message} onRetry={course.reload} />
    );
  if (assessments.status === "error")
    return (
      <ErrorState
        description={assessments.error?.message}
        onRetry={assessments.reload}
      />
    );
  if (participants.status === "error")
    return (
      <ErrorState
        description={participants.error?.message}
        onRetry={participants.reload}
      />
    );

  const assessment = assessments.data?.find(
    (item) => item.id === numericAssessmentId,
  );
  if (!assessment || !course.data)
    return (
      <EmptyState
        title="Тест не знайдено"
        description="Перевірте адресу або поверніться до курсу."
      />
    );

  const settings = readTestSettings(assessmentId);
  const title = settings.name?.trim() || assessment.title;
  const description = settings.description?.trim() || assessment.description;
  const configuredAttempts =
    settings.attempts === undefined
      ? assessment.attempts
      : Number(settings.attempts);
  const baseAttempts =
    Number.isFinite(configuredAttempts) && configuredAttempts >= 0
      ? configuredAttempts
      : assessment.attempts;
  const accessCode = assessmentAccessCode(assessmentId);
  const maxScore = Number(settings.max) || assessment.maxScore;
  const effectiveConditions = getEffectiveAssessmentConditions(
    courseId,
    numericAssessmentId,
    runtime.currentUser,
    participants.data?.items ?? [],
    {
      open: settings.open ?? "",
      close: settings.close ?? "",
      attempts: baseAttempts,
      timeLimitMinutes: settings.limitOn
        ? Number(settings.limit) || assessment.timeLimitMinutes
        : assessment.timeLimitMinutes,
    },
  );
  const attempts = effectiveConditions.attempts;
  const accessOpen = effectiveConditions.open;
  const accessClose = effectiveConditions.close;
  const duration = effectiveConditions.timeLimitMinutes;
  const activeAttempt = studentAttempts.find(
    (attempt) => attempt.status === "started",
  );
  const completedAttempts = studentAttempts.filter(
    (attempt) => attempt.status === "completed",
  ).length;
  const usedAttemptCount = completedAttempts + assessment.attemptsUsed;
  const sortedAttempts = [...studentAttempts].sort((a, b) => {
    if (a.status !== b.status) return a.status === "started" ? -1 : 1;
    return b.startedAt.localeCompare(a.startedAt);
  });
  const visibleTabs =
    role === "student" ? TABS.filter((tab) => tab.key === "test") : TABS;
  const enrollment = readEnrollment(courseId);
  const enrolledStudents = (participants.data?.items ?? []).filter((user) =>
    isEnrolled(user, courseId, participants.data?.items ?? []),
  );
  const homeworkRecipients = [
    ...(enrolledStudents.length || enrollment.self
      ? [
          {
            id: "cohort:all",
            label: `Усі зараховані · ${enrolledStudents.length}`,
          },
        ]
      : []),
    ...(enrolledStudents.some((user) => enrollment.manual.includes(user.id))
      ? [
          {
            id: "cohort:manual",
            label: `Зараховані вручну · ${enrolledStudents.filter((user) => enrollment.manual.includes(user.id)).length}`,
          },
        ]
      : []),
    ...(enrollment.self
      ? [
          {
            id: "cohort:self",
            label: `Самореєстрація · ${enrolledStudents.filter((user) => enrollment.joined.includes(user.id)).length}`,
          },
        ]
      : []),
    ...[
      ...new Map(
        enrolledStudents
          .filter((user) => enrollment.groups.includes(user.student!.group.id))
          .map((user) => [user.student!.group.id, user.student!.group.name]),
      ).entries(),
    ].map(([groupId, groupName]) => ({
      id: `group:${groupName}`,
      label: `${groupName} · ${enrolledStudents.filter((user) => user.student?.group.id === groupId).length}`,
    })),
  ];
  const addDemoRecipient = (id: string, label: string) => {
    if (!homeworkRecipients.some((option) => option.id === id)) {
      homeworkRecipients.push({ id, label });
    }
  };
  addDemoRecipient("cohort:all", "Усі зараховані · 24");
  addDemoRecipient("cohort:manual", "Зараховані вручну · 14");
  addDemoRecipient("cohort:self", "Самореєстрація · 10");
  addDemoRecipient("group:PH9-26-1", "PH9-26-1 · 12");
  addDemoRecipient("group:LD9-26-1", "LD9-26-1 · 9");

  const startOrResumeAttempt = () => {
    if (activeAttempt) {
      window.localStorage.setItem(
        activeAttemptKey(assessmentId),
        activeAttempt.id,
      );
      if (liveSessionCode) {
        const next = studentAttempts.map((attempt) =>
          attempt.id === activeAttempt.id
            ? {
                ...attempt,
                mode: "live" as const,
                sessionId: liveSession?.id,
                sessionCode: liveSessionCode,
              }
            : attempt,
        );
        setStudentAttempts(next);
        window.localStorage.setItem(
          attemptsKey(assessmentId),
          JSON.stringify(next),
        );
        const stored = readStoredAssessmentAttempts(assessmentId).find(
          (attempt) => attempt.id === activeAttempt.id,
        );
        saveStoredAssessmentAttempt(assessmentId, {
          ...stored,
          id: activeAttempt.id,
          userId: runtime.currentUser.id,
          userName: runtime.currentUser.name,
          groupName: runtime.currentUser.student?.group.name ?? "Без групи",
          mode: "live",
          sessionId: liveSession?.id,
          sessionCode: liveSessionCode,
          status: "started",
          startedAt: activeAttempt.startedAt,
          durationSeconds: 0,
          currentQuestion: 1,
          score: 0,
          correct: 0,
          incorrect: 0,
          outsideCount: 0,
          outsideSeconds: 0,
          exitEvents: [],
          answers: [],
        });
      }
    } else {
      const attempt: AssessmentAttempt = {
        id: `${Date.now()}`,
        status: "started",
        startedAt: new Date().toISOString(),
        mode: liveSessionCode ? "live" : "scheduled",
        sessionId: liveSessionCode ? liveSession?.id : undefined,
        sessionCode: liveSessionCode ?? undefined,
      };
      const next = [attempt, ...studentAttempts];
      setStudentAttempts(next);
      window.localStorage.setItem(
        attemptsKey(assessmentId),
        JSON.stringify(next),
      );
      window.localStorage.setItem(activeAttemptKey(assessmentId), attempt.id);
      saveStoredAssessmentAttempt(assessmentId, {
        id: attempt.id,
        userId: runtime.currentUser.id,
        userName: runtime.currentUser.name,
        groupName: runtime.currentUser.student?.group.name ?? "Без групи",
        mode: attempt.mode ?? "scheduled",
        sessionId: attempt.sessionId,
        sessionCode: attempt.sessionCode,
        status: "started",
        startedAt: attempt.startedAt,
        durationSeconds: 0,
        currentQuestion: 1,
        score: 0,
        correct: 0,
        incorrect: 0,
        outsideCount: 0,
        outsideSeconds: 0,
        exitEvents: [],
        answers: [],
      });
      window.localStorage.removeItem(progressKey(assessmentId));
    }
    const liveQuery = liveSessionCode
      ? `?session=${encodeURIComponent(liveSessionCode)}`
      : "";
    navigate(
      `/lms/courses/${courseId}/assessments/${assessmentId}${liveQuery}`,
    );
  };

  const openHomeworkSetup = () => {
    const selected =
      homeworkRecipients.find((option) => option.id === homeworkRecipientId) ??
      homeworkRecipients[0];
    if (selected) {
      setHomeworkRecipientId(selected.id);
      const [kind, ...recipientParts] = selected.id.split(":");
      const recipientId = recipientParts.join(":");
      try {
        const rows = JSON.parse(
          window.localStorage.getItem(
            `ems-assessment-overrides-v1-${assessmentId}`,
          ) ?? "[]",
        ) as Record<string, unknown>[];
        const existing = rows.find(
          (row) => row.kind === kind && row.recipientId === recipientId,
        );
        if (existing) {
          const hasPeriod =
            existing.openEnabled === true && existing.closeEnabled === true;
          const attempts = existing.attempts as
            | { resultingLimit?: number }
            | undefined;
          setHomeworkSchedule({
            open: typeof existing.open === "string" ? existing.open : "",
            close: typeof existing.close === "string" ? existing.close : "",
            periodOn: hasPeriod,
            attemptsOn: existing.attemptsEnabled === true,
            attempts: String(attempts?.resultingLimit ?? 3),
            limitOn: existing.timeEnabled === true,
            limit:
              typeof existing.timeLimit === "string"
                ? existing.timeLimit
                : "30",
          });
        }
      } catch {
        // Fall back to the existing draft if saved preview data is malformed.
      }
    }
    setHomeworkError("");
    setLiveSettings(readLivePreferences() ?? defaultLiveSettings(maxScore));
    setHomeworkDialogOpen(true);
  };
  const saveHomeworkSetup = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const recipient = homeworkRecipients.find(
      (option) => option.id === homeworkRecipientId,
    );
    if (!recipient) {
      setHomeworkError("Оберіть спосіб зарахування або групу.");
      return;
    }
    const score = Number(liveSettings.score);
    if (!Number.isFinite(score) || score <= 0) {
      setHomeworkError(
        "Вкажіть максимальну оцінку за тест — число більше нуля.",
      );
      return;
    }
    if (
      homeworkSchedule.attemptsOn &&
      (!Number.isInteger(Number(homeworkSchedule.attempts)) ||
        Number(homeworkSchedule.attempts) < 1)
    ) {
      setHomeworkError("Кількість спроб має бути цілим числом від 1.");
      return;
    }
    if (
      homeworkSchedule.limitOn &&
      (!Number.isInteger(Number(homeworkSchedule.limit)) ||
        Number(homeworkSchedule.limit) < 1)
    ) {
      setHomeworkError("Обмеження часу має бути цілим числом від 1 хвилини.");
      return;
    }
    if (
      homeworkSchedule.periodOn &&
      (!homeworkSchedule.open ||
        !homeworkSchedule.close ||
        homeworkSchedule.close <= homeworkSchedule.open)
    ) {
      setHomeworkError("Вкажіть коректні дати початку та завершення доступу.");
      return;
    }

    const [kind, ...recipientParts] = recipient.id.split(":");
    const recipientId = recipientParts.join(":");
    const recipientName = recipient.label.split(" · ")[0] ?? recipient.label;
    const overrideKey = `ems-assessment-overrides-v1-${assessmentId}`;
    let rows: Record<string, unknown>[] = [];
    try {
      rows = JSON.parse(
        window.localStorage.getItem(overrideKey) ?? "[]",
      ) as Record<string, unknown>[];
    } catch {
      rows = [];
    }
    rows = rows.filter((row) => row.id !== "cohort-all-legacy-homework");
    const previousIndex = rows.findIndex(
      (row) => row.kind === kind && row.recipientId === recipientId,
    );
    const previous = previousIndex >= 0 ? rows[previousIndex] : undefined;
    const resultingLimit = homeworkSchedule.attemptsOn
      ? Number(homeworkSchedule.attempts)
      : undefined;
    const nextRow = {
      ...previous,
      id: previous?.id ?? `${kind}-${recipientId}`,
      kind,
      recipientId,
      recipientName,
      groupName: kind === "group" ? recipientName : undefined,
      studentCount: Number(recipient.label.match(/·\s*(\d+)/)?.[1] ?? 0),
      openEnabled: homeworkSchedule.periodOn,
      open: homeworkSchedule.periodOn ? homeworkSchedule.open : "",
      closeEnabled: homeworkSchedule.periodOn,
      close: homeworkSchedule.periodOn ? homeworkSchedule.close : "",
      timeEnabled: homeworkSchedule.limitOn,
      timeLimit: homeworkSchedule.limit,
      attemptsEnabled: homeworkSchedule.attemptsOn,
      attempts:
        resultingLimit === undefined
          ? undefined
          : {
              mode: "total",
              value: resultingLimit,
              baseLimit: baseAttempts,
              resultingLimit,
              appliedAt: new Date().toISOString(),
            },
      usedAttempts: previous?.usedAttempts ?? 0,
      updatedAt: new Date().toISOString(),
    };
    if (previousIndex >= 0) rows[previousIndex] = nextRow;
    else rows.push(nextRow);
    window.localStorage.setItem(overrideKey, JSON.stringify(rows));
    window.localStorage.setItem(
      homeworkRecipientKey(assessmentId),
      recipient.id,
    );
    window.localStorage.removeItem(homeworkAccessKey(assessmentId));
    window.localStorage.setItem(
      livePreferencesKey,
      JSON.stringify(liveSettings),
    );
    setHomeworkError("");
    setHomeworkDialogOpen(false);
    toast.success("Доступ до тесту налаштовано");
  };
  const clearHomeworkPeriod = () => {
    const [kind, ...recipientParts] = homeworkRecipientId.split(":");
    const recipientId = recipientParts.join(":");
    const key = `ems-assessment-overrides-v1-${assessmentId}`;
    try {
      const rows = JSON.parse(
        window.localStorage.getItem(key) ?? "[]",
      ) as Record<string, unknown>[];
      const next = rows.map((row) =>
        row.kind === kind && row.recipientId === recipientId
          ? {
              ...row,
              openEnabled: false,
              open: "",
              closeEnabled: false,
              close: "",
              updatedAt: new Date().toISOString(),
            }
          : row,
      );
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Keep the form usable if stored preview data is malformed.
    }
    setHomeworkSchedule((current) => ({
      ...current,
      periodOn: false,
      open: "",
      close: "",
    }));
    window.localStorage.removeItem(homeworkAccessKey(assessmentId));
  };
  const openOverrides = () => {
    selectTab("overrides");
  };
  const openLiveSetup = () => {
    setLiveSettings(readLivePreferences() ?? defaultLiveSettings(maxScore));
    setLiveSettingsError("");
    setLiveSetupOpen(true);
  };
  const toggleLiveSession = () => {
    if (liveSession) {
      finishLiveSession(assessmentId);
      setLiveSession(null);
      toast.success("Тестування в реальному часі завершено");
      return;
    }
    openLiveSetup();
  };
  const startLiveSession = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const score = Number(liveSettings.score);
    if (!Number.isFinite(score) || score <= 0) {
      setLiveSettingsError(
        "Вкажіть максимальну оцінку за тест — число більше нуля.",
      );
      return;
    }
    window.localStorage.setItem(
      livePreferencesKey,
      JSON.stringify(liveSettings),
    );
    const session: LiveSession = {
      id: `${assessmentId}-${Date.now()}`,
      courseId: numericCourseId,
      code: String(Math.floor(100000 + Math.random() * 900000)),
      startedAt: new Date().toISOString(),
      status: "active",
      settings: liveSettings,
    };
    saveLiveSession(assessmentId, session);
    setLiveSession(session);
    setLiveSetupOpen(false);
    toast.success("Тестування запущено");
    navigate(`/lms/courses/${courseId}/assessments/${assessmentId}/live`);
  };
  const copyAccessLink = (url: string) => {
    const fullUrl = `${window.location.origin}${url}`;
    if (!navigator.clipboard) {
      toast.info(fullUrl);
      return;
    }
    void navigator.clipboard
      .writeText(fullUrl)
      .then(() => toast.success("Посилання скопійовано"))
      .catch(() => toast.error("Не вдалося скопіювати посилання"));
  };

  return (
    <div className="space-y-4">
      <header className="flex items-start gap-2 md:gap-3 flex-col md:flex-row">
        <div className="flex md:gap-3">
          <Button
            asChild
            variant="ghost"
            size="icon"
            aria-label={studentWork ? "До робіт студента" : "До курсу"}
            className={studentWork ? "inline-flex" : "hidden md:inline-flex"}
          >
            <Link to={studentWork ?? `/lms/courses/${courseId}`}>
              <ChevronLeft aria-hidden="true" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="text-lg md:text-xl font-bold tracking-tight line-clamp-2">
              {title} {title} {title}
            </h1>
            <p className="text-sm text-muted-foreground">
              {course.data.title} · Тестове завдання
            </p>
          </div>
        </div>
        <Badge
          variant={assessment.published ? "success" : "secondary"}
          className="md:ms-auto ml-0"
        >
          <CheckCircle2 aria-hidden="true" />
          {assessment.published ? "Опубліковано" : "Чернетка"}
        </Badge>
      </header>

      <nav
        aria-label="Вкладки тестового завдання"
        className="assessment-task-tabs touch-pan-x overscroll-x-contain border-border flex h-10 gap-1 overflow-x-auto overflow-y-hidden border-b"
      >
        {visibleTabs.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            onClick={() => selectTab(key)}
            aria-current={activeTab === key ? "page" : undefined}
            className={`-mb-px flex h-10 shrink-0 items-center border-b-[3px] px-4 text-sm font-semibold whitespace-nowrap ${activeTab === key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </button>
        ))}
      </nav>

      {activeTab === "overrides" && role === "teacher" && (
        <AssessmentOverridesPanel runtime={runtime} embedded />
      )}
      {visitedTabs.includes("settings") && (
        <div hidden={activeTab !== "settings"}>
          <React.Suspense
            fallback={<LoadingState label="Завантаження налаштувань тесту…" />}
          >
            <AssessmentSettingsPanel
              key={assessmentId}
              embedded
              onContinue={() => selectTab("questions")}
            />
          </React.Suspense>
        </div>
      )}
      {visitedTabs.includes("questions") && (
        <div hidden={activeTab !== "questions"}>
          <React.Suspense
            fallback={<LoadingState label="Завантаження питань тесту…" />}
          >
            <AssessmentQuestionsPanel key={assessmentId} embedded />
          </React.Suspense>
        </div>
      )}
      {visitedTabs.includes("results") && (
        <div hidden={activeTab !== "results"}>
          <React.Suspense
            fallback={<LoadingState label="Завантаження результатів…" />}
          >
            <AssessmentResultsPanel
              initialStudentId={Number(searchParams.get("learner"))}
              runtime={runtime}
              courseId={numericCourseId}
              courseGroupIds={course.data.groupIds}
              assessment={assessment}
              maxScore={maxScore}
              key={assessmentId}
            />
          </React.Suspense>
        </div>
      )}
      {activeTab === "test" && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_310px]">
          <div className="space-y-4">
            <section className="bg-card overflow-hidden rounded-2xl border shadow-sm">
              <div className="border-border border-b px-4 py-3">
                <h2 className="text-[15px] font-semibold">Опис тесту</h2>
              </div>
              <div className="space-y-3 p-4">
                <p className="whitespace-pre-line text-sm">
                  {description || "Опис тесту не додано."}
                </p>
              </div>
            </section>
            {role === "teacher" && (
              <div className="grid gap-4 xl:grid-cols-2">
                <section className="bg-card flex flex-col overflow-hidden rounded-2xl border shadow-sm">
                  <div className="border-border flex items-center gap-2 border-b px-4 py-3">
                    <CalendarClock className="size-4 text-muted-foreground" />
                    <h2 className="text-[15px] font-semibold">
                      Запланувати доступ до тесту
                    </h2>
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-4">
                    <p className="text-sm text-muted-foreground">
                      Відкрийте доступ до тесту у визначений період. Результати
                      збираються автоматично.
                    </p>
                    <div className="flex flex-col 2xs:flex-row items-center gap-3 rounded-lg border bg-muted/40 px-3 py-3">
                      <div>
                        <span className="text-xs text-muted-foreground">
                          Код тестового завдання
                        </span>
                        <p className="font-mono text-3xl font-extrabold tracking-wide">
                          {accessCode}
                        </p>
                      </div>

                      <div className="2xs:ms-auto flex flex-wrap flex-row 2xs:flex-col 4xl:flex-row gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            copyAccessLink(
                              assessmentJoinPath(courseId, assessmentId),
                            )
                          }
                        >
                          <Copy /> Копіювати
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setAccessDialog({
                              title: "Доступ до тесту",
                              description:
                                "Відкрийте посилання або введіть код тестового завдання.",
                              code: accessCode,
                            })
                          }
                        >
                          <Eye /> Переглянути
                        </Button>
                      </div>
                    </div>
                    <div className="mt-auto flex flex-wrap justify-end gap-2">
                      <Button
                        size="sm"
                        type="button"
                        variant="outline"
                        onClick={openOverrides}
                      >
                        <span className="hidden 2xs:inline">
                          Відкрити перевизначення
                        </span>
                        <span className="inline 2xs:hidden">Відкрити</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={openHomeworkSetup}
                      >
                        Налаштувати доступ
                      </Button>
                    </div>
                  </div>
                </section>

                <section className="bg-card flex flex-col overflow-hidden rounded-2xl border shadow-sm">
                  <div className="border-border flex items-center gap-2 border-b px-4 py-3">
                    <Radio
                      className={`size-4 ${liveSession ? "text-destructive" : "text-muted-foreground"}`}
                    />
                    <h2 className="text-[15px] font-semibold">
                      В реальному часі
                    </h2>
                    {liveSession && (
                      <Badge variant="destructive" className="ms-auto">
                        Наживо
                      </Badge>
                    )}
                  </div>
                  <div className="flex flex-1 flex-col gap-4 p-4">
                    <p className="text-sm text-muted-foreground">
                      Тестування під час заняття: здобувачі освіти приєднуються
                      з телефонів, а ви бачите живий рейтинг на екрані.
                    </p>
                    {liveSession ? (
                      <>
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 rounded-lg border bg-muted/40 p-3">
                          <div className="text-center sm:text-left">
                            <p className="text-xs text-muted-foreground">
                              Код приєднання
                            </p>
                            <p className="text-4xl font-extrabold tracking-[0.18em]">
                              {liveSession.code}
                            </p>
                          </div>
                          <div className="sm:ms-auto flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                copyAccessLink(
                                  assessmentJoinPath(
                                    courseId,
                                    assessmentId,
                                    liveSession.code,
                                  ),
                                )
                              }
                            >
                              <Copy />
                              <span className="hidden 2xs:inline">
                                Копіювати посилання
                              </span>
                              <span className="2xs:hidden">Копіювати</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setAccessDialog({
                                  title: "Приєднатися до тесту наживо",
                                  description:
                                    "Відскануйте QR-код або введіть тимчасовий код, поки сесія активна.",
                                  code: liveSession.code,
                                })
                              }
                            >
                              <Eye /> Переглянути
                            </Button>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Сесію розпочато: {formatDate(liveSession.startedAt)}
                        </p>
                      </>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Запустіть сесію, щоб отримати код для приєднання та
                        відкрити рейтинг.
                      </p>
                    )}
                    <div className="mt-auto flex justify-end">
                      <Button
                        size="sm"
                        type="button"
                        variant="default"
                        onClick={
                          liveSession
                            ? () =>
                                navigate(
                                  `/lms/courses/${courseId}/assessments/${assessmentId}/live`,
                                )
                            : toggleLiveSession
                        }
                      >
                        {liveSession ? (
                          <>
                            <ArrowRight /> Перейти до тестування
                          </>
                        ) : (
                          <>
                            <Radio /> Почати тестування
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </section>
              </div>
            )}
            {role === "student" && (
              <section className="bg-card overflow-hidden rounded-2xl border shadow-sm">
                <div className="border-border flex items-center gap-2 border-b px-4 py-3">
                  <FileQuestion className="size-4 text-muted-foreground" />
                  <h2 className="text-[15px] font-semibold">
                    Проходження тесту
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-4 p-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {activeAttempt
                        ? `Спроба ${usedAttemptCount + 1} триває`
                        : attempts > 0
                          ? `Наступна спроба ${usedAttemptCount + 1} з ${attempts}`
                          : `Наступна спроба ${usedAttemptCount + 1} · без обмежень`}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {assessment.questionCount} питань · {duration} хвилин · до{" "}
                      {maxScore} балів
                    </p>
                  </div>
                  <Button
                    onClick={startOrResumeAttempt}
                    disabled={
                      !activeAttempt &&
                      attempts > 0 &&
                      usedAttemptCount >= attempts
                    }
                  >
                    {activeAttempt
                      ? "Продовжити останню спробу"
                      : "Почати тестування"}{" "}
                    <ArrowRight />
                  </Button>
                </div>
              </section>
            )}
            {role === "student" && (
              <section className="bg-card overflow-hidden rounded-2xl border shadow-sm">
                <div className="border-border border-b px-4 py-3">
                  <h2 className="text-[15px] font-semibold">
                    Результати ваших попередніх спроб
                  </h2>
                </div>
                {sortedAttempts.length === 0 ? (
                  <p className="p-4 text-sm text-muted-foreground">
                    Попередніх спроб ще немає.
                  </p>
                ) : (
                  <div className="divide-border divide-y">
                    {sortedAttempts.map((attempt, index) => {
                      const elapsed =
                        attempt.durationSeconds ??
                        (attempt.status === "started"
                          ? Math.max(
                              0,
                              Math.floor(
                                (Date.now() -
                                  new Date(attempt.startedAt).getTime()) /
                                  1000,
                              ),
                            )
                          : undefined);
                      return (
                        <article
                          key={attempt.id}
                          className="grid gap-3 p-4 sm:grid-cols-[minmax(120px,0.8fr)_repeat(4,minmax(0,1fr))] sm:items-center"
                        >
                          <div>
                            <p className="font-medium">
                              Спроба{" "}
                              {assessment.attemptsUsed +
                                studentAttempts.length -
                                index}
                            </p>
                            <Badge
                              variant={
                                attempt.status === "started"
                                  ? "warning"
                                  : "success"
                              }
                              className="mt-1"
                            >
                              {attempt.status === "started"
                                ? "Розпочато"
                                : "Завершено"}
                            </Badge>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Результат
                            </p>
                            <p className="text-sm font-medium">
                              {attempt.status === "completed"
                                ? `${attempt.score ?? 0} / ${maxScore} балів`
                                : "—"}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Початок
                            </p>
                            <p className="text-sm">
                              {formatAttemptDate(attempt.startedAt)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Завершення
                            </p>
                            <p className="text-sm">
                              {formatAttemptDate(attempt.completedAt)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Затрачений час
                            </p>
                            <p className="text-sm">
                              {elapsed === undefined
                                ? "—"
                                : formatElapsed(elapsed)}
                            </p>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            )}
          </div>

          <aside className="space-y-4">
            <section className="bg-card h-fit overflow-hidden rounded-2xl border shadow-sm">
              <div className="border-border border-b px-4 py-3">
                <h2 className="text-[15px] font-semibold">Інформація</h2>
              </div>
              <dl className="divide-border divide-y px-4 py-1 text-sm">
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Початок</dt>
                  <dd className="text-right">{formatDate(accessOpen)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Завершення</dt>
                  <dd className="text-right">{formatDate(accessClose)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Обмеження часу</dt>
                  <dd>{duration} хв</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Кількість питань</dt>
                  <dd>{assessment.questionCount}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Макс. бал</dt>
                  <dd>{maxScore}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Прохідний бал</dt>
                  <dd>{assessment.passingScore}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted-foreground">Спроб</dt>
                  <dd>
                    <Badge variant="outline">
                      <Clock aria-hidden="true" />
                      {attempts > 0 ? attempts : "Без обмежень"}
                    </Badge>
                  </dd>
                </div>
              </dl>
            </section>
          </aside>
        </div>
      )}

      <HomeworkSetupDialog
        open={homeworkDialogOpen}
        onOpenChange={setHomeworkDialogOpen}
        onSubmit={saveHomeworkSetup}
        schedule={homeworkSchedule}
        setSchedule={setHomeworkSchedule}
        onClearPeriod={clearHomeworkPeriod}
        liveSettings={liveSettings}
        setLiveSettings={setLiveSettings}
        error={homeworkError}
        recipients={homeworkRecipients.map(({ id, label }) => ({ id, label }))}
        selectedRecipient={homeworkRecipientId}
        onRecipientChange={setHomeworkRecipientId}
      />
      <LiveSetupDialog
        open={liveSetupOpen}
        onOpenChange={setLiveSetupOpen}
        onSubmit={startLiveSession}
        liveSettings={liveSettings}
        setLiveSettings={setLiveSettings}
        error={liveSettingsError}
      />
      {accessDialog && (
        <AssessmentAccessCodeDialog
          open
          onOpenChange={(open) => {
            if (!open) setAccessDialog(null);
          }}
          title={accessDialog.title}
          description={accessDialog.description}
          code={accessDialog.code}
        />
      )}
    </div>
  );
}
