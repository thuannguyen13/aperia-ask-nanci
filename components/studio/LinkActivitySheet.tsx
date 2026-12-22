"use client"

import { Globe } from "lucide-react"
import {
  Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "aperia-ds5"
import { nameSite, type StudioLinkRecord } from "@/lib/studio/types"
import { useReturnFocus } from "./use-return-focus"

const formatDate = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" })

/** The sites a link was opened from. The studio keeps two dates for each site, not a count of visits. */
export function LinkActivitySheet({ link, onClose }: { link: StudioLinkRecord; onClose: () => void }) {
  const returnFocus = useReturnFocus()
  const sightings = [...link.sightings].sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent onCloseAutoFocus={returnFocus} className="data-[side=right]:w-full data-[side=right]:sm:max-w-lg">
        <SheetHeader className="pr-12">
          <SheetTitle>Link Activity</SheetTitle>
          <SheetDescription className="break-words">{link.name}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {sightings.length === 0 ? (
            <Empty className="border">
              <EmptyHeader>
                <EmptyMedia variant="icon"><Globe /></EmptyMedia>
                <EmptyTitle>No Activity</EmptyTitle>
                <EmptyDescription>This link has not been opened.</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Opened From</TableHead>
                  <TableHead>First Opened</TableHead>
                  <TableHead>Last Opened</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sightings.map((s) => (
                  <TableRow key={s.origin}>
                    <TableCell className="whitespace-normal break-words">
                      {s.origin === "direct" ? (
                        <>
                          Direct
                          <span className="block text-xs text-muted-foreground">No site recorded, such as a typed address or an email.</span>
                        </>
                      ) : nameSite(s.origin)}
                    </TableCell>
                    <TableCell className="align-top tabular-nums">{formatDate(s.firstSeen)}</TableCell>
                    <TableCell className="align-top tabular-nums">{formatDate(s.lastSeen)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
