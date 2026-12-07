export type AssessmentAttemptMode = "scheduled" | "live";
export type AssessmentAnswerMark = "correct" | "incorrect" | "open" | "pending";

export type StoredAssessmentAnswer = {
  questionId: number;
  mark: AssessmentAnswerMark;
  response: string;
};
export type StoredAssessmentExitEvent = {
  exitedAt: string;
  returnedAt: string;
  question: number;
  seconds: number;
};

export type StoredAssessmentAttempt = {
  id: string;
  userId: number;
  userName: string;
  groupName: string;
  mode: AssessmentAttemptMode;
  sessionId?: string;
  sessionCode?: string;
  status: "started" | "completed";
  startedAt: string;
  completedAt?: string;
  durationSeconds: number;
  currentQuestion?: number;
  score: number;
  correct: number;
  incorrect: number;
  outsideCount: number;
  outsideSeconds: number;
  exitEvents?: StoredAssessmentExitEvent[];
  answers: StoredAssessmentAnswer[];
};

export type StoredLiveSession = {
  id: string;
  courseId: number;
  code: string;
  startedAt: string;
  endedAt?: string;
  status: "active" | "ended";
  settings?: Record<string, unknown>;
  participantIds?: number[];
};

const attemptsKey = (assessmentId: number | string) =>
  `ems-assessment-attempt-records-v1-${assessmentId}`;
const sessionsKey = (assessmentId: number | string) =>
  `ems-assessment-live-session-history-v1-${assessmentId}`;

export function readStoredAssessmentAttempts(
  assessmentId: number | string,
): StoredAssessmentAttempt[] {
  try {
    return JSON.parse(
      window.localStorage.getItem(attemptsKey(assessmentId)) ?? "[]",
    ) as StoredAssessmentAttempt[];
  } catch {
    return [];
  }
}

export function saveStoredAssessmentAttempt(
  assessmentId: number | string,
  attempt: StoredAssessmentAttempt,
) {
  const rows = readStoredAssessmentAttempts(assessmentId);
  const index = rows.findIndex((row) => row.id === attempt.id);
  if (index < 0) rows.push(attempt);
  else rows[index] = attempt;
  window.localStorage.setItem(attemptsKey(assessmentId), JSON.stringify(rows));

  if (attempt.mode === "live" && (attempt.sessionId || attempt.sessionCode)) {
    const sessions = readLiveSessions(assessmentId);
    const session = sessions.find((item) =>
      attempt.sessionId ? item.id === attempt.sessionId : item.code === attempt.sessionCode,
    );
    if (session && !session.participantIds?.includes(attempt.userId)) {
      const updated = {
        ...session,
        participantIds: [...(session.participantIds ?? []), attempt.userId],
      };
      const sessionIndex = sessions.findIndex((item) => item.id === updated.id);
      sessions[sessionIndex] = updated;
      window.localStorage.setItem(sessionsKey(assessmentId), JSON.stringify(sessions));
      try {
        const activeKey = `ems-assessment-live-session-${assessmentId}`;
        const active = JSON.parse(window.localStorage.getItem(activeKey) ?? "null") as StoredLiveSession | null;
        if (active?.id === updated.id) window.localStorage.setItem(activeKey, JSON.stringify(updated));
      } catch {
        // Session history remains saved even if the active session entry is malformed.
      }
    }
  }
}

export function saveLiveSession(
  assessmentId: number | string,
  session: StoredLiveSession,
) {
  window.localStorage.setItem(
    `ems-assessment-live-session-${assessmentId}`,
    JSON.stringify(session),
  );
  const rows = readLiveSessions(assessmentId);
  const index = rows.findIndex((row) => row.id === session.id);
  if (index < 0) rows.unshift(session);
  else rows[index] = session;
  window.localStorage.setItem(sessionsKey(assessmentId), JSON.stringify(rows));
}

export function readLiveSessions(
  assessmentId: number | string,
): StoredLiveSession[] {
  try {
    return JSON.parse(
      window.localStorage.getItem(sessionsKey(assessmentId)) ?? "[]",
    ) as StoredLiveSession[];
  } catch {
    return [];
  }
}

export function finishLiveSession(assessmentId: number | string) {
  const activeKey = `ems-assessment-live-session-${assessmentId}`;
  try {
    const session = JSON.parse(
      window.localStorage.getItem(activeKey) ?? "null",
    ) as StoredLiveSession | null;
    if (session) {
      saveLiveSession(assessmentId, {
        ...session,
        status: "ended",
        endedAt: new Date().toISOString(),
      });
    }
  } catch {
    // Keep ending a session possible if preview data is malformed.
  }
  window.localStorage.removeItem(activeKey);
}
