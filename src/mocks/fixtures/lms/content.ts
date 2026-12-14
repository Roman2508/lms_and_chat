import type { Assignment, Assessment, LessonMaterial, MaterialKind } from "@/modules/lms/model/types"

const node = (
  id: number,
  kind: MaterialKind,
  title: string,
  meta: string,
  extra: Partial<LessonMaterial> = {},
): LessonMaterial => ({
  id,
  courseId: 1,
  kind,
  title,
  meta,
  url: null,
  completed: false,
  published: true,
  hidden: false,
  locked: false,
  children: [],
  ...extra,
})

/**
 * Структура курсу відповідає референсу (CT2):
 * теми верхнього рівня → підтеми (акордіони) → матеріали.
 */
export const mockMaterials: LessonMaterial[] = [
  node(1001, "section", "Вступ", "", {
    children: [
      node(1002, "file", "Силабус курсу", "PDF · 240 КБ", {
        completed: true,
        url: "/lms/courses/1/materials/1002",
        description: "Структура, цілі та правила роботи в курсі.",
        files: [{ id: 5, name: "Силабус_курсу.pdf", sizeLabel: "240 КБ", url: "data:application/pdf,Демонстраційний%20силабус" }],
      }),
      node(1004, "url", "Вступне відео", "Зовнішнє посилання", {
        completed: true,
        url: "https://example.edu/pharm-intro",
        openInNewTab: true,
        description: "Коротке вступне відео до курсу.",
      }),
    ],
  }),
  node(1005, "section", "Тема 1. Загальна фармакологія", "", {
    children: [
          node(1006, "label", "Матеріали теми відкриваються після проходження вступного тесту.", "", {
            contentHtml: "<p>Матеріали теми відкриваються після проходження вступного тесту.</p>",
          }),
      node(1007, "section", "Лекції", "", {
        children: [
          node(1008, "file", "Лекція 1. Всмоктування та розподіл", "PDF · 1,2 МБ", {
            completed: true,
            url: "/lms/courses/1/materials/1008",
            description: "Основні етапи всмоктування та розподілу лікарських речовин в організмі.",
            files: [{ id: 1, name: "Лекція_1.pdf", sizeLabel: "1,2 МБ", url: "data:application/pdf,Демонстраційний%20файл%20лекції" }],
          }),
          node(1009, "page", "Конспект: біотрансформація та виведення", "Сторінка · 12 хв", {
            completed: true,
            url: "/lms/courses/1/materials/1009",
            contentHtml: "<h2>Біотрансформація лікарських речовин</h2><p>Біотрансформація — це сукупність хімічних перетворень лікарських речовин в організмі.</p><p><strong>Основні фази:</strong></p><ol><li>Функціоналізація молекули</li><li>Кон'югація з полярними сполуками</li></ol>",
          }),
          node(1010, "file", "Лекція 2. Механізми дії", "PDF · 980 КБ", {
            url: "/lms/courses/1/materials/1010",
            description: "Рецепторні та нерецепторні механізми дії лікарських засобів.",
            files: [{ id: 2, name: "Лекція_2.pdf", sizeLabel: "980 КБ", url: "data:application/pdf,Демонстраційний%20файл%20лекції" }],
          }),
        ],
      }),
      node(1011, "section", "Практичні заняття", "", {
        children: [
          node(1012, "assign", "Практична 1. Класифікація лікарських засобів", "Термін: 12 жовт., 23:59", {
            url: "/lms/courses/1/assignments/2001",
          }),
          node(1013, "assign", "Практична 1.2 (чернетка)", "Термін не встановлено", {
            hidden: true,
            url: "/lms/courses/1/assignments/2003",
          }),
          node(1014, "folder", "Збірка задач", "Папка · 4 файли", {
            children: [
              node(1015, "file", "Задача 1", "PDF · 320 КБ", {
                files: [{ id: 3, name: "Задача_1.pdf", sizeLabel: "320 КБ", url: "data:application/pdf,Демонстраційний%20файл%20задачі" }],
              }),
              node(1016, "file", "Задача 2", "PDF · 280 КБ", {
                files: [{ id: 4, name: "Задача_2.pdf", sizeLabel: "280 КБ", url: "data:application/pdf,Демонстраційний%20файл%20задачі" }],
              }),
            ],
            description: "Добірка задач для самостійного опрацювання.",
            showChildrenOnCoursePage: true,
          }),
        ],
      }),
      node(1017, "url", "Довідник лікарських засобів", "Зовнішнє посилання", {
        url: "https://example.edu/drugs",
      }),
      node(1018, "quiz", "Тест до теми 1", "10 питань · 20 хв", {
        locked: true,
        url: "/lms/courses/1/assessments/3001/task",
      }),
    ],
  }),
  node(1019, "section", "Тема 2. Протизапальні засоби", "", {
    children: [
      node(1020, "section", "Лекції", "", {
        children: [
          node(1021, "file", "Лекція 3. НПЗЗ", "PDF · 980 КБ"),
          node(1022, "page", "Конспект: глюкокортикоїди", "Сторінка · 9 хв"),
        ],
      }),
      node(1023, "assign", "Лабораторна 1. Рецептура", "Термін: 26 жовт., 23:59", {
        url: "/lms/courses/1/assignments/2002",
      }),
      node(1024, "quiz", "Контрольний тест", "15 питань · 30 хв", {
        url: "/lms/courses/1/assessments/3002/task",
      }),
    ],
  }),
  node(1025, "section", "Підсумковий контроль", "", {
    children: [
      node(1027, "quiz", "Екзаменаційний тест", "30 питань · 60 хв", {
        locked: true,
        url: "/lms/courses/1/assessments/3001/task",
      }),
    ],
  }),
]

export const mockAssignments: Assignment[] = [
  {
    id: 2001,
    courseId: 1,
    title: "Практична 1. Класифікація лікарських засобів",
    description:
      "Складіть порівняльну таблицю основних груп лікарських засобів за фармакологічною класифікацією. Для кожної групи вкажіть механізм дії, показання, основні побічні ефекти та 2–3 приклади препаратів.",
    kind: "practice",
    dueAt: "2026-10-12T23:59:00.000Z",
    openedAt: "2026-10-05T09:00:00.000Z",
    maxScore: 12,
    attempts: 1,
    files: [
      {
        id: 9001,
        name: "Методичні вказівки.pdf",
        sizeLabel: "380 КБ",
      },
    ],
    maxSubmissionFiles: 3,
    maxSubmissionSizeMb: 20,
    showOnCoursePage: true,
    hidden: false,
    locked: false,
    criteria: [
      { label: "Повнота охоплення груп", weight: 40 },
      { label: "Правильність класифікації", weight: 40 },
      { label: "Оформлення і джерела", weight: 20 },
    ],
    submissionCount: 26,
    gradedCount: 15,
    sectionPath: ["Тема 1. Загальна фармакологія", "Практичні заняття"],
  },
  {
    id: 2002,
    courseId: 1,
    title: "Лабораторна 1. Рецептура",
    description:
      "Оформіть рецептурні бланки для п'яти препаратів за вимогами Наказу МОЗ України.",
    kind: "lab",
    dueAt: "2026-10-26T23:59:00.000Z",
    openedAt: "2026-10-14T09:00:00.000Z",
    maxScore: 100,
    attempts: 2,
    hidden: false,
    locked: false,
    criteria: [
      { label: "Коректність оформлення", weight: 60 },
      { label: "Ясність пояснень", weight: 40 },
    ],
    submissionCount: 0,
    gradedCount: 0,
    sectionPath: ["Тема 2. Протизапальні засоби"],
  },
  {
    id: 2003,
    courseId: 1,
    title: "Реферат. Фармакологія рецепторів",
    description:
      "Підготуйте реферат обсягом 3–5 сторінок про рецепторні типи та їх клінічне значення.",
    kind: "essay",
    dueAt: "2026-12-01T23:59:00.000Z",
    openedAt: "2026-11-01T09:00:00.000Z",
    maxScore: 100,
    attempts: 1,
    hidden: true,
    locked: false,
    criteria: [{ label: "Оцінка викладача", weight: 100 }],
    submissionCount: 0,
    gradedCount: 0,
    sectionPath: ["Тема 1. Загальна фармакологія", "Практичні заняття"],
  },
]

export const mockAssessments: Assessment[] = [
  {
    id: 3001,
    courseId: 1,
    title: "Підсумковий контроль. Теми 1–4",
    description: "Тест із 20 запитань за темами 1–4. Оцінюється автоматично.",
    questionCount: 20,
    timeLimitMinutes: 30,
    passingScore: 60,
    maxScore: 100,
    attempts: 2,
    attemptsUsed: 0,
    published: true,
  },
  {
    id: 3002,
    courseId: 1,
    title: "Тест. Фармакокінетика",
    description: "Блок із 15 запитань на фармакокінетику.",
    questionCount: 15,
    timeLimitMinutes: 20,
    passingScore: 50,
    maxScore: 100,
    attempts: 3,
    attemptsUsed: 1,
    published: true,
  },
]
