import { STUDIO_LINKS_KEY, STUDIO_THEMES_KEY } from "./storage-keys"
import type { DemoBaseId, DemoLinkOptions } from "./demo-link"
import type { ThemeId } from "./data/theme-logos"

// Themes and links saved in this browser. A prototype stand-in for the shared storage
// in the plan: nothing here reaches another person until that storage exists.

export interface StudioTheme {
  id: string
  name: string
  /** The built-in theme it started from. Links use that theme's mode until storage exists. */
  basedOn: ThemeId
  tokens: Record<string, string>
  /** A data URL, so the logo survives a reload without an upload service. */
  logo: string | null
  updatedAt: string
}

export interface StudioLink {
  id: string
  name: string
  placedOn: string
  base: DemoBaseId
  options: DemoLinkOptions
  createdAt: string
}

function read<T>(key: string): T[] {
  if (typeof window === "undefined") return []
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? "[]")
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function write<T>(key: string, items: T[]) {
  localStorage.setItem(key, JSON.stringify(items))
}

export const loadStudioThemes = () => read<StudioTheme>(STUDIO_THEMES_KEY)
export const loadStudioLinks = () => read<StudioLink>(STUDIO_LINKS_KEY)

/** Insert or replace by id. */
export function saveStudioTheme(theme: StudioTheme) {
  write(STUDIO_THEMES_KEY, [theme, ...loadStudioThemes().filter((t) => t.id !== theme.id)])
}

export function deleteStudioTheme(id: string) {
  write(STUDIO_THEMES_KEY, loadStudioThemes().filter((t) => t.id !== id))
}

export function saveStudioLink(link: StudioLink) {
  write(STUDIO_LINKS_KEY, [link, ...loadStudioLinks().filter((l) => l.id !== link.id)])
}

export function deleteStudioLink(id: string) {
  write(STUDIO_LINKS_KEY, loadStudioLinks().filter((l) => l.id !== id))
}
