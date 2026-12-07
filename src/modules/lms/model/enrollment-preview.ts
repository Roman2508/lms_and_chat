/** Local preview state; production enrollment and access must be enforced by the server. */
export type EnrollmentPreview = { groups: number[]; subgroups: string[]; manual: number[]; self: boolean; password: string; joined: number[] }
const empty = (): EnrollmentPreview => ({ groups: [], subgroups: [], manual: [], self: false, password: "", joined: [] })
export function readEnrollment(courseId: string): EnrollmentPreview {
  try { return { ...empty(), ...JSON.parse(localStorage.getItem(`lms-enrollment-preview-${courseId}`) ?? "{}") } } catch { return empty() }
}
export function writeEnrollment(courseId: string, state: EnrollmentPreview) {
  localStorage.setItem(`lms-enrollment-preview-${courseId}`, JSON.stringify(state))
}
