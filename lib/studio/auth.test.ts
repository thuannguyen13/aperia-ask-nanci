import { describe, expect, it } from "vitest"
import { decideStudioAccess, hashStudioPassword, safeStudioNext } from "./auth"

const base = { path: "/studio", password: "pw", cookie: undefined, production: true }

describe("decideStudioAccess", () => {
  it("locks a deploy that has no password set, and leaves local dev open", async () => {
    expect(await decideStudioAccess({ ...base, password: undefined })).toBe("locked")
    expect(await decideStudioAccess({ ...base, password: undefined, production: false })).toBe("allow")
  })

  it("sends pages to the sign-in page and answers the API with 401", async () => {
    expect(await decideStudioAccess(base)).toBe("login")
    expect(await decideStudioAccess({ ...base, path: "/api/studio/demos" })).toBe("unauthorized")
  })

  it("lets in a cookie that matches the password, and only that", async () => {
    expect(await decideStudioAccess({ ...base, cookie: await hashStudioPassword("pw") })).toBe("allow")
    expect(await decideStudioAccess({ ...base, cookie: await hashStudioPassword("old") })).toBe("login")
  })

  it("keeps the sign-in page itself open", async () => {
    expect(await decideStudioAccess({ ...base, path: "/studio/login" })).toBe("allow")
    expect(await decideStudioAccess({ ...base, path: "/api/studio/login" })).toBe("allow")
  })
})

describe("safeStudioNext", () => {
  it("returns studio paths and refuses anything else", () => {
    expect(safeStudioNext("/studio/tib")).toBe("/studio/tib")
    expect(safeStudioNext("https://evil.example")).toBe("/studio")
    expect(safeStudioNext("//evil.example")).toBe("/studio")
    expect(safeStudioNext("/studiox")).toBe("/studio")
  })
})
