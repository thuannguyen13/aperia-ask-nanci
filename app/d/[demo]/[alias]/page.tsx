import { Suspense } from "react"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import HomePage from "@/app/(app)/page"
import { AppShell } from "@/components/ask-nanci/AppShell"
import { DemoParamsProvider } from "@/contexts/DemoParamsContext"
import { getStudioDb, StudioStorageMissing } from "@/lib/studio/db"
import { recordSighting, resolveLink, type Resolved } from "@/lib/studio/repo"
import { buildLinkQuery, readAutoplay, readSightingOrigin } from "@/lib/studio/short-link"
import { linkPath } from "@/lib/studio/types"

// A short link. It renders the app here, with the link's stored settings in place of a
// query string, so the address bar keeps the short link and editing the link changes
// what every copy of it plays. `?autoplay` is the one setting an address can carry, so
// one link serves a page someone clicks through and a page that plays by itself.

// Settings are read on every visit, so an edit shows on the next load.
export const dynamic = "force-dynamic"

type Props = { params: Promise<{ demo: string; alias: string }>; searchParams: Promise<{ autoplay?: string | string[] }> }

export default async function ShortLinkPage({ params, searchParams }: Props) {
  const { demo, alias } = await params
  const autoplay = readAutoplay((await searchParams).autoplay)
  let resolved: Resolved
  try {
    resolved = await resolveLink(getStudioDb(), demo, alias)
  } catch (e) {
    if (!(e instanceof StudioStorageMissing)) throw e
    resolved = { kind: "missing" }
  }
  if (resolved.kind === "moved") redirect(linkPath(resolved.demoId, resolved.alias, autoplay))
  if (resolved.kind === "missing") notFound()

  const h = await headers()
  const origin = readSightingOrigin(h.get("referer"), h.get("host") ?? "")
  // A failed write must never stop the demo from opening.
  if (origin) await recordSighting(getStudioDb(), resolved.link.id, origin).catch(() => {})

  const { options } = resolved.link
  return (
    <DemoParamsProvider query={buildLinkQuery(resolved.demo, { ...options, autoplay: autoplay ?? options.autoplay })}>
      <Suspense fallback={null}>
        <AppShell>
          <HomePage />
        </AppShell>
      </Suspense>
    </DemoParamsProvider>
  )
}
