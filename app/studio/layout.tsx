import { Toaster } from "aperia-ds5"

export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster position="bottom-center" />
    </>
  )
}
