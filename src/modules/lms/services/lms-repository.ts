import type { EmsUser, PageResult } from "@/integration/contracts"

import type {
  Assignment,
  Assessment,
  Course,
  CourseCategory,
  CourseCategoryNode,
  CourseDetail,
  LessonMaterial,
  Submission,
} from "../model/types"

export type CourseQuery = {
  search?: string
  categoryId?: number
  status?: Course["status"]
  page?: number
  limit?: number
}

export type ParticipantQuery = {
  courseId: number
  search?: string
  page?: number
  limit?: number
}

export type GradeSubmissionInput = {
  submissionId: number
  score: number
  feedback: string
}

export type CourseSettingsInput = {
  courseId: number
  title: string
  description: string
  categoryId: number
  visibleToStudents: boolean
  startDateEnabled: boolean
  endDateEnabled: boolean
  startDate: string
  endDate: string
  accentIndex: number
  coverImage: string | null
}

/**
 * LMS data access contract. The UI depends on this interface only —
 * a mock implementation and a future EMS HTTP adapter are interchangeable.
 */
export type LmsRepository = {
  listCategories: () => Promise<CourseCategory[]>
  getCategoryTree: () => Promise<CourseCategoryNode[]>
  listCourses: (query: CourseQuery) => Promise<PageResult<Course>>
  getCourse: (courseId: number) => Promise<Course | null>
  getCourseDetail: (courseId: number) => Promise<CourseDetail | null>
  listMaterials: (courseId: number) => Promise<LessonMaterial[]>
  updateMaterial: (
    courseId: number,
    materialId: number,
    changes: Partial<LessonMaterial>,
  ) => Promise<LessonMaterial | null>
  updateMaterials: (courseId: number, materials: LessonMaterial[]) => Promise<void>
  listAssignments: (courseId: number) => Promise<Assignment[]>
  getAssignment: (assignmentId: number) => Promise<Assignment | null>
  updateAssignment?: (
    assignmentId: number,
    changes: Partial<Assignment>,
  ) => Promise<Assignment | null>
  listSubmissions: (assignmentId: number) => Promise<Submission[]>
  listParticipants: (query: ParticipantQuery) => Promise<PageResult<EmsUser>>
  listAssessments: (courseId: number) => Promise<Assessment[]>
  updateCourseSettings: (input: CourseSettingsInput) => Promise<Course>
  gradeSubmission: (input: GradeSubmissionInput) => Promise<Submission>
}
