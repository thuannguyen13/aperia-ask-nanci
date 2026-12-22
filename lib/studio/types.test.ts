import { describe, expect, it } from "vitest"
import { cleanAliasInput } from "./types"

const typeOut = (text: string) => [...text].reduce((field, key) => cleanAliasInput(field + key), "")

describe("cleanAliasInput", () => {
  // Cleaning each keystroke once dropped the hyphen, so "acme-bank" came out "acmebank".
  it("keeps the hyphen between words typed one key at a time", () => {
    expect(typeOut("acme-bank")).toBe("acme-bank")
    expect(typeOut("Acme Bank")).toBe("acme-bank")
  })

  it("never starts with a hyphen or doubles one", () => {
    expect(typeOut(" -acme  --bank")).toBe("acme-bank")
  })
})
