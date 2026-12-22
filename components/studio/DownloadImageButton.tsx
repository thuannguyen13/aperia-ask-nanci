"use client"

import { useState } from "react"
import { ImageDown, LoaderCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "aperia-ds5"
import type { StudioDemo } from "@/lib/studio/types"

export function DownloadImageButton({ demo }: { demo: StudioDemo }) {
  const [pending, setPending] = useState(false)

  const download = async () => {
    setPending(true)
    try {
      const { createDemoImage } = await import("@/lib/studio/demo-image")
      const url = URL.createObjectURL(await createDemoImage(demo))
      const link = Object.assign(document.createElement("a"), { href: url, download: `ask-nanci-${demo.id}@2x.png` })
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch {
      toast.error("Failed to download the image. Try again.")
    } finally {
      setPending(false)
    }
  }

  return (
    <Button variant="outline" disabled={pending} onClick={download} aria-label="Download Image">
      {pending ? <LoaderCircle className="animate-spin" /> : <ImageDown />}<span className="max-sm:hidden">Download Image</span>
    </Button>
  )
}
