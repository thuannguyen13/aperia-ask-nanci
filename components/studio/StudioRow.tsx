"use client"

// Local component. Follows aperia-ds5 Components, Item: a name with a line of detail,
// acted on one at a time. DS 0.1.6 has no Item; replace this with it on DS 0.5.

import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { Button } from "aperia-ds5"

export function StudioRow({
  media, title, description, meta = [], href, onSelect,
}: {
  media?: React.ReactNode
  title: string
  description?: string
  /** Short facts shown at the end of the row on wide screens. */
  meta?: string[]
  href?: string
  onSelect?: () => void
}) {
  const body = (
    <>
      {media}
      <span className="min-w-0 flex-1 text-left">
        <span className="block truncate text-sm font-medium text-foreground">{title}</span>
        {description && <span className="block truncate text-xs font-normal text-muted-foreground">{description}</span>}
      </span>
      {meta.map((m, i) => (
        <span key={i} className="hidden w-40 truncate text-right text-xs font-normal text-muted-foreground md:block">{m}</span>
      ))}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </>
  )
  const className = "h-auto w-full justify-start gap-4 rounded-none p-4"
  return href ? (
    <Button variant="ghost" asChild className={className}><Link href={href}>{body}</Link></Button>
  ) : (
    <Button variant="ghost" onClick={onSelect} className={className}>{body}</Button>
  )
}
