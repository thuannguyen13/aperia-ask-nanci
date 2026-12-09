import type { LinkOptions, StudioDemo, StudioLinkRecord } from "./types"

// The studio pages' calls to /api/studio. A failure throws an Error carrying the
// server's message, written to be shown to the person as it is.

async function call<T>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(`/api/studio${path}`, {
    method: init?.method ?? "GET",
    headers: init?.body ? { "content-type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => ({ error: "The studio did not answer. Try again." }))
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again.")
  return data as T
}

export const fetchDemos = () => call<StudioDemo[]>("/demos")
export const fetchDemo = (id: string) => call<{ demo: StudioDemo; links: StudioLinkRecord[] }>(`/demos/${id}`)
export const createDemo = (name: string, target: string) => call<StudioDemo>("/demos", { method: "POST", body: { name, target } })
export const updateDemo = (id: string, patch: Partial<Pick<StudioDemo, "name" | "tokens" | "logo">>) =>
  call<StudioDemo>(`/demos/${id}`, { method: "PATCH", body: patch })
export const deleteDemo = (id: string) => call<void>(`/demos/${id}`, { method: "DELETE" })

type LinkInput = { name?: string; alias?: string; options?: Partial<LinkOptions>; placedOn?: string }
export const createLink = (demoId: string, input: LinkInput & { name: string }) =>
  call<StudioLinkRecord>(`/demos/${demoId}/links`, { method: "POST", body: input })
export const updateLink = (id: string, patch: LinkInput) => call<StudioLinkRecord>(`/links/${id}`, { method: "PATCH", body: patch })
export const deleteLink = (id: string) => call<void>(`/links/${id}`, { method: "DELETE" })
