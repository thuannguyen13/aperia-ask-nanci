import { handleStudio, readBody } from "@/lib/studio/api"
import { deleteLink, updateLink } from "@/lib/studio/repo"
import type { LinkOptions } from "@/lib/studio/types"

type Ctx = { params: Promise<{ id: string }> }

export const PATCH = (req: Request, { params }: Ctx) =>
  handleStudio(async (db) =>
    updateLink(db, (await params).id, await readBody<{ name?: string; alias?: string; options?: Partial<LinkOptions>; placedOn?: string }>(req)),
  )

export const DELETE = (_: Request, { params }: Ctx) => handleStudio(async (db) => deleteLink(db, (await params).id))
