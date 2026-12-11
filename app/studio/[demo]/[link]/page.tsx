import { LinkPage } from "@/components/studio/LinkPage"

export default async function StudioLinkRoute({ params }: { params: Promise<{ demo: string; link: string }> }) {
  const { demo, link } = await params
  return <LinkPage demoId={demo} alias={link} />
}
