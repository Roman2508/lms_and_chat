export type QuestionBank = {
  id: string;
  name: string;
  updatedAt: string;
  origin?: "assessment" | "manual";
};
export type BankQuestion = {
  id: string;
  bankId: string;
  prompt: string;
  type: string;
  points: number;
  updatedAt: string;
  usedInTests: string[];
  answers?: Record<string, unknown>;
};
export type QuestionBankState = {
  banks: QuestionBank[];
  questions: BankQuestion[];
};

const storageKey = (courseId: string | number) =>
  `ems-lms-question-banks-course-${courseId}`;
const today = () => new Date().toISOString();

function seedState(courseId: string | number): QuestionBankState {
  if (String(courseId) !== "1") return { banks: [], questions: [] };
  const updatedAt = today();
  const banks: QuestionBank[] = [
    { id: "bank-main", name: "Основний банк", updatedAt, origin: "assessment" },
    {
      id: "bank-basics",
      name: "Основи інформатики та інформаційних технологій",
      updatedAt,
      origin: "manual",
    },
    {
      id: "bank-systems",
      name: "Інформаційні системи",
      updatedAt,
      origin: "manual",
    },
    {
      id: "bank-networks",
      name: "Комп'ютерні мережі",
      updatedAt,
      origin: "manual",
    },
    {
      id: "bank-security",
      name: "Інформаційна безпека",
      updatedAt,
      origin: "manual",
    },
  ];
  const questions: BankQuestion[] = [
    {
      id: "qb-1",
      bankId: "bank-main",
      prompt: "Що з наведеного є прикладом операційної системи?",
      type: "Одна правильна відповідь",
      points: 1,
      updatedAt,
      usedInTests: ["3001"],
    },
    {
      id: "qb-2",
      bankId: "bank-main",
      prompt: "Які функції виконує операційна система?",
      type: "Кілька правильних відповідей",
      points: 2,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-3",
      bankId: "bank-main",
      prompt: "Твердження: SSD не має рухомих частин.",
      type: "Правильно / Неправильно",
      points: 1,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-4",
      bankId: "bank-basics",
      prompt: "Установіть відповідність між пристроєм і його призначенням.",
      type: "Встановлення відповідності",
      points: 2,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-5",
      bankId: "bank-basics",
      prompt: "Як називається програма для перегляду вебсторінок?",
      type: "Коротка текстова відповідь",
      points: 1,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-6",
      bankId: "bank-basics",
      prompt: "Обчисліть кількість бітів у двох байтах.",
      type: "Числова відповідь",
      points: 1,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-7",
      bankId: "bank-basics",
      prompt: "Поясніть роль операційної системи в роботі комп'ютера.",
      type: "Розгорнута відповідь (есе)",
      points: 3,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-13",
      bankId: "bank-systems",
      prompt: "Що є основним призначенням інформаційної системи?",
      type: "Одна правильна відповідь",
      points: 1,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-14",
      bankId: "bank-systems",
      prompt: "Назвіть складові інформаційної системи.",
      type: "Коротка текстова відповідь",
      points: 2,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-8",
      bankId: "bank-networks",
      prompt:
        "Який протокол зазвичай використовують для захищеного перегляду вебсторінок?",
      type: "Одна правильна відповідь",
      points: 1,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-9",
      bankId: "bank-networks",
      prompt: "Які пристрої можуть з'єднувати локальні мережі?",
      type: "Кілька правильних відповідей",
      points: 2,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-10",
      bankId: "bank-networks",
      prompt: "Поясніть призначення IP-адреси в мережі.",
      type: "Розгорнута відповідь (есе)",
      points: 3,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-11",
      bankId: "bank-security",
      prompt: "Який спосіб найкраще захищає обліковий запис?",
      type: "Одна правильна відповідь",
      points: 1,
      updatedAt,
      usedInTests: [],
    },
    {
      id: "qb-12",
      bankId: "bank-security",
      prompt: "Які ознаки можуть вказувати на фішингове повідомлення?",
      type: "Кілька правильних відповідей",
      points: 2,
      updatedAt,
      usedInTests: [],
    },
  ];
  return { banks, questions };
}

export function readQuestionBankState(
  courseId: string | number,
): QuestionBankState {
  const raw = window.localStorage.getItem(storageKey(courseId));
  if (!raw) return seedState(courseId);
  try {
    const parsed = JSON.parse(raw) as QuestionBankState;
    if (Array.isArray(parsed.banks) && Array.isArray(parsed.questions)) {
      return {
        ...parsed,
        banks: parsed.banks.map((bank) => ({
          ...bank,
          origin:
            bank.origin ?? (bank.id === "bank-main" ? "assessment" : "manual"),
        })),
      };
    }
  } catch {
    window.localStorage.removeItem(storageKey(courseId));
  }
  return seedState(courseId);
}

export function writeQuestionBankState(
  courseId: string | number,
  state: QuestionBankState,
) {
  window.localStorage.setItem(storageKey(courseId), JSON.stringify(state));
}

export function persistQuestionBankState(
  courseId: string | number,
  state: QuestionBankState,
) {
  writeQuestionBankState(courseId, state);
  return state;
}

export function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatBankDate(value: string) {
  return new Intl.DateTimeFormat("uk-UA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}
