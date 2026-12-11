"use client"

// Local component. Follows aperia-ds5 Patterns, Files and Images (FilePicker, max={1},
// accept="image/*"). DS 0.1.6 has no FilePicker; replace this with it on DS 0.5.

import { useRef, useState } from "react"
import { ImageUp } from "lucide-react"
import { Button } from "aperia-ds5"

/** The largest logo the studio stores. Logos live in the database as data URLs. */
export const MAX_LOGO_BYTES = 300_000

export function LogoPicker({ onPick, disabled }: { onPick: (dataUrl: string) => void; disabled?: boolean }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState<string | null>(null)

  const read = (file: File | undefined) => {
    if (!file) return
    if (file.size > MAX_LOGO_BYTES) {
      setError("The logo is over 300 KB. Use a smaller file or an SVG.")
      return
    }
    setError(null)
    const reader = new FileReader()
    reader.onload = () => onPick(String(reader.result))
    reader.readAsDataURL(file)
  }

  return (
    <div className="flex flex-col gap-1">
      <Button type="button" variant="outline" disabled={disabled} onClick={() => input.current?.click()}>
        <ImageUp className="size-3.5" />
        Upload logo
      </Button>
      {/* eslint-disable-next-line no-restricted-syntax -- DS 0.1.6 wraps no file input; this component stands in for FilePicker */}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { read(e.target.files?.[0]); e.target.value = "" }} />
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  )
}
