import { handleStudio, readBody } from "@/lib/studio/api"
import { createDemo, listDemos } from "@/lib/studio/repo"

export const GET = () => handleStudio((db) => listDemos(db))

export const POST = (req: Request) =>
  handleStudio(async (db) => createDemo(db, await readBody<{ name: string; target: string }>(req)))
