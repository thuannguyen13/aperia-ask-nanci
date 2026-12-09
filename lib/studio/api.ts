import { NextResponse } from "next/server"
import { StudioStorageMissing, getStudioDb, type Db } from "./db"
import { StudioError } from "./repo"

// Wraps a studio route: hands it the database and turns known failures into JSON with
// the right status, so the UI can show the message as it is.
export async function handleStudio(run: (db: Db) => Promise<unknown>) {
  try {
    const result = await run(getStudioDb())
    return result === undefined ? new NextResponse(null, { status: 204 }) : NextResponse.json(result)
  } catch (e) {
    if (e instanceof StudioError) return NextResponse.json({ error: e.message }, { status: e.status })
    if (e instanceof StudioStorageMissing) return NextResponse.json({ error: e.message }, { status: 503 })
    // Local dev shows the cause in the response; a deploy keeps it in the server log.
    if (process.env.NODE_ENV !== "production") {
      return NextResponse.json({ error: e instanceof Error ? `${e.message}\n${e.stack}` : String(e) }, { status: 500 })
    }
    throw e
  }
}

/** Parse a JSON body, or fail with a 400 the UI can show. */
export async function readBody<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T
  } catch {
    throw new StudioError(400, "The request body is not valid JSON.")
  }
}
