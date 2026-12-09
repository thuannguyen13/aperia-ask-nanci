import { NextResponse } from "next/server"
import { getStudioDb, StudioStorageMissing } from "@/lib/studio/db"
import { getDemo, StudioError } from "@/lib/studio/repo"

// A demo's colours and logo, read by the app under ?studio=<demo>. Public and read only,
// outside /api/studio, because prospects' browsers load it.
export async function GET(_: Request, { params }: { params: Promise<{ demo: string }> }) {
  try {
    const demo = await getDemo(getStudioDb(), (await params).demo)
    return NextResponse.json({ tokens: demo.tokens, logo: demo.logo }, { headers: { "cache-control": "public, max-age=60" } })
  } catch (e) {
    if (e instanceof StudioError || e instanceof StudioStorageMissing) return NextResponse.json({ tokens: null, logo: null }, { status: 404 })
    throw e
  }
}
