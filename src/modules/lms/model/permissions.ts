import type { AccessAction, EmsUser } from "@/integration/contracts"

import { resolvePrimaryRoleKey } from "@/shared/role"

export const LMS_RESOURCES = {
  course: "lms.course",
  material: "lms.material",
  assignment: "lms.assignment",
  assessment: "lms.assessment",
  participant: "lms.participant",
  grade: "lms.grade",
  settings: "lms.settings",
  import: "lms.import",
} as const

export type LmsResource = (typeof LMS_RESOURCES)[keyof typeof LMS_RESOURCES]

/**
 * Maps a full resource name (`lms.course`) onto the short matrix key (`course`).
 */
const MATRIX_KEY_BY_RESOURCE = Object.fromEntries(
  Object.entries(LMS_RESOURCES).map(([key, resource]) => [resource, key]),
) as Record<string, keyof typeof LMS_RESOURCES>

const ROLE_ACTIONS: Record<string, Record<string, AccessAction[]>> = {
  admin: {
    course: ["read", "edit"],
    material: ["read", "edit"],
    assignment: ["read", "edit"],
    assessment: ["read", "edit"],
    participant: ["read", "edit"],
    grade: ["read", "edit"],
    settings: ["read", "edit"],
    import: ["read", "edit"],
  },
  teacher: {
    course: ["read", "edit"],
    material: ["read", "edit"],
    assignment: ["read", "edit"],
    assessment: ["read", "edit"],
    participant: ["read", "edit"],
    grade: ["read", "edit"],
    settings: ["read", "edit"],
    import: ["read", "edit"],
  },
  methodist: {
    course: ["read"],
    material: ["read"],
    assignment: ["read"],
    assessment: ["read"],
    participant: ["read"],
    grade: ["read"],
    settings: ["read"],
    import: ["read"],
  },
  student: {
    course: ["read"],
    material: ["read"],
    assignment: ["read"],
    assessment: ["read"],
    participant: ["read"],
    grade: [],
    settings: [],
    import: [],
  },
  guest: {
    course: ["read"],
    material: ["read"],
    assignment: [],
    assessment: [],
    participant: [],
    grade: [],
    settings: [],
    import: [],
  },
}

/**
 * Pure permission selector. In EMS this logic is provided by the central
 * `buildEffectivePermissions()` helper — here it is an equivalent, isolated implementation.
 */
export function canAccessLms(user: EmsUser, resource: LmsResource, action: AccessAction): boolean {
  const roleKey = resolvePrimaryRoleKey(user)
  const matrix = ROLE_ACTIONS[roleKey] ?? ROLE_ACTIONS.guest
  const matrixKey = MATRIX_KEY_BY_RESOURCE[resource]
  const actions = matrixKey ? (matrix[matrixKey] ?? []) : []

  return actions.includes(action)
}

export function buildLmsCan(user: EmsUser): (resource: string, action: AccessAction) => boolean {
  return (resource, action) => {
    const known = Object.values(LMS_RESOURCES) as string[]

    if (!known.includes(resource)) {
      return false
    }

    return canAccessLms(user, resource as LmsResource, action)
  }
}
