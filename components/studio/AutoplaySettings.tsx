"use client"

import { useState } from "react"
import { toast } from "sonner"
import { Field, FieldLabel, Switch } from "aperia-ds5"
import { updateDemo } from "@/lib/studio/client"
import type { Audience, StudioDemo } from "@/lib/studio/types"

const SWITCHES: { audience: Audience; label: string; saved: string }[] = [
  { audience: "sales", label: "Sales Links", saved: "Sales links updated." },
  { audience: "leave-behind", label: "Leave-Behind Links", saved: "Leave-behind links updated." },
]

/** Whether each audience's links autoplay. A switch saves as it flips, and reaches every page that has the links. */
export function AutoplaySettings({ demo, onSaved }: { demo: StudioDemo; onSaved: (demo: StudioDemo) => void }) {
  const [saving, setSaving] = useState(false)

  const save = async (audience: Audience, on: boolean, message: string) => {
    setSaving(true)
    try {
      onSaved(await updateDemo(demo.id, { autoplay: { [audience]: on } }))
      toast.success(message)
    } catch {
      toast.error("Failed to update the links. Try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="mb-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-xl border p-4">
      <div>
        <h2 className="text-sm font-medium text-foreground">Autoplay</h2>
        <p className="text-sm text-muted-foreground">A change applies to every page that uses these links.</p>
      </div>
      <div className="flex flex-wrap gap-x-8 gap-y-3">
        {SWITCHES.map(({ audience, label, saved }) => (
          <Field key={audience} orientation="horizontal" className="w-auto">
            <Switch id={`autoplay-${audience}`} checked={demo.autoplay[audience]} disabled={saving} onCheckedChange={(on) => save(audience, on, saved)} />
            <FieldLabel htmlFor={`autoplay-${audience}`} className="font-normal">{label}</FieldLabel>
          </Field>
        ))}
      </div>
    </section>
  )
}
