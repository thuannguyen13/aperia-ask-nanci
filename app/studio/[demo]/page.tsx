import { StudioDemoPage } from "@/components/studio/StudioDemoPage"

export default async function StudioDemoRoute({ params }: { params: Promise<{ demo: string }> }) {
  return <StudioDemoPage id={(await params).demo} />
}
