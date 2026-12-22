import type { Metadata } from "next"
import { Toaster } from "aperia-ds5"

export const metadata: Metadata = { title: "Ask Nanci | Demo Studio" }

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster position="bottom-center" />
    </>
  )
}
