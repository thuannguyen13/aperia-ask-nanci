// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest"
import { createPgliteDb, type Db } from "./db"
import {
  createDemo, createLink, deleteDemo, getDemo, listDemos, listLinks, recordSighting, resolveLink, updateDemo, updateLink,
} from "./repo"
import { STUDIO_SCHEMA } from "./schema"

let db: Db
beforeEach(() => { db = createPgliteDb() })

describe("demos", () => {
  it("seeds the built-in brands, each with a Home link, the first time demos are listed", async () => {
    const demos = await listDemos(db)
    expect(demos.map((d) => d.id)).toContain("tib")
    expect(await listLinks(db, "tib")).toMatchObject([{ alias: "home" }])
    expect((await listDemos(db)).length).toBe(demos.length)
  })

  it("starts a new demo with a Home link", async () => {
    await createDemo(db, { name: "Acme", from: "tib" })
    expect(await listLinks(db, "acme")).toMatchObject([{ alias: "home", options: { flow: null } }])
  })

  it("copies the theme of the demo it starts from, then leaves that demo alone", async () => {
    await createDemo(db, { name: "Acme", from: "carrier" })
    await updateDemo(db, "acme", { tokens: { primary: "#ff0000" }, logo: "data:x" })
    const copy = await createDemo(db, { name: "Zenith", from: "acme" })
    expect(copy).toMatchObject({ target: "carrier", tokens: { primary: "#ff0000" }, logo: "data:x" })
    await updateDemo(db, "acme", { tokens: { primary: "#00ff00" } })
    await deleteDemo(db, "acme")
    expect(await getDemo(db, "zenith")).toMatchObject({ tokens: { primary: "#ff0000" }, logo: "data:x" })
  })

  it("rejects a demo to start from that does not exist", async () => {
    await expect(createDemo(db, { name: "Acme", from: "nope" })).rejects.toMatchObject({ status: 404 })
  })

  it("rejects a second demo with the same id", async () => {
    await createDemo(db, { name: "Acme Bank", from: "tib" })
    await expect(createDemo(db, { name: "acme bank", from: "tib" })).rejects.toMatchObject({ status: 409 })
  })

  it("rejects an oversized logo", async () => {
    await createDemo(db, { name: "Acme", from: "tib" })
    await expect(updateDemo(db, "acme", { logo: "x".repeat(400_001) })).rejects.toMatchObject({ status: 400 })
  })

  it("clears its colour overrides when tokens is set to null", async () => {
    await createDemo(db, { name: "Acme", from: "tib" })
    await updateDemo(db, "acme", { tokens: { primary: "#ff0000" } })
    expect((await updateDemo(db, "acme", { tokens: null })).tokens).toBeNull()
  })

  it("keeps an autoplay setting for each audience, and changes one at a time", async () => {
    expect(await createDemo(db, { name: "Acme", from: "tib" })).toMatchObject({ autoplay: { sales: false, "leave-behind": true } })
    await updateDemo(db, "acme", { autoplay: { sales: true } })
    await updateDemo(db, "acme", { name: "Acme Bank" })
    expect((await updateDemo(db, "acme", { autoplay: { "leave-behind": false } })).autoplay).toEqual({ sales: true, "leave-behind": false })
  })

  it("adds the autoplay settings to a database made before them", async () => {
    await createDemo(db, { name: "Acme", from: "tib" })
    await db.query("ALTER TABLE studio_demos DROP COLUMN autoplay_sales, DROP COLUMN autoplay_leave_behind")
    for (const statement of STUDIO_SCHEMA) await db.query(statement)
    expect(await getDemo(db, "acme")).toMatchObject({ autoplay: { sales: false, "leave-behind": true } })
  })

  it("deletes its links with it", async () => {
    await createDemo(db, { name: "Acme", from: "tib" })
    await deleteDemo(db, "acme")
    expect(await listLinks(db, "acme")).toEqual([])
  })
})

describe("a demo's URL", () => {
  beforeEach(async () => { await createDemo(db, { name: "Acme", from: "tib" }) })

  it("stays the same when the demo is renamed", async () => {
    expect(await updateDemo(db, "acme", { name: "Acme Bank" })).toMatchObject({ id: "acme", name: "Acme Bank" })
  })

  it("changes with its links, and the old URL redirects", async () => {
    expect(await updateDemo(db, "acme", { id: "zenith", name: "Zenith" })).toMatchObject({ id: "zenith", name: "Zenith", linkCount: 1 })
    expect((await resolveLink(db, "zenith", "home")).kind).toBe("link")
    expect(await resolveLink(db, "acme", "home")).toEqual({ kind: "moved", demoId: "zenith", alias: "home" })
    expect((await resolveLink(db, "acme", "nope")).kind).toBe("missing")
  })

  it("redirects straight to the current URL after two changes", async () => {
    await updateDemo(db, "acme", { id: "b" })
    await updateDemo(db, "b", { id: "c" })
    expect(await resolveLink(db, "acme", "home")).toEqual({ kind: "moved", demoId: "c", alias: "home" })
    expect(await resolveLink(db, "b", "home")).toEqual({ kind: "moved", demoId: "c", alias: "home" })
  })

  it("keeps an old alias redirecting, under the old URL and the new one", async () => {
    const link = await createLink(db, "acme", { name: "Cash flow" })
    await updateLink(db, link.id, { alias: "cash" })
    await updateDemo(db, "acme", { id: "zenith" })
    for (const id of ["acme", "zenith"]) expect(await resolveLink(db, id, "cash-flow")).toEqual({ kind: "moved", demoId: "zenith", alias: "cash" })
  })

  it("can go back to its old URL", async () => {
    await updateDemo(db, "acme", { id: "zenith" })
    await updateDemo(db, "zenith", { id: "acme" })
    expect((await resolveLink(db, "acme", "home")).kind).toBe("link")
    expect(await resolveLink(db, "zenith", "home")).toMatchObject({ kind: "moved", demoId: "acme" })
  })

  it("is not given to another demo while old links still redirect", async () => {
    await updateDemo(db, "acme", { id: "zenith" })
    await expect(createDemo(db, { name: "Acme", from: "tib" })).rejects.toMatchObject({ status: 409 })
    await db.query("UPDATE studio_demo_history SET changed_at = now() - interval '31 days'")
    expect((await resolveLink(db, "acme", "home")).kind).toBe("missing")
    await expect(createDemo(db, { name: "Acme", from: "tib" })).resolves.toMatchObject({ id: "acme" })
  })

  it("rejects a taken, malformed or reserved URL and leaves the demo as it was", async () => {
    await createDemo(db, { name: "Other", from: "tib" })
    await expect(updateDemo(db, "acme", { id: "other" })).rejects.toMatchObject({ status: 409 })
    await expect(updateDemo(db, "acme", { id: "Not a url" })).rejects.toMatchObject({ status: 400 })
    await expect(updateDemo(db, "acme", { id: "login" })).rejects.toMatchObject({ status: 409 })
    expect((await getDemo(db, "acme")).id).toBe("acme")
  })
})

describe("links", () => {
  beforeEach(async () => { await createDemo(db, { name: "Acme", from: "tib" }) })

  it("takes its alias from the name", async () => {
    expect((await createLink(db, "acme", { name: "Cash Flow!" })).alias).toBe("cash-flow")
  })

  it("rejects a duplicate alias within a demo, and allows it in another demo", async () => {
    await createLink(db, "acme", { name: "Cash flow" })
    await expect(createLink(db, "acme", { name: "cash flow" })).rejects.toMatchObject({ status: 409 })
    await createDemo(db, { name: "Other", from: "tib" })
    await expect(createLink(db, "other", { name: "Cash flow" })).resolves.toMatchObject({ alias: "cash-flow" })
  })

  it("keeps the alias when the link is renamed", async () => {
    const link = await createLink(db, "acme", { name: "Cash flow" })
    expect((await updateLink(db, link.id, { name: "Cash flow, Q3" })).alias).toBe("cash-flow")
  })

  it("rejects a flow from another scope", async () => {
    await expect(createLink(db, "acme", { name: "x", options: { flow: "30" } })).rejects.toMatchObject({ status: 400 })
  })

  it("redirects a changed alias to the new one", async () => {
    const link = await createLink(db, "acme", { name: "Cash flow" })
    await updateLink(db, link.id, { alias: "cash" })
    expect(await resolveLink(db, "acme", "cash-flow")).toEqual({ kind: "moved", demoId: "acme", alias: "cash" })
    expect((await resolveLink(db, "acme", "cash")).kind).toBe("link")
    expect((await resolveLink(db, "acme", "nope")).kind).toBe("missing")
  })

  it("lets a link take back an alias it used before", async () => {
    const link = await createLink(db, "acme", { name: "Cash flow" })
    await updateLink(db, link.id, { alias: "cash" })
    await updateLink(db, link.id, { alias: "cash-flow" })
    expect((await resolveLink(db, "acme", "cash-flow")).kind).toBe("link")
    expect(await resolveLink(db, "acme", "cash")).toMatchObject({ kind: "moved", alias: "cash-flow" })
  })

  it("records each site once and lists it on the link and the demo", async () => {
    const link = await createLink(db, "acme", { name: "Cash flow" })
    await recordSighting(db, link.id, "https://tib.com")
    await recordSighting(db, link.id, "https://tib.com")
    const saved = (await listLinks(db, "acme")).find((l) => l.id === link.id)!
    expect(saved.sightings.map((s) => s.origin)).toEqual(["https://tib.com"])
    expect((await getDemo(db, "acme")).sites).toEqual(["https://tib.com"])
  })
})
