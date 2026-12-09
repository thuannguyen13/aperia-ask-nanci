import { randomUUID } from "node:crypto"
import { DEMO_TARGETS, findDemoTarget, listDemoFlows } from "../ask-nanci/demo-link"
import type { Db } from "./db"
import {
  ALIAS_REDIRECT_DAYS, DEFAULT_LINK_OPTIONS, isValidAlias, toAlias,
  type LinkOptions, type StudioDemo, type StudioLinkRecord,
} from "./types"

// Every read and write the studio makes. Takes the connection as an argument, so tests
// run the same SQL against an in-memory PGlite.

export class StudioError extends Error {
  constructor(public status: 400 | 404 | 409, message: string) {
    super(message)
  }
}

type DemoRow = { id: string; name: string; target: string; tokens: Record<string, string> | null; logo: string | null; created_at: Date; updated_at: Date; link_count: number | string; sites: string[] | null }
type LinkRow = { id: string; demo_id: string; alias: string; name: string; options: LinkOptions; placed_on: string; created_at: Date; updated_at: Date; sightings: { origin: string; first_seen: string; last_seen: string }[] | null }

const iso = (d: Date | string) => new Date(d).toISOString()

const toDemo = (r: DemoRow): StudioDemo => ({
  id: r.id, name: r.name, target: r.target, tokens: r.tokens, logo: r.logo,
  createdAt: iso(r.created_at), updatedAt: iso(r.updated_at),
  linkCount: Number(r.link_count), sites: r.sites ?? [],
})

const toLink = (r: LinkRow): StudioLinkRecord => ({
  id: r.id, demoId: r.demo_id, alias: r.alias, name: r.name, options: r.options, placedOn: r.placed_on,
  createdAt: iso(r.created_at), updatedAt: iso(r.updated_at),
  sightings: (r.sightings ?? []).map((s) => ({ origin: s.origin, firstSeen: iso(s.first_seen), lastSeen: iso(s.last_seen) })),
})

const DEMO_SELECT = `
  SELECT d.*,
    (SELECT count(*) FROM studio_links l WHERE l.demo_id = d.id) AS link_count,
    (SELECT array_agg(DISTINCT s.origin) FROM studio_sightings s JOIN studio_links l ON l.id = s.link_id WHERE l.demo_id = d.id) AS sites
  FROM studio_demos d`

const LINK_SELECT = `
  SELECT l.*,
    (SELECT json_agg(json_build_object('origin', s.origin, 'first_seen', s.first_seen, 'last_seen', s.last_seen) ORDER BY s.last_seen DESC)
       FROM studio_sightings s WHERE s.link_id = l.id) AS sightings
  FROM studio_links l`

function checkOptions(demoTarget: string, o: LinkOptions) {
  const flows = listDemoFlows(findDemoTarget(demoTarget))
  if (o.flow && !flows.some((f) => f.slug === o.flow)) throw new StudioError(400, `Flow ${o.flow} cannot play in this demo. Pick one of its own flows.`)
}

// ── Demos ─────────────────────────────────────────────────────────────────────

/** The built-in brands as demos, so a new database is not empty. Runs only when there are no demos. */
export async function seedBuiltInDemos(db: Db) {
  const [{ n }] = await db.query<{ n: number | string }>("SELECT count(*) AS n FROM studio_demos")
  if (Number(n) > 0) return
  for (const t of DEMO_TARGETS) {
    await db.query("INSERT INTO studio_demos (id, name, target) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING", [t.id, t.label, t.id])
    await createLink(db, t.id, { name: "Home", options: { ...DEFAULT_LINK_OPTIONS, autoplay: false } })
  }
}

export async function listDemos(db: Db): Promise<StudioDemo[]> {
  await seedBuiltInDemos(db)
  return (await db.query<DemoRow>(`${DEMO_SELECT} ORDER BY d.updated_at DESC`)).map(toDemo)
}

export async function getDemo(db: Db, id: string): Promise<StudioDemo> {
  const [row] = await db.query<DemoRow>(`${DEMO_SELECT} WHERE d.id = $1`, [id])
  if (!row) throw new StudioError(404, `No demo called ${id}.`)
  return toDemo(row)
}

export async function createDemo(db: Db, input: { name: string; target: string; id?: string }): Promise<StudioDemo> {
  const id = input.id ?? toAlias(input.name)
  if (!isValidAlias(id)) throw new StudioError(400, "Give the demo a name with at least one letter or number.")
  if (!DEMO_TARGETS.some((t) => t.id === input.target)) throw new StudioError(400, `Unknown brand ${input.target}.`)
  const taken = await db.query("SELECT 1 FROM studio_demos WHERE id = $1", [id])
  if (taken.length) throw new StudioError(409, `A demo called ${id} already exists. Pick another name.`)
  await db.query("INSERT INTO studio_demos (id, name, target) VALUES ($1, $2, $3)", [id, input.name.trim(), input.target])
  // A new demo opens on its welcome screen through one link, so it can be shared at once.
  await createLink(db, id, { name: "Home", options: { ...DEFAULT_LINK_OPTIONS, autoplay: false } })
  return getDemo(db, id)
}

export async function updateDemo(
  db: Db, id: string, patch: Partial<Pick<StudioDemo, "name" | "tokens" | "logo">>,
): Promise<StudioDemo> {
  await getDemo(db, id)
  if (patch.logo && patch.logo.length > 400_000) throw new StudioError(400, "The logo is over 300 KB. Use a smaller file or an SVG.")
  await db.query(
    `UPDATE studio_demos SET
       name = COALESCE($2, name),
       tokens = CASE WHEN $3::boolean THEN $4::jsonb ELSE tokens END,
       logo = CASE WHEN $5::boolean THEN $6 ELSE logo END,
       updated_at = now()
     WHERE id = $1`,
    [id, patch.name?.trim() || null, "tokens" in patch, patch.tokens ? JSON.stringify(patch.tokens) : null, "logo" in patch, patch.logo ?? null],
  )
  return getDemo(db, id)
}

export async function deleteDemo(db: Db, id: string) {
  await getDemo(db, id)
  await db.query("DELETE FROM studio_demos WHERE id = $1", [id])
}

// ── Links ─────────────────────────────────────────────────────────────────────

export async function listLinks(db: Db, demoId: string): Promise<StudioLinkRecord[]> {
  return (await db.query<LinkRow>(`${LINK_SELECT} WHERE l.demo_id = $1 ORDER BY l.created_at`, [demoId])).map(toLink)
}

async function getLink(db: Db, id: string): Promise<StudioLinkRecord> {
  const [row] = await db.query<LinkRow>(`${LINK_SELECT} WHERE l.id = $1`, [id])
  if (!row) throw new StudioError(404, "That link no longer exists.")
  return toLink(row)
}

async function assertAliasFree(db: Db, demoId: string, alias: string, exceptLinkId?: string) {
  if (!isValidAlias(alias)) throw new StudioError(400, "Use lowercase letters, numbers and single hyphens in an alias.")
  const used = await db.query<{ id: string }>("SELECT id FROM studio_links WHERE demo_id = $1 AND alias = $2", [demoId, alias])
  if (used.length && used[0].id !== exceptLinkId) throw new StudioError(409, `${alias} is already used in this demo. Pick another alias.`)
}

export async function createLink(
  db: Db, demoId: string, input: { name: string; alias?: string; options?: Partial<LinkOptions>; placedOn?: string },
): Promise<StudioLinkRecord> {
  const demo = await getDemo(db, demoId)
  const options = { ...DEFAULT_LINK_OPTIONS, ...input.options }
  checkOptions(demo.target, options)
  const alias = input.alias ?? toAlias(input.name)
  await assertAliasFree(db, demoId, alias)
  const id = randomUUID()
  await db.query(
    "INSERT INTO studio_links (id, demo_id, alias, name, options, placed_on) VALUES ($1, $2, $3, $4, $5::jsonb, $6)",
    [id, demoId, alias, input.name.trim() || alias, JSON.stringify(options), input.placedOn?.trim() ?? ""],
  )
  return getLink(db, id)
}

/**
 * Update a link. A new name never changes the alias; only an explicit `alias` does,
 * and the old one is kept in the history so its URL keeps redirecting.
 */
export async function updateLink(
  db: Db, id: string, patch: { name?: string; alias?: string; options?: Partial<LinkOptions>; placedOn?: string },
): Promise<StudioLinkRecord> {
  const link = await getLink(db, id)
  const demo = await getDemo(db, link.demoId)
  const options = { ...link.options, ...patch.options }
  checkOptions(demo.target, options)
  if (patch.alias !== undefined && patch.alias !== link.alias) {
    await assertAliasFree(db, link.demoId, patch.alias, id)
    // A link going back to an old alias of its own takes it out of the history.
    await db.query("DELETE FROM studio_alias_history WHERE demo_id = $1 AND alias = $2", [link.demoId, patch.alias])
    await db.query(
      `INSERT INTO studio_alias_history (demo_id, alias, link_id) VALUES ($1, $2, $3)
       ON CONFLICT (demo_id, alias) DO UPDATE SET link_id = $3, changed_at = now()`,
      [link.demoId, link.alias, id],
    )
  }
  await db.query(
    `UPDATE studio_links SET name = $2, alias = $3, options = $4::jsonb, placed_on = $5, updated_at = now() WHERE id = $1`,
    [id, patch.name?.trim() || link.name, patch.alias ?? link.alias, JSON.stringify(options), patch.placedOn?.trim() ?? link.placedOn],
  )
  await db.query("UPDATE studio_demos SET updated_at = now() WHERE id = $1", [link.demoId])
  return getLink(db, id)
}

export async function deleteLink(db: Db, id: string) {
  await getLink(db, id)
  await db.query("DELETE FROM studio_links WHERE id = $1", [id])
}

// ── Resolving a short link ────────────────────────────────────────────────────

export type Resolved =
  | { kind: "link"; demo: StudioDemo; link: StudioLinkRecord }
  | { kind: "moved"; demoId: string; alias: string }
  | { kind: "missing" }

/** What `/d/<demo>/<alias>` points at: the link, a link that changed alias, or nothing. */
export async function resolveLink(db: Db, demoId: string, alias: string): Promise<Resolved> {
  const [row] = await db.query<LinkRow>(`${LINK_SELECT} WHERE l.demo_id = $1 AND l.alias = $2`, [demoId, alias])
  if (row) return { kind: "link", demo: await getDemo(db, demoId), link: toLink(row) }
  const [old] = await db.query<{ alias: string }>(
    `SELECT l.alias FROM studio_alias_history h JOIN studio_links l ON l.id = h.link_id
     WHERE h.demo_id = $1 AND h.alias = $2 AND h.changed_at > now() - make_interval(days => $3)`,
    [demoId, alias, ALIAS_REDIRECT_DAYS],
  )
  return old ? { kind: "moved", demoId, alias: old.alias } : { kind: "missing" }
}

/** Remember one more site a link was opened from. */
export async function recordSighting(db: Db, linkId: string, origin: string) {
  await db.query(
    `INSERT INTO studio_sightings (link_id, origin) VALUES ($1, $2)
     ON CONFLICT (link_id, origin) DO UPDATE SET last_seen = now()`,
    [linkId, origin],
  )
}
