// @vitest-environment node
import { ESLint } from "eslint"
import { describe, expect, it } from "vitest"

// Runs the repo's real ESLint config, so a rule that is defined but not wired in fails here.
const eslint = new ESLint({ cwd: process.cwd() })

async function lint(code: string, file = "components/studio/Example.tsx") {
  const [result] = await eslint.lintText(code, { filePath: file })
  return result.messages.filter((m) => m.ruleId === "no-restricted-syntax").map((m) => m.message)
}

const wrap = (jsx: string) => `export function Example() { return (${jsx}) }\n`

describe("Aperia app rules in Demo Studio", () => {
  it("flags an arbitrary text size, in a string or a template", async () => {
    expect(await lint(wrap(`<p className="text-[11px]">x</p>`))).toEqual([expect.stringContaining("type scale")])
    expect(await lint(wrap("<p className={`a text-[10px] ${'b'}`}>x</p>"))).toEqual([expect.stringContaining("type scale")])
  })

  it("allows type-scale steps and arbitrary colours", async () => {
    expect(await lint(wrap(`<p className="text-xs text-[#002f67]">x</p>`))).toEqual([])
  })

  it("flags uppercase and wide tracking", async () => {
    expect(await lint(wrap(`<p className="uppercase">x</p>`))).toEqual([expect.stringContaining("case it is written in")])
    expect(await lint(wrap(`<p className="tracking-wide">x</p>`))).toEqual([expect.stringContaining("case it is written in")])
    expect(await lint(wrap(`<p className="tracking-tight">x</p>`))).toEqual([])
  })

  it("flags a raw button", async () => {
    expect(await lint(wrap(`<button type="button">x</button>`))).toEqual([expect.stringContaining("DS Button")])
  })

  it("flags a file input and leaves other inputs alone", async () => {
    expect(await lint(wrap(`<input type="file" />`))).toEqual([expect.stringContaining("LogoPicker")])
    expect(await lint(wrap(`<input type="hidden" />`))).toEqual([])
  })

  it("flags an img inside a row, and allows a plain img elsewhere", async () => {
    expect(await lint(wrap(`<StudioRow><img src="a" alt="b" /></StudioRow>`))).toEqual([expect.stringContaining("Avatar")])
    expect(await lint(wrap(`<div><img src="a" alt="b" /></div>`))).toEqual([])
  })

  it("leaves the demo screens alone", async () => {
    expect(await lint(wrap(`<button className="uppercase text-[9px]">x</button>`), "components/ask-nanci/Example.tsx")).toEqual([])
  })
})
