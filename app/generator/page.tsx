import { DemoStudio } from "@/components/generator/DemoStudio"

// Demo Studio: the theme gallery, the white-label theme editor and the demo link
// builder. Standalone like /charts — no providers, no app frame, so nothing here
// touches the embeds.
export default function GeneratorPage() {
  return <DemoStudio />
}
