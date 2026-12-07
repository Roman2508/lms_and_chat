import type {
  Assignment,
  Course,
  CourseCategory,
  CourseCategoryNode,
  CourseStatus,
  Submission,
  SubmissionStats,
} from "./types"

export const COURSE_STATUS_LABELS: Record<CourseStatus, string> = {
  draft: "Чернетка",
  active: "В процесі",
  archived: "Завершено",
}

export const COURSE_FORMAT_LABELS: Record<Course["format"], string> = {
  topics: "Теми",
  weeks: "Тижні",
}

/** Палітра градієнтних обкладинок — відповідає набору референсу (GR). */
export const COURSE_COVER_GRADIENTS = [
  "from-indigo-500 to-violet-500",
  "from-sky-500 to-indigo-500",
  "from-emerald-500 to-sky-500",
  "from-amber-500 to-red-500",
  "from-pink-500 to-violet-500",
  "from-teal-500 to-emerald-500",
  "from-orange-500 to-pink-500",
  "from-blue-500 to-cyan-500",
  "from-lime-500 to-emerald-500",
  "from-rose-500 to-orange-500",
  "from-purple-500 to-blue-500",
  "from-yellow-500 to-lime-500",
  "from-cyan-600 to-blue-600",
  "from-slate-600 to-slate-800",
  "from-red-700 to-orange-900",
  "from-cyan-700 to-teal-900",
  "from-fuchsia-600 to-indigo-600",
  "from-orange-400 to-yellow-400",
  "from-teal-400 to-sky-400",
  "from-lime-700 to-emerald-800",
] as const

export function coverGradient(accentIndex: number): string {
  return COURSE_COVER_GRADIENTS[accentIndex % COURSE_COVER_GRADIENTS.length]
}

/** Палітра іконок матеріалів — відповідає набору референсу (TYC). */
export function filterCourses(courses: Course[], query: string, status: CourseStatus | "all"): Course[] {
  const normalized = query.trim().toLowerCase()

  return courses.filter((course) => {
    const matchesStatus = status === "all" || course.status === status

    if (!matchesStatus) {
      return false
    }

    if (!normalized) {
      return true
    }

    return (
      course.title.toLowerCase().includes(normalized) ||
      course.shortTitle.toLowerCase().includes(normalized) ||
      course.code.toLowerCase().includes(normalized) ||
      course.tags.some((tag) => tag.toLowerCase().includes(normalized))
    )
  })
}

export function countByStatus(courses: Course[]): Record<CourseStatus | "all", number> {
  return {
    all: courses.length,
    draft: courses.filter((course) => course.status === "draft").length,
    active: courses.filter((course) => course.status === "active").length,
    archived: courses.filter((course) => course.status === "archived").length,
  }
}

/**
 * Будує дерево категорій з курсами — структура каталогу референсу (TR/CT).
 * Категорія без батьківського стає коренем; курси розподіляються за categoryId.
 */
export function buildCategoryTree(categories: CourseCategory[], courses: Course[]): CourseCategoryNode[] {
  const nodes = new Map<number, CourseCategoryNode>()

  for (const category of categories) {
    nodes.set(category.id, {
      id: category.id,
      name: category.name,
      parentId: category.parentId,
      children: [],
      courses: [],
    })
  }

  for (const course of courses) {
    nodes.get(course.categoryId)?.courses.push(course)
  }

  const roots: CourseCategoryNode[] = []

  for (const node of nodes.values()) {
    const parent = node.parentId === null ? undefined : nodes.get(node.parentId)

    if (parent) {
      parent.children.push(node)
    } else {
      roots.push(node)
    }
  }

  return roots
}

/** Кількість курсів у категорії та всіх її підкатегоріях. */
export function countCourses(node: CourseCategoryNode): number {
  return (
    node.courses.length +
    node.children.reduce((total, child) => total + countCourses(child), 0)
  )
}

/** Кількість унікальних викладачів у категорії та всіх її підкатегоріях. */
export function countTeachers(node: CourseCategoryNode): number {
  const names = new Set<string>()

  const walk = (current: CourseCategoryNode) => {
    for (const course of current.courses) {
      for (const name of course.teacherNames) {
        names.add(name)
      }
    }

    for (const child of current.children) {
      walk(child)
    }
  }

  walk(node)

  return names.size
}
export function computeSubmissionStats(submissions: Submission[]): SubmissionStats {
  const total = submissions.length
  const submitted = submissions.filter((submission) => submission.status !== "not_submitted").length
  const graded = submissions.filter(
    (submission) => submission.status === "graded" || submission.status === "returned",
  ).length

  return { total, submitted, graded, pending: Math.max(0, submitted - graded) }
}

export function computeAssignmentProgress(assignment: Assignment, submissions: Submission[]): number {
  if (assignment.submissionCount === 0) {
    return 0
  }

  const graded = submissions.filter(
    (submission) => submission.status === "graded" || submission.status === "returned",
  ).length

  if (graded === 0) {
    return 0
  }

  return Math.round((graded / Math.max(1, assignment.submissionCount)) * 100)
}

export function initialsOf(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()
}

