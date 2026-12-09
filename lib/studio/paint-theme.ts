// Paints a studio theme over the app: its colours as custom properties on <html>, and
// its logo in place of the built-in frame logo. Used by the app (?studio=<demo>) and by
// the studio preview, which reaches into its same-origin iframe.

export interface PaintableTheme {
  tokens: Record<string, string> | null
  logo: string | null
}

/** A theme's tokens as CSS custom properties, the gradient stops folded into --app-gradient. */
export function tokensToVars(t: Record<string, string>): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const [k, v] of Object.entries(t)) if (!k.startsWith("gradient-")) vars[`--${k}`] = v
  if (t["gradient-start"] && t["gradient-end"]) {
    vars["--app-gradient"] = `linear-gradient(180deg, ${t["gradient-start"]} 0%, ${t["gradient-end"]} 200px)`
  }
  return vars
}

export function paintStudioTheme(doc: Document, theme: PaintableTheme): () => void {
  const root = doc.documentElement
  const apply = () => {
    if (theme.tokens) for (const [k, v] of Object.entries(tokensToVars(theme.tokens))) root.style.setProperty(k, v)
    if (theme.logo) {
      doc.querySelectorAll<HTMLImageElement>('img[data-logo="frame"]').forEach((img) => {
        if (img.getAttribute("src") === theme.logo) return
        img.removeAttribute("srcset")
        img.src = theme.logo!
      })
    }
  }
  apply()
  // The app re-renders its logo, so keep applying while the page is open.
  const observer = new MutationObserver(apply)
  observer.observe(doc.body, { childList: true, subtree: true })
  return () => observer.disconnect()
}
