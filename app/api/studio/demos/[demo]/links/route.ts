import { handleStudio, readBody } from "@/lib/studio/api"
import { createLink } from "@/lib/studio/repo"
import type { LinkOptions } from "@/lib/studio/types"

type Ctx = { params: Promise<{ demo: string }> }

export const POST = (req: Request, { params }: Ctx) =>
  handleStudio(async (db) =>
    createLink(db, (await params).demo, await readBody<{ name: string; alias?: string; options?: Partial<LinkOptions>; placedOn?: string }>(req)),
  )
