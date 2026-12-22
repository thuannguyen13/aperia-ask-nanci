import { Suspense } from "react"
import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import HomePage from "@/app/(app)/page"
import { AppShell } from "@/components/ask-nanci/AppShell"
import { DemoParamsProvider } from "@/contexts/DemoParamsContext"
import { getStudioDb, StudioStorageMissing } from "@/lib/studio/db"
import { recordSighting, resolveLink, type Resolved } from "@/lib/studio/repo"
import { buildLinkQuery, readAudience, readSightingOrigin } from "@/lib/studio/short-link"
import { linkPath } from "@/lib/studio/types"

// A short link. It renders the app here, with the link's stored settings in place of a
// query string, so the address bar keeps the short link and editing the link changes
// what every copy of it plays. `?for` names who the page is for, and the
// demo says whether that audience's links autoplay.

// Settings are read on every visit, so an edit shows on the next load.
export const dynamic = "force-dynamic"

type Props = { params: Promise<{ demo: string; alias: string }>; searchParams: Promise<{ for?: string | string[]; autoplay?: string | string[] }> }

export default async function ShortLinkPage({ params, searchParams }: Props) {
  const { demo, alias } = await params
  const audience = readAudience(await searchParams)
  let resolved: Resolved
  try {
    resolved = await resolveLink(getStudioDb(), demo, alias)
  } catch (e) {
    if (!(e instanceof StudioStorageMissing)) throw e
    resolved = { kind: "missing" }
  }
  if (resolved.kind === "moved") redirect(linkPath(resolved.demoId, resolved.alias, audience))
  if (resolved.kind === "missing") notFound()

  const h = await headers()
  const origin = readSightingOrigin(h.get("referer"), h.get("host") ?? "")
  // A failed write must never stop the demo from opening.
  if (origin) await recordSighting(getStudioDb(), resolved.link.id, origin).catch(() => {})

  const { options } = resolved.link
  const autoplay = audience ? resolved.demo.autoplay[audience] : options.autoplay
  return (
    <DemoParamsProvider query={buildLinkQuery(resolved.demo, { ...options, autoplay })}>
      <Suspense fallback={null}>
        <AppShell>
          <HomePage />
        </AppShell>
      </Suspense>
    </DemoParamsProvider>
  )
}
