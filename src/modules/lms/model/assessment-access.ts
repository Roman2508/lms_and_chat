import type { EmsUser, LmsModuleRuntime } from "@/integration/contracts";

import { readEnrollment } from "./enrollment-preview";

export const assessmentAccessCode = (assessmentId: number | string) => `TEST-${assessmentId}`;
export const assessmentJoinPath = (courseId: number | string, assessmentId: number | string, sessionCode?: string) => {
  const path = `/lms/courses/${courseId}/assessments/join/${assessmentAccessCode(assessmentId)}`;
  return sessionCode ? `${path}?session=${encodeURIComponent(sessionCode)}` : path;
};

export type AssessmentOverrideRecord = {
  id?: string;
  kind: "student" | "group" | "cohort";
  recipientId: string;
  recipientName?: string;
  openEnabled?: boolean;
  open?: string;
  closeEnabled?: boolean;
  close?: string;
  timeEnabled?: boolean;
  timeLimit?: string;
  attemptsEnabled?: boolean;
  attempts?: { resultingLimit: number };
  updatedAt?: string;
};

export type EffectiveAssessmentConditions = {
  open: string;
  close: string;
  timeLimitMinutes: number;
  attempts: number;
};

function readObject(key: string): Record<string, unknown> {
  try {
    return JSON.parse(window.localStorage.getItem(key) ?? "{}") as Record<string, unknown>;
  } catch {
    return {};
  }
}

function readTimeOverrides(assessmentId: number): AssessmentOverrideRecord[] {
  try {
    const key = `ems-assessment-overrides-v1-${assessmentId}`;
    const saved = window.localStorage.getItem(key);
    const rows = saved === null ? [] : JSON.parse(saved) as AssessmentOverrideRecord[];
    const legacy = readObject(`ems-assessment-homework-access-v1-${assessmentId}`);
    const periodOn = legacy.periodOn === true;
    const attemptsOn = legacy.attemptsOn === true;
    const timeEnabled = legacy.limitOn === true;
    const legacyKey = `ems-assessment-homework-access-v1-${assessmentId}`;
    if (!periodOn && !attemptsOn && !timeEnabled) return rows;
    if (rows.some((row) => row.id === "cohort-all-legacy-homework")) return rows;
    const now = new Date().toISOString();
    const migrated: AssessmentOverrideRecord[] = [{
      id: "cohort-all-legacy-homework",
      kind: "cohort",
      recipientId: "all",
      recipientName: "Усі зараховані",
      openEnabled: periodOn && typeof legacy.open === "string" && Boolean(legacy.open),
      open: periodOn && typeof legacy.open === "string" ? legacy.open : "",
      closeEnabled: periodOn && typeof legacy.close === "string" && Boolean(legacy.close),
      close: periodOn && typeof legacy.close === "string" ? legacy.close : "",
      timeEnabled,
      timeLimit: typeof legacy.limit === "string" ? legacy.limit : "30",
      attemptsEnabled: attemptsOn,
      attempts: attemptsOn ? { resultingLimit: Number(legacy.attempts) || 1 } : undefined,
      updatedAt: now,
    }];
    const next = [...rows, ...migrated];
    window.localStorage.setItem(key, JSON.stringify(next));
    window.localStorage.removeItem(legacyKey);
    return next;
  } catch {
    return [];
  }
}

export function isEnrolled(user: EmsUser, courseId: string, participants: EmsUser[]) {
  if (!user.student) return false;
  const enrollment = readEnrollment(courseId);
  if (
    enrollment.joined.includes(user.id) ||
    enrollment.manual.includes(user.id) ||
    enrollment.groups.includes(user.student.group.id)
  ) return true;

  const groupMembers = participants
    .filter((participant) => participant.student?.group.id === user.student?.group.id)
    .sort((a, b) => a.id - b.id);
  const memberIndex = groupMembers.findIndex((participant) => participant.id === user.id);
  if (memberIndex < 0) return false;
  const subgroupId = `${user.student.group.id}:${(memberIndex % 2) + 1}`;
  return enrollment.subgroups.includes(subgroupId);
}

function latestOverride(rows: AssessmentOverrideRecord[]) {
  return [...rows].sort((a, b) => (b.updatedAt ?? "").localeCompare(a.updatedAt ?? ""))[0];
}

function applicableOverrides(rows: AssessmentOverrideRecord[], user: EmsUser, courseId: string, participants: EmsUser[]) {
  const enrollment = readEnrollment(courseId);
  const isManual = enrollment.manual.includes(user.id);
  const isSelfRegistered = enrollment.self && enrollment.joined.includes(user.id);
  const isCurrentEnrollee = isEnrolled(user, courseId, participants);
  const candidates: AssessmentOverrideRecord[][] = [
    rows.filter((row) => row.kind === "student" && row.recipientId === String(user.id)),
    user.student ? rows.filter((row) => row.kind === "group" && row.recipientId === user.student?.group.name) : [],
    isManual ? rows.filter((row) => row.kind === "cohort" && row.recipientId === "manual") : [],
    isSelfRegistered ? rows.filter((row) => row.kind === "cohort" && row.recipientId === "self") : [],
    isCurrentEnrollee ? rows.filter((row) => row.kind === "cohort" && row.recipientId === "all") : [],
  ];
  return candidates.map((items) => latestOverride(items)).filter((row): row is AssessmentOverrideRecord => Boolean(row));
}

export function getEffectiveAssessmentConditions(
  courseId: string,
  assessmentId: number,
  user: EmsUser,
  participants: EmsUser[],
  defaults: EffectiveAssessmentConditions,
): EffectiveAssessmentConditions {
  const candidates = applicableOverrides(readTimeOverrides(assessmentId), user, courseId, participants);
  const resolve = <K extends "open" | "close">(field: K, enabled: "openEnabled" | "closeEnabled") => {
    const override = candidates.find((row) => row[enabled]);
    return override?.[field] ?? defaults[field];
  };
  const time = candidates.find((row) => row.timeEnabled);
  const attempts = candidates.find((row) => row.attemptsEnabled && row.attempts);
  return {
    open: resolve("open", "openEnabled"),
    close: resolve("close", "closeEnabled"),
    timeLimitMinutes: time ? Number(time.timeLimit) || defaults.timeLimitMinutes : defaults.timeLimitMinutes,
    attempts: attempts?.attempts?.resultingLimit ?? defaults.attempts,
  };
}

export async function getAssessmentAccessIssue(
  runtime: LmsModuleRuntime,
  courseId: string,
  assessmentId: number,
  liveSessionCode?: string,
): Promise<string | null> {
  const user = runtime.currentUser;
  if (!user.roles.some((role) => role.key === "student")) {
    return "Це посилання призначене для здобувачів освіти.";
  }

  const [course, assessments, participantResult] = await Promise.all([
    runtime.repository.getCourse(Number(courseId)),
    runtime.repository.listAssessments(Number(courseId)),
    runtime.repository.listParticipants({ courseId: Number(courseId), limit: 1000 }),
  ]);
  if (!course) return "Курс не знайдено.";
  const assessment = assessments.find((item) => item.id === assessmentId);
  if (!assessment) return "Тестове завдання не знайдено.";
  if (!assessment.published) return "Це тестове завдання ще не опубліковано.";

  if (!isEnrolled(user, courseId, participantResult.items)) {
    return "Ви не зараховані на курс із цим тестовим завданням. Зверніться до викладача.";
  }

  if (liveSessionCode) {
    const activeSession = readObject(`ems-assessment-live-session-${assessmentId}`);
    return activeSession.code === liveSessionCode
      ? null
      : "Сесію в реальному часі завершено або код приєднання неправильний.";
  }

  const globalSettings = readObject(`ems-assessment-settings-${assessmentId}`);
  const globalOpen = typeof globalSettings.open === "string" ? globalSettings.open : "";
  const globalClose = typeof globalSettings.close === "string" ? globalSettings.close : "";
  const conditions = getEffectiveAssessmentConditions(
    courseId,
    assessmentId,
    user,
    participantResult.items,
    {
      open: globalOpen,
      close: globalClose,
      timeLimitMinutes: Number(globalSettings.limit) || assessment.timeLimitMinutes,
      attempts: Number(globalSettings.attempts) || assessment.attempts,
    },
  );
  const { open, close } = conditions;
  const now = Date.now();

  if (open && Number.isFinite(Date.parse(open)) && now < Date.parse(open)) {
    return `Тест ще не відкрито. Доступ буде з ${new Intl.DateTimeFormat("uk-UA", { dateStyle: "long", timeStyle: "short" }).format(new Date(open))}.`;
  }
  if (close && Number.isFinite(Date.parse(close)) && now > Date.parse(close)) {
    return "Період доступу до тесту завершився.";
  }
  return null;
}
