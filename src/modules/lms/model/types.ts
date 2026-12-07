import type { EmsGroup, EmsSubject, EmsUser } from "@/integration/contracts"

export type CourseStatus = "draft" | "active" | "archived"

export type CourseFormat = "topics" | "weeks"

export type CourseCategory = {
  id: number
  name: string
  parentId: number | null
  courseCount: number
}

/** Категорія у вигляді дерева (референс: TR/CT — категорії з підкатегоріями). */
export type CourseCategoryNode = {
  id: number
  name: string
  parentId: number | null
  children: CourseCategoryNode[]
  courses: Course[]
}

export type Course = {
  id: number
  code: string
  title: string
  shortTitle: string
  description: string
  categoryId: number
  subject: EmsSubject | null
  teacherIds: number[]
  teacherNames: string[]
  groupIds: number[]
  studentCount: number
  progress: number
  status: CourseStatus
  format: CourseFormat
  startDate: string
  endDate: string
  tags: string[]
  /** Індекс градієнтної палітри обкладинки курсу. */
  accentIndex: number
  /** Іконка матеріалу/курсу з набору референсу. */
  icon: CourseIcon
  /** Шлях категорій від кореня до курсу — для breadcrumbs і «Мої курси». */
  categoryPath: string[]
}

export type CourseIcon =
  | "book"
  | "pill"
  | "flask"
  | "leaf"
  | "dna"
  | "bug"
  | "code"
  | "globe"
  | "users"

/**
 * Тип вузла структури курсу — відповідає набору `TYC` референсу:
 * `section` — тема/акордіон, решта — матеріали різних типів.
 */
export type MaterialKind =
  | "section"
  | "file"
  | "page"
  | "assign"
  | "quiz"
  | "url"
  | "forum"
  | "folder"
  | "label"

/**
 * Вузол структури курсу. Теми (`section`) містять підтеми та матеріали,
 * матеріали можуть містити вкладені елементи (папки).
 */
export type LessonMaterial = {
  id: number
  courseId: number
  kind: MaterialKind
  title: string
  /** Додатковий опис під назвою (розмір файлу, термін тощо). */
  meta: string
  url: string | null
  completed: boolean
  published: boolean
  hidden: boolean
  locked: boolean
  children: LessonMaterial[]
}

export type AssignmentKind = "essay" | "practice" | "lab"

export type Assignment = {
  id: number
  courseId: number
  title: string
  description: string
  kind: AssignmentKind
  dueAt: string
  openedAt: string
  maxScore: number
  attempts: number
  hidden: boolean
  locked: boolean
  criteria: { label: string; weight: number }[]
  submissionCount: number
  gradedCount: number
  /** Розділ курсу, у якому розміщено завдання (шлях). */
  sectionPath: string[]
}

export type SubmissionStatus = "not_submitted" | "submitted" | "graded" | "returned"

export type Submission = {
  id: number
  assignmentId: number
  student: EmsUser
  status: SubmissionStatus
  submittedAt: string | null
  score: number | null
  feedback: string | null
  late: boolean
  files: { id: number; name: string; sizeLabel: string }[]
  comment: string | null
}

export type Assessment = {
  id: number
  courseId: number
  title: string
  description: string
  questionCount: number
  timeLimitMinutes: number
  passingScore: number
  maxScore: number
  attempts: number
  attemptsUsed: number
  published: boolean
}

export type CourseParticipants = {
  users: EmsUser[]
  groups: EmsGroup[]
}

export type CourseDetail = {
  course: Course
  materials: LessonMaterial[]
  assignments: Assignment[]
  assessments: Assessment[]
}

export type SubmissionStats = {
  total: number
  submitted: number
  graded: number
  pending: number
}
