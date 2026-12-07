import { ArrowLeft, LockKeyhole } from "lucide-react"
import * as React from "react"
import { useNavigate, useParams } from "react-router"

import type { LmsModuleRuntime } from "@/integration/contracts"

import { Button } from "@/components/ui/common/button"
import { Input } from "@/components/ui/common/input"

import { readEnrollment, writeEnrollment } from "../model/enrollment-preview"

export function CourseAccessPage({ runtime }: { runtime: LmsModuleRuntime }) {
  const { courseId = "" } = useParams()
  const navigate = useNavigate()
  const [state] = React.useState(() => readEnrollment(courseId))
  const [password, setPassword] = React.useState("")
  const [error, setError] = React.useState("")
  const goBack = () => { if (window.history.state?.idx > 0) navigate(-1); else navigate("/lms", { replace: true }) }
  return <div className="mx-auto flex min-h-[50vh] max-w-md items-center justify-center py-10"><div className="bg-card w-full rounded-2xl border p-6 text-center shadow-sm sm:p-8"><div className="bg-primary-light text-primary mx-auto grid size-14 place-items-center rounded-2xl"><LockKeyhole className="size-6" /></div><h1 className="mt-5 text-xl font-bold">{state.self ? "Записатися на курс" : "Доступ до курсу обмежено"}</h1><p className="text-muted-foreground mt-2 text-sm">{state.self ? "Ви можете самостійно записатися на цей курс і отримати доступ до його матеріалів." : "У вас немає доступу до курсу і ви не можете самостійно записатися. Зверніться до викладача курсу."}</p>{state.self && <form className="mt-5 space-y-3 text-left" onSubmit={(event) => { event.preventDefault(); if (state.password && password !== state.password) { setError("Неправильний пароль. Спробуйте ще раз."); return } writeEnrollment(courseId, { ...state, joined: [...new Set([...state.joined, runtime.currentUser.id])] }); navigate(`/lms/courses/${courseId}`, { replace: true }) }}>{state.password && <><label htmlFor="access-password" className="text-sm font-medium">Пароль для запису</label><Input id="access-password" type="password" value={password} onChange={(event) => { setPassword(event.target.value); setError("") }} aria-invalid={!!error} required />{error && <p role="alert" className="text-destructive text-sm">{error}</p>}</>}<Button type="submit" className="w-full">Записатися на курс</Button></form>}<Button variant="outline" className="mt-3 w-full" onClick={goBack}><ArrowLeft /> Повернутися</Button></div></div>
}
