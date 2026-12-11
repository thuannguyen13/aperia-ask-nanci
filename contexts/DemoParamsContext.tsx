"use client"

import { createContext, useContext, useMemo } from "react"
import { useSearchParams } from "next/navigation"

// The settings the app runs with. Normally the address bar's query string. A short link
// (/d/<demo>/<alias>) supplies its stored settings instead, so the address bar keeps
// the short link while the app plays what the link is set to.

type DemoParams = Pick<URLSearchParams, "get" | "has">

const DemoParamsContext = createContext<DemoParams | null>(null)

export function DemoParamsProvider({ query, children }: { query: string; children: React.ReactNode }) {
  const params = useMemo(() => new URLSearchParams(query), [query])
  return <DemoParamsContext.Provider value={params}>{children}</DemoParamsContext.Provider>
}

/** Read the app's settings. Use this, not useSearchParams, so short links work. */
export function useDemoParams(): DemoParams {
  const fromUrl = useSearchParams()
  return useContext(DemoParamsContext) ?? fromUrl
}
