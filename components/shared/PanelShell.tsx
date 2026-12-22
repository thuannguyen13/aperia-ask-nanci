"use client"

import { cn } from "aperia-ds5/utils"

export function PanelShell({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("@container/panel flex h-full flex-col overflow-hidden", className)}>
      {children}
    </div>
  )
}
