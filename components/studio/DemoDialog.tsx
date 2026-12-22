"use client"

import { useState } from "react"
import { Alert, AlertDescription, Field, FieldDescription, FieldError, FieldGroup, FieldLabel, Input } from "aperia-ds5"
import { REDIRECT_DAYS, cleanAliasInput, isValidAlias, type StudioDemo } from "@/lib/studio/types"
import { EditDialog } from "./EditDialog"

// A demo's name and URL. A new URL moves every link already shared, so the dialog says
// what happens to them, and where they are, before Save Changes is pressed.

export function DemoDialog({
  demo, places, onSave, onClose,
}: {
  demo: StudioDemo
  /** Sites the demo's links are known to be on. */
  places: string[]
  onSave: (patch: { name: string; id: string }) => Promise<void>
  onClose: () => void
}) {
  const [name, setName] = useState(demo.name)
  const [url, setUrl] = useState(demo.id)
  const [checked, setChecked] = useState(false)
  const nameError = checked && !name.trim()
  const urlError = checked && !isValidAlias(url)

  const save = async () => {
    setChecked(true)
    if (!name.trim() || !isValidAlias(url)) return false
    await onSave({ name: name.trim(), id: url })
  }

  return (
    <EditDialog title="Edit Demo" dirty={name.trim() !== demo.name || url !== demo.id} onSave={save} onClose={onClose}>
      <FieldGroup className="gap-5">
        <Field data-invalid={nameError}>
          <FieldLabel htmlFor="demo-name">Name</FieldLabel>
          <Input id="demo-name" value={name} aria-invalid={nameError} onChange={(e) => setName(e.target.value)} />
          {nameError && <FieldError>Enter a name.</FieldError>}
        </Field>
        <Field data-invalid={urlError}>
          <FieldLabel htmlFor="demo-url">URL</FieldLabel>
          <Input id="demo-url" value={url} aria-invalid={urlError} onChange={(e) => setUrl(cleanAliasInput(e.target.value))} className="font-mono" />
          {urlError
            ? <FieldError>Enter the URL as lowercase letters, numbers and single hyphens.</FieldError>
            : <FieldDescription>Every link starts with /d/{url}/</FieldDescription>}
        </Field>
        {url !== demo.id && (
          <Alert>
            <AlertDescription>
              Links under /d/{demo.id} redirect for {REDIRECT_DAYS} days, then stop working.{places.length ? ` Update them on ${places.join(", ")} before then.` : ""}
            </AlertDescription>
          </Alert>
        )}
      </FieldGroup>
    </EditDialog>
  )
}
