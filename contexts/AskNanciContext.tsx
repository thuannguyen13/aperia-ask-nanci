"use client"

import { createContext, useContext, useState, useCallback, useRef, useEffect, useMemo } from "react"
import { SCOPE_ACCOUNTS, SCOPE_FOUNDATION, type FlowScope } from "@/lib/ask-nanci/data/flow-scopes"
import type { Message, Session, Source, UsageData, ConceptScriptedTurn, PanelId, PanelAction, SheetActionData, TextNoticeData } from "@/lib/ask-nanci/types"
import { workTrailDuration } from "@/lib/ask-nanci/work-trail"
import { usePanelStack } from "@/lib/ask-nanci/use-panel-stack"
import { turnToPanelActions } from "@/lib/ask-nanci/panel-actions"
import { streamWords as streamWordChunks } from "@/lib/ask-nanci/stream-words"
import { usePendingBotSetter } from "@/contexts/ChatStreamContext"
import {
  fetchSessions,
  persistSession,
  removeSessionById,
  newSessionId,
  fetchSources,
  listSources,
  persistSources,
  streamChat,
  fetchPromptCategories,
  fetchAllQuestions,
} from "@/lib/ask-nanci/api"
import type { CurrentUser, PromptCategory } from "@/lib/ask-nanci/api"
import { MOCK_USAGE, DEFAULT_CURRENT_USER } from "@/lib/ask-nanci/mock-data"
import { EMBED_DEMO_SOURCES, EMBED_BUSINESS_OWNER_DEMO_SOURCES, EMBED_ISO_DEMO_SOURCES, EMBED_VW_DEMO_SOURCES, SCRIPTED_CONVERSATIONS } from "@/lib/ask-nanci/embed-demo-config"
import type { EmbedVariant } from "@/lib/ask-nanci/embed-demo-config"
import { CONCEPT_SCRIPTED_CONVERSATIONS, getAutoplayScript, CONCEPT_FLOW6_KEY, CONCEPT_PANEL_REPLIES, promptsInScope, CONCEPT_NO_RESET_PROMPTS, CONCEPT_MANUAL_PROMPTS, CONCEPT_LOOP_PROMPTS, CONCEPT_FLOW13_NOTIFY, continuesFlow, CONCEPT_FLOW16_FOLLOWUPS, CONCEPT_FAKE_FOLLOWUPS, CONCEPT_CHAT_TITLES, CONCEPT_DECLINE_REPLIES, CONCEPT_OFFER_NO } from "@/lib/ask-nanci/data/flows.concept"
import { ACCOUNT_CHANGE_SHEET } from "@/lib/ask-nanci/data/panels/account-change"
import { FOUNDATION_SOURCE, FOUNDATION_SOURCE_ID } from "@/lib/ask-nanci/source-store"
import { ONBOARDING_KEY, MARKETPLACE_MUTED_KEY } from "@/lib/ask-nanci/storage-keys"
import { readIdSet, writeIdSet } from "@/lib/ask-nanci/marketplace-store"
import { MARKETPLACE_SERVICES } from "@/lib/ask-nanci/data/panels/service-marketplace"
import { listCitedServiceIds } from "@/lib/ask-nanci/cite-source"

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

/** The gap before each auto-played turn. A turn's own pauseBefore is added to it. */
const AUTO_STEP_MS = 2500

// A looping flow's rewind, in the order the beats play (see rewindForLoop). The hold
// is the longest read in the demo: the last turn is the one with the panel in it.
const LOOP_HOLD_MS = 6000
/** The sheet's own settle, so the card is down before the stack empties under it. */
const LOOP_SHEET_DOWN_MS = 300
/** Matches the conversation's fade in ChatView. */
const LOOP_FADE_MS = 500
/** Empty screen between two runs, long enough to read as a break rather than a glitch. */
const LOOP_BLANK_MS = 400

// A mode's intro: the host's own app is on screen first, and Ask Nanci slides up over it.
const INTRO_HOLD_MS = 3000
/** Matches the slide in HostIntro (AppShell). */
const INTRO_SLIDE_MS = 550
// Index of the first user turn at or after a parked flow's cursor whose text is
// `prompt`, or -1. Only a flow parked on a user turn can be stepped this way; one
// mid-reply has nothing waiting for the merchant yet.
const findUserTurnAhead = (flow: { script: ConceptScriptedTurn[]; cursor: number }, prompt: string) => {
  if (flow.script[flow.cursor]?.role !== "user") return -1
  return flow.script.findIndex((t, i) => i >= flow.cursor && t.role === "user" && t.content === prompt)
}

// A text message from Nanci: it shows on the phone as a notification, its link is tapped
// near the end of the hold (TextNotice), and it lands at the head of the chat.
const TEXT_NOTICE_HOLD_MS = 4000
/** A beat between the notification leaving and the text landing in the chat. */
const TEXT_NOTICE_GAP_MS = 300

// Once the conversation moves past an assistant message (a new user turn is sent),
// drop that message's suggestion pills so a clicked pill doesn't linger.
const withClearedSuggestions = (msgs: Message[]): Message[] =>
  msgs.map((m, i) =>
    i === msgs.length - 1 && m.role === "assistant" && m.suggestions ? { ...m, suggestions: undefined } : m,
  )

type ChatView = "welcome" | "chat"
type ChatState = "idle" | "thinking" | "streaming"

interface AskNanciCtx {
  isEmbed: boolean
  embedVariant: EmbedVariant | null
  view: ChatView
  messages: Message[]
  chatState: ChatState
  chatTitle: string | null
  sessions: Session[]
  activeSessionId: string | null
  sendMessage: (text: string) => void
  handlePrompt: (prompt: string) => void
  stopAnimation: () => void
  startNewChat: () => void
  replayFlow: (() => void) | null
  resumeSession: (id: string) => void
  deleteSessionById: (id: string) => void
  sources: Source[]
  setSources: (sources: Source[]) => void
  /** Reread the saved accounts. A scoped mode's own accounts stay as they are. */
  reloadSources: () => void
  thinking: { source: Source | null; label: string }
  kbOpen: boolean
  setKbOpen: (open: boolean) => void
  marketplaceOpen: boolean
  setMarketplaceOpen: (open: boolean) => void
  /** Ids of the Marketplace listings that are on. Held here because the source lists read it too. */
  marketplaceEnabled: ReadonlySet<string>
  toggleMarketplaceService: (id: string) => void
  /** Connected Marketplace sources switched off in Accounts, the same as an account's toggle. */
  mutedMarketplaceSources: ReadonlySet<string>
  toggleMarketplaceSource: (id: string) => void
  /** Under ?autoplay, the Marketplace listing the page opens and connects by itself. */
  autoConnectListing?: string
  draft: string
  setDraft: (text: string) => void
  error: string | null
  usage: UsageData
  currentUser: CurrentUser | null
  promptCategories: PromptCategory[]
  allQuestions: string[]
  tokenLimitReached: boolean
  setTokenLimitReached: (v: boolean) => void
  settingsOpen: boolean
  openSettings: () => void
  setSettingsOpen: (open: boolean) => void
  mobileSidebarOpen: boolean
  setMobileSidebarOpen: (open: boolean) => void
  // The mobile panel sheet (MobilePanelSwitcher). Below md a panel cannot sit beside
  // the chat, so one sheet carries it and this is the whole of its state: which panel
  // it shows, and whether it has been swiped away. Both live here rather than in the
  // sheet because the panel-opening path is what sets them.
  /** Which panel the phone's single sheet is showing. */
  shownPanelId: PanelId | null
  setShownPanelId: (id: PanelId) => void
  /** The sheet was dismissed (swipe, Escape, back or scrim) with panels still open. */
  panelSheetDismissed: boolean
  dismissPanelSheet: () => void
  /** The brand-bar toggle's way back to a dismissed sheet. */
  reopenPanelSheet: () => void
  /**
   * Derived: a panel is open and the sheet has not been dismissed. True on desktop
   * too, where no sheet renders, so a consumer that means "the phone sheet is up"
   * has to pair this with useIsMobile().
   */
  panelSheetOpen: boolean
  onboardingOpen: boolean
  setOnboardingOpen: (open: boolean) => void
  /** `?mode=onboarding` — replay onboarding on every load and never record that it ran. */
  forceOnboarding: boolean
  /** `?brand=generic` — the offer flows drop partner branding for neutral descriptors. */
  genericBrand: boolean
  /**
   * The product tour is running. The sidebar reads this to stay expanded: it is a
   * hover rail by default, and three tour steps point at things only the open rail
   * renders (the Link Accounts card is not in the DOM when collapsed).
   */
  tourActive: boolean
  setTourActive: (active: boolean) => void
  /**
   * Bumped by `/tour` to replay the walkthrough on demand. A counter rather than a
   * boolean so asking twice in one session starts it twice — a flag would already be
   * true the second time and do nothing.
   */
  tourRequest: number
  requestTour: () => void
  /**
   * True once a concept flow has played its last turn. `chatState === "idle"` cannot
   * stand in for this: a manual (Merchant Money) flow goes idle between every step
   * while it waits for the next pill click, so it would read as finished mid-demo.
   */
  flowFinished: boolean
  /**
   * True on an ?autoplay link to one flow. Nobody is there to type into a panel or
   * press its buttons, so a panel the flow hands over to plays those steps itself.
   */
  autoplaying: boolean
  /**
   * True while a looping demo is winding the screen back to empty between runs. The
   * conversation fades on it, so the messages are gone before they are cleared.
   * ChatView is the only reader.
   */
  conversationFading: boolean
  /**
   * True while a mode's intro has the host's app on screen, with Ask Nanci slid down
   * out of view. Only the ?autoplay flow plays the intro. HostIntro is the only reader.
   */
  introShowing: boolean
  /**
   * The text message on the phone's screen while a `textFrom` turn arrives, or null.
   * TextNotice is the only reader.
   */
  textNotice: TextNoticeData | null
  /**
   * Would clicking this suggestion abandon the demo the URL pinned? Only ever true
   * in a `?flow=` embed, where the flow is the whole point of the page — elsewhere a
   * chip that starts another conversation is exactly what the user wants.
   */
  leavesCurrentFlow: (prompt: string) => boolean
  isConceptVersion: boolean
  /** The welcome screen is the flow catalog rather than the standard one. */
  catalog: boolean
  /** The partner this mode is narrowed to, if any (see ParsedMode.scope). */
  scope: FlowScope | null
  /** The built-in data source this mode ships with: its theme's, its scope's, or the default one. */
  foundationSource: Source
  /** The foundation, then any accounts the mode always has linked. Never saved, never removable. */
  builtInSources: Source[]
  submitFormPanel: () => void
  submitOfferApplication: (panelId: PanelId, message: string, sheetAction: SheetActionData) => void
  submitStepUpPanel: () => void
  triggerProactiveFlow: () => void
  proactiveNotificationActive: boolean
  activateProactiveNotification: () => void
  closingPanels: string[]
  closePanel: (type: string) => void
  dynamicPanels: PanelId[]
  /**
   * Opens a panel. `reveal` is whether the phone's sheet should come up with it:
   * true when the reader asked (tapping the artifact card, a console button), false
   * when a scripted turn opened it on their behalf. Defaults to true, so a caller that
   * has not thought about it gets the deliberate case.
   */
  openDynamic: (id: PanelId, opts?: { reveal?: boolean }) => void
  closeDynamicPanel: (id: PanelId) => void
  setPanelView: (id: PanelId, view: string) => void
  closeAllNewPanels: () => void
  submitDisputeDraft: () => void
  declineReportFiltered: boolean
  submitAccountChangeDetails: () => void
  goBackAccountChangeStep: () => void
  confirmAccountChange: () => void
  requestDepositNotify: () => void
  panelViews: Record<string, string>
  clearPanelView: (id: PanelId) => void
}

const AskNanciContext = createContext<AskNanciCtx | null>(null)

export function useAskNanci() {
  const ctx = useContext(AskNanciContext)
  if (!ctx) throw new Error("useAskNanci must be used inside AskNanciProvider")
  return ctx
}

// A panel reads its current view via this hook, falling back to its own default
// when a flow hasn't set one. Replaces the per-flow phase enums.
export function usePanelView(id: PanelId, fallback: string): string {
  return useAskNanci().panelViews[id] ?? fallback
}

export function AskNanciProvider({ children, isEmbed = false, embedVariant = null, isConceptVersion = false, catalog = false, scope = null, foundation, accounts, autoPlayFlow = null, autoPlay = false, startFlow = false, initialView, initialMarketplaceOpen = false, autoConnectListing, forceOnboarding = false, skipOnboarding = false, genericBrand = false, intro = false }: { children: React.ReactNode; isEmbed?: boolean; embedVariant?: EmbedVariant | null; isConceptVersion?: boolean; catalog?: boolean; scope?: FlowScope | null; foundation?: Source; accounts?: Source[]; autoPlayFlow?: string | null; autoPlay?: boolean; startFlow?: boolean; initialView?: ChatView; initialMarketplaceOpen?: boolean; autoConnectListing?: string; forceOnboarding?: boolean; skipOnboarding?: boolean; genericBrand?: boolean; intro?: boolean }) {
  const [view, setView] = useState<ChatView>(initialView ?? (embedVariant === "concept-embed" ? "chat" : "welcome"))
  const [messages, setMessages] = useState<Message[]>([])
  const [chatState, setChatState] = useState<ChatState>("idle")
  const [sessions, setSessions] = useState<Session[]>([])
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)
  // pendingBot lives in ChatStreamContext (see that file): its per-token churn must
  // not re-render this provider's ~40 consumers. We only ever write it here.
  const setPendingBot = usePendingBotSetter()
  // A mode's own foundation comes from its theme or its scope. Without one, an embed
  // keeps its variant's built-in source (Clover, AccessOne) rather than the default.
  const ownFoundation = foundation ?? (scope ? SCOPE_FOUNDATION[scope] : undefined)
  const foundationSource = ownFoundation ?? FOUNDATION_SOURCE
  const builtInSources = useMemo(() => [foundationSource, ...(accounts ?? [])], [foundationSource, accounts])
  // A scoped mode with its own accounts starts from them, embed or not, so every story in
  // it reads from the same list. Otherwise an embed starts from its variant's demo list.
  // The mode's always-linked accounts follow the foundation, and a demo entry with the
  // same id gives way to them.
  const scopeAccounts = scope ? SCOPE_ACCOUNTS[scope] : undefined
  const [sources, setSourcesState] = useState<Source[]>(() => {
    if (scopeAccounts) return [foundationSource, ...(accounts ?? []), ...scopeAccounts]
    if (!isEmbed) return []
    const demo = (
      embedVariant === "business-owner" ? EMBED_BUSINESS_OWNER_DEMO_SOURCES :
      embedVariant === "iso" ? EMBED_ISO_DEMO_SOURCES :
      embedVariant === "vw" || embedVariant === "abc" || embedVariant === "concept-embed" ? EMBED_VW_DEMO_SOURCES :
      EMBED_DEMO_SOURCES).map((s) => (ownFoundation && s.id === ownFoundation.id ? ownFoundation : s))
    const always = new Set((accounts ?? []).map((s) => s.id))
    const [first, ...rest] = demo
    return [first, ...(accounts ?? []), ...rest.filter((s) => !always.has(s.id))]
  })
  const [thinking, setThinking] = useState<{ source: Source | null; label: string }>({ source: null, label: "Thinking…" })
  // Personalize Ask Nanci and Service Marketplace are mutually exclusive — opening one
  // closes the other (one panel per user action). Enforced in the setters so
  // every call site (sidebar, welcome page) gets the behavior for free.
  const [kbOpen, setKbOpenState] = useState(false)
  const [marketplaceOpen, setMarketplaceOpenState] = useState(initialMarketplaceOpen)
  const setKbOpen = useCallback((open: boolean) => {
    setKbOpenState(open)
    if (open) setMarketplaceOpenState(false)
  }, [])
  const setMarketplaceOpen = useCallback((open: boolean) => {
    setMarketplaceOpenState(open)
    if (open) setKbOpenState(false)
  }, [])
  // Seeded from the data's `added` flag, then owned here so the grid badge, the detail
  // panel's button and the source lists can never disagree. A scoped mode's own
  // listings start connected, since its demos read from them. Not saved: a connection
  // made in one demo would otherwise still be on in the next one on that machine.
  const [marketplaceEnabled, setMarketplaceEnabled] = useState<ReadonlySet<string>>(
    () => new Set(MARKETPLACE_SERVICES.filter((s) => s.added || (scope && s.scope === scope)).map((s) => s.id)),
  )
  const toggleMarketplaceService = useCallback((id: string) => setMarketplaceEnabled((prev) => {
    const next = new Set(prev)
    if (!next.delete(id)) next.add(id)
    return next
  }), [])
  const [mutedMarketplaceSources, setMutedMarketplaceSources] = useState<ReadonlySet<string>>(() => new Set())
  const toggleMarketplaceSource = useCallback((id: string) => setMutedMarketplaceSources((prev) => {
    const next = new Set(prev)
    if (!next.delete(id)) next.add(id)
    writeIdSet(MARKETPLACE_MUTED_KEY, next)
    return next
  }), [])
  const [draft, setDraft] = useState("")
  const [error, setError] = useState<string | null>(null)
  const usage: UsageData = MOCK_USAGE
  const currentUser: CurrentUser | null = DEFAULT_CURRENT_USER
  const [promptCategories, setPromptCategories] = useState<PromptCategory[]>([])
  const [allQuestions, setAllQuestions] = useState<string[]>([])
  const [tokenLimitReached, setTokenLimitReached] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [onboardingOpen, setOnboardingOpen] = useState(false)
  const [flowFinished, setFlowFinished] = useState(false)
  const [conversationFading, setConversationFading] = useState(false)
  // Up from the first paint, so the autoplay flow opens on the host's app, not a flash of chat.
  const [introShowing, setIntroShowing] = useState(intro && autoPlay)
  const [textNotice, setTextNotice] = useState<TextNoticeData | null>(null)
  const [tourActive, setTourActive] = useState(false)
  const [tourRequest, setTourRequest] = useState(0)
  const requestTour = useCallback(() => setTourRequest((n) => n + 1), [])
  const [closingPanels, setClosingPanels] = useState<string[]>([])
  const { stack: dynamicPanels, stackRef: dynamicPanelsRef, openDynamic: pushPanel, closeDynamic: closeDynamicPanel, resetDynamic: resetPanelStack } = usePanelStack()
  // The mobile sheet's state, set from the panel-opening path below rather than
  // watched for from the sheet: a stack the sheet only observes cannot tell an open
  // from a close, and only an open should move it.
  const [shownPanelId, setShownPanelId] = useState<PanelId | null>(null)
  const [panelSheetDismissed, setPanelSheetDismissed] = useState(false)
  const dismissPanelSheet = useCallback(() => setPanelSheetDismissed(true), [])
  const reopenPanelSheet = useCallback(() => setPanelSheetDismissed(false), [])
  const panelSheetOpen = dynamicPanels.length > 0 && !panelSheetDismissed

  // A turn that opens a panel should show it on a phone, not just park it behind the
  // brand-bar badge: the script says "I've opened the breakdown in the panel" and the
  // panel has to be there. Guarded the same way the stack itself is, so re-opening a
  // panel that is already up changes nothing about the stack and closing one never
  // yanks another into view. The one thing a repeat open may do is bring the sheet up
  // when it asks to: a later turn that switches the panel's view and wants it seen.
  const openDynamic = useCallback((id: PanelId, opts?: { reveal?: boolean }) => {
    if (dynamicPanelsRef.current.includes(id)) {
      if (opts?.reveal) setPanelSheetDismissed(false)
      return
    }
    pushPanel(id)
    setShownPanelId(id)
    // Only a panel the reader asked for takes over the phone's screen. One the script
    // opened waits as its handle instead, because covering the answer they are still
    // reading to show them the thing that answer just described is the wrong trade.
    // Nothing changes on desktop: panelSheetDismissed only feeds the mobile sheet.
    setPanelSheetDismissed(opts?.reveal === false)
  }, [pushPanel, dynamicPanelsRef])

  // Every path that empties the stack goes through here, so the sheet's two fields
  // are reset in one place rather than at each of the five call sites.
  const resetDynamic = useCallback(() => {
    resetPanelStack()
    setShownPanelId(null)
    setPanelSheetDismissed(false)
  }, [resetPanelStack])
  const [declineReportFiltered, setDeclineReportFiltered] = useState(false)
  // Unified panel view state (concept-flow pipeline): one map replaces the per-flow
  // phase enums. A panel reads its view via usePanelView(id, fallback).
  const [panelViews, setPanelViews] = useState<Record<string, string>>({})
  const [proactiveNotificationActive, setProactiveNotificationActive] = useState(false)
  const stopRef = useRef<boolean>(false)
  const scriptStopRef = useRef<boolean>(false)
  // Manual-stepping playback: the active scripted flow and the index of the next
  // turn to play. A flow advances one step per suggestion-pill click, never auto-runs.
  const activeFlowRef = useRef<{ key: string; script: ConceptScriptedTurn[]; cursor: number } | null>(null)
  // Reentrancy guard for runConceptStep: a step reads activeFlowRef.cursor at the top and
  // only writes it back at the end, so a second pill click mid-step would replay the same
  // cursor and interleave two runs. While a step is in flight, further calls are no-ops.
  const isAdvancingRef = useRef<boolean>(false)
  // Which auto-play run owns the screen. A looping flow spends most of its time
  // asleep (the hold, the rewind), where scriptStopRef alone cannot protect it: a pill
  // click starts the next flow by *lowering* that ref, so the sleeping run would wake
  // up believing it is still live and clear the conversation out from under the new
  // one. Every run keeps the number it started with and stops as soon as it is not
  // the current one.
  const autoRunRef = useRef(0)
  const sessionIdRef = useRef<string>(newSessionId())

  useEffect(() => {
    fetchSessions().then(setSessions)
    fetchPromptCategories().then(setPromptCategories)
    fetchAllQuestions().then(setAllQuestions)
    if (!isEmbed && !scopeAccounts) fetchSources(builtInSources).then(setSourcesState)
    // ponytail: must stay in the effect — a lazy useState initializer would read
    // localStorage on the client but not the server, mismatching Dialog's `open` on hydrate.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (forceOnboarding || (!skipOnboarding && !localStorage.getItem(ONBOARDING_KEY))) setOnboardingOpen(true)
    // Same reason: saved Marketplace state is read after hydrate, not in the initializers.
    const savedMuted = readIdSet(MARKETPLACE_MUTED_KEY)
    if (savedMuted) setMutedMarketplaceSources(savedMuted)
  }, [isEmbed, forceOnboarding, skipOnboarding, builtInSources])


  const persistAndReload = useCallback(async (msgs: Message[]) => {
    // Concept flows carry a curated title (Figma) instead of the raw first prompt.
    const firstUser = msgs.find((m) => m.role === "user")
    const titleOverride = firstUser ? CONCEPT_CHAT_TITLES[firstUser.content] : undefined
    await persistSession(msgs, sessionIdRef.current, titleOverride)
    fetchSessions().then(setSessions)
  }, [])

  const appendBotMessage = useCallback((msg: Message) => {
    setMessages((prev) => {
      const next = [...prev, msg]
      persistAndReload(next)
      return next
    })
    setChatState("idle")
    setPendingBot(null)
  }, [persistAndReload])

  const sendMessage = useCallback((text: string) => {
    if (!text.trim() || chatState !== "idle") return
    const userMsg: Message = { id: newSessionId(), role: "user", content: text.trim() }
    const sentSessionId = sessionIdRef.current

    setView("chat")
    setChatState("thinking")
    setError(null)
    stopRef.current = false

    setMessages((prev) => {
      const next = [...prev, userMsg]
      persistAndReload(next)
      return next
    })

    const run = async () => {
      const activeSources = sources.filter((s) => s.active)
      // Read the latest messages from React state synchronously.
      // setMessages callback is guaranteed to receive the current state value,
      // so resolving the promise from inside it is the safest way to avoid stale closures.
      const allMsgs = await new Promise<Message[]>((resolve) => {
        setMessages((prev) => { resolve([...prev]); return prev })
      })

      const botMsg: Message = { id: newSessionId(), role: "assistant", content: "" }
      let started = false

      try {
        for await (const chunk of streamChat(allMsgs, activeSources, sentSessionId, embedVariant, foundationSource)) {
          if (stopRef.current) break

          if (chunk.type === "thinking") {
            setThinking((prev) => ({ ...prev, source: chunk.source as Source }))
          } else if (chunk.type === "token") {
            if (!started) {
              started = true
              setThinking((prev) => ({ ...prev, source: null }))
              setPendingBot(botMsg)
              setChatState("streaming")
            }
            botMsg.content += chunk.content
            setPendingBot({ ...botMsg })
          } else if (chunk.type === "suggestions") {
            // A scoped mode suggests only its own flows, whatever the reply proposed.
            botMsg.suggestions = scope ? promptsInScope(scope) : chunk.items
          } else if (chunk.type === "sources") {
            botMsg.attributedSources = chunk.items
          } else if (chunk.type === "chart") {
            botMsg.chart = chunk.data
          } else if (chunk.type === "map") {
            botMsg.map = chunk.data
          } else if (chunk.type === "error") {
            setError(chunk.message)
            setChatState("idle")
            setPendingBot(null)
            return
          } else if (chunk.type === "done") {
            break
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Something went wrong")
        setThinking((prev) => ({ ...prev, source: null }))
        setChatState("idle")
        setPendingBot(null)
        return
      }

      if (botMsg.content) {
        // If the session changed (user started a new chat), discard the partial
        // bot response rather than saving it under the wrong session ID.
        if (sessionIdRef.current !== sentSessionId) {
          setChatState("idle")
          setPendingBot(null)
          return
        }
        appendBotMessage({ ...botMsg, stopped: true })
      } else {
        setChatState("idle")
        setPendingBot(null)
      }
    }

    run()
  }, [chatState, sources, persistAndReload, appendBotMessage, scope, foundationSource])

  const stopAnimation = useCallback(() => {
    stopRef.current = true
  }, [])

  // Stream `text` word-by-word into pendingBot, then commit it to messages.
  // The one place all three scripted playback paths do token-streaming.
  const streamWords = useCallback(async (
    text: string,
    opts: { id?: string; base?: Partial<Message>; extra?: Partial<Message>; shouldStop?: () => boolean; onDone?: () => void } = {},
  ) => {
    // `base` shows while the text streams (a work trail above it); `extra` lands with the
    // finished message (its sources, panel card and pills).
    const botMsg: Message = { id: opts.id ?? newSessionId(), role: "assistant", content: "", ...opts.base }
    setChatState("streaming")
    const done = await streamWordChunks(text, (partial) => setPendingBot({ ...botMsg, content: partial }), {
      shouldStop: opts.shouldStop,
    })
    if (done) setMessages((prev) => [...prev, { ...botMsg, content: text, ...opts.extra }])
    setPendingBot(null)
    if (done) opts.onDone?.()
  }, [])

  // Append one canned assistant message — the tail every panel-submit handler shares.
  // Pills default to this mode's prompt set, which is what a completed panel action ends
  // with. A link pinned to one flow gets none, since they all lead to other flows. Pass
  // `suggestions: undefined` in `extra` to opt out (the offer flows do — their follow-ups
  // live on the sheet instead).
  const appendAssistant = useCallback((content: string, extra?: Partial<Message>) => {
    setMessages((prev) => [
      ...prev,
      { id: newSessionId(), role: "assistant" as const, content, suggestions: autoPlayFlow ? undefined : promptsInScope(scope), ...extra },
    ])
  }, [scope, autoPlayFlow])

  const playScripted = useCallback((prompt: string) => {
    const script = SCRIPTED_CONVERSATIONS[prompt]
    if (!script) return
    // Same reset the concept players do before a run: a previous startNewChat/stopAnimation
    // left the stop refs raised, and this playback owns them from here.
    scriptStopRef.current = false
    stopRef.current = false
    setThinking((prev) => ({ ...prev, label: "Updating your account…" }))
    setView("chat")
    setMessages([])
    setChatState("idle")
    setPendingBot(null)

    // startNewChat raises both refs; either one ends this playback.
    const shouldStop = () => scriptStopRef.current || stopRef.current

    const streamText = (turn: typeof script[number], id: string) =>
      streamWords(turn.content, { id, extra: turn.map ? { map: turn.map } : undefined, shouldStop })

    const run = async () => {
      for (let i = 0; i < script.length; i++) {
        if (shouldStop()) break
        const turn = script[i]
        if (turn.role === "user") {
          await sleep(i === 0 ? 1000 : 1800)
          if (shouldStop()) break
          setMessages((prev) => [...prev, { id: newSessionId(), role: "user" as const, content: turn.content }])
          setChatState("thinking")
        } else {
          await sleep(1800)
          if (shouldStop()) break
          await streamText(turn, newSessionId())
          if (i === script.length - 1) { setChatState("idle"); setThinking({ source: null, label: "Thinking…" }) }
        }
      }
      // Bail leaves the thinking indicator up and (mid-stream) a partial bubble —
      // clear both, the same way sendMessage's run() bails.
      if (shouldStop()) { setChatState("idle"); setPendingBot(null) }
    }

    run()
  }, [])

  // Unified panel view setters (concept-flow pipeline).
  const setPanelView = useCallback((id: PanelId, view: string) => {
    setPanelViews((prev) => ({ ...prev, [id]: view }))
  }, [])
  const clearPanelView = useCallback((id: PanelId) => {
    setPanelViews((prev) => {
      if (!(id in prev)) return prev
      const next = { ...prev }
      delete next[id]
      return next
    })
  }, [])
  const resetPanelViews = useCallback(() => setPanelViews({}), [])

  // The single place a panel effect is applied — driven by both scripted turns (via
  // applyTurnEffects → turnToPanelActions) and a real backend stream ("action" chunk).
  const applyPanelAction = useCallback((action: PanelAction) => {
    switch (action.op) {
      case "open":
        // A scripted turn, or a backend "action" chunk: the reader did not ask for this
        // panel, so it arrives resting rather than open unless the turn says otherwise.
        // See openDynamic.
        openDynamic(action.id, { reveal: action.reveal === true })
        // With a view, set it; without, reset the panel to its own default view.
        if (action.view) setPanelView(action.id, action.view)
        else clearPanelView(action.id)
        break
      case "close":
        closeDynamicPanel(action.id)
        break
      case "filterDeclineReport":
        setDeclineReportFiltered(true)
        break
    }
  }, [])

  const applyTurnEffects = useCallback((turn: ConceptScriptedTurn) => {
    turnToPanelActions(turn).forEach(applyPanelAction)
    // A turn's own switches, then whatever its answer cites, so a cited source is
    // always one the composer lists as connected.
    const listings = { ...turn.marketplace, ...Object.fromEntries((turn.source ? listCitedServiceIds(turn.source) : []).map((id) => [id, true])) }
    if (Object.keys(listings).length) setMarketplaceEnabled((prev) => {
      const next = new Set(prev)
      for (const [id, on] of Object.entries(listings)) { if (on) next.add(id); else next.delete(id) }
      return next
    })
  }, [applyPanelAction])

  // Stagger the open panels closed, right column first and then left, and reset
  // everything that hangs off the stack. Read the stack from its ref, not from a
  // closed-over `dynamicPanels`: the players call this from an async loop that
  // captured one version of this callback when the flow started, so any panel opened
  // since would be missing from a closure value. Used by a `closeAllPanels` turn and
  // by a looping flow's rewind.
  const closeAllPanelsStaggered = useCallback(async () => {
    const current = [...dynamicPanelsRef.current]
    const rightFirst = ["coastal-risk", "transaction-receipt", "email-draft", "change-log"]
    const first = current.find(p => rightFirst.includes(p))
    const rest = current.filter(p => p !== first)
    if (first) { setClosingPanels([first]); await sleep(350) }
    if (rest.length) { setClosingPanels(current); await sleep(350) }
    setClosingPanels([])
    resetDynamic()
    setDeclineReportFiltered(false)
    resetPanelViews()
  }, [resetDynamic, resetPanelViews, dynamicPanelsRef])

  // Shared assistant-turn playback for both players (manual runConceptStep + auto
  // runConceptAuto): stream the reply, attach any sheet/suggestions/widget/map,
  // apply panel effects, and stagger a closeAll if the turn asks for it. `suggestions`
  // differs per caller (manual falls back to the next question), so it's passed in.
  const playAssistantTurn = useCallback(async (turn: ConceptScriptedTurn, suggestions: string[] | undefined, shouldStop: () => boolean = () => scriptStopRef.current) => {
    if (turn.textFrom) {
      // A text reaches the owner's phone, outside the app. When they open the app, the
      // same words are Nanci's first message in the chat, so what they ask next reads as
      // a reply to it.
      setChatState("idle")
      setTextNotice({ from: turn.textFrom, body: turn.content, link: turn.textLink })
      await sleep(TEXT_NOTICE_HOLD_MS)
      setTextNotice(null)
      await sleep(TEXT_NOTICE_GAP_MS)
      setView("chat")
      // The trail plays in first, step by step, and the message streams under it once
      // the last step has landed. One id throughout, so the chat keeps the same node and
      // the trail's animation runs once.
      const id = newSessionId()
      const base: Partial<Message> = turn.workTrail ? { workTrail: turn.workTrail } : {}
      if (turn.workTrail) {
        setPendingBot({ id, role: "assistant", content: "", ...base })
        setChatState("streaming")
        await sleep(workTrailDuration(turn.workTrail))
        if (shouldStop()) return
      }
      await streamWords(turn.chatContent ?? turn.content, {
        id,
        base,
        shouldStop,
        extra: { ...(turn.panel ? { panel: turn.panel } : {}), ...(turn.source ? { source: turn.source } : {}), ...(suggestions ? { suggestions } : {}) },
      })
      setChatState("idle")
      applyTurnEffects(turn)
      return
    }
    // A flow that opened on a text is still outside the chat. Its first answer opens it.
    setView("chat")
    await streamWords(turn.content, { id: newSessionId(), shouldStop })
    if (turn.widgetDelay) await sleep(turn.widgetDelay)
    if (turn.sheetAction || suggestions || turn.widget || turn.dashChart || turn.chart || turn.map || turn.source || turn.panel) {
      setMessages((prev) => {
        const next = [...prev]
        const last = next[next.length - 1]
        if (last && last.role === "assistant") {
          next[next.length - 1] = {
            ...last,
            ...(turn.sheetAction ? { sheetAction: turn.sheetAction } : {}),
            ...(suggestions ? { suggestions } : {}),
            ...(turn.widget ? { widget: turn.widget } : {}),
            ...(turn.dashChart ? { dashChart: turn.dashChart } : {}),
            ...(turn.chart ? { chart: turn.chart } : {}),
            ...(turn.map ? { map: turn.map } : {}),
            ...(turn.source ? { source: turn.source } : {}),
            ...(turn.panel ? { panel: turn.panel, panelView: turn.view } : {}),
          }
        }
        return next
      })
    }
    if (turn.pauseAfter) await sleep(turn.pauseAfter)
    applyTurnEffects(turn)
    if (turn.closeAllPanels) {
      await sleep(600)
      await closeAllPanelsStaggered()
    }
  }, [streamWords, applyTurnEffects, closeAllPanelsStaggered])

  // Play one manual step of the active flow: the pending user turn (if any) plus the
  // assistant turn(s) that follow, then stop and surface the next user question as a
  // suggestion pill. Clicking it calls this again — flows never auto-advance.
  const runConceptStep = useCallback(async () => {
    const flow = activeFlowRef.current
    if (!flow) return
    // A step is already in flight — the pill it started from is still on screen for the
    // first 250ms, so a second click must not replay the same cursor.
    if (isAdvancingRef.current) return
    isAdvancingRef.current = true
    try {
      const { script } = flow
      scriptStopRef.current = false
      let i = flow.cursor

      // Leading user turn — appears immediately, as if the merchant just sent it.
      if (script[i]?.role === "user") {
        const turn = script[i]
        await sleep(250)
        if (scriptStopRef.current) return
        setMessages((prev) => [...withClearedSuggestions(prev), { id: newSessionId(), role: "user" as const, content: turn.content }])
        applyTurnEffects(turn)
        if (turn.pauseAfter) await sleep(turn.pauseAfter)
        setChatState("thinking")
        i++
      }

      // Stream the assistant turn(s) up to the next user turn (or end of script).
      while (i < script.length && script[i].role === "assistant") {
        const turn = script[i]
        await sleep((turn.widget ? 1200 : 1000) + (turn.pauseBefore ?? 0))
        if (scriptStopRef.current) return
        const nextIsUser = script[i + 1]?.role === "user"
        // The pill is the authored suggestions if present, else the next user question.
        const suggestions = turn.suggestions ?? (nextIsUser ? [script[i + 1].content] : undefined)
        await playAssistantTurn(turn, suggestions)
        i++
        // Stop unless the next turn is another consecutive assistant turn.
        if (script[i]?.role !== "assistant") break
      }

      // Park at the next user turn (wait for the pill click) or end the flow.
      activeFlowRef.current = script[i]?.role === "user" ? { key: flow.key, script, cursor: i } : null
      setChatState("idle")
      // Parked mid-flow is not finished — only a script with nothing left to play is.
      //
      // Running out on a *user* turn is not the end either: that turn opened a panel and
      // handed the demo to it, so the steps still ahead (verify, review, submit) are panel
      // buttons rather than script turns. The offer flows are the only two scripts shaped
      // that way, and their real ending is submitOfferApplication. Every other script
      // closes on an assistant turn, which is what finished actually looks like.
      if (!activeFlowRef.current && script[script.length - 1]?.role === "assistant") setFlowFinished(true)
    } finally {
      isAdvancingRef.current = false
    }
  }, [playAssistantTurn, applyTurnEffects])

  // Auto-play (non-manual flows): run the whole script start to finish, advancing
  // user turns on a timer. This is the original behavior for the interaction-pattern
  // flows; Merchant Money flows step manually via runConceptStep instead.
  //
  // `loop` is a flow marked `loop` playing under ?autoplay: instead of resting on its
  // last turn it rewinds the screen and runs again, for a demo left on a screen all
  // day. The end of a run is a beat of the demo, not a reset, so it is played rather
  // than cut: see rewindForLoop.
  const runConceptTurns = useCallback(async (script: ConceptScriptedTurn[], loop: boolean, shouldStop: () => boolean) => {
    for (let i = 0; i < script.length; i++) {
      if (shouldStop()) break
      const turn = script[i]
      if (turn.pauseBefore) await sleep(turn.pauseBefore)
      if (shouldStop()) break
      if (turn.role === "user") {
        await sleep(i === 0 ? 1000 : AUTO_STEP_MS)
        if (shouldStop()) break
        setMessages((prev) => [...withClearedSuggestions(prev), { id: newSessionId(), role: "user" as const, content: turn.content }])
        // Effects first, as in runConceptStep: the pause is a beat on what they changed.
        applyTurnEffects(turn)
        if (turn.pauseAfter) await sleep(turn.pauseAfter)
        // A script that ends on a user turn hands the demo to the panel it opened, so
        // no answer is coming. Thinking there would hold the chat busy for good.
        setChatState(i === script.length - 1 ? "idle" : "thinking")
      } else {
        await sleep(AUTO_STEP_MS)
        if (shouldStop()) break
        await playAssistantTurn(turn, turn.suggestions, shouldStop)
        // A looping flow never finishes: the Restart button would offer, for a second,
        // the one thing that is about to happen anyway.
        if (i === script.length - 1) { setChatState("idle"); if (!loop) setFlowFinished(true) }
      }
    }
  }, [playAssistantTurn, applyTurnEffects])

  // Hold on the last turn, then take the screen apart in the order it was built:
  // the phone's sheet goes down, the panels stagger out, and the conversation fades
  // while they go. Only then are the messages dropped, behind a screen that is
  // already empty. Clearing them in view is the hard cut this exists to avoid.
  const rewindForLoop = useCallback(async (shouldStop: () => boolean) => {
    await sleep(LOOP_HOLD_MS)
    if (shouldStop()) return
    // Phone only: the sheet slides down to its handle before the card is taken away,
    // so it leaves the way the reader would send it. Desktop has no sheet to move.
    setPanelSheetDismissed(true)
    await sleep(LOOP_SHEET_DOWN_MS)
    if (shouldStop()) return
    setConversationFading(true)
    await Promise.all([closeAllPanelsStaggered(), sleep(LOOP_FADE_MS)])
    if (shouldStop()) return
    setMessages([])
    setPendingBot(null)
    setChatState("idle")
    // A beat on the empty screen, then it comes back up ready for the first question.
    await sleep(LOOP_BLANK_MS)
    setConversationFading(false)
  }, [closeAllPanelsStaggered, setPendingBot])

  // Every run of an intro flow starts on the host's app, the looped ones included, so
  // each pass shows Ask Nanci arriving from inside it.
  const playIntro = useCallback(async (shouldStop: () => boolean) => {
    setIntroShowing(true)
    await sleep(INTRO_SLIDE_MS + INTRO_HOLD_MS)
    if (shouldStop()) return
    setIntroShowing(false)
    await sleep(INTRO_SLIDE_MS)
  }, [])

  const runConceptAuto = useCallback(async (script: ConceptScriptedTurn[], loop = false, withIntro = false) => {
    const run = autoRunRef.current
    const shouldStop = () => scriptStopRef.current || autoRunRef.current !== run
    do {
      if (withIntro) await playIntro(shouldStop)
      if (shouldStop()) break
      await runConceptTurns(script, loop, shouldStop)
      if (!loop || shouldStop()) break
      await rewindForLoop(shouldStop)
    } while (!shouldStop())
    // A run cut short mid-rewind leaves the conversation faded out. Only the run that
    // still owns the screen hands it back: a superseded one would fade the flow that
    // replaced it back in over its own first turn.
    if (autoRunRef.current === run) { setConversationFading(false); setIntroShowing(false) }
  }, [runConceptTurns, rewindForLoop, playIntro])

  const playConceptScripted = useCallback((prompt: string) => {
    if (!CONCEPT_SCRIPTED_CONVERSATIONS[prompt]) return
    // The flow being autoplayed also plays the follow-ups nobody is there to tap.
    const script = autoPlay && prompt === autoPlayFlow ? getAutoplayScript(prompt) : CONCEPT_SCRIPTED_CONVERSATIONS[prompt]
    scriptStopRef.current = false
    // This run owns the screen from here: any auto-play still sleeping mid-loop sees
    // the number move and stops.
    autoRunRef.current++
    setConversationFading(false)
    setFlowFinished(false)
    setThinking((prev) => ({ ...prev, label: "Thinking…" }))
    // A flow that opens on a text plays it outside the chat. Its first answer opens the chat.
    const opensOnText = !!script[0]?.textFrom
    if (!opensOnText) setView("chat")
    if (!CONCEPT_NO_RESET_PROMPTS.has(prompt)) {
      setMessages([])
    }
    setChatState("idle")
    setPendingBot(null)
    // If the script opens with an assistant turn, show the thinking indicator now.
    if (script[0]?.role === "assistant" && !opensOnText) setChatState("thinking")

    // Under ?autoplay nobody clicks the pills, so the flow being autoplayed walks its
    // whole script instead of stepping.
    if (CONCEPT_MANUAL_PROMPTS.has(prompt) && !(autoPlay && prompt === autoPlayFlow)) {
      // Merchant Money flows: step one turn per pill click.
      activeFlowRef.current = { key: prompt, script, cursor: 0 }
      runConceptStep()
    } else {
      // Everything else auto-plays as before.
      activeFlowRef.current = null
      // Looping is the ?autoplay reading of a flow marked `loop`. A flow someone opened
      // themselves ends where its script ends.
      runConceptAuto(script, autoPlay && CONCEPT_LOOP_PROMPTS.has(prompt), intro && autoPlay && prompt === autoPlayFlow)
    }
  }, [runConceptStep, runConceptAuto, autoPlay, intro, autoPlayFlow])

  // Advance the active flow one step when its next-question pill is clicked.
  const advanceConceptFlow = useCallback(() => {
    if (activeFlowRef.current) runConceptStep()
  }, [runConceptStep])

  const submitFormPanel = useCallback(() => {
    closeDynamicPanel("bank-account-form")
    appendAssistant(CONCEPT_PANEL_REPLIES.bankAccountUpdated)
  }, [closeDynamicPanel, appendAssistant])

  // Offer flows (credit-card-offer / business-loan-offer): the panel's form submit
  // closes the panel and drops the pending-review success message + audit card. The
  // message/sheetAction are built in the panel from the offer the merchant chose.
  const submitOfferApplication = useCallback((panelId: PanelId, message: string, sheetAction: SheetActionData) => {
    closeDynamicPanel(panelId)
    appendAssistant(message, { suggestions: undefined, sheetAction })
    // The script handed these flows to the panel and stopped; this submit is where they
    // actually end, so it is what earns the Restart button (see runConceptStep).
    setFlowFinished(true)
  }, [closeDynamicPanel, appendAssistant])

  const submitStepUpPanel = useCallback(() => {
    closeDynamicPanel("step-up-auth")
    appendAssistant(CONCEPT_PANEL_REPLIES.stepUpConfirmed)
  }, [closeDynamicPanel, appendAssistant])

  // Every panel is now on the dynamic stack; closePanel(id) just closes it there.
  const closePanel = useCallback((id: string) => {
    closeDynamicPanel(id as PanelId)
  }, [closeDynamicPanel])

  const closeAllNewPanels = useCallback(() => {
    resetDynamic()
    setDeclineReportFiltered(false)
    resetPanelViews()
  }, [])

  const requestDepositNotify = useCallback(() => {
    // Autoplay reaches this step by itself, and a step in flight must not be doubled.
    if ((autoPlay && autoPlayFlow) || isAdvancingRef.current) return
    // The button is the merchant's answer to the question the flow is parked on.
    const flow = activeFlowRef.current
    const ahead = flow ? findUserTurnAhead(flow, CONCEPT_FLOW13_NOTIFY) : -1
    if (flow && ahead !== -1) {
      activeFlowRef.current = { ...flow, cursor: ahead }
      advanceConceptFlow()
      return
    }
    setPanelView("pending-deposits", "notified")
    appendAssistant(CONCEPT_PANEL_REPLIES.depositNotifyOn)
  }, [appendAssistant, advanceConceptFlow, autoPlay, autoPlayFlow])

  const streamAssistantReply = useCallback(
    (content: string, extra?: Partial<Message>) =>
      streamWords(content, { extra, onDone: () => setChatState("idle") }),
    [streamWords],
  )

  // The "merchant acts, Nanci answers" beat: their turn lands in the chat, Nanci
  // thinks, then streams the reply. Used wherever a click reads as the merchant
  // speaking — a panel button or a decline pill. Clearing the previous turn's pills
  // is the same rule a typed message follows (see withClearedSuggestions).
  const replyToUserAction = useCallback(async (userContent: string, reply: string, extra?: Partial<Message>) => {
    setMessages((prev) => [...withClearedSuggestions(prev), { id: newSessionId(), role: "user" as const, content: userContent }])
    setChatState("thinking")
    await sleep(600)
    await streamAssistantReply(reply, extra)
  }, [streamAssistantReply])

  const submitAccountChangeDetails = useCallback(() => {
    setPanelView("account-change", "confirm")
    replyToUserAction("Request Changes", CONCEPT_PANEL_REPLIES.accountChangeVerify)
  }, [replyToUserAction])

  const goBackAccountChangeStep = useCallback(() => {
    setPanelView("account-change", "details")
  }, [])

  const confirmAccountChange = useCallback(() => {
    // Confirmation is a drawer (ChangeAuditSheet), not a panel view — close the panel.
    closeDynamicPanel("account-change")
    replyToUserAction("Confirm", CONCEPT_PANEL_REPLIES.accountChangeSubmitted, {
      sheetAction: ACCOUNT_CHANGE_SHEET,
      suggestions: CONCEPT_FLOW16_FOLLOWUPS,
    })
  }, [replyToUserAction, closeDynamicPanel])

  const submitDisputeDraft = useCallback(() => {
    resetDynamic()
    appendAssistant(CONCEPT_PANEL_REPLIES.disputeSubmitted)
  }, [appendAssistant])

  const activateProactiveNotification = useCallback(() => {
    setProactiveNotificationActive(true)
  }, [])

  const triggerProactiveFlow = useCallback(() => {
    playConceptScripted(CONCEPT_FLOW6_KEY)
  }, [playConceptScripted])

  /**
   * Mirrors handlePrompt's routing below, in the same order, and answers the one
   * question a `?flow=` embed cares about: does this chip leave the pinned demo?
   *
   * The pending-user-turn check has to come first for the same reason it does there —
   * a manual flow surfaces its next user turn as a pill, and that text can itself be a
   * conversation key. Testing the key first would hide the pill that advances the demo.
   */
  const leavesCurrentFlow = useCallback((prompt: string) => {
    if (!autoPlayFlow) return false
    if (activeFlowRef.current && findUserTurnAhead(activeFlowRef.current, prompt) !== -1) return false
    // A follow-up of this flow is a conversation key like any other. Without this, the
    // follow-up chips in flows 2, 12, 15 and friends would be filtered away and those
    // demos would dead-end after one turn. Another flow's follow-up does leave the demo.
    if (continuesFlow(autoPlayFlow, prompt)) return false
    return prompt !== autoPlayFlow && !!CONCEPT_SCRIPTED_CONVERSATIONS[prompt]
  }, [autoPlayFlow])

  const handlePrompt = useCallback((prompt: string) => {
    if (isConceptVersion) {
      // Declining an offer gets a real reply when the active flow has one authored —
      // the pill text is shared across offer flows, so the flow decides what it means.
      const declineReply = activeFlowRef.current && CONCEPT_DECLINE_REPLIES[activeFlowRef.current.key]
      if (prompt === CONCEPT_OFFER_NO && declineReply) {
        activeFlowRef.current = null
        // No pills: declining ends the thread, and the reply already says how to come back.
        // It is the offer flows' other ending, so it earns the Restart button too.
        replyToUserAction(prompt, declineReply)
        setFlowFinished(true)
        return
      }
      // Fake end-of-flow follow-ups are decorative only — no conversation behind them.
      if (CONCEPT_FAKE_FOLLOWUPS.has(prompt)) return
      // A pill that matches the active flow's pending user turn steps it forward,
      // rather than restarting a flow keyed by that same text. A later user turn counts
      // too: a panel button can be the merchant's reply to a question the script would
      // have asked first (Flow 39's Approve, pressed before "Why only those three?"), so
      // the flow skips ahead to it instead of dropping to the canned fallback.
      const flow = activeFlowRef.current
      const ahead = flow && !isAdvancingRef.current ? findUserTurnAhead(flow, prompt) : -1
      if (flow && ahead !== -1) {
        activeFlowRef.current = { ...flow, cursor: ahead }
        advanceConceptFlow()
        return
      }
      if (CONCEPT_SCRIPTED_CONVERSATIONS[prompt]) { playConceptScripted(prompt); return }
    }
    if (isEmbed && SCRIPTED_CONVERSATIONS[prompt]) { playScripted(prompt); return }
    sendMessage(prompt)
  }, [isConceptVersion, isEmbed, sendMessage, playScripted, playConceptScripted, advanceConceptFlow, replyToUserAction])

  const startNewChat = useCallback(() => {
    stopRef.current = true
    scriptStopRef.current = true
    setTextNotice(null)
    activeFlowRef.current = null
    setFlowFinished(false)
    setView("welcome")
    setMessages([])
    setChatState("idle")
    setActiveSessionId(null)
    sessionIdRef.current = newSessionId()
    setPendingBot(null)
    setError(null)
    resetDynamic()
    setDeclineReportFiltered(false)
    resetPanelViews()
  }, [])

  // Always call the hook (rules-of-hooks); expose it only when there's a flow to replay.
  const doReplayFlow = useCallback(() => {
    if (!autoPlayFlow) return
    scriptStopRef.current = true
    stopRef.current = true
    activeFlowRef.current = null
    setFlowFinished(false)
    setMessages([])
    setChatState("idle")
    setPendingBot(null)
    setError(null)
    resetDynamic()
    setClosingPanels([])
    setDeclineReportFiltered(false)
    setProactiveNotificationActive(false)
    setTextNotice(null)
    resetPanelViews()
    setTimeout(() => playConceptScripted(autoPlayFlow), 300)
  }, [autoPlayFlow])
  const replayFlow: (() => void) | null = autoPlayFlow ? doReplayFlow : null

  // `?autoplay` plays the flow on load instead of waiting for the Ask button, and
  // `startFlow` does the same on a surface with no Ask button. Without either, an embed
  // sits idle. Reuses doReplayFlow so there is one definition of "play this flow from
  // the top".
  const autoPlayedRef = useRef(false)
  useEffect(() => {
    if (!(autoPlay || startFlow) || !autoPlayFlow || autoPlayedRef.current) return
    autoPlayedRef.current = true
    doReplayFlow()
  }, [autoPlay, startFlow, autoPlayFlow, doReplayFlow])

  const resumeSession = useCallback(async (id: string) => {
    const all = await fetchSessions()
    const session = all.find((s) => s.id === id)
    if (!session) return
    stopRef.current = true
    setMessages(session.messages)
    setActiveSessionId(id)
    sessionIdRef.current = id
    setView("chat")
    setChatState("idle")
    setPendingBot(null)
    setSessions(all)
    setError(null)
  }, [])

  const deleteSessionById = useCallback(async (id: string) => {
    await removeSessionById(id)
    fetchSessions().then(setSessions)
    if (activeSessionId === id) startNewChat()
  }, [activeSessionId, startNewChat])

  // A scoped mode's own accounts live only in memory. Saving them would link them in
  // every other mode on this browser, so they are left out of what is saved.
  const scopeIds = useMemo(() => new Set((scopeAccounts ?? []).map((s) => s.id)), [scopeAccounts])
  const handleSetSources = useCallback((next: Source[]) => {
    setSourcesState(next)
    const builtIn = new Set(builtInSources.map((s) => s.id))
    persistSources(next.filter((s) => s.id !== FOUNDATION_SOURCE_ID && !builtIn.has(s.id) && !scopeIds.has(s.id)))
  }, [builtInSources, scopeIds])
  // The saved accounts, read again after one is linked, toggled or removed. The scope's
  // own accounts keep their place after the built-ins.
  const reloadSources = useCallback(() => {
    setSourcesState((prev) => {
      const next = listSources(builtInSources)
      const kept = prev.filter((s) => scopeIds.has(s.id))
      return [...next.slice(0, builtInSources.length), ...kept, ...next.slice(builtInSources.length)]
    })
  }, [builtInSources, scopeIds])

  const openSettings = useCallback(() => {
    setSettingsOpen(true)
  }, [])

  // Curated chat-column title (Figma) for the active concept conversation, else null.
  const firstUserContent = messages.find((m) => m.role === "user")?.content
  const chatTitle = isConceptVersion && firstUserContent ? (CONCEPT_CHAT_TITLES[firstUserContent] ?? null) : null

  return (
    <AskNanciContext.Provider value={{
      isEmbed, embedVariant,
      view, messages, chatState, chatTitle, sessions, activeSessionId,
      sendMessage, handlePrompt, stopAnimation, startNewChat, replayFlow, resumeSession,
      deleteSessionById,
      sources, setSources: handleSetSources, reloadSources, thinking,
      kbOpen, setKbOpen,
      marketplaceOpen, setMarketplaceOpen, marketplaceEnabled, toggleMarketplaceService, mutedMarketplaceSources, toggleMarketplaceSource, autoConnectListing,
      draft, setDraft,
      error,
      usage, currentUser, promptCategories, allQuestions,
      tokenLimitReached, setTokenLimitReached,
      settingsOpen, openSettings, setSettingsOpen,
      mobileSidebarOpen, setMobileSidebarOpen,
      shownPanelId, setShownPanelId, panelSheetDismissed, dismissPanelSheet, reopenPanelSheet, panelSheetOpen,
      onboardingOpen, setOnboardingOpen, forceOnboarding, genericBrand, tourActive, setTourActive, tourRequest, requestTour, flowFinished, autoplaying: autoPlay && !!autoPlayFlow, conversationFading, introShowing, textNotice, leavesCurrentFlow,
      isConceptVersion, catalog, scope, foundationSource, builtInSources,
      submitFormPanel, submitOfferApplication, submitStepUpPanel,
      triggerProactiveFlow, proactiveNotificationActive, activateProactiveNotification,
      closingPanels, closePanel, closeAllNewPanels, submitDisputeDraft,
      dynamicPanels, openDynamic, closeDynamicPanel, setPanelView,
      declineReportFiltered,
      submitAccountChangeDetails, goBackAccountChangeStep, confirmAccountChange, requestDepositNotify,
      panelViews, clearPanelView,
    }}>
      {children}
    </AskNanciContext.Provider>
  )
}
