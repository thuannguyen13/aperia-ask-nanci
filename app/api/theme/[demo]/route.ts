import { NextResponse } from "next/server"
import { getStudioDb, StudioStorageMissing } from "@/lib/studio/db"
import { getDemo, StudioError } from "@/lib/studio/repo"

// A demo's colours and logo, read by the app under ?studio=<demo>. Public and read only,
// outside /api/studio, because prospects' browsers load it.

// Never cached, by the browser or by Vercel's CDN: a saved theme has to show on the next
// reload of every link. A 60-second cache once served the old colours after a save.
const NO_CACHE = "no-store"
export async function GET(_: Request, { params }: { params: Promise<{ demo: string }> }) {
  try {
    const demo = await getDemo(getStudioDb(), (await params).demo)
    return NextResponse.json({ tokens: demo.tokens, logo: demo.logo }, { headers: { "cache-control": NO_CACHE } })
  } catch (e) {
    if (e instanceof StudioError || e instanceof StudioStorageMissing) return NextResponse.json({ tokens: null, logo: null }, { status: 404 })
    throw e
  }
}
