"use client"

// Local component. Follows aperia-ds5 Patterns, Confirmations and Delete. On DS 0.5 an
// AlertDialogAction waits for a promise and shows its error by itself.

import { useState } from "react"
import { LoaderCircle } from "lucide-react"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, FieldError,
} from "aperia-ds5"
import { useReturnFocus } from "./use-return-focus"

export function ConfirmDelete({
  item, description, onDelete, onClose,
}: {
  item: string
  description: string
  onDelete: () => Promise<void>
  onClose: () => void
}) {
  const returnFocus = useReturnFocus()
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  const remove = async (e: React.MouseEvent) => {
    // Keeps the confirmation open until the delete goes through, so a failure has a place to show.
    e.preventDefault()
    setPending(true)
    setFailed(false)
    try {
      await onDelete()
      onClose()
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !pending && onClose()}>
      <AlertDialogContent onCloseAutoFocus={returnFocus}>
        <AlertDialogHeader>
          <AlertDialogTitle>Confirm Delete {item}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {failed && <FieldError>{item} failed to delete. Try again.</FieldError>}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" disabled={pending} onClick={remove}>
            {pending && <LoaderCircle className="animate-spin" />}Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
