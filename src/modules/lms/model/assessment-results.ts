export type Mark = "correct" | "incorrect" | "open" | "pending";
export type Attempt = {
  id: string;
  status: "completed" | "started";
  startedAt: string;
  completedAt?: string;
  durationSeconds: number;
  score: number;
  correct: number;
  incorrect: number;
  outsideCount: number;
  outsideSeconds: number;
  answers: Mark[];
  mode?: "scheduled" | "live";
  sessionCode?: string;
};
export type QuestionColumn = { id: number; open: boolean };
export function readQuestions(
  assessmentId: number,
  fallbackCount: number,
): QuestionColumn[] {
  type Item = { kind?: string; value?: { type?: string } };
  try {
    const items = JSON.parse(
      localStorage.getItem(`ems-lms-assessment-items-${assessmentId}`) ?? "[]",
    ) as Item[];
    const types = items
      .filter((item) => item.kind === "question")
      .map((item) => item.value?.type ?? "");
    return Array.from({ length: fallbackCount }, (_, index) => ({
      id: index + 1,
      open: /відкр|есе|розгор|коротк/i.test(types[index] ?? ""),
    }));
  } catch {
    return Array.from({ length: fallbackCount }, (_, index) => ({
      id: index + 1,
      open: index === 3,
    }));
  }
}
export function makeDemoAttempts(
  studentIndex: number,
  questionColumns: QuestionColumn[],
  maxScore: number,
): Attempt[] {
  const countByStudent = [2, 3, 1, 0, 2, 1, 3, 2][studentIndex % 8] ?? 1;
  const now = Date.now();
  return Array.from({ length: countByStudent }, (_, attemptIndex) => {
    const isCurrent =
      studentIndex % 9 === 0 && attemptIndex === countByStudent - 1;
    const startedAt = new Date(
      now -
        (studentIndex * 37 + (countByStudent - attemptIndex) * 95 + 12) *
          60_000,
    );
    const durationSeconds =
      360 + ((studentIndex * 211 + attemptIndex * 137) % 2400);
    const completedAt = isCurrent
      ? undefined
      : new Date(startedAt.getTime() + durationSeconds * 1000);
    const answeredCount = isCurrent
      ? Math.min(
          questionColumns.length,
          2 + (studentIndex % Math.max(1, questionColumns.length)),
        )
      : questionColumns.length;
    const answers = questionColumns.map((question, index): Mark => {
      if (index >= answeredCount) return "pending";
      if (question.open) return "open";
      return (studentIndex + attemptIndex + index) % 5 === 0
        ? "incorrect"
        : "correct";
    });
    const correct = answers.filter((mark) => mark === "correct").length;
    const incorrect = answers.filter((mark) => mark === "incorrect").length;
    const marked = correct + incorrect;
    const score = marked
      ? Math.round((correct / marked) * maxScore * 10) / 10
      : 0;
    return {
      id: `${studentIndex}-${attemptIndex}`,
      status: completedAt ? "completed" : "started",
      startedAt: startedAt.toISOString(),
      completedAt: completedAt?.toISOString(),
      durationSeconds,
      score,
      correct,
      incorrect,
      outsideCount: studentIndex % 6 === 0 ? 1 + (studentIndex % 2) : 0,
      outsideSeconds: studentIndex % 6 === 0 ? 24 + studentIndex * 3 : 0,
      answers,
      mode: studentIndex % 4 === 0 || (studentIndex % 4 === 1 && attemptIndex === 1)
        ? "live"
        : "scheduled",
      sessionCode: studentIndex % 4 === 0 || (studentIndex % 4 === 1 && attemptIndex === 1)
        ? String(620000 + studentIndex * 10 + attemptIndex)
        : undefined,
    };
  });
}
export function readTestSettings(assessmentId: string) {
  try {
    return JSON.parse(
      window.localStorage.getItem(`ems-assessment-settings-${assessmentId}`) ??
        "{}",
    ) as {
      open?: string;
      close?: string;
      limitOn?: boolean;
      limit?: string;
      max?: string;
      attempts?: string;
      name?: string;
      description?: string;
    };
  } catch {
    return {};
  }
}
