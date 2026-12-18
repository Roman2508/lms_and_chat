/** Local preview state; production enrollment and access must be enforced by the server. */
export type EnrollmentPreview = { groups: number[]; subgroups: string[]; manual: number[]; self: boolean; password: string; joined: number[] }
const empty = (): EnrollmentPreview => ({ groups: [], subgroups: [], manual: [], self: false, password: "", joined: [] })
export function readEnrollment(courseId: string): EnrollmentPreview {
  try {
    const stored = JSON.parse(localStorage.getItem(`lms-enrollment-preview-${courseId}`) ?? "{}")
    const state: EnrollmentPreview = { ...empty(), ...stored }
    if (courseId === "1" && !stored.selfEnrollmentSeeded && !state.joined.length) {
      state.joined = [202, 203, 204, 205, 206, 207]
    }
    return state
  } catch {
    return empty()
  }
}
export function writeEnrollment(courseId: string, state: EnrollmentPreview) {
  localStorage.setItem(`lms-enrollment-preview-${courseId}`, JSON.stringify({ ...state, selfEnrollmentSeeded: true }))
}
