import { NextResponse } from "next/server"
import { getStudioDb, StudioStorageMissing } from "@/lib/studio/db"
import { recordSighting, resolveLink } from "@/lib/studio/repo"
import { buildLinkDestination, readSightingOrigin } from "@/lib/studio/short-link"
import { linkPath } from "@/lib/studio/types"

// A short link. It looks up the link's current settings and sends the browser to the
// app with them, so editing a link changes every place it is shown. Temporary
// redirects only: a permanent one would be cached and stop following edits.

const MOVED_PAGE = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Demo moved</title>
<style>body{font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#444;background:#fafafa}p{max-width:28ch;text-align:center;line-height:1.5}</style></head>
<body><p>This demo has moved or ended. Ask the person who shared it for a new link.</p></body></html>`

export async function GET(req: Request, { params }: { params: Promise<{ demo: string; alias: string }> }) {
  const { demo, alias } = await params
  let resolved
  try {
    resolved = await resolveLink(getStudioDb(), demo, alias)
  } catch (e) {
    if (e instanceof StudioStorageMissing) resolved = { kind: "missing" as const }
    else throw e
  }

  if (resolved.kind === "moved") return NextResponse.redirect(new URL(linkPath(resolved.demoId, resolved.alias), req.url), 307)
  if (resolved.kind === "missing") return new NextResponse(MOVED_PAGE, { status: 404, headers: { "content-type": "text/html; charset=utf-8" } })

  const origin = readSightingOrigin(req.headers.get("referer"), new URL(req.url).host)
  // A failed write must never stop the demo from opening.
  if (origin) await recordSighting(getStudioDb(), resolved.link.id, origin).catch(() => {})

  const res = NextResponse.redirect(new URL(buildLinkDestination(resolved.demo, resolved.link.options), req.url), 307)
  res.headers.set("cache-control", "no-store")
  return res
}
