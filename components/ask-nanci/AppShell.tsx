"use client"

import { useEffect, useRef, useState } from "react"
import { RotateCcw } from "lucide-react"
import Image from "next/image"
import { useTheme } from "next-themes"
import { Button } from "aperia-ds5"
import { AskNanciProvider, useAskNanci } from "@/contexts/AskNanciContext"
import { useDemoParams } from "@/contexts/DemoParamsContext"
import { ChatStreamProvider } from "@/contexts/ChatStreamContext"
import { parseMode, toStillMode, CONCEPT_FLOW_SLUGS, CONCEPT_EMBED_FLOW_LAYOUTS } from "@/lib/ask-nanci/embed-demo-config"
import { AppFrame, useAppTheme } from "./AppFrame"
import { useStudioTheme } from "@/hooks/use-studio-theme"
import { getThemeLogos } from "@/lib/ask-nanci/data/theme-logos"
import { THEME_ACCOUNTS, THEME_FOUNDATION } from "@/lib/ask-nanci/data/sources"
import { Sidebar } from "./Sidebar"
import { PersonalizePanel } from "./PersonalizePanel"
import { ServiceMarketplacePanel } from "./ServiceMarketplacePanel"
import { ConceptPanelArea } from "./concept/ConceptPanelArea"
import { MobilePanelSwitcher } from "./concept/sheet/MobilePanelSwitcher"
import { TokenLimitDialog } from "./TokenLimitDialog"
import { OnboardingDialog } from "./OnboardingDialog"
import { Onboarding } from "@/components/onboarding/Onboarding"
import { SettingsDialog } from "./SettingsDialog"
import { DarkModeToggle } from "./DarkModeToggle"
import { MobileSidebarToggle } from "./MobileSidebarToggle"

const DQ_PANELS = new Set(["detection-queue", "barometer-report", "coastal-risk"])

function ReplayButton() {
  const { replayFlow, chatState } = useAskNanci()
  // Show before the flow starts and again once it finishes (both are "idle");
  // stays hidden while the script is thinking/streaming.
  if (!replayFlow || chatState !== "idle") return null
  return (
    <Button variant="secondary" onClick={replayFlow} className="absolute right-3 gap-1.5">
      <RotateCcw className="size-3" />
      Ask
    </Button>
  )
}

// The host's app fills the screen on its own while the whole Ask Nanci frame, brand bar
// included, is slid down out of view. The duration matches INTRO_SLIDE_MS in the
// context, which waits on it. The upward shadow marks the rising edge. Parked 2.5rem
// past the bottom, it does not bleed onto the host's screen, and at rest it is above
// the viewport and clipped.
function HostIntro({ src, children }: { src: string | null; children: React.ReactNode }) {
  const { introShowing } = useAskNanci()
  if (!src) return <>{children}</>
  return (
    <div className="relative h-[100dvh] overflow-hidden bg-white">
      <Image src={src} alt="" fill priority sizes="100vw" className="object-contain object-top" />
      <div className={`relative shadow-[0_-12px_32px_-8px_rgb(0_0_0/0.18)] transition-transform duration-[550ms] ease-out ${introShowing ? "translate-y-[calc(100%+2.5rem)]" : ""}`}>
        {children}
      </div>
    </div>
  )
}

// Chat column. The marketplace is a full content-area view, so the chat hides (stays
// mounted — never remounted) while it's open.
function ChatArea({ children }: { children: React.ReactNode }) {
  const { marketplaceOpen, scope } = useAskNanci()
  return (
    <>
      {/* Keyed on scope: the enabled set it seeds must not outlive a mode change. */}
      <ServiceMarketplacePanel key={String(scope)} />
      <div className={`min-w-0 flex-1 overflow-hidden bg-background md:rounded-2xl md:border ${marketplaceOpen ? "hidden" : "flex"}`}>
        {children}
      </div>
    </>
  )
}

function ConceptContentArea({ children, noSidebar }: { children: React.ReactNode; noSidebar?: boolean }) {
  const { dynamicPanels, marketplaceOpen, scope } = useAskNanci()
  const isDQ = dynamicPanels.some((p) => DQ_PANELS.has(p))
  const [showDQ, setShowDQ] = useState(false)
  const [dqVisible, setDqVisible] = useState(false)
  // Tracks whether the non-DQ chat just appeared so we can fade it in
  const [chatFadingIn, setChatFadingIn] = useState(false)
  const chatFadeRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (isDQ) {
      setShowDQ(true)
      setChatFadingIn(false)
      if (chatFadeRef.current) clearTimeout(chatFadeRef.current)
      const id = requestAnimationFrame(() => setDqVisible(true))
      return () => cancelAnimationFrame(id)
    } else {
      setDqVisible(false)
      const t = setTimeout(() => {
        setShowDQ(false)
        setChatFadingIn(true)
        chatFadeRef.current = setTimeout(() => setChatFadingIn(false), 200)
      }, 300)
      return () => clearTimeout(t)
    }
  }, [isDQ])

  return (
    <div className={`flex min-w-0 flex-1 md:py-1 md:pr-1${noSidebar ? " md:pl-1" : ""}`}>
      <PersonalizePanel />
      {/* Marketplace panel only where a sidebar can open it (not the compact widget). */}
      {!noSidebar && <ServiceMarketplacePanel key={String(scope)} />}
      {/* Chat is always mounted at this position so React never remounts it.
          It stays on the left in every mode (matching the latest flows); in DQ mode it
          just shrinks to a fixed width while the panel area fills the space to its right. */}
      <div className={
        marketplaceOpen
          ? "hidden"
          : showDQ
          // The fixed DQ chat width only applies once the panel column exists (md+);
          // below that the panel moves into MobilePanelSwitcher and chat takes it all.
          ? "flex w-full shrink-0 overflow-hidden bg-background md:mr-1 md:w-97.5 md:rounded-2xl md:border"
          : `flex min-w-0 flex-1 overflow-hidden bg-background transition-opacity duration-200 ease-out md:rounded-2xl md:border ${chatFadingIn ? "opacity-0" : "opacity-100"}`
      }>
        {children}
      </div>
      {showDQ ? (
        <ConceptPanelArea fillWidth visible={dqVisible} />
      ) : (
        <ConceptPanelArea />
      )}
      <MobilePanelSwitcher />
    </div>
  )
}

// Which theme each surface wears is declared per mode in parseMode — colors live in
// globals.css under [data-theme], logos in data/theme-logos.ts.

/** `?still` is the view Demo Studio captures for a demo's image. */
function readMode(params: { get(name: string): string | null }) {
  const mode = parseMode(params.get("mode"))
  return params.get("still") === null ? mode : toStillMode(mode)
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const searchParams = useDemoParams()
  const { isEmbed, embedVariant, isConceptVersion, catalog, theme, forceOnboarding, intro, scope, onboarded } = readMode(searchParams)
  const rawFlow = searchParams.get("flow")
  const autoPlayFlow = (rawFlow && CONCEPT_FLOW_SLUGS[rawFlow]) ?? null
  // `?autoplay` plays ?flow= on load rather than waiting for the Ask button. Opt-in and
  // mode-agnostic, so no existing URL changes and a variant like this never needs its
  // own mode again. Bare `?autoplay` counts; `=0` / `=false` turn it off.
  const rawAutoPlay = searchParams.get("autoplay")
  const autoPlay = rawAutoPlay !== null && rawAutoPlay !== "0" && rawAutoPlay !== "false"
  // `?brand=generic` strips partner branding from the offer flows. A param rather than
  // a mode for the same reason autoplay is one: branding varies independently of which
  // surface you are on, so every existing embed URL keeps working untouched and a sales
  // site adds one param instead of being reissued a whole new set of links.
  const genericBrand = searchParams.get("brand") === "generic"
  // `?onboarded` treats the browser as having already seen the welcome. An iframe is a
  // fresh browser for every viewer, so an embedded demo would otherwise open onboarding
  // over itself and never reach the thing it is demonstrating. Opt-in and mode-agnostic
  // like autoplay and brand, so no existing URL changes. `?mode=onboarding` still wins:
  // forcing onboarding is the entire point of that mode.
  const rawOnboarded = searchParams.get("onboarded")
  // Only the compact widget has an Ask button. Everywhere else a `?flow=` without
  // `?autoplay` asks the first question on load, then waits for each click.
  const startFlow = !!autoPlayFlow && !isEmbed && !forceOnboarding
  // A link to a flow is a demo of that flow, so onboarding never opens over it either.
  const skipOnboarding = onboarded || autoPlay || startFlow || (rawOnboarded !== null && rawOnboarded !== "0" && rawOnboarded !== "false")
  // Per-flow embed layout: some flows (e.g. 22, Service Marketplace) render the full
  // app shell (sidebar + standard welcome) instead of the compact concept-embed widget.
  const embedLayout = (rawFlow && CONCEPT_EMBED_FLOW_LAYOUTS[rawFlow]) || null
  const introSrc = intro && rawFlow === intro.flow ? intro.src : null
  const { setTheme } = useTheme()

  // The theme goes on <html> so portaled surfaces inherit it (see useAppTheme).
  useAppTheme(theme)
  // A short link from the studio adds ?studio=<demo> when that demo has its own colours or logo.
  useStudioTheme(searchParams.get("studio"))

  useEffect(() => {
    if (!isEmbed) return
    setTheme("light")
  }, [isEmbed, setTheme])

  if (isEmbed) {
    const logos = getThemeLogos(theme)
    const isConceptEmbed = embedVariant === "concept-embed"
    // Full-app embed flows (e.g. Service Marketplace) render the sidebar + standard
    // WelcomeView, so they behave like the default app (not the concept demo catalog).
    const fullApp = !!embedLayout?.fullApp
    return (
      <ChatStreamProvider>
      <AskNanciProvider
        isEmbed
        embedVariant={embedVariant}
        isConceptVersion={fullApp ? false : isConceptVersion}
        catalog={fullApp ? false : catalog}
        scope={scope}
        foundation={THEME_FOUNDATION[theme]}
        accounts={THEME_ACCOUNTS[theme]}
        autoPlayFlow={autoPlayFlow}
        autoPlay={autoPlay} startFlow={fullApp} genericBrand={genericBrand} intro={!!introSrc}
        initialView={fullApp ? "welcome" : undefined}
        initialMarketplaceOpen={autoPlay && !!embedLayout?.openMarketplace}
        autoConnectListing={autoPlay ? embedLayout?.autoConnect : undefined}
      >
        <HostIntro src={introSrc}>
        <div
          data-embed={embedVariant}
          className="app-frame relative flex h-[100dvh] flex-col overscroll-contain px-1 pb-1 md:px-2 md:pb-2"
        >
          <div className="relative z-10 flex h-10 shrink-0 items-center justify-center">
            <Image data-logo="frame" src={logos.frame.src} alt={logos.frame.alt} width={logos.frame.width} height={logos.frame.height} className="h-6 w-auto" />
            {/* Hidden under ?autoplay — the flow starts itself, so the button has
                nothing to offer on arrival and only reads as a stray control. */}
            {isConceptEmbed && !fullApp && !autoPlay && <ReplayButton />}
          </div>
          <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden rounded-xl md:rounded-2xl bg-sidebar shadow-sm">
            {fullApp ? (
              <>
                {/* Autoplay means nobody is driving — the rail starts pinned so the
                    marketplace story is visible instead of collapsed to icons. */}
                <Sidebar initialPinned={autoPlay} />
                <div className="flex min-w-0 flex-1 md:py-1 md:pr-1 md:pl-1">
                  <PersonalizePanel />
                  <ChatArea>{children}</ChatArea>
                </div>
              </>
            ) : isConceptEmbed ? (
              <ConceptContentArea noSidebar>{children}</ConceptContentArea>
            ) : (
              <div className="flex min-w-0 flex-1 md:py-1 md:px-1">
                <div className="flex min-w-0 flex-1 overflow-hidden bg-background md:rounded-2xl md:border">
                  {children}
                </div>
              </div>
            )}
          </div>
        </div>
        </HostIntro>
        <TokenLimitDialog />
      </AskNanciProvider>
      </ChatStreamProvider>
    )
  }

  return (
    <ChatStreamProvider>
    {/* autoPlayFlow reaches the non-embed modes too, so ?autoplay composes with
        concept / tib / woodforest, not just the embed */}
    <AskNanciProvider isConceptVersion={isConceptVersion} catalog={catalog} scope={scope} foundation={THEME_FOUNDATION[theme]} accounts={THEME_ACCOUNTS[theme]} autoPlayFlow={autoPlayFlow} autoPlay={autoPlay} startFlow={startFlow} genericBrand={genericBrand} forceOnboarding={forceOnboarding} skipOnboarding={skipOnboarding || !!scope} initialMarketplaceOpen={autoPlay && !!embedLayout?.openMarketplace} autoConnectListing={autoPlay ? embedLayout?.autoConnect : undefined}>
      <AppFrame
        theme={theme}
        topBar={
          <div className="relative z-10 flex h-10 shrink-0 items-center justify-center">
            <div className="absolute left-0 flex items-center md:hidden">
              <MobileSidebarToggle />
            </div>
            <Image data-logo="frame" {...getThemeLogos(theme).frame} className="h-6 w-auto" />
          </div>
        }
        sidebar={<Sidebar />}
      >
        {isConceptVersion ? (
          <ConceptContentArea>{children}</ConceptContentArea>
        ) : (
          <div className="flex min-w-0 flex-1 md:py-1 md:pr-1">
            <PersonalizePanel />
            <ChatArea>{children}</ChatArea>
          </div>
        )}
      </AppFrame>

      <TokenLimitDialog />
      <OnboardingDialog />
      {/* Product tour. Non-embed only — embeds render children with no sidebar, and
          five of the eight steps point at sidebar or chat-input chrome. */}
      <Onboarding />
      <SettingsDialog />
      <DarkModeToggle />
    </AskNanciProvider>
    </ChatStreamProvider>
  )
}
