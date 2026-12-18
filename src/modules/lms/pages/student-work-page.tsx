import { ArrowLeft, ChevronLeft, ChevronRight, Paperclip } from "lucide-react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router"
import type { LmsModuleRuntime } from "@/integration/contracts"
import { Badge } from "@/components/ui/common/badge"
import { Button } from "@/components/ui/common/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/common/select"
import { Checkbox } from "@/components/ui/common/checkbox"
import { Input } from "@/components/ui/common/input"
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/custom/state-views"
import { useAsyncData } from "@/shared/use-async-data"
import { TasksHeader } from "../components/tasks-header"
import { MATERIAL_KIND_META } from "../components/course-content-tree"
import { readStoredAssessmentAttempts } from "../model/assessment-attempts"
import { makeDemoAttempts, readQuestions, readTestSettings } from "../model/assessment-results"
import { initialsOf } from "../model/transforms"
import type { Submission } from "../model/types"
import { ReviewPage } from "./review-page"

const labels = { pending: "На перевірці", graded: "Оцінено", missing: "Не здано" }
type Work = {
  id: number
  kind: "assign" | "quiz"
  title: string
  status: keyof typeof labels
  max: number
  score?: number | null
  date?: string | null
  deadline?: string
  submission?: Submission
  started?: boolean
}

async function loadWork(runtime: LmsModuleRuntime, courseId: number) {
  const repo = runtime.repository
  const [detail, first] = await Promise.all([
    repo.getCourseDetail(courseId), repo.listParticipants({ courseId, limit: 100 }),
  ])
  if (!detail) throw new Error("Курс не знайдено")
  const participants = [...first.items]
  for (let page = 2; page <= first.totalPages; page++) {
    participants.push(...(await repo.listParticipants({ courseId, page, limit: 100 })).items)
  }
  const students = participants.filter(user => user.student && !user.teacher)
  const enrolled = students.filter(user => detail.course.groupIds.includes(user.student!.group.id))
  const assignments = await Promise.all(detail.assignments.filter(a => !a.hidden && a.showOnCoursePage !== false).map(async a => {
    const submissions = await repo.listSubmissions(a.id)
    return { a, byUser: new Map(submissions.map(s => [s.student.id, s])) }
  }))
  const quizzes = detail.assessments.filter(q => q.published).map(q => ({
    q, settings: readTestSettings(String(q.id)), attempts: readStoredAssessmentAttempts(q.id),
    questions: readQuestions(q.id, q.questionCount || 10),
  }))
  const rows = students.map(user => {
    const work: Work[] = assignments.map(({ a, byUser }) => {
      const submission = byUser.get(user.id)
      const status = submission?.status
      return {
        id: a.id, kind: "assign", title: a.title, max: a.maxScore, submission,
        status: !status || status === "not_submitted" ? "missing" : status === "submitted" ? "pending" : "graded",
        date: submission?.submittedAt, score: submission?.score,
        deadline: a.dueDateEnabled === false ? undefined : a.dueAt,
      }
    })
    const index = enrolled.indexOf(user)
    for (const { q, settings, attempts, questions } of quizzes) {
      const max = Number(settings.max) || q.maxScore
      const saved = attempts.filter(a => a.userId === user.id)
      const history = saved.length || index < 0 ? saved : makeDemoAttempts(index, questions, max)
      const last = history.filter(a => a.status === "completed").sort((a,b) => b.startedAt.localeCompare(a.startedAt))[0]
      work.push({
        id: q.id, kind: "quiz", title: settings.name || q.title, max, score: last?.score,
        date: last?.completedAt, deadline: settings.close, status: last ? "graded" : "missing",
        started: !last && history.some(a => a.status === "started"),
      })
    }
    const count = (status: Work["status"]) => work.filter(item => item.status === status).length
    const name = work.find(item => item.submission)?.submission?.student.name ?? user.name
    return { user: { ...user, name }, group: user.student?.group.name || "Без групи", work, count, pending: count("pending"), missing: count("missing") }
  })
  rows.sort((a,b) => b.pending - a.pending || a.user.name.localeCompare(b.user.name, "uk"))
  return { rows, course: detail.course }
}

const dateLabel = (value: string) => new Date(value).toLocaleString("uk-UA", { dateStyle: "short", timeStyle: "short" })

export default function StudentWorkPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId, learnerId, assignmentId } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const data = useAsyncData(() => loadWork(runtime, Number(courseId)), [runtime, courseId])
  if (data.status === "error") return <ErrorState description={data.error?.message} onRetry={data.reload} />
  if (!data.data) return <LoadingState label="Завантаження робіт…" />
  const { rows, course } = data.data
  const root = `/lms/courses/${courseId}/tasks`
  const query = params.get("q") ?? ""
  const group = params.get("group") ?? ""
  const pending = params.has("pending")
  const filter = params.get("filter")
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }
  const visible = rows.filter(row => (!group || row.group === group) && (!pending || row.pending) &&
    row.user.name.toLowerCase().includes(query.trim().toLowerCase()))
  const listParams = new URLSearchParams(params)
  for (const key of ["filter", "fileId", "studentId"]) listParams.delete(key)
  listParams.set("view", "students")
  const list = `${root}?${listParams}#learner-${learnerId}`
  if (!learnerId) return (
    <section className="space-y-4">
      <TasksHeader students total={rows.length} pending={rows.reduce((sum, row) => sum + row.pending, 0)} />
      <div className="flex flex-wrap items-center gap-3">
        <Input type="search" className="min-w-0 sm:max-w-sm" aria-label="Пошук за ПІБ" placeholder="Пошук за ПІБ" value={query} onChange={e => change("q", e.target.value)} />
        <Select value={group || "all"} onValueChange={value => change("group", value === "all" ? "" : value)}>
          <SelectTrigger aria-label="Група" className="w-full sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Усі групи</SelectItem>
            {[...new Set(rows.map(row => row.group))].sort().map(name => (
              <SelectItem key={name} value={name}>{name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <Checkbox checked={pending} onCheckedChange={checked => change("pending", checked === true ? "1" : "")} />
          Є роботи на перевірці
        </label>
      </div>
      {visible.length ? <div className="divide-y overflow-hidden rounded-xl border bg-card text-sm">
        <div className="hidden items-center gap-3 bg-muted px-4 py-3 text-xs font-medium text-muted-foreground md:flex">
          <span className="min-w-0 flex-[4]">Здобувач освіти</span><span className="min-w-0 flex-[1.6]">Група</span>
          <span className="min-w-0 flex-[1] text-center">Здано</span><span className="min-w-0 flex-[1.6] text-center">На перевірці</span><span className="min-w-0 flex-[1.3] text-center">Не здано</span><span className="w-4" />
        </div>
        {visible.map(({ user, group, work, missing, pending }) => (
          <Link key={user.id} id={`learner-${user.id}`} ref={node => {
            if (node && window.location.hash === "#"+node.id) node.scrollIntoView({ block: "nearest" })
          }} to={`${root}/students/${user.id}?${listParams}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50">
            <span className="flex min-w-0 flex-1 flex-wrap items-center gap-2 md:flex-nowrap md:gap-3">
              <span className="w-full min-w-0 break-words font-medium md:w-auto md:flex-[4]">{user.name}</span>
              <span className="min-w-0 break-words text-muted-foreground md:flex-[1.6]">{group}</span>
              <span className="text-center md:min-w-0 md:flex-[1]"><span className="md:hidden">Здано </span>{work.length - missing}/{work.length}</span>
              <span className="text-center md:min-w-0 md:flex-[1.6]"><Badge variant={pending ? "warning" : "outline"}><span className="md:hidden">На перевірці</span>{pending}</Badge></span>
              <span className="text-center md:min-w-0 md:flex-[1.3]"><Badge variant="outline" className={missing ? "border-0 bg-destructive/10 text-destructive" : ""}><span className="md:hidden">Не здано</span>{missing}</Badge></span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
          </Link>
        ))}
      </div> : <EmptyState title="Студентів не знайдено" />}
    </section>
  )

  const row = rows.find(r => r.user.id === Number(learnerId))
  if (!row) return <EmptyState title="Студента не знайдено" />
  const context = new URLSearchParams(listParams)
  if (filter) context.set("filter", filter)
  const studentPath = `${root}/students/${learnerId}`
  const back = `${studentPath}?${context}`
  const review = (id: number) => `${studentPath}/review/${id}?${context}`
  const studentIndex = visible.indexOf(row)
  const work = row.work.filter(item => !filter || item.status === filter)
  if (assignmentId) {
    const files = row.work.filter(item => item.submission && item.status !== "missing")
    const current = files.find(item => item.id === Number(assignmentId))
    if (!current?.submission) return <Link to={back}>До робіт студента</Link>
    const index = files.indexOf(current)
    const move = (id: number) => navigate(review(id), { replace: true })
    return <ReviewPage key={current.id} runtime={runtime} work={{
      submission: current.submission, maxScore: current.max, back,
      onSaved: () => {
        const next = files.find(item => item !== current && item.status === "pending")
        data.reload()
        navigate(next ? review(next.id) : back, { replace: true })
      },
      navigation: <div className="flex min-w-0 flex-1 items-center gap-1">
        <Button size="icon" variant="outline" aria-label="Попереднє завдання" disabled={!index} onClick={() => move(files[index-1].id)}><ChevronLeft /></Button>
        <div className="min-w-0 flex-1 md:max-w-md">
          <p className="truncate text-xs text-muted-foreground">{row.user.name}</p>
          <Select value={String(current.id)} onValueChange={value => move(Number(value))}>
            <SelectTrigger aria-label="Завдання" className="w-full min-w-0 gap-1 px-2 [&>span]:truncate">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-w-[calc(100vw-2rem)]">
              {files.map(item => <SelectItem key={item.id} value={String(item.id)}>{item.title}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <Button size="icon" variant="outline" aria-label="Наступне завдання" disabled={index === files.length-1} onClick={() => move(files[index+1].id)}><ChevronRight /></Button>
      </div>
    }} />
  }
  return <section className="space-y-4">
    <header className="flex flex-wrap items-center gap-3">
      <Button variant="ghost" size="icon" asChild><Link aria-label="Назад" to={params.get("from") === "participants" ? `/lms/courses/${courseId}/participants` : list}><ArrowLeft /></Link></Button>
      <span className="grid size-10 place-items-center rounded-full bg-primary-light font-bold text-primary">{initialsOf(row.user.name)}</span>
      <div className="min-w-40 flex-1"><h1 className="text-xl font-bold">{row.user.name}</h1><p className="text-sm text-muted-foreground">{row.group} · {course.title}</p></div>
      {[-1,1].map(step => {
        const target = visible[studentIndex + step]
        return <Button key={step} variant="outline" size="icon" aria-label={step < 0 ? "Попередній студент" : "Наступний студент"} disabled={!target}
          onClick={() => navigate(`${root}/students/${target.user.id}?${context}`, { replace: true })}>{step < 0 ? <ChevronLeft /> : <ChevronRight />}</Button>
      })}
    </header>
    <div className="flex flex-wrap gap-2">
      {Object.entries({ "": "Усі", ...labels }).map(([key,label]) => (
        <Button key={key} size="sm" variant={(filter ?? "") === key ? "default" : "outline"} aria-pressed={(filter ?? "") === key} onClick={() => change("filter", key)}>
          {label} ({key ? row.work.filter(item => item.status === key).length : row.work.length})
        </Button>
      ))}
    </div>
    {work.length ? <div className="divide-y rounded-xl border bg-card">
      {work.map(item => {
        const { icon: Icon, color, label } = MATERIAL_KIND_META[item.kind]
        const link = item.kind === "quiz"
          ? item.status === "missing" && !item.started ? null : `/lms/courses/${courseId}/assessments/${item.id}/task?tab=results&learner=${row.user.id}&context=${encodeURIComponent(context.toString())}`
          : item.submission && item.status !== "missing" ? review(item.id) : null
        return <div key={item.kind + item.id} className="flex items-center gap-3 p-3">
          <span className="grid size-8 shrink-0 place-items-center rounded-md" style={{ color, backgroundColor: color+"1a" }}><Icon className="size-4" /></span>
          <div className="flex min-w-0 flex-1 flex-col gap-2 md:flex-row md:items-center">
            <div className="flex-1 space-y-1 text-xs text-muted-foreground">
              <h2 className="text-sm font-semibold text-foreground">{item.title}</h2>
              <p>{label}{item.deadline && ` · До ${dateLabel(item.deadline)}`}</p>
              {item.date && <p className="flex flex-wrap items-center gap-2">Здано {dateLabel(item.date)}
                {item.submission && <span className="inline-flex items-center gap-1"><Paperclip className="size-3" />{item.submission.files.length}</span>}
                {item.submission?.late && <span className="text-destructive">Із запізненням</span>}
              </p>}
            </div>
            <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end">
              <Badge variant={item.status === "graded" ? "success" : item.status === "pending" ? "warning" : "outline"}>{item.started ? "У процесі" : labels[item.status]}</Badge>
              <span className="text-sm">{item.score == null ? "Не оцінено" : `${item.score} / ${item.max}`}</span>
            </div>
            <div className="md:w-32 md:text-right">
              {link && <Button asChild size="sm" variant={item.status === "pending" ? "default" : "outline"}><Link to={link}>{item.status === "pending" ? "Перевірити" : "Переглянути"}</Link></Button>}
            </div>
          </div>
        </div>
      })}
    </div> : <EmptyState title="Немає робіт за цим фільтром" />}
  </section>
}
