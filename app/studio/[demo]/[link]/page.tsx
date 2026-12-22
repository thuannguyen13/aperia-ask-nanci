import { redirect } from "next/navigation"

// A link once had a page of its own here. Bookmarks to it open the link's dialog.
export default async function StudioLinkRoute({ params }: { params: Promise<{ demo: string; link: string }> }) {
  const { demo, link } = await params
  redirect(`/studio/${demo}?tab=links&link=${link}`)
}
