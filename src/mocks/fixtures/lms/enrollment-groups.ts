import type { EmsUser } from "@/integration/contracts"
import { mockGroups, mockTeachers } from "./entities"

export function enrollmentGroupInfo(id: number, courseNumber = mockGroups.find(group => group.id === id)?.courseNumber) {
  return { courseNumber, curator: mockTeachers[id % mockTeachers.length]?.name }
}

const surnames = [
  "Бондаренко", "Ковальчук", "Савчук", "Левченко", "Ткаченко", "Гончарук",
  "Романюк", "Заячук", "Мельник", "Шевченко", "Петренко", "Мороз",
  "Кравченко", "Олійник", "Білик", "Назаренко", "Федоренко", "Данилюк",
  "Поліщук", "Клименко", "Захарченко", "Лисенко", "Марченко", "Бойко",
  "Гриценко", "Кузьменко", "Руденко", "Сидоренко", "Терещенко", "Павленко",
]
const initials = ["А. В.", "О. Д.", "І. М.", "Д. С.", "М. І.", "П. Б.", "Н. О.", "В. С."]

export const mockEnrollmentGroups = ["PH9", "LD9", "MS9", "PH11", "LD11", "MS11"].flatMap(
  (program, programIndex) => Array.from({ length: 12 }, (_, index) => {
    const year = 26 - Math.floor(index / 3)
    const number = index % 3 + 1
    const seed = programIndex * 12 + index
    const group = { id: 10000 + seed, name: `${program}-${year}-${number}` }
    return {
      ...group,
      workloadSubgroup: year % 2 ? 1 : null,
      ...enrollmentGroupInfo(10000 + seed, 27 - year),
      inWorkload: number === 1,
      members: Array.from({ length: 18 + (seed * 7) % 13 }, (_, i): EmsUser => {
        const id = group.id * 100 + i
        const name = `${surnames[(seed + i) % surnames.length]} ${initials[(seed * 3 + i) % initials.length]}`
        return {
          id, name, email: `student${id}@college.edu.ua`, picture: null,
          roles: [{ key: "student", name: "Студент" }],
          student: { id, name, group }, teacher: null,
        }
      }),
    }
  }),
)
