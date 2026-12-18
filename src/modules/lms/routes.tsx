import type { RouteObject } from "react-router"

import { lazy } from "react"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { useModuleRuntimes } from "@/integration/runtime-context"

import { CourseLayout } from "./components/course-layout"
import { LmsLayout } from "./components/lms-layout"

const CoursesPage = lazy(() => import("./pages/courses-page").then((module) => ({ default: module.CoursesPage })))
const CoursePage = lazy(() => import("./pages/course-page").then((module) => ({ default: module.CoursePage })))
const StudentActivitiesPage = lazy(() => import("./pages/student-activities-page").then((module) => ({ default: module.StudentActivitiesPage })))
const AssignmentPage = lazy(() =>
  import("./pages/assignment-page").then((module) => ({ default: module.AssignmentPage })),
)
const CourseMaterialPage = lazy(() =>
  import("./pages/course-material-page").then((module) => ({ default: module.CourseMaterialPage })),
)
const ParticipantsPage = lazy(() =>
  import("./pages/participants-page").then((module) => ({ default: module.ParticipantsPage })),
)
const EnrollmentPage = lazy(() => import("./pages/enrollment-page").then((module) => ({ default: module.EnrollmentPage })))
const CourseAccessPage = lazy(() => import("./pages/course-access-page").then((module) => ({ default: module.CourseAccessPage })))
const CourseSettingsPage = lazy(() =>
  import("./pages/course-settings-page").then((module) => ({ default: module.CourseSettingsPage })),
)
const ImportPage = lazy(() => import("./pages/import-page").then((module) => ({ default: module.ImportPage })))
const MyCoursesPage = lazy(() =>
  import("./pages/my-courses-page").then((module) => ({ default: module.MyCoursesPage })),
)
const CategoryPage = lazy(() =>
  import("./pages/category-page").then((module) => ({ default: module.CategoryPage })),
)
const TasksPage = lazy(() => import("./pages/tasks-page").then((module) => ({ default: module.TasksPage })))
const QuizPage = lazy(() => import("./pages/quiz-page").then((module) => ({ default: module.QuizPage })))
const ReviewPage = lazy(() =>
  import("./pages/review-page").then((module) => ({ default: module.ReviewPage })),
)
const QuestionEditorPage = lazy(() =>
  import("./pages/question-editor-page").then((module) => ({ default: module.QuestionEditorPage })),
)
const AssessmentQuestionsPage = lazy(() =>
  import("./pages/assessment-questions-page").then((module) => ({ default: module.AssessmentQuestionsPage })),
)
const AssessmentTaskPage = lazy(() =>
  import("./pages/assessment-task-page").then((module) => ({ default: module.AssessmentTaskPage })),
)
const AssessmentJoinPage = lazy(() =>
  import("./pages/assessment-join-page").then((module) => ({ default: module.AssessmentJoinPage })),
)
const AssessmentStudentAccessGate = lazy(() =>
  import("./pages/assessment-join-page").then((module) => ({ default: module.AssessmentStudentAccessGate })),
)
const AssessmentLiveSessionPage = lazy(() =>
  import("./pages/assessment-live-session-page").then((module) => ({ default: module.AssessmentLiveSessionPage })),
)
const QuestionBanksPage = lazy(() =>
  import("./pages/question-banks-page").then((module) => ({ default: module.QuestionBanksPage })),
)
const QuestionBankDetailPage = lazy(() =>
  import("./pages/question-bank-detail-page").then((module) => ({ default: module.QuestionBankDetailPage })),
)

export const LMS_ROUTE_PREFIX = "/lms"

/**
 * LMS route factory. It returns route objects for the host router
 * and never creates its own RouterProvider.
 */
export function createLmsRoutes(getRuntime: () => LmsModuleRuntime): RouteObject[] {
  return [
    {
      path: LMS_ROUTE_PREFIX,
      element: <LmsLayoutWithRuntime getRuntime={getRuntime} />,
      children: [
        { index: true, element: <CoursesPageWithRuntime getRuntime={getRuntime} /> },
        {
          path: "my",
          element: <MyCoursesPageWithRuntime getRuntime={getRuntime} />,
        },
        {
          path: "categories",
          element: <CategoryPageWithRuntime getRuntime={getRuntime} />,
        },
        {
          path: "courses/:courseId",
          element: <CourseLayoutWithRuntime getRuntime={getRuntime} />,
          children: [
            { index: true, element: <CoursePageWithRuntime getRuntime={getRuntime} /> },
            { path: "activities", element: <StudentActivitiesPageWithRuntime getRuntime={getRuntime} /> },
            { path: "grades", element: <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Журнал оцінок буде доступний тут.</div> },
            {
              path: "assignments/:assignmentId",
              element: <AssignmentPageWithRuntime getRuntime={getRuntime} />,
            },
            {
              path: "materials/:materialId",
              element: <CourseMaterialPageWithRuntime getRuntime={getRuntime} />,
            },
            {
              path: "assignments/:assignmentId/review",
              element: <ReviewPageWithRuntime getRuntime={getRuntime} />,
            },
            { path: "participants", element: <ParticipantsPageWithRuntime getRuntime={getRuntime} /> },
            { path: "participants/enrollment", element: <EnrollmentPageWithRuntime getRuntime={getRuntime} /> },
            { path: "access", element: <CourseAccessPageWithRuntime getRuntime={getRuntime} /> },
            { path: "tasks/students/:learnerId", element: <TasksPageWithRuntime getRuntime={getRuntime} /> },
            { path: "tasks/students/:learnerId/review/:assignmentId", element: <TasksPageWithRuntime getRuntime={getRuntime} /> },
            { path: "tasks", element: <TasksPageWithRuntime getRuntime={getRuntime} /> },
            { path: "question-banks", element: <QuestionBanksPage /> },
            { path: "question-banks/:bankId", element: <QuestionBankDetailPage /> },
            { path: "question-banks/:bankId/questions/new", element: <QuestionEditorPage /> },
            { path: "question-banks/:bankId/questions/:questionId/edit", element: <QuestionEditorPage /> },
            { path: "assessments/join/:accessCode", element: <AssessmentJoinPageWithRuntime getRuntime={getRuntime} /> },
            { path: "assessments/:assessmentId/live", element: <AssessmentLiveSessionPageWithRuntime getRuntime={getRuntime} /> },
            { path: "assessments/:assessmentId/task", element: <AssessmentTaskPageWithRuntime getRuntime={getRuntime} /> },
            { path: "assessments/:assessmentId", element: <QuizPageWithRuntime getRuntime={getRuntime} /> },
            { path: "assessments/:assessmentId/questions", element: <AssessmentQuestionsPage /> },
            { path: "assessments/:assessmentId/questions/new", element: <QuestionEditorPage /> },
            { path: "assessments/:assessmentId/questions/:questionId/edit", element: <QuestionEditorPage /> },
            { path: "settings", element: <CourseSettingsPageWithRuntime getRuntime={getRuntime} /> },
            { path: "import", element: <ImportPageWithRuntime getRuntime={getRuntime} /> },
          ],
        },
      ],
    },
  ]
}

/**
 * Resolves the runtime for the current render.
 * The context keeps the page reactive when the host application swaps the runtime.
 */
function useLmsRuntime(getRuntime: () => LmsModuleRuntime): LmsModuleRuntime {
  const runtimes = useModuleRuntimes()

  return runtimes?.lms ?? getRuntime()
}

function CoursesPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <CoursesPage runtime={useLmsRuntime(getRuntime)} />
}

function LmsLayoutWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <LmsLayout runtime={useLmsRuntime(getRuntime)} />
}

function CoursePageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <CoursePage runtime={useLmsRuntime(getRuntime)} />
}

function StudentActivitiesPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <StudentActivitiesPage runtime={useLmsRuntime(getRuntime)} />
}

function CourseLayoutWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <CourseLayout runtime={useLmsRuntime(getRuntime)} />
}

function AssignmentPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <AssignmentPage runtime={useLmsRuntime(getRuntime)} />
}

function CourseMaterialPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <CourseMaterialPage runtime={useLmsRuntime(getRuntime)} />
}

function ParticipantsPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <ParticipantsPage runtime={useLmsRuntime(getRuntime)} />
}

function CourseSettingsPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <CourseSettingsPage runtime={useLmsRuntime(getRuntime)} />
}

function ImportPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <ImportPage runtime={useLmsRuntime(getRuntime)} />
}

function MyCoursesPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <MyCoursesPage runtime={useLmsRuntime(getRuntime)} />
}

function CategoryPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <CategoryPage runtime={useLmsRuntime(getRuntime)} />
}

function TasksPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <TasksPage runtime={useLmsRuntime(getRuntime)} />
}

function QuizPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  const runtime = useLmsRuntime(getRuntime)
  return <AssessmentStudentAccessGate runtime={runtime}><QuizPage runtime={runtime} /></AssessmentStudentAccessGate>
}

function ReviewPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <ReviewPage runtime={useLmsRuntime(getRuntime)} />
}

function AssessmentTaskPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  const runtime = useLmsRuntime(getRuntime)
  return <AssessmentStudentAccessGate runtime={runtime}><AssessmentTaskPage runtime={runtime} /></AssessmentStudentAccessGate>
}

function AssessmentJoinPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <AssessmentJoinPage runtime={useLmsRuntime(getRuntime)} />
}

function AssessmentLiveSessionPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <AssessmentLiveSessionPage runtime={useLmsRuntime(getRuntime)} />
}

function EnrollmentPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <EnrollmentPage runtime={useLmsRuntime(getRuntime)} />
}

function CourseAccessPageWithRuntime({ getRuntime }: { getRuntime: () => LmsModuleRuntime }) {
  return <CourseAccessPage runtime={useLmsRuntime(getRuntime)} />
}
