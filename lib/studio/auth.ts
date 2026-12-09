// The studio password. One shared password from STUDIO_PASSWORD; the cookie holds a
// hash of it, so changing the password signs everyone out.

export const STUDIO_COOKIE = "studio_auth"

export async function hashStudioPassword(password: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`ask-nanci-studio:${password}`))
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("")
}

export type StudioAccess = "allow" | "login" | "unauthorized" | "locked"

const OPEN_PATHS = new Set(["/studio/login", "/api/studio/login"])

/**
 * Who gets into the studio. Without STUDIO_PASSWORD, local dev is open and a deploy is
 * locked, so forgetting the variable never leaves a live studio open to anyone.
 */
export async function decideStudioAccess(o: { path: string; password: string | undefined; cookie: string | undefined; production: boolean }): Promise<StudioAccess> {
  if (OPEN_PATHS.has(o.path)) return "allow"
  if (!o.password) return o.production ? "locked" : "allow"
  if (o.cookie && o.cookie === (await hashStudioPassword(o.password))) return "allow"
  return o.path.startsWith("/api/") ? "unauthorized" : "login"
}

/** Only send people back to a studio page after signing in, never to another site. */
export function safeStudioNext(next: string | null): string {
  return next && /^\/studio(\/|$|\?)/.test(next) ? next : "/studio"
}
