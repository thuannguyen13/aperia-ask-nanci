/**
 * A panel's row of StatCards. Two across, then the full row once the panel has room.
 * Keyed to the panel's width (`@container/panel` in PanelShell), not the screen's: a panel
 * is half of a desktop window, so a screen breakpoint squeezed amounts out of their tiles.
 */
export function StatGrid({ columns = 3, children }: { columns?: 3 | 4; children: React.ReactNode }) {
  return (
    <div className={columns === 4 ? "grid grid-cols-2 gap-3 @xl/panel:grid-cols-4" : "grid grid-cols-2 gap-3 @lg/panel:grid-cols-3 @max-lg/panel:[&>:last-child:nth-child(odd)]:col-span-2"}>
      {children}
    </div>
  )
}
