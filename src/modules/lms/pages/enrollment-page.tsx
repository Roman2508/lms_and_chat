import { ArrowLeft, Plus, Search } from "lucide-react"
import * as React from "react"
import { Link, useParams, useSearchParams } from "react-router"

import type { EmsUser, LmsModuleRuntime } from "@/integration/contracts"

import { Badge } from "@/components/ui/common/badge"
import { Button } from "@/components/ui/common/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/common/dialog"
import { Input } from "@/components/ui/common/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/common/tabs"
import { ErrorState, ForbiddenState, LoadingState } from "@/components/ui/custom/state-views"
import { useAsyncData } from "@/shared/use-async-data"

import { readEnrollment, writeEnrollment } from "../model/enrollment-preview"
import { LMS_RESOURCES } from "../model/permissions"

type Modal = "sync" | "manual" | "self" | null
type PreviewGroup = { id: number; name: string; members: EmsUser[] }

function toggle<T>(items: T[], item: T): T[] {
  return items.includes(item) ? items.filter((value) => value !== item) : [...items, item]
}

export function EnrollmentPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId = "" } = useParams()
  const [params, setParams] = useSearchParams()
  const [modal, setModal] = React.useState<Modal>(params.get("add") === "manual" ? "manual" : null)
  const [state, setState] = React.useState(() => readEnrollment(courseId))
  const [selectedUsers, setSelectedUsers] = React.useState<number[]>([])
  const [selectedGroups, setSelectedGroups] = React.useState<number[]>([])
  const [selectedSubgroups, setSelectedSubgroups] = React.useState<string[]>([])
  const [syncTab, setSyncTab] = React.useState("workload")
  const [manualTab, setManualTab] = React.useState("students")
  const [query, setQuery] = React.useState("")
  const [password, setPassword] = React.useState(state.password)
  const people = useAsyncData(() => runtime.repository.listParticipants({ courseId: Number(courseId), limit: 1000 }), [runtime, courseId])
  const users = people.data?.items ?? []
  const groups: PreviewGroup[] = Array.from(new Map(users.filter((user) => user.student).map((user) => [user.student!.group.id, user.student!.group])).values())
    .map((group) => ({ ...group, members: users.filter((user) => user.student?.group.id === group.id) }))
  // These sample subdivisions demonstrate the selection UI; they are not EMS workload data.
  const subgroups = groups.flatMap((group) => [0, 1].map((index) => ({
    id: `${group.id}:${index + 1}`,
    groupId: group.id,
    name: `${group.name} · підгрупа ${index + 1}`,
    members: group.members.filter((_, memberIndex) => memberIndex % 2 === index),
  })).filter((subgroup) => subgroup.members.length))
  const visibleGroups = groups.filter((group, index) => (syncTab === "all" || index < 2) && group.name.toLowerCase().includes(query.toLowerCase().trim()))
  const matchingUsers = users.filter((user) => (manualTab === "students" ? !!user.student : !!user.teacher) && `${user.name} ${user.email} ${user.student?.group.name ?? ""}`.toLowerCase().includes(query.toLowerCase().trim()))
  const save = (next: typeof state) => { setState(next); writeEnrollment(courseId, next) }
  const close = () => { setModal(null); setSelectedUsers([]); setSelectedGroups([]); setSelectedSubgroups([]); setQuery(""); setParams({}, { replace: true }) }
  const selectedCount = selectedGroups.length + selectedSubgroups.length

  if (!runtime.can(LMS_RESOURCES.participant, "edit")) return <ForbiddenState />
  if (people.status === "loading") return <LoadingState label="Завантаження способів зарахування…" />
  if (people.status === "error") return <ErrorState description={people.error?.message} onRetry={people.reload} />

  return (
    <div className="space-y-5 pb-8">
      <div>
        <Link to={`/lms/courses/${courseId}/participants`} className="text-muted-foreground hover:text-primary inline-flex items-center gap-1.5 text-sm"><ArrowLeft className="size-4" /> Учасники</Link>
        <h1 className="mt-3 text-2xl font-bold tracking-tight">Способи зарахування</h1>
        <p className="text-muted-foreground mt-1 text-sm">Керуйте доступом учасників до курсу.</p>
      </div>
      <div className="border-primary/20 bg-primary-light rounded-lg border px-4 py-3 text-sm">Демонстраційний режим: групи, навантаження і підгрупи наведені для прикладу, вибір зберігається в браузері.</div>
      <div className="bg-card overflow-hidden rounded-xl border">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-sm">
            <thead className="bg-muted/50 text-muted-foreground"><tr><th scope="col" className="px-4 py-3 font-medium">Спосіб зарахування</th><th scope="col" className="px-4 py-3 font-medium">Стан</th><th scope="col" className="px-4 py-3 text-right font-medium">Дії</th></tr></thead>
            <tbody className="divide-y">
              <tr><td className="px-4 py-4"><p className="font-semibold">Синхронізація складів</p><p className="text-muted-foreground mt-1 text-xs">Групи та підгрупи з автоматичним оновленням складу</p></td><td className="px-4 py-4"><Badge variant="secondary">{state.groups.length + state.subgroups.length} підключено</Badge></td><td className="px-4 py-4 text-right"><Button size="sm" onClick={() => setModal("sync")}><Plus /> Підключити</Button></td></tr>
              {state.groups.map((id) => { const group = groups.find((item) => item.id === id); return <tr key={`group-${id}`} className="bg-muted/20"><td className="py-3 pl-8 pr-4"><span className="font-medium">{group?.name ?? `Група ${id}`}</span><span className="text-muted-foreground ml-2 text-xs">Група · {group?.members.length ?? 0} студ.</span></td><td className="px-4 py-3 text-muted-foreground">Підключено</td><td className="px-4 py-3 text-right"><Button variant="outline" size="sm" onClick={() => save({ ...state, groups: state.groups.filter((item) => item !== id) })}>Відключити</Button></td></tr> })}
              {state.subgroups.map((id) => { const subgroup = subgroups.find((item) => item.id === id); return <tr key={id} className="bg-muted/20"><td className="py-3 pl-8 pr-4"><span className="font-medium">{subgroup?.name ?? id}</span><span className="text-muted-foreground ml-2 text-xs">Підгрупа · {subgroup?.members.length ?? 0} студ.</span></td><td className="px-4 py-3 text-muted-foreground">Підключено</td><td className="px-4 py-3 text-right"><Button variant="outline" size="sm" onClick={() => save({ ...state, subgroups: state.subgroups.filter((item) => item !== id) })}>Відключити</Button></td></tr> })}
              <tr><td className="px-4 py-4"><p className="font-semibold">Ручне зарахування</p><p className="text-muted-foreground mt-1 text-xs">Окремі студенти, групи та викладачі</p></td><td className="px-4 py-4"><Badge variant="secondary">{state.manual.length} додано</Badge></td><td className="px-4 py-4 text-right"><Button variant="outline" size="sm" onClick={() => setModal("manual")}><Plus /> Додати</Button></td></tr>
              <tr><td className="px-4 py-4"><p className="font-semibold">Самореєстрація</p><p className="text-muted-foreground mt-1 text-xs">Самостійний запис{state.self && state.password ? " за паролем" : " без пароля"}</p></td><td className="px-4 py-4"><Badge variant="secondary">{state.self ? "Увімкнено" : "Не додано"}</Badge></td><td className="px-4 py-4 text-right"><div className="flex justify-end gap-2">{state.self && <Button variant="outline" size="sm" onClick={() => save({ ...state, self: false, password: "" })}>Видалити</Button>}<Button variant="outline" size="sm" onClick={() => { setPassword(state.password); setModal("self") }}>{state.self ? "Налаштувати" : "Додати"}</Button></div></td></tr>
            </tbody>
          </table>
        </div>
      </div>
      <Dialog open={modal !== null} onOpenChange={(open) => { if (!open) close() }}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
          {modal === "sync" && <>
            <DialogTitle>Підключити склад</DialogTitle>
            <DialogDescription>Оберіть цілі групи або окремі підгрупи. Можна вибрати кілька складів.</DialogDescription>
            <Tabs value={syncTab} onValueChange={setSyncTab}><TabsList className="w-full"><TabsTrigger value="workload">Моє навантаження</TabsTrigger><TabsTrigger value="all">Усі групи EMS</TabsTrigger></TabsList></Tabs>
            <p className="text-muted-foreground text-xs">{syncTab === "workload" ? "Приклад складів із педагогічного навантаження." : "Приклад довідника груп EMS та їхніх підгруп."}</p>
            <div className="relative"><Search className="text-muted-foreground absolute left-3 top-2.5 size-4" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Пошук групи" className="pl-9" /></div>
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {visibleGroups.map((group) => <div key={group.id} className="rounded-lg border p-3">
                <label className="flex items-center gap-3"><input type="checkbox" disabled={state.groups.includes(group.id)} checked={state.groups.includes(group.id) || selectedGroups.includes(group.id)} onChange={() => setSelectedGroups(toggle(selectedGroups, group.id))} /><span className="flex-1 text-sm font-medium">{group.name}<span className="text-muted-foreground block text-xs font-normal">Уся група · {group.members.length} студ.</span></span>{state.groups.includes(group.id) && <Badge variant="secondary">Підключено</Badge>}</label>
                <details className="mt-2 pl-7 text-sm"><summary className="text-muted-foreground cursor-pointer text-xs">Підгрупи та склад</summary><div className="mt-2 space-y-2">{subgroups.filter((item) => item.groupId === group.id).map((subgroup) => <div key={subgroup.id}><label className="flex items-center gap-2"><input type="checkbox" disabled={state.subgroups.includes(subgroup.id)} checked={state.subgroups.includes(subgroup.id) || selectedSubgroups.includes(subgroup.id)} onChange={() => setSelectedSubgroups(toggle(selectedSubgroups, subgroup.id))} /><span className="flex-1 text-xs">{subgroup.name} · {subgroup.members.length} студ.</span>{state.subgroups.includes(subgroup.id) && <Badge variant="secondary">Підключено</Badge>}</label><p className="text-muted-foreground mt-1 pl-6 text-xs">{subgroup.members.map((user) => user.name).join(", ")}</p></div>)}</div></details>
              </div>)}
              {!visibleGroups.length && <p className="text-muted-foreground py-4 text-center text-sm">Груп не знайдено</p>}
            </div>
            <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground text-sm">Вибрано: {selectedCount}</span><div className="flex gap-2"><Button variant="outline" onClick={close}>Скасувати</Button><Button disabled={!selectedCount} onClick={() => { save({ ...state, groups: [...state.groups, ...selectedGroups], subgroups: [...state.subgroups, ...selectedSubgroups] }); close() }}>Підключити</Button></div></div>
          </>}
          {modal === "manual" && <>
            <DialogTitle>Додати користувачів</DialogTitle>
            <DialogDescription>Оберіть студентів або викладачів для ручного зарахування.</DialogDescription>
            <Tabs value={manualTab} onValueChange={setManualTab}><TabsList className="w-full"><TabsTrigger value="students">Студенти</TabsTrigger><TabsTrigger value="teachers">Викладачі</TabsTrigger></TabsList></Tabs>
            <div className="relative"><Search className="text-muted-foreground absolute left-3 top-2.5 size-4" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={manualTab === "students" ? "Ім’я, пошта або група" : "Ім’я або пошта"} className="pl-9" /></div>
            {manualTab === "students" && <div className="flex flex-wrap items-center gap-2"><span className="text-muted-foreground text-xs">Вибрати групу:</span>{groups.map((group) => { const ids = group.members.map((user) => user.id); const all = ids.every((id) => selectedUsers.includes(id)); return <Button key={group.id} variant="outline" size="sm" onClick={() => setSelectedUsers(all ? selectedUsers.filter((id) => !ids.includes(id)) : [...new Set([...selectedUsers, ...ids])])}>{all ? "✓ " : "+ "}{group.name}</Button> })}</div>}
            <div className="max-h-64 space-y-1 overflow-y-auto">{matchingUsers.map((user) => <label key={user.id} className="hover:bg-muted/50 flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2"><input type="checkbox" checked={selectedUsers.includes(user.id)} onChange={() => setSelectedUsers(toggle(selectedUsers, user.id))} /><span className="min-w-0 flex-1 text-sm font-medium">{user.name}<span className="text-muted-foreground block truncate text-xs font-normal">{user.student?.group.name ?? user.email}</span></span>{state.manual.includes(user.id) && <Badge variant="secondary">Додано вручну</Badge>}</label>)}{!matchingUsers.length && <p className="text-muted-foreground py-4 text-center text-sm">Нікого не знайдено</p>}</div>
            <div className="flex items-center justify-between gap-2"><span className="text-muted-foreground text-sm">Вибрано: {selectedUsers.length}</span><div className="flex gap-2"><Button variant="outline" onClick={close}>Скасувати</Button><Button disabled={!selectedUsers.length} onClick={() => { save({ ...state, manual: [...new Set([...state.manual, ...selectedUsers])] }); close() }}>Зарахувати</Button></div></div>
          </>}
          {modal === "self" && <><DialogTitle>Самореєстрація</DialogTitle><DialogDescription>Після додавання цього способу користувачі зможуть самостійно записатися на курс.</DialogDescription><div className="space-y-2"><label htmlFor="self-password" className="text-sm font-medium">Пароль <span className="text-muted-foreground font-normal">(необов’язково)</span></label><Input id="self-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Без пароля" /><p className="text-muted-foreground text-xs">Залиште поле порожнім, щоб дозволити запис без пароля.</p></div><div className="flex justify-end gap-2"><Button variant="outline" onClick={close}>Скасувати</Button><Button onClick={() => { save({ ...state, self: true, password }); close() }}>Зберегти</Button></div></>}
        </DialogContent>
      </Dialog>
    </div>
  )
}
