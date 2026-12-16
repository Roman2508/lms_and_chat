import type { EmsUser, PageResult } from "@/integration/contracts"
import type { Course, CourseDetail } from "@/modules/lms/model/types"
import type {
  CourseQuery,
  CourseSettingsInput,
  GradeSubmissionInput,
  LmsRepository,
  ParticipantQuery,
} from "@/modules/lms/services/lms-repository"

import { buildCategoryTree } from "@/modules/lms/model/transforms"

import { mockCategories, mockCourses } from "./fixtures/lms/catalog"
import { mockAssessments, mockAssignments, mockMaterials } from "./fixtures/lms/content"
import { mockStudents, mockTeachers } from "./fixtures/lms/entities"
import { mockSubmissions } from "./fixtures/lms/submissions"

const LATENCY_MS = 180

function delay<T>(value: T, latency = LATENCY_MS): Promise<T> {
  return new Promise((resolve) => {
    setTimeout(() => resolve(value), latency)
  })
}

function paginate<T>(items: T[], page = 1, limit = 20): PageResult<T> {
  const safePage = Math.max(1, page)
  const safeLimit = Math.max(1, limit)
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / safeLimit))
  const start = (safePage - 1) * safeLimit

  return {
    items: items.slice(start, start + safeLimit),
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
  }
}

function updateMaterialTree(
  nodes: CourseDetail["materials"],
  materialId: number,
  courseId: number,
  changes: Partial<CourseDetail["materials"][number]>,
): { nodes: CourseDetail["materials"]; updated: CourseDetail["materials"][number] | null } {
  let updated: CourseDetail["materials"][number] | null = null
  const nextNodes = nodes.map((node) => {
    if (node.id === materialId && node.courseId === courseId) {
      updated = { ...node, ...changes }
      return updated
    }

    if (node.children.length === 0) return node

    const result = updateMaterialTree(node.children, materialId, courseId, changes)
    if (result.updated) {
      updated = result.updated
      return { ...node, children: result.nodes }
    }

    return node
  })

  return { nodes: nextNodes, updated }
}

const previewCourses: Course[] = [...mockCourses]

/**
 * In-memory LMS repository used by the standalone preview.
 * It implements the exact same async contract as a future EMS HTTP adapter.
 */
export function createMockLmsRepository(student = false): LmsRepository {
  const courses = previewCourses
  const accessibleCourses = () => {
    if (!student) return courses
    const now = new Date()
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
    return courses.filter((course) =>
      course.visibleToStudents !== false &&
      (!course.startDateEnabled || !course.startDate || today >= course.startDate) &&
      (!course.endDateEnabled || !course.endDate || today <= course.endDate),
    )
  }
  const submissions = [...mockSubmissions]

  return {
    listCategories: async () => delay([...mockCategories]),

    getCategoryTree: async () => delay(buildCategoryTree(mockCategories, accessibleCourses())),

    listCourses: async (query: CourseQuery) => {
      const search = query.search?.trim().toLowerCase() ?? ""

      const filtered = accessibleCourses().filter((course) => {
        const matchesCategory = query.categoryId === undefined || course.categoryId === query.categoryId
        const matchesStatus = query.status === undefined || course.status === query.status
        const matchesSearch =
          !search ||
          course.title.toLowerCase().includes(search) ||
          course.code.toLowerCase().includes(search) ||
          course.categoryPath.some((part) => part.toLowerCase().includes(search)) ||
          course.teacherNames.some((name) => name.toLowerCase().includes(search)) ||
          course.tags.some((tag) => tag.toLowerCase().includes(search))

        return matchesCategory && matchesStatus && matchesSearch
      })

      return delay(paginate(filtered, query.page, query.limit))
    },

    getCourse: async (courseId: number) => delay(accessibleCourses().find((course) => course.id === courseId) ?? null),

    getCourseDetail: async (courseId: number) => {
      const course = accessibleCourses().find((item) => item.id === courseId)

      if (!course) {
        return delay(null)
      }

      const detail: CourseDetail = {
        course,
        materials: mockMaterials.filter((material) => material.courseId === courseId),
        assignments: mockAssignments.filter((assignment) => assignment.courseId === courseId),
        assessments: mockAssessments.filter((assessment) => assessment.courseId === courseId),
      }

      return delay(detail)
    },

    listMaterials: async (courseId: number) =>
      delay(mockMaterials.filter((material) => material.courseId === courseId)),

    updateMaterial: async (courseId, materialId, changes) => {
      const result = updateMaterialTree(
        mockMaterials.filter((material) => material.courseId === courseId),
        materialId,
        courseId,
        changes,
      )
      const courseRoots = mockMaterials.filter((material) => material.courseId === courseId)
      const firstIndex = mockMaterials.findIndex((material) => material.courseId === courseId)

      if (result.updated && firstIndex >= 0) {
        mockMaterials.splice(firstIndex, courseRoots.length, ...result.nodes)
      }

      return delay(result.updated)
    },

    updateMaterials: async (courseId, materials) => {
      const firstIndex = mockMaterials.findIndex((material) => material.courseId === courseId)
      const courseRoots = mockMaterials.filter((material) => material.courseId === courseId)
      const insertIndex = firstIndex < 0 ? mockMaterials.length : firstIndex

      mockMaterials.splice(insertIndex, courseRoots.length, ...materials)
      return delay(undefined)
    },

    listAssignments: async (courseId: number) =>
      delay(mockAssignments.filter((assignment) => assignment.courseId === courseId)),

    getAssignment: async (assignmentId: number) =>
      delay(mockAssignments.find((assignment) => assignment.id === assignmentId) ?? null),

    updateAssignment: async (assignmentId, changes) => {
      const assignmentIndex = mockAssignments.findIndex((item) => item.id === assignmentId)
      if (assignmentIndex < 0) return delay(null)

      const updated = { ...mockAssignments[assignmentIndex], ...changes }
      mockAssignments[assignmentIndex] = updated

      const courseMaterials = mockMaterials.filter((item) => item.courseId === updated.courseId)
      const materialResult = updateMaterialTree(courseMaterials, assignmentId, updated.courseId, {
        ...(changes.title === undefined ? {} : { title: changes.title }),
        ...(changes.description === undefined ? {} : { description: changes.description }),
        ...(changes.hidden === undefined ? {} : { hidden: changes.hidden }),
        ...(changes.files === undefined ? {} : { files: changes.files }),
        ...(changes.showOnCoursePage === undefined ? {} : { showOnCoursePage: changes.showOnCoursePage }),
      })
      const firstIndex = mockMaterials.findIndex((item) => item.courseId === updated.courseId)
      if (materialResult.updated && firstIndex >= 0) {
        mockMaterials.splice(firstIndex, courseMaterials.length, ...materialResult.nodes)
      }

      return delay(updated)
    },

    listSubmissions: async (assignmentId: number) =>
      delay(submissions.filter((submission) => submission.assignmentId === assignmentId)),

    listParticipants: async (query: ParticipantQuery) => {
      const search = query.search?.trim().toLowerCase() ?? ""
      const pool: EmsUser[] = [...mockStudents, ...mockTeachers]

      const filtered = pool.filter((user) => {
        if (!search) {
          return true
        }

        return user.name.toLowerCase().includes(search) || user.email.toLowerCase().includes(search)
      })

      return delay(paginate(filtered, query.page, query.limit))
    },

    listAssessments: async (courseId: number) =>
      delay(mockAssessments.filter((assessment) => assessment.courseId === courseId)),

    updateCourseSettings: async (input: CourseSettingsInput) => {
      const index = courses.findIndex((course) => course.id === input.courseId)

      if (index === -1) {
        throw new Error("Курс не знайдено")
      }

      if (student) throw new Error("Недостатньо прав")
      const { courseId, ...settings } = input
      const categoryPath: string[] = []
      let category = mockCategories.find((item) => item.id === settings.categoryId)
      if (!category) throw new Error("Категорію не знайдено")
      while (category) {
        categoryPath.unshift(category.name)
        const parentId: number | null = category.parentId
        category = mockCategories.find((item) => item.id === parentId)
      }
      const updated: Course = { ...courses[index], ...settings, id: courseId, categoryPath }

      courses[index] = updated

      return delay(updated)
    },

    gradeSubmission: async (input: GradeSubmissionInput) => {
      const index = submissions.findIndex((submission) => submission.id === input.submissionId)

      if (index === -1) {
        throw new Error("Роботу не знайдено")
      }

      const updated = {
        ...submissions[index],
        score: input.score,
        feedback: input.feedback,
        status: "graded" as const,
      }

      submissions[index] = updated

      return delay(updated)
    },
  }
}
