import { handleStudio, readBody } from "@/lib/studio/api"
import { deleteDemo, getDemo, listLinks, updateDemo } from "@/lib/studio/repo"
import type { StudioDemo } from "@/lib/studio/types"

type Ctx = { params: Promise<{ demo: string }> }

export const GET = (_: Request, { params }: Ctx) =>
  handleStudio(async (db) => {
    const { demo } = await params
    return { demo: await getDemo(db, demo), links: await listLinks(db, demo) }
  })

export const PATCH = (req: Request, { params }: Ctx) =>
  handleStudio(async (db) => updateDemo(db, (await params).demo, await readBody<Partial<Pick<StudioDemo, "name" | "tokens" | "logo">>>(req)))

export const DELETE = (_: Request, { params }: Ctx) => handleStudio(async (db) => deleteDemo(db, (await params).demo))
