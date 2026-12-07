import type { EmsUser } from "@/integration/contracts"

const ADMIN_ROLE_KEYS = ["root_admin", "admin"]

/**
 * Resolves the effective role key of an EMS user.
 * Access must never be derived from a visible role name.
 */
export function resolvePrimaryRoleKey(user: EmsUser): string {
  const keys = user.roles.map((role) => role.key)

  if (keys.some((key) => ADMIN_ROLE_KEYS.includes(key))) {
    return "admin"
  }

  return keys[0] ?? "guest"
}
