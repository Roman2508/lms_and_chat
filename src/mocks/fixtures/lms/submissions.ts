import type { Submission } from "@/modules/lms/model/types"

import { mockStudents } from "./entities"

type SubmissionTemplate = {
  status: Submission["status"]
  score: number | null
  late: boolean
  submittedAt: string | null
}

const templates: SubmissionTemplate[] = [
  { status: "graded", score: 92, late: false, submittedAt: "2026-10-10T18:24:00.000Z" },
  { status: "graded", score: 78, late: false, submittedAt: "2026-10-11T09:12:00.000Z" },
  { status: "graded", score: 64, late: true, submittedAt: "2026-10-13T07:45:00.000Z" },
  { status: "submitted", score: null, late: false, submittedAt: "2026-10-12T20:03:00.000Z" },
  { status: "submitted", score: null, late: false, submittedAt: "2026-10-12T21:47:00.000Z" },
  { status: "not_submitted", score: null, late: false, submittedAt: null },
  { status: "returned", score: 55, late: false, submittedAt: "2026-10-10T12:05:00.000Z" },
  { status: "graded", score: 88, late: false, submittedAt: "2026-10-09T16:30:00.000Z" },
]

const submissionStudentNames = [
  "Бондаренко Анастасія Вікторівна",
  "Ковальчук Олександр Дмитрович",
  "Савчук Ірина Миколаївна",
  "Левченко Дарина Сергіївна",
  "Ткаченко Марія Ігорівна",
  "Гончарук Павло Богданович",
  "Романюк Наталія Олексіївна",
  "Заячук Вікторія Сергіївна",
  "Мельник Анна Романівна",
  "Шевченко Максим Олегович",
  "Петренко Софія Андріївна",
  "Мороз Дмитро Віталійович",
  "Кравченко Катерина Юріївна",
  "Олійник Владислав Петрович",
  "Білик Єлизавета Михайлівна",
  "Назаренко Артем Ігорович",
  "Федоренко Марина Василівна",
  "Данилюк Роман Олександрович",
  "Поліщук Валерія Тарасівна",
  "Клименко Богдан Сергійович",
  "Захарченко Юлія Володимирівна",
  "Лисенко Тимофій Павлович",
  "Марченко Олена Іванівна",
  "Власенко Микола Олексійович",
  "Бойко Аліна Романівна",
  "Гриценко Денис Юрійович",
  "Кузьменко Христина Олегівна",
  "Руденко Ілля Миколайович",
  "Сидоренко Вікторія Андріївна",
  "Терещенко Назар Васильович",
] as const

const submissionStudents = submissionStudentNames.map((name, index) => {
  const base = mockStudents[index % mockStudents.length]
  return {
    ...base,
    id: mockStudents[index]?.id ?? 300 + index,
    name,
    email: `student${index + 1}@university.edu.ua`,
    student: base.student
      ? {
          ...base.student,
          id: 3000 + index,
          name,
          group: { ...base.student.group },
        }
      : null,
  }
})

const submissionTemplates = Array.from({ length: submissionStudents.length }, (_, index) => templates[index % templates.length])

function buildSubmissions(assignmentId: number): Submission[] {
  return submissionTemplates.map((template, index) => {
    const student = submissionStudents[index]

    return {
      id: assignmentId * 100 + index,
      assignmentId,
      student,
      status: template.status,
      submittedAt: template.submittedAt,
      score: assignmentId === 2001 && template.score !== null ? Math.round(template.score * 12 / 100) : template.score,
      feedback:
        template.status === "graded" || template.status === "returned"
          ? "Роботу перевірено, додаткові зауваження подано в приватному коментарі."
          : null,
      late: template.late,
      files:
        template.status === "not_submitted"
          ? []
          : [
              {
                id: assignmentId * 1000 + index,
                name: "Таблиця груп лікарських засобів.docx",
                sizeLabel: "412 КБ",
              },
              {
                id: assignmentId * 1000 + 500 + index,
                name: "Джерела та висновки.pdf",
                sizeLabel: "186 КБ",
              },
            ],
      comment: template.status === "not_submitted" ? null : "Додала джерела окремим файлом.",
    }
  })
}

export const mockSubmissions: Submission[] = [...buildSubmissions(2001), ...buildSubmissions(2002)]
