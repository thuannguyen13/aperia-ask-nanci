import { StudioDemoPage } from "@/components/studio/StudioDemoPage"

type Props = { params: Promise<{ demo: string }>; searchParams: Promise<{ tab?: string; link?: string }> }

export default async function StudioDemoRoute({ params, searchParams }: Props) {
  const { tab, link } = await searchParams
  return <StudioDemoPage id={(await params).demo} tab={tab === "links" ? "links" : "theme"} linkAlias={link} />
}
