"use client"

// Local component. Follows aperia-ds5 Components, Dialog, whose `dirty` and `pending`
// ask before unsaved work is lost and hold the dialog open while it saves. DS 0.1.6 has
// neither; replace this with Dialog on DS 0.5.

import { useEffect, useId, useRef, useState } from "react"
import { LoaderCircle } from "lucide-react"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, FieldError,
} from "aperia-ds5"
import { useReturnFocus } from "./use-return-focus"

export function EditDialog({
  title, action = "Save Changes", dirty, onSave, onClose, submitOnEnter = true, className = "", bodyClassName = "overflow-y-auto", children,
}: {
  title: string
  action?: string
  dirty: boolean
  /** Saves, then the dialog closes. Return false to stay open on a field's own message; throw to show the reason above the buttons. */
  onSave: () => Promise<void | false>
  onClose: () => void
  /** False when the content holds buttons of its own that must not submit, such as component samples. */
  submitOnEnter?: boolean
  className?: string
  bodyClassName?: string
  children: React.ReactNode
}) {
  const formId = useId()
  const returnFocus = useReturnFocus()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [asking, setAsking] = useState(false)
  const content = useRef<HTMLDivElement>(null)
  const focusBeforeAsking = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty])

  const requestClose = () => {
    if (pending) return
    if (!dirty) return onClose()
    focusBeforeAsking.current = document.activeElement as HTMLElement | null
    setAsking(true)
  }

  const save = async () => {
    if (pending) return
    setPending(true)
    setError(null)
    try {
      if ((await onSave()) !== false) return onClose()
      // Once the fields are enabled again and show their messages.
      setTimeout(() => content.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save changes. Try again.")
    } finally {
      setPending(false)
    }
  }

  const body = <fieldset disabled={pending} className="contents">{children}</fieldset>
  const bodyClass = `-mx-4 min-h-0 flex-1 px-4 py-1 ${bodyClassName}`

  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <DialogContent ref={content} aria-describedby={undefined} onCloseAutoFocus={returnFocus} showCloseButton={!pending} className={`flex max-h-[calc(100dvh-3rem)] flex-col ${className}`}>
        <DialogHeader>
          <DialogTitle className="truncate pr-8 leading-normal">{title}</DialogTitle>
        </DialogHeader>
        {submitOnEnter ? (
          <form id={formId} noValidate className={bodyClass} onChange={() => setError(null)} onSubmit={(e) => { e.preventDefault(); void save() }}>{body}</form>
        ) : (
          <div className={bodyClass}>{body}</div>
        )}
        {error && <FieldError>{error}</FieldError>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={pending} onClick={requestClose}>Cancel</Button>
          <Button type={submitOnEnter ? "submit" : "button"} form={submitOnEnter ? formId : undefined} disabled={pending} onClick={submitOnEnter ? undefined : save}>
            {pending && <LoaderCircle className="animate-spin" />}{action}
          </Button>
        </DialogFooter>

        <AlertDialog open={asking} onOpenChange={setAsking}>
          <AlertDialogContent onCloseAutoFocus={(e) => { e.preventDefault(); focusBeforeAsking.current?.focus() }}>
            <AlertDialogHeader>
              <AlertDialogTitle>Unsaved Changes</AlertDialogTitle>
              <AlertDialogDescription>You have unsaved changes. Do you want to discard your changes?</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Continue Editing</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={onClose}>Discard Changes</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  )
}
