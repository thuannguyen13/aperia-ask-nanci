// @vitest-environment node
import { beforeEach, describe, expect, it } from "vitest"
import { createPgliteDb, type Db } from "./db"
import {
  createDemo, createLink, deleteDemo, getDemo, listDemos, listLinks, recordSighting, resolveLink, updateDemo, updateLink,
} from "./repo"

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
    await createDemo(db, { name: "Acme", target: "tib" })
    expect(await listLinks(db, "acme")).toMatchObject([{ alias: "home", options: { flow: null } }])
  })

  it("rejects a second demo with the same id", async () => {
    await createDemo(db, { name: "Acme Bank", target: "tib" })
    await expect(createDemo(db, { name: "acme bank", target: "tib" })).rejects.toMatchObject({ status: 409 })
  })

  it("rejects an oversized logo", async () => {
    await createDemo(db, { name: "Acme", target: "tib" })
    await expect(updateDemo(db, "acme", { logo: "x".repeat(400_001) })).rejects.toMatchObject({ status: 400 })
  })

  it("clears its colour overrides when tokens is set to null", async () => {
    await createDemo(db, { name: "Acme", target: "tib" })
    await updateDemo(db, "acme", { tokens: { primary: "#ff0000" } })
    expect((await updateDemo(db, "acme", { tokens: null })).tokens).toBeNull()
  })

  it("deletes its links with it", async () => {
    await createDemo(db, { name: "Acme", target: "tib" })
    await deleteDemo(db, "acme")
    expect(await listLinks(db, "acme")).toEqual([])
  })
})

describe("links", () => {
  beforeEach(async () => { await createDemo(db, { name: "Acme", target: "tib" }) })

  it("takes its alias from the name", async () => {
    expect((await createLink(db, "acme", { name: "Cash Flow!" })).alias).toBe("cash-flow")
  })

  it("rejects a duplicate alias within a demo, and allows it in another demo", async () => {
    await createLink(db, "acme", { name: "Cash flow" })
    await expect(createLink(db, "acme", { name: "cash flow" })).rejects.toMatchObject({ status: 409 })
    await createDemo(db, { name: "Other", target: "tib" })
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
