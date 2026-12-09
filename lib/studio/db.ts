import { mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { neon } from "@neondatabase/serverless"
import { PGlite } from "@electric-sql/pglite"
import { STUDIO_SCHEMA } from "./schema"

// One Postgres connection for the studio. Neon when DATABASE_URL is set (Vercel),
// otherwise PGlite: real Postgres compiled to WebAssembly, kept in .data/ so local
// work survives a restart. Both speak the same SQL, so the repository has one code path.

export interface Db {
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>
}

export function createPgliteDb(dataDir?: string): Db {
  // PGlite creates its own folder but not the ones above it.
  if (dataDir) mkdirSync(dirname(dataDir), { recursive: true })
  const pg = new PGlite(dataDir)
  let ready: Promise<unknown> | null = null
  const init = () => (ready ??= pg.exec(STUDIO_SCHEMA.join(";\n")))
  return {
    async query<T>(sql: string, params: unknown[] = []) {
      await init()
      const res = await pg.query<T>(sql, params)
      return res.rows
    },
  }
}

function createNeonDb(url: string): Db {
  const sql = neon(url)
  let ready: Promise<unknown> | null = null
  // Neon runs one statement per call, so the schema goes in one at a time.
  const init = () => (ready ??= (async () => { for (const s of STUDIO_SCHEMA) await sql.query(s) })())
  return {
    async query<T>(text: string, params: unknown[] = []) {
      await init()
      return (await sql.query(text, params)) as T[]
    },
  }
}

/** False on a deploy with no database connected, so the studio can say so instead of failing. */
export function hasStudioStorage() {
  return !!process.env.DATABASE_URL || process.env.NODE_ENV !== "production"
}

// Kept on globalThis so dev hot reloads reuse one PGlite instance: two instances on
// the same directory corrupt it.
const g = globalThis as unknown as { __studioPg?: Db }


export function getStudioDb(): Db {
  if (!g.__studioPg) {
    const url = process.env.DATABASE_URL
    if (url) g.__studioPg = createNeonDb(url)
    else if (process.env.NODE_ENV !== "production") g.__studioPg = createPgliteDb(".data/studio")
    else throw new StudioStorageMissing()
  }
  return g.__studioPg
}

export class StudioStorageMissing extends Error {
  constructor() {
    super("No database is connected. Add a Neon database to this Vercel project, then redeploy.")
  }
}
