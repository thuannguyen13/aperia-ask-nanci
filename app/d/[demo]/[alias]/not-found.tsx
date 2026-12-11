import { Link2Off } from "lucide-react"
import { Button, Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "aperia-ds5"

export default function ShortLinkMissing() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><Link2Off /></EmptyMedia>
          <EmptyTitle>This demo has moved or ended</EmptyTitle>
          <EmptyDescription>Ask the person who shared it for a new link.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button variant="outline" asChild><a href="https://www.aperia.com">Go to aperia.com</a></Button>
        </EmptyContent>
      </Empty>
    </div>
  )
}
