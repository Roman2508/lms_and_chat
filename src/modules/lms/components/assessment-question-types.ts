export type AssessmentQuestion = {
  id: string;
  prompt: string;
  type: string;
  points: number;
  bank: string;
};

export type AssessmentRandomBlock = {
  id: string;
  bank: string;
  amount: number;
  available: number;
  points: number;
};

export type AssessmentQuestionItem =
  | { kind: "question"; value: AssessmentQuestion }
  | { kind: "random"; value: AssessmentRandomBlock };
