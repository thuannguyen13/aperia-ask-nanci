"use client"

import { toast } from "sonner"
import { deleteDemo } from "@/lib/studio/client"
import { countLinks, type StudioDemo } from "@/lib/studio/types"
import { ConfirmDelete } from "./ConfirmDelete"

export function DeleteDemoDialog({
  demo, linkCount, onDeleted, onClose,
}: {
  demo: Pick<StudioDemo, "id" | "name">
  linkCount: number
  onDeleted: () => void
  onClose: () => void
}) {
  const links = linkCount ? ` and its ${countLinks(linkCount)}. ${linkCount === 1 ? "The link stops" : "The links stop"} working at once` : ""
  return (
    <ConfirmDelete
      item="Demo"
      description={`This permanently deletes ${demo.name}${links}.`}
      onDelete={async () => {
        await deleteDemo(demo.id)
        toast.success("Demo deleted.")
        onDeleted()
      }}
      onClose={onClose}
    />
  )
}
