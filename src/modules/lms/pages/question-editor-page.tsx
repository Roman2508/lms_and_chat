import {
  ArrowDown, ArrowLeft, ArrowUp, Check, ChevronDown, CircleHelp, ImagePlus, Plus, Save, Trash2,
} from "lucide-react"
import * as React from "react"
import { Link, useNavigate, useParams } from "react-router"
import { toast } from "sonner"

import { Button } from "@/components/ui/common/button"
import { Checkbox } from "@/components/ui/common/checkbox"
import { Input } from "@/components/ui/common/input"
import { Label } from "@/components/ui/common/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/common/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/common/select"
import { Textarea } from "@/components/ui/common/textarea"

import { makeId, persistQuestionBankState, readQuestionBankState, type BankQuestion } from "../model/question-banks"

type QuestionType = "single" | "multiple" | "boolean" | "matching" | "short" | "number" | "essay"
type Option = { id: number; text: string; correct: boolean }
type Pair = { id: number; left: string; right: string }
type AnswerData = { options: Option[]; pairs: Pair[]; accepted: string[]; correctBoolean: string; number: string; tolerance: string; caseSensitive: boolean }

const TYPES: { id: QuestionType; label: string }[] = [
  { id: "single", label: "Одна правильна відповідь" }, { id: "multiple", label: "Кілька правильних відповідей" },
  { id: "boolean", label: "Правильно / Неправильно" }, { id: "matching", label: "Встановлення відповідності" },
  { id: "short", label: "Коротка текстова відповідь" }, { id: "number", label: "Числова відповідь" }, { id: "essay", label: "Розгорнута відповідь (есе)" },
]
const sampleOptions = (): Option[] => ["Варіант відповіді 1", "Варіант відповіді 2", "Варіант відповіді 3", "Варіант відповіді 4"].map((text, i) => ({ id: i + 1, text: i === 0 ? "" : "", correct: i === 0 }))
const initialData = (): AnswerData => ({ options: sampleOptions(), pairs: [{ id: 1, left: "", right: "" }, { id: 2, left: "", right: "" }], accepted: [""], correctBoolean: "true", number: "", tolerance: "0", caseSensitive: false })

export function QuestionEditorPage() {
  const { courseId = "1", assessmentId = "1", bankId, questionId } = useParams<{ courseId: string; assessmentId?: string; bankId?: string; questionId?: string }>()
  const navigate = useNavigate()
  const editing = Boolean(questionId)
  const [bankState, setBankState] = React.useState(() => readQuestionBankState(courseId))
  const [selectedBankId, setSelectedBankId] = React.useState(bankId ?? "")
  const [type, setType] = React.useState<QuestionType>("single")
  const [prompt, setPrompt] = React.useState("")
  const [points, setPoints] = React.useState("1")
  const [data, setData] = React.useState<AnswerData>(initialData)
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [saved, setSaved] = React.useState(false)
  const idRef = React.useRef(10)
  const href = bankId ? `/lms/courses/${courseId}/question-banks/${bankId}` : `/lms/courses/${courseId}/assessments/${assessmentId}/questions`

  React.useEffect(() => {
    if (!bankId && !selectedBankId && bankState.banks.length) setSelectedBankId(bankState.banks[0].id)
    if (!bankId || !questionId) return
    const question = bankState.questions.find((item) => item.id === questionId && item.bankId === bankId)
    if (!question) return
    setPrompt(question.prompt)
    setPoints(String(question.points))
    setType(TYPES.find((item) => item.label === question.type)?.id ?? "single")
    if (question.answers) setData({ ...initialData(), ...question.answers } as AnswerData)
  }, [bankId, bankState.banks, bankState.questions, questionId, selectedBankId])

  const changeType = (next: QuestionType) => {
    if (next === type) return
    const hasTypeData = prompt.trim() || data.options.some((x) => x.text.trim()) || data.pairs.some((x) => x.left.trim() || x.right.trim()) || data.accepted.some((x) => x.trim()) || data.number.trim()
    if (hasTypeData && !window.confirm("Змінити тип питання? Заповнені відповіді для поточного типу буде скинуто.")) return
    setData(initialData()); setType(next); setErrors({})
  }
  const updateOption = (id: number, patch: Partial<Option>) => setData((d) => ({ ...d, options: d.options.map((x) => x.id === id ? { ...x, ...patch } : x) }))
  const addOption = () => setData((d) => ({ ...d, options: [...d.options, { id: idRef.current++, text: "", correct: false }] }))
  const moveOption = (index: number, offset: number) => setData((d) => { const options = [...d.options]; const target = index + offset; if (target < 0 || target >= options.length) return d; [options[index], options[target]] = [options[target], options[index]]; return { ...d, options } })
  const validate = () => {
    const next: Record<string, string> = {}
    if (!prompt.trim()) next.prompt = "Введіть текст питання."
    if (!Number.isFinite(Number(points)) || Number(points) <= 0) next.points = "Вкажіть додатну кількість балів."
    if (type === "single" || type === "multiple") {
      if (data.options.length < 2) next.options = "Додайте щонайменше два варіанти."
      if (data.options.some((x) => !x.text.trim())) next.options = "Заповніть кожен варіант відповіді."
      if (!data.options.some((x) => x.correct)) next.correct = "Позначте правильну відповідь."
      if (type === "single" && data.options.filter((x) => x.correct).length > 1) next.correct = "Оберіть лише одну правильну відповідь."
    }
    if (type === "matching" && data.pairs.some((x) => !x.left.trim() || !x.right.trim())) next.pairs = "Заповніть обидві частини кожної пари."
    if (type === "matching" && data.pairs.length < 2) next.pairs = "Додайте щонайменше дві пари."
    if (type === "short" && data.accepted.some((x) => !x.trim())) next.accepted = "Заповніть прийнятну відповідь."
    if (type === "number" && (!Number.isFinite(Number(data.number)) || !data.number.trim())) next.number = "Введіть коректне числове значення."
    if (type === "number" && (!Number.isFinite(Number(data.tolerance)) || Number(data.tolerance) < 0)) next.tolerance = "Похибка має бути числом від 0."
    setErrors(next); return Object.keys(next).length === 0
  }
  const save = (event: React.FormEvent) => {
    event.preventDefault()
    if (!validate()) { toast.error("Перевірте поля з помилками"); return }
    const currentState = readQuestionBankState(courseId)
    let banks = currentState.banks
    let targetBankId = bankId ?? selectedBankId
    if (!targetBankId && banks.length === 0) {
      const mainBank = { id: makeId("bank"), name: "Основний банк", updatedAt: new Date().toISOString(), origin: "assessment" as const }
      banks = [mainBank]
      targetBankId = mainBank.id
    }
    if (!targetBankId && banks.length > 0) targetBankId = banks[0].id
    const targetBank = banks.find((item) => item.id === targetBankId)
    if (!targetBank) { toast.error("Оберіть банк питань для збереження"); return }
    if (bankId && !targetBank) { toast.error("Банк більше не існує"); return }
    const existing = currentState.questions.find((item) => item.id === questionId)
    const savedQuestion: BankQuestion = {
      id: questionId ?? makeId("question"), bankId: targetBank.id, prompt: prompt.trim(),
      type: TYPES.find((item) => item.id === type)?.label ?? "Питання", points: Number(points),
      updatedAt: new Date().toISOString(), usedInTests: existing?.usedInTests ?? [], answers: data as unknown as Record<string, unknown>,
    }
    const nextState = persistQuestionBankState(courseId, {
      banks: banks.map((item) => item.id === targetBank.id ? { ...item, updatedAt: savedQuestion.updatedAt } : item),
      questions: existing ? currentState.questions.map((item) => item.id === existing.id ? savedQuestion : item) : [...currentState.questions, savedQuestion],
    })
    setBankState(nextState)
    if (!bankId) {
      const created = { id: savedQuestion.id, prompt: savedQuestion.prompt, type: savedQuestion.type, points: savedQuestion.points, bank: targetBank.name }
      const previous = JSON.parse(window.localStorage.getItem("ems-lms-test-questions") ?? "[]") as typeof created[]
      if (!existing) window.localStorage.setItem("ems-lms-test-questions", JSON.stringify([...previous, created]))
    }
    setSaved(true); toast.success("Питання збережено в локальному прототипі"); navigate(href)
  }

  return <main className="w-full space-y-4 pb-10">
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <Link to={`/lms/courses/${courseId}`} className="hover:text-foreground">Курс</Link><span>/</span><Link to={href} className="hover:text-foreground">{bankId ? "Банк питань" : "Тест"}</Link><span>/</span><span className="text-foreground">{editing ? "Редагування питання" : "Нове питання"}</span>
    </div>
    <header className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
      <div className="flex items-start gap-3"><Button asChild variant="ghost" size="icon" aria-label="Назад"><Link to={href}><ArrowLeft /></Link></Button><div><h1 className="text-2xl font-bold tracking-tight">{editing ? "Редагування питання" : "Редактор питань"}</h1><p className="mt-1 text-sm text-muted-foreground">{bankId ? bankState.banks.find((item) => item.id === bankId)?.name ?? "Банк питань" : "Питання до тесту"} · зміни зберігаються лише в цьому прототипі</p></div></div>
      <div className="flex gap-2"><Button asChild variant="outline"><Link to={href}>Скасувати</Link></Button><Button onClick={save}><Save /> Зберегти питання</Button></div>
    </header>
    {saved && <div role="status" className="flex items-center gap-2 rounded-md border border-success-border bg-success-background px-3 py-2 text-sm"><Check className="size-4 text-success" /> Збережено локально</div>}
    <form onSubmit={save} className="space-y-5" noValidate>
      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        {!bankId && <div className="space-y-2"><Label htmlFor="question-bank">Банк питань</Label>{bankState.banks.length > 0 ? <Select value={selectedBankId} onValueChange={setSelectedBankId}><SelectTrigger id="question-bank" className="w-full sm:w-[360px]"><SelectValue placeholder="Оберіть банк" /></SelectTrigger><SelectContent>{bankState.banks.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select> : <p className="text-sm text-muted-foreground">Під час збереження буде автоматично створено «Основний банк».</p>}</div>}
        <div className="space-y-2"><Label htmlFor="question-type">Тип питання</Label><Select value={type} onValueChange={(value) => changeType(value as QuestionType)}><SelectTrigger id="question-type" className="w-full sm:w-[360px]"><SelectValue /></SelectTrigger><SelectContent>{TYPES.map((item) => <SelectItem key={item.id} value={item.id}>{item.label}</SelectItem>)}</SelectContent></Select><p className="text-xs text-muted-foreground">Поля відповідей змінюються відповідно до типу питання.</p></div>
        <div className="space-y-2"><Label htmlFor="question-prompt">Текст питання <span className="text-destructive">*</span></Label><Textarea id="question-prompt" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Введіть текст питання…" rows={4} aria-invalid={Boolean(errors.prompt)} />{errors.prompt && <p className="text-sm text-destructive">{errors.prompt}</p>}<div className="flex flex-wrap items-center justify-between gap-2"><div className="text-xs text-muted-foreground">Підтримується звичайний текст.</div><Button type="button" variant="ghost" size="sm" onClick={() => toast.info("Додавання зображення доступне на наступному етапі") }><ImagePlus /> Додати зображення</Button></div></div>
      </section>
      <section className="space-y-4 rounded-xl border bg-card p-4 sm:p-6">
        {(type === "single" || type === "multiple") && <>
          <div><h2 className="font-semibold">Варіанти відповідей</h2><p className="mt-1 text-sm text-muted-foreground">{type === "single" ? "Оберіть один правильний варіант." : "Позначте всі правильні варіанти."}</p></div>
          <div className="space-y-2">{data.options.map((option, index) => <div key={option.id} className="flex items-center gap-2">
            {type === "single" ? <RadioGroup value={option.correct ? String(option.id) : data.options.find((x) => x.correct)?.id.toString() ?? ""} onValueChange={(value) => setData((d) => ({ ...d, options: d.options.map((x) => ({ ...x, correct: String(x.id) === value })) }))}><RadioGroupItem value={String(option.id)} aria-label={`Позначити варіант ${index + 1} правильним`} /></RadioGroup> : <Checkbox checked={option.correct} onCheckedChange={(checked) => updateOption(option.id, { correct: checked === true })} aria-label={`Позначити варіант ${index + 1} правильним`} />}
            <Input value={option.text} onChange={(e) => updateOption(option.id, { text: e.target.value })} placeholder={`Варіант відповіді ${index + 1}`} aria-label={`Текст варіанта ${index + 1}`} aria-invalid={Boolean(errors.options && !option.text.trim())} className={option.correct ? "border-success" : ""} />
            <Button type="button" variant="ghost" size="icon" aria-label={`Перемістити варіант ${index + 1} вгору`} disabled={index === 0} onClick={() => moveOption(index, -1)}><ArrowUp /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Перемістити варіант ${index + 1} вниз`} disabled={index === data.options.length - 1} onClick={() => moveOption(index, 1)}><ArrowDown /></Button><Button type="button" variant="ghost" size="icon" aria-label={`Видалити варіант ${index + 1}`} disabled={data.options.length <= 2} onClick={() => setData((d) => ({ ...d, options: d.options.filter((x) => x.id !== option.id) }))}><Trash2 className="text-muted-foreground" /></Button>
          </div>)}</div>{(errors.options || errors.correct) && <p className="text-sm text-destructive">{errors.options || errors.correct}</p>}<Button type="button" variant="outline" onClick={addOption}><Plus /> Додати варіант</Button>
        </>}
        {type === "boolean" && <div className="space-y-3"><h2 className="font-semibold">Правильна відповідь</h2><RadioGroup value={data.correctBoolean} onValueChange={(value) => setData((d) => ({ ...d, correctBoolean: value }))} className="grid gap-2 sm:grid-cols-2">{[["true", "Правильно"], ["false", "Неправильно"]].map(([value, label]) => <label key={value} className="flex cursor-pointer items-center gap-3 rounded-md border p-3"><RadioGroupItem value={value} /><span>{label}</span></label>)}</RadioGroup></div>}
        {type === "matching" && <div className="space-y-3"><div><h2 className="font-semibold">Пари для встановлення відповідності</h2><p className="mt-1 text-sm text-muted-foreground">Для кожного поняття вкажіть відповідне значення.</p></div><div className="space-y-2">{data.pairs.map((pair, index) => <div key={pair.id} className="grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto]"><Input placeholder={`Поняття ${index + 1}`} value={pair.left} onChange={(e) => setData((d) => ({ ...d, pairs: d.pairs.map((x) => x.id === pair.id ? { ...x, left: e.target.value } : x) }))} aria-label={`Поняття в парі ${index + 1}`} /><span className="hidden self-center text-muted-foreground sm:block">↔</span><Input placeholder={`Відповідність ${index + 1}`} value={pair.right} onChange={(e) => setData((d) => ({ ...d, pairs: d.pairs.map((x) => x.id === pair.id ? { ...x, right: e.target.value } : x) }))} aria-label={`Відповідність у парі ${index + 1}`} /><Button type="button" variant="ghost" size="icon" aria-label={`Видалити пару ${index + 1}`} disabled={data.pairs.length <= 2} onClick={() => setData((d) => ({ ...d, pairs: d.pairs.filter((x) => x.id !== pair.id) }))}><Trash2 /></Button></div>)}</div>{errors.pairs && <p className="text-sm text-destructive">{errors.pairs}</p>}<Button type="button" variant="outline" onClick={() => setData((d) => ({ ...d, pairs: [...d.pairs, { id: idRef.current++, left: "", right: "" }] }))}><Plus /> Додати пару</Button></div>}
        {type === "short" && <div className="space-y-3"><div><h2 className="font-semibold">Прийнятні відповіді</h2><p className="mt-1 text-sm text-muted-foreground">Додайте варіанти, які вважатимуться правильними.</p></div>{data.accepted.map((answer, i) => <div key={i} className="flex gap-2"><Input value={answer} placeholder={`Правильна відповідь ${i + 1}`} onChange={(e) => setData((d) => ({ ...d, accepted: d.accepted.map((x, j) => j === i ? e.target.value : x) }))} aria-invalid={Boolean(errors.accepted && !answer.trim())} /><Button type="button" variant="ghost" size="icon" aria-label="Видалити відповідь" disabled={data.accepted.length <= 1} onClick={() => setData((d) => ({ ...d, accepted: d.accepted.filter((_, j) => i !== j) }))}><Trash2 /></Button></div>)}{errors.accepted && <p className="text-sm text-destructive">{errors.accepted}</p>}<Button type="button" variant="outline" onClick={() => setData((d) => ({ ...d, accepted: [...d.accepted, ""] }))}><Plus /> Додати відповідь</Button><label className="flex items-center gap-2 pt-1 text-sm"><Checkbox checked={data.caseSensitive} onCheckedChange={(checked) => setData((d) => ({ ...d, caseSensitive: checked === true }))} />Враховувати регістр символів</label></div>}
        {type === "number" && <div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="correct-number">Правильне значення</Label><Input id="correct-number" type="number" step="any" value={data.number} onChange={(e) => setData((d) => ({ ...d, number: e.target.value }))} placeholder="Наприклад, 3.14" aria-invalid={Boolean(errors.number)} />{errors.number && <p className="text-sm text-destructive">{errors.number}</p>}</div><div className="space-y-2"><Label htmlFor="tolerance">Допустима похибка</Label><Input id="tolerance" type="number" min="0" step="any" value={data.tolerance} onChange={(e) => setData((d) => ({ ...d, tolerance: e.target.value }))} aria-invalid={Boolean(errors.tolerance)} /><p className="text-xs text-muted-foreground">Наскільки відповідь може відрізнятися від правильного значення.</p>{errors.tolerance && <p className="text-sm text-destructive">{errors.tolerance}</p>}</div></div>}
        {type === "essay" && <div className="flex gap-3 rounded-md border bg-muted/50 p-3 text-sm"><CircleHelp className="mt-0.5 size-4 shrink-0 text-muted-foreground" /><p>Відповідь на це питання перевіряється викладачем вручну.</p></div>}
      </section>
      <section className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4 sm:p-5"><div className="space-y-2"><Label htmlFor="question-points">Кількість балів</Label><Input id="question-points" type="number" min="0.01" step="any" value={points} onChange={(e) => setPoints(e.target.value)} className="w-32" aria-invalid={Boolean(errors.points)} /></div><span className="pb-2 text-sm text-muted-foreground">балів за правильну відповідь</span>{errors.points && <p className="w-full text-sm text-destructive">{errors.points}</p>}</section>
      <footer className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" asChild><Link to={href}>Скасувати</Link></Button><Button type="submit"><Save /> Зберегти питання</Button></footer>
    </form>
  </main>
}
