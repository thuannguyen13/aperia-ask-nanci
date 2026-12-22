import { useState } from "react"

/**
 * Gives focus back to what opened a dialog that has no DialogTrigger. Pass the result to
 * the content's `onCloseAutoFocus`. A menu item is gone by then, so its menu's button
 * takes the focus.
 */
export function useReturnFocus() {
  const [opener] = useState(() => {
    if (typeof document === "undefined") return null
    const active = document.activeElement as HTMLElement | null
    const menuButton = active?.closest('[role="menu"]')?.getAttribute("aria-labelledby")
    return menuButton ? document.getElementById(menuButton) : active
  })
  return (e: Event) => {
    e.preventDefault()
    opener?.focus()
  }
}
