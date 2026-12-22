// Scripted conversation flows for the concept demo (?mode=concept and ?mode=concept-embed).
// All flow-key constants and the conversations record live here.

import type { ConceptScriptedTurn, SheetActionData } from "../types";
import { RISK_LANDING_CONVERSATIONS } from "./risk-conversations";
// Flow 20 quotes the same spend, share and cash-back figures the offer panel does.
// Read them from the panel's data rather than retyping, so the answer and the panel
// the merchant opens seconds later can never disagree.
import { CARD_FIGURES } from "./panels/credit-card-offer";
// Flow 24 does the same with the location review figures.
import { REVIEW_TOTAL_SALES, REVIEW_TOTAL_CHANGE_PCT, REVIEW_LEADER, REVIEW_WATCH, REVIEW_LOCATIONS, WATCH_TRANSACTIONS, REVIEW_SALES_CHART, REVIEW_TREND_CHART, averageTicket } from "./panels/location-review";
// Flow 28 does the same with the Tallis figures: tonight's book and October's no-shows.
import { CARD_PER_COVER, FEES_CHARGED, NO_SHOW_COST, UNCONFIRMED_NO_SHOW_PCT, CONFIRMED_NO_SHOW_PCT, CARD_BRANDS, FEE_POLICY } from "./panels/resy-group";
import { BOOK_COVERS, BOOK_PARTIES, BOOK_PEAK, LARGE_PARTIES, TO_KNOW, CELEBRATIONS, UNCONFIRMED, UNCONFIRMED_COVERS, LARGEST_UNCONFIRMED, partiesWithReply, coversWithReply, WAITING, WAITING_GUESTS, WAIT_SUMMARY, LEFT_QUOTES, quoteFor } from "./panels/resy-tonight";
// Flow 29 does the same with Friday's figures: the move, Notify and the open tables.
import { MOVE, MOVE_TABLE, PACING_CHECK, REBOOK, NOTIFY_PARTIES, NOTIFY_GUESTS, PEAK_WINDOW, RELEASED_TABLES, AVAILABILITY, OPEN_INCREMENT, FOUR_TOP_SEAT_HOUR, HELD_EMPTY_PCT, HELD_SEAT_HOUR, POST_OPEN, STILL_OPEN } from "./panels/resy-friday";
// Flow 30 does the same with the guestbook and October's card brands.
import { GUEST, GUEST_UPDATE, SEGMENT, TOP_FIVE_TOTAL } from "./panels/resy-guests";
import { NO_SHOW_BOOKING, NO_SHOW_FEE, FEES_AFTER_CHARGE, EVENTS, EVENT_TOTALS, WINE_DINNER, NIGHT_SPEND_PER_GUEST } from "./panels/resy-deposits";
import { WEEK_REPORT, SURVEY_SUMMARY, LOW_RATINGS, FRIDAY_LOW_RATINGS, VENUES, FLAGSHIP_VENUE, MOST_NO_SHOWS, HIGHEST_RATE } from "./panels/resy-reports";
import { formatWholeCurrency } from "../../../components/shared/format";
import { inScope, type FlowScope } from "./flow-scopes";
import { CARRIER_FLOW_DEFS, CARRIER_CONVERSATIONS } from "./flows.carrier";
import { isAwaitingTurn } from "../is-awaiting-turn";
// Flow 39 quotes the order total, dates and days left that the Place Order panel shows.
import { ORDER_APPROVE, ORDER_REPLIES } from "./panels/reorder";

// ─── Flow-key constants ───────────────────────────────────────────────────────

const CONCEPT_FLOW2_PROMPT = "Show me merchant volume for this week";
export const CONCEPT_FLOW6_KEY = "__proactive__";
const CONCEPT_DETECT_WELCOME_KEY = "__detect_welcome__";

const CONCEPT_FLOW8_FOLLOWUP = "Filter to ones not contacted in the last 30 days";
export const CONCEPT_FLOW8_FINAL = "Send them all";
const CONCEPT_FLOW10_FOLLOWUP = "Open the volume trend and the settlement change side by side";
const CONCEPT_FLOW10_FOLLOWUP2 = "Who else has approved account changes for this merchant historically?";
const CONCEPT_FLOW11_QUICKWINS = "Start with the quick wins";
const CONCEPT_FLOW11_APPROVE = "Approve all except the third one";

const CONCEPT_FLOW12_PROMPT = "Show me the detection queue";
export const CONCEPT_FLOW12_CONTINUE_KEY = "__dq_continue__";
const CONCEPT_DQ_OPEN_KEY = "Yes, open it";
const CONCEPT_DQ_COASTAL_KEY = "Pull up Coastal's risk report alongside";
const CONCEPT_DQ_ESCALATE_KEY = "Escalate this one and open a risk case.";

const CONCEPT_FLOW13_PROMPT = "When's my money from the weekend hitting?";
const CONCEPT_FLOW14_PROMPT = "my fees went up this month, what happened?";
const CONCEPT_FLOW15_PROMPT = "how'd this week go vs last week?";
export const CONCEPT_FLOW15_FOLLOWUP = "nice. was there a slow day?";
const CONCEPT_FLOW16_PROMPT = "I changed banks, send my deposits to the new account";
const CONCEPT_FLOW17_PROMPT = "none of this is right, my payout is short by like 600 bucks and I don't get why";
const CONCEPT_INVENTORY_PROMPT = "What am I about to run out of?";
const CONCEPT_ADDRESS_PROMPT = "Change my business address";
const CONCEPT_CREDIT_CARD_PROMPT = "Who am I paying the most on food cost?";
const CONCEPT_BUSINESS_LOAN_PROMPT = "Do I have enough money for payroll?";
const CONCEPT_FLOW23_PROMPT = "When am I busiest?";
export const CONCEPT_FLOW23_FOLLOWUP = "and when's it dead? I want to cut a shift";
const CONCEPT_FLOW24_PROMPT = "How are my locations doing this quarter?";
const CONCEPT_FLOW24_TREND = "how did that change over the quarter?";
const CONCEPT_FLOW24_BREAKDOWN = "show me the full breakdown";
const CONCEPT_FLOW24_WATCH = "what's going on at Midtown?";
// Reading time after a chart or the panel lands, before the next question covers it.
const CONCEPT_FLOW24_READ_MS = 2500;
const CONCEPT_FLOW27_PROMPT = "Can Ask Nanci see my Resy book?";
// The connect step. ResyConnectPanel's Connect button sends this same turn, so the
// button and the chip advance the flow the same way.
export const CONCEPT_FLOW27_CONNECT = "Connect Resy";
const CONCEPT_FLOW27_CHECK = "Can you see tonight's book now?";
const CONCEPT_FLOW28_PROMPT = "How does tonight look?";
const CONCEPT_FLOW28_UNCONFIRMED = "Who hasn't confirmed?";
// The confirm step. ResyConfirmPanel's Send button sends this same turn, so the button
// and the chip advance the flow the same way.
export const CONCEPT_FLOW28_SEND = "Send it";
const CONCEPT_FLOW28_WAIT = "Door's packed. What's the wait right now?";
const CONCEPT_FLOW29_PROMPT = "The Marsh party of 6 on Friday wants 7:30 instead of 8. Can we do it?";
const CONCEPT_FLOW29_NOTIFY = "Who's on Notify for Friday?";
const CONCEPT_FLOW29_OPEN_ASK = "Open two more 8pm tables Friday.";
// Flow 29's two confirm steps. ResyChangePanel's and ResyAvailabilityPanel's buttons
// send these same turns, so each button and its chip advance the flow the same way.
export const CONCEPT_FLOW29_MOVE = "Do it.";
export const CONCEPT_FLOW29_OPEN = "Go ahead.";
const CONCEPT_FLOW30_PROMPT = "Tell me about the guest at 8:15 tonight.";
const CONCEPT_FLOW30_TAG_ASK = "Tag him as a regular, and note his wife's shellfish allergy.";
const CONCEPT_FLOW30_THANK = "Thank everyone who celebrated an anniversary with us in September.";
// Flow 30's two confirm steps. ResyGuestsPanel's and ResyOutreachPanel's buttons send
// these same turns, so each button and its chip advance the flow the same way.
export const CONCEPT_FLOW30_TAG = "Yes.";
export const CONCEPT_FLOW30_SEND = "Send.";
const CONCEPT_FLOW31_PROMPT = "Did we charge the no-show fee for last night's 7:30 four-top?";
const CONCEPT_FLOW31_DISPUTE = "If they dispute it, are we covered?";
const CONCEPT_FLOW31_EVENTS = "How many seats are left for the wine dinner?";
// Flow 31's confirm step. ResyFeePanel's Charge button sends this same turn, so the
// button and the chip advance the flow the same way.
export const CONCEPT_FLOW31_CHARGE = "Charge it.";
const CONCEPT_FLOW32_PROMPT = "How did covers and turn times compare to last week?";
const CONCEPT_FLOW32_SURVEYS = "Any bad feedback this week?";
const CONCEPT_FLOW32_LOCATIONS = "Which location had the most no-shows in October?";
// Flow 39: the merchant asks, so the key is a real prompt. Paying happens only through
// the panel's button (ORDER_APPROVE), never a chat pill — see PlaceOrderPanel.
const CONCEPT_ORDER_PROMPT = "Can you order what I'm running low on?";
const CONCEPT_ORDER_WHY = "Why only those three?";
const CONCEPT_ORDER_AUTO_YES = "Yes, turn on automatic ordering";
const CONCEPT_ORDER_AUTO_NO = "No, keep approving each order";
// Both offer flows share the same accept/decline pills (matched per-active-flow, so
// reuse is safe). "No, ignore for now" is decorative — registered as a fake follow-up.
const CONCEPT_OFFER_YES = "Yes, show me";
export const CONCEPT_OFFER_NO = "No, ignore for now";

// Destination card id — an internal key, never sent as a prompt (see FlowDef.destination).
const CONCEPT_MARKETPLACE_KEY = "__marketplace__";

// Declining an offer isn't a dead end: the flow that made the offer gets the last
// word, restating the problem that is still there. Keyed by flow prompt because both
// offer flows share the same "No, ignore for now" pill. A flow with no entry here
// keeps the old no-op behavior (see CONCEPT_FAKE_FOLLOWUPS).
export const CONCEPT_DECLINE_REPLIES: Record<string, string> = {
  [CONCEPT_CREDIT_CARD_PROMPT]:
    "Got it. If you want to look later, just ask me for offers or say \"what could I be earning on Sysco?\" and I'll pull it back up.",
  [CONCEPT_BUSINESS_LOAN_PROMPT]:
    "Understood. Just so you're not caught out: you're still projected $4,230 short Friday. If something changes or you want to see options, ask me for financing anytime.",
};

// What Nanci says after a panel submit. The panel makes the state change; this is
// the reply that lands in the chat about it. Keyed by the action rather than the
// panel, because one panel can have more than one submit (see account-change).
export const CONCEPT_PANEL_REPLIES = {
  bankAccountUpdated:
    "Done — your deposit bank account has been updated. Changes take effect within 1–2 business days.",
  stepUpConfirmed:
    "New account confirmed and submitted. Micro-deposits will arrive in 1–2 business days — I'll notify you when they're ready to verify. Deposits continue to your current account until then.",
  disputeSubmitted:
    "Submitted to the processor. Case status updated to Dispute Filed. Next deadline: processor response due May 28.",
  depositNotifyOn:
    "Done. You'll get a notification when Sunday's batch funds.",
  accountChangeVerify:
    "Routing number checks out to First National. This is a financial change, so I'll verify it's you first — I've sent a 6-digit code to your email teresawalker@example.com. Enter it to confirm.",
  accountChangeSubmitted:
    "Request submitted at 3:40 PM. A confirmation was sent to the email teresawalker@example.com. Deposits continue going to your current account until the new one is verified — typically within 1–2 business days. I'll notify you once it's active.",
};

// Curated conversation titles (chat-column header + sidebar item). Figma shows a
// summarized title, not the raw first prompt. Keyed by the flow's opening prompt;
// add entries here as each flow's Figma frame specifies a title.
//
// Deliberately empty: flows 20 and 21 were the only two with titles, which made them
// the odd ones out against every other flow. The mechanism stays for when a Figma
// frame calls for one — an entry here is all it takes.
export const CONCEPT_CHAT_TITLES: Record<string, string> = {
  // Figma (Flow 24b, built as flow 39 on this branch) titles the chat from the merchant's question.
  [CONCEPT_ORDER_PROMPT]: "Order Supplies Running Low",
};

// Fake end-of-flow follow-up questions — shown for realism only, with no scripted
// conversation behind them. Clicking one is a no-op (see CONCEPT_FAKE_FOLLOWUPS).
const CONCEPT_FLOW5_FOLLOWUPS = ["Show yesterday's summary", "Break down my spending", "Check payroll affordability"];

/** The last question of flow 13. The panel's notify button asks it too. */
export const CONCEPT_FLOW13_NOTIFY = "Yes, do that";
const CONCEPT_FLOW13_FOLLOWUPS = ["Investigate payout discrepancy", "Compare this week vs last week", "Review this month's fee changes", "Update deposit bank account"];

const CONCEPT_FLOW14_FOLLOWUPS = ["Investigate payout discrepancy", "Compare this week vs last week", "Check weekend deposit timing"];

const CONCEPT_FLOW15_FOLLOWUPS_FAKE = ["Check weekend deposit timing", "Review this month's fee changes", "Investigate payout discrepancy"];

export const CONCEPT_FLOW16_FOLLOWUPS = ["Check weekend deposit timing", "Investigate payout discrepancy", "Update phone number", "Compare this week vs last week"];

const CONCEPT_FLOW18_FOLLOWUPS = ["Compare this week vs last week", "Review this month's fee changes"];

const CONCEPT_FLOW19_FOLLOWUPS = ["Update payment processor MID", "Update deposit bank account"];

const CONCEPT_FLOW23_FOLLOWUPS_FAKE = ["Check weekend deposit timing", "Compare this week vs last week", "Check what's running low", "how's the Italian combo doing this month?"];

const CONCEPT_FLOW24_FOLLOWUPS_FAKE = ["Compare Midtown to last year", "Who's on shift at Midtown this week?", "Check what's running low"];

// Every fake follow-up across flows — handlePrompt treats these as no-op decoration.
// Add each flow's follow-up array here as the treatment rolls out.
// Flow 6 (proactive auto-play): decorative "road not taken" pills on non-final turns.
// The flow auto-advances down its scripted branch, so these are never the real path —
// register them as fake so a click is a no-op instead of falling through to sendMessage.
const CONCEPT_FLOW6_FOLLOWUPS_FAKE = ["Show my statement", "Show me the transaction"];

export const CONCEPT_FAKE_FOLLOWUPS = new Set<string>([
  CONCEPT_OFFER_NO,
  // Flow 39: the road not taken at the automatic-ordering offer.
  CONCEPT_ORDER_AUTO_NO,
  ...CONCEPT_FLOW5_FOLLOWUPS,
  ...CONCEPT_FLOW6_FOLLOWUPS_FAKE,
  ...CONCEPT_FLOW13_FOLLOWUPS,
  ...CONCEPT_FLOW14_FOLLOWUPS,
  ...CONCEPT_FLOW15_FOLLOWUPS_FAKE,
  ...CONCEPT_FLOW16_FOLLOWUPS,
  ...CONCEPT_FLOW18_FOLLOWUPS,
  ...CONCEPT_FLOW19_FOLLOWUPS,
  ...CONCEPT_FLOW23_FOLLOWUPS_FAKE,
  ...CONCEPT_FLOW24_FOLLOWUPS_FAKE,
]);

// ─── Flow registry — single source of truth for showcased flows ──────────────
// One record per welcome-view card. The slug map, the trigger-prompt list, and
// the welcome cards all derive from this: add a flow here (+ its conversation
// below) and it lights up everywhere. `num` is display order; `slug` is the embed
// ?flow=<n> entry (independent of num); `altEntries` are extra embed entry points
// into the same flow (e.g. the Detection greeting).
export interface FlowDef {
  num: number;
  title: string;
  badge: string;
  description: string;
  section: "pattern" | "merchant";
  key: string; // conversation key (also the "Try it" prompt unless proactive)
  proactive?: boolean; // Nanci speaks first, so `key` is an id and not a prompt; excluded from CONCEPT_ALL_PROMPTS. The catalog card shows "Simulate login"; a scoped card plays the flow.
  slug?: string; // ?mode=concept-embed&flow=<slug>
  altEntries?: { slug: string; key: string }[]; // additional embed entries into this flow
  followups?: string[]; // continuation keys kept in-session (derive CONCEPT_NO_RESET_PROMPTS)
  keepSession?: boolean; // this flow's own key is reachable mid-session — don't reset on it
  manual?: boolean; // step one turn per pill click instead of auto-playing the script
  loop?: boolean; // under ?autoplay, rewind the screen at the end and play again
  // A destination card opens a surface instead of playing a conversation. Its `key`
  // is an internal id, not a prompt, so it stays out of the trigger-prompt lists.
  destination?: "marketplace";
  // Shown only in the mode with this scope, which in turn shows only these flows.
  scope?: FlowScope;
  // The churn cause a carrier story answers and the metric it moves, shown on its card.
  churn?: { cause: string; metric: string };
}

export const FLOW_DEFS: FlowDef[] = [
  // ── Interaction patterns ──
  { num: 1, section: "pattern", title: "Simple Update", badge: "Chat only", key: "Update my phone number", slug: "1", description: "Update a phone number — AI confirms and shows an audit record." },
  {
    num: 2,
    section: "pattern",
    title: "Data Lookup",
    badge: "Chat + panel",
    key: CONCEPT_FLOW2_PROMPT,
    slug: "2",
    description: "Merchant volume table opens in a side panel, sortable by column.",
  },
  {
    num: 3,
    section: "pattern",
    title: "Panel as Form",
    badge: "Chat + form",
    key: "Change my deposit bank account",
    description: "Pre-filled bank account form — submit from the panel, AI confirms.",
  },
  {
    num: 4,
    section: "pattern",
    title: "Step-up Auth",
    badge: "Multi-step",
    key: "I need to change my deposit account to a new bank",
    description: "Financial change requires identity verification before the form unlocks.",
  },
  {
    num: 6,
    section: "pattern",
    title: "Proactive Surfacing",
    badge: "AI-initiated",
    key: CONCEPT_FLOW6_KEY,
    slug: "6",
    proactive: true,
    keepSession: true,
    description: "AI speaks first on login — flags a held batch and opens the detail panel.",
  },
  {
    num: 7,
    section: "pattern",
    title: "Case Management",
    badge: "ISO · Multi-panel",
    key: "Pull up the case for Oak Street Coffee",
    description: "Service agent works a chargeback — case, transaction, and dispute draft open side by side.",
  },
  {
    num: 8,
    section: "pattern",
    title: "Bulk Action",
    badge: "Bulk · Multi-panel",
    key: "Show me merchants with decline rates above 15% last week",
    followups: [CONCEPT_FLOW8_FOLLOWUP, CONCEPT_FLOW8_FINAL, "Draft an outreach email for all of them"],
    description: "Analyst targets high-decline merchants — filtered table, email draft, and bulk send in chat.",
  },
  {
    num: 10,
    section: "pattern",
    title: "Risk Investigation",
    badge: "Risk · Multi-panel",
    key: "Show me everything unusual about Bayside Imports in the last 90 days",
    followups: [CONCEPT_FLOW10_FOLLOWUP, CONCEPT_FLOW10_FOLLOWUP2, "Yes, and put a temporary funding hold on the account"],
    description: "Risk analyst investigates a suspicious merchant — AI flags anomalies, panels open as evidence.",
  },
  {
    num: 11,
    section: "pattern",
    title: "Work Queue",
    badge: "ISO · Queue",
    key: "Show me my work queue",
    keepSession: true,
    followups: [CONCEPT_FLOW11_QUICKWINS, CONCEPT_FLOW11_APPROVE, "Now show me the Processor X cases", "Yes, send the template and mark them"],
    description: "AI triages 47 cases on login — batch approvals, grouped issue, email template in one flow.",
  },
  {
    num: 12,
    section: "pattern",
    title: "Detection Queue",
    badge: "Risk · Looping",
    key: CONCEPT_FLOW12_PROMPT,
    slug: "12",
    altEntries: [{ slug: "11", key: CONCEPT_DETECT_WELCOME_KEY }],
    followups: [CONCEPT_FLOW12_CONTINUE_KEY, CONCEPT_DQ_OPEN_KEY, CONCEPT_DQ_COASTAL_KEY, CONCEPT_DQ_ESCALATE_KEY],
    description: "Risk analyst works a Detection Queue assignment — Barometer Report, risk profile, and case escalation open side by side.",
  },
  {
    num: 24,
    section: "pattern",
    title: "Mobile Adaptation",
    badge: "Phone",
    key: CONCEPT_FLOW24_PROMPT,
    slug: "24",
    loop: true,
    followups: [CONCEPT_FLOW24_WATCH],
    description: "Two charts in the conversation, then one panel with every element the mobile checklist covers: period tabs that become a dropdown, a table that scrolls under a fade, and a dialog with a text field. Open it at phone width.",
  },

  // ── Merchant money questions ──
  {
    num: 13,
    section: "merchant",
    title: "Deposit Tracker",
    badge: "Deposits",
    key: CONCEPT_FLOW13_PROMPT,
    slug: "13",
    description: "Pending batches with a held-transaction explainer — the AI reasons about why, not just a status label.",
  },
  {
    num: 14,
    section: "merchant",
    title: "Fee Change Explainer",
    badge: "Fees",
    key: CONCEPT_FLOW14_PROMPT,
    slug: "14",
    description: "Statement went up — AI attributes the delta to volume, then chains into the one real exception.",
  },
  {
    num: 15,
    section: "merchant",
    title: "Sales Snapshot",
    badge: "Sales",
    key: CONCEPT_FLOW15_PROMPT,
    slug: "15",
    followups: [CONCEPT_FLOW15_FOLLOWUP],
    description: "Week-over-week sales with an AI-authored driver line and a same-panel drill-in.",
  },
  {
    num: 16,
    section: "merchant",
    title: "Account Change",
    badge: "Secure Authorization",
    key: CONCEPT_FLOW16_PROMPT,
    slug: "16",
    description: "Bank account change submitted as a verified request, not applied directly — the guardrail-write reference pattern.",
  },
  {
    num: 19,
    section: "merchant",
    title: "Address Change",
    badge: "Account Maintenance",
    key: CONCEPT_ADDRESS_PROMPT,
    slug: "19",
    description: "A business address change, confirmed on an inline map — Nanci shows the current and new locations, then submits it as a request rather than editing your account directly.",
  },
  {
    num: 17,
    section: "merchant",
    title: "Escalation",
    badge: "Payouts",
    key: CONCEPT_FLOW17_PROMPT,
    slug: "17",
    description: "AI can't resolve a payout shortfall — hands off to a human with the batch context already attached, never a dead end.",
  },
  {
    num: 18,
    section: "merchant",
    title: "Running Low",
    badge: "Inventory",
    key: CONCEPT_INVENTORY_PROMPT,
    slug: "18",
    description: "Raw count is the wrong sort — Nanci divides stock by how fast it sells, so 8 lb of mozzarella outranks 40 ciabatta rolls.",
  },
  {
    num: 5,
    section: "merchant",
    title: "Error Recovery",
    badge: "Escalation",
    key: "Can I get a new merchant ID?",
    slug: "5",
    followups: ["Update my business name"],
    description: "AI can't change a MID — diagnoses intent, offers alternatives via chips.",
  },
  {
    num: 20,
    section: "merchant",
    title: "Credit Card Offer",
    badge: "Financing",
    key: CONCEPT_CREDIT_CARD_PROMPT,
    slug: "20",
    description: "A vendor-spend spike leads into a ranked business-card list — tap any card to submit a pre-filled application, sent as a request rather than an instant approval.",
  },
  {
    num: 21,
    section: "merchant",
    title: "Business Loan Offer",
    badge: "Financing",
    key: CONCEPT_BUSINESS_LOAN_PROMPT,
    slug: "21",
    description: "A projected payroll shortfall leads into a ranked lender list — tap any option to submit a pre-filled application, handed off to the account services team for review.",
  },
  {
    num: 22,
    section: "merchant",
    title: "Service Marketplace",
    badge: "Destination",
    key: CONCEPT_MARKETPLACE_KEY,
    destination: "marketplace",
    description: "Add-ons and integrations that extend Ask Nanci — browse, search and enable services. A destination, not a conversation: the card opens it directly.",
  },
  {
    num: 23,
    section: "merchant",
    title: "Busiest Times",
    badge: "Staffing",
    key: CONCEPT_FLOW23_PROMPT,
    slug: "23",
    followups: [CONCEPT_FLOW23_FOLLOWUP],
    description: "A day-by-hour sales heatmap finds the peaks — the follow-up ranks the quietest window, the safe place to cut a shift.",
  },
  {
    num: 28,
    section: "merchant",
    title: "Tonight's service",
    badge: "Resy",
    key: CONCEPT_FLOW28_PROMPT,
    slug: "28",
    scope: "resy",
    description: "Saturday at the Tallis flagship: tonight's book, the parties who haven't confirmed and what no-shows cost, Resy's follow-up sent with your OK, then the walk-in wait at 7:40pm. A concept: no Resy connection exists.",
  },
  {
    num: 29,
    section: "merchant",
    title: "Filling the book",
    badge: "Resy",
    key: CONCEPT_FLOW29_PROMPT,
    slug: "29",
    scope: "resy",
    description: "Next Friday at the Tallis flagship: a party moved with your OK frees a six-top, Resy's Notify refills it, and the demand left over makes the case for opening two held four-tops, priced per seat-hour after card fees. A concept: no Resy connection exists.",
  },
  {
    num: 30,
    section: "merchant",
    title: "Know your guests",
    badge: "Resy",
    key: CONCEPT_FLOW30_PROMPT,
    slug: "30",
    scope: "resy",
    description: "Saturday at the Tallis flagship: the guest at 8:15 and the cards he pays with, a Regular tag and an allergy note saved with your OK, then a thank-you to September's anniversary guests, sent with your OK. A concept: no Resy connection exists.",
  },
  {
    num: 31,
    section: "merchant",
    title: "No-show fees and events",
    badge: "Resy",
    key: CONCEPT_FLOW31_PROMPT,
    slug: "31",
    scope: "resy",
    description: "Saturday at the Tallis flagship: last night's no-show fee charged with your OK, the evidence pack if the guest disputes it, then the seats left across three ticketed events and how each kind of money reaches your bank. A concept: no Resy connection exists.",
  },
  {
    num: 32,
    section: "merchant",
    title: "How we're doing",
    badge: "Resy",
    key: CONCEPT_FLOW32_PROMPT,
    slug: "32",
    scope: "resy",
    description: "Saturday at the Tallis group: last week against the week before from Resy and card sales, the private survey responses that rated two stars or less, then no-shows by location in October so far. Read-only. A concept: no Resy connection exists.",
  },
  {
    num: 27,
    section: "merchant",
    title: "Connect Resy",
    badge: "Resy",
    key: CONCEPT_FLOW27_PROMPT,
    slug: "27",
    scope: "resy",
    description: "Ask whether Nanci can see your Resy book. The Marketplace listing for Resy opens beside the chat, and Connect there links the account.",
  },
  // The carrier stories, scoped to ?mode=carrier.
  ...CARRIER_FLOW_DEFS,
  {
    num: 39,
    section: "merchant",
    title: "Place Order",
    badge: "Purchasing",
    key: CONCEPT_ORDER_PROMPT,
    slug: "39",
    description: "The merchant asks Ask Nanci to order what is running low. Ask Nanci drafts an order for only the items that will not last until the next delivery, and pays only after the merchant approves.",
  },
];

// Derived — do not hand-maintain; add to FLOW_DEFS above instead.
// ?mode=concept-embed&flow=<slug> → conversation key.
export const CONCEPT_FLOW_SLUGS: Record<string, string> = Object.fromEntries(
  FLOW_DEFS.flatMap((f) => [...(f.slug ? [[f.slug, f.key] as [string, string]] : []), ...(f.altEntries?.map((e) => [e.slug, e.key] as [string, string]) ?? [])]),
);

// Per-flow embed layout overrides (?mode=concept-embed&flow=<slug>). Default
// concept-embed is the sidebar-less compact chat widget; a flow listed here opts
// into the full app shell (sidebar + standard welcome page) instead. Extend per flow.
interface ConceptEmbedLayout {
  fullApp: boolean; // render Sidebar + standard WelcomeView instead of the compact widget
  openMarketplace?: boolean; // auto-open the Service Marketplace panel on load
  autoConnect?: string; // under ?autoplay, open this listing and connect it
}
export const CONCEPT_EMBED_FLOW_LAYOUTS: Record<string, ConceptEmbedLayout> = {
  // Merchant Service Marketplace. Under ?autoplay the panel opens on load — autoplay
  // means nobody is driving, so waiting for a click on the sidebar banner would leave
  // the embed sitting on the welcome screen showing none of what the flow is about.
  "22": { fullApp: true, openMarketplace: true },
  // Connect Resy opens in the full app, so the Resy listing sits beside the chat.
  "27": { fullApp: true },
};

// Flows that a typed or clicked prompt can start, by card number, narrowed by `keep`.
// Proactive and destination flows have no prompt.
const triggerFlows = (keep: (f: FlowDef) => boolean) =>
  FLOW_DEFS.filter((f) => !f.proactive && !f.destination && keep(f)).sort((a, b) => a.num - b.num);

// Every trigger prompt across every scope: the list check-flows resolves. Routing goes
// through CONCEPT_FLOW_SLUGS and the scripted conversations, not through this list.
// Suggestion surfaces use promptsInScope instead, so one mode never offers another's.
export const CONCEPT_ALL_PROMPTS = triggerFlows(() => true).map((f) => f.key);

// Trigger prompts for one scope (null is the unscoped demo), by card number. With
// `followups`, each flow's continuation prompts follow its own: the question lists.
export function promptsInScope(scope: FlowScope | null, { followups = false } = {}): string[] {
  return triggerFlows(inScope(scope)).flatMap((f) => [f.key, ...(followups ? f.followups ?? [] : [])]);
}

// Unscoped merchant-money prompts, ascending. End-of-flow chips suggest sibling flows
// in the same group. Flow 17 plays only unscoped, so a scoped flow is never a sibling.
const CONCEPT_MERCHANT_PROMPTS = triggerFlows((f) => f.section === "merchant" && inScope(null)(f)).map((f) => f.key);

const otherMerchantPrompts = (self: string) => CONCEPT_MERCHANT_PROMPTS.filter((k) => k !== self);

// Derived — a prompt that continues an in-progress flow must not reset the session.
// Owned by each flow via `keepSession` (its own key) + `followups` (continuation keys).
export const CONCEPT_NO_RESET_PROMPTS = new Set<string>([...FLOW_DEFS.filter((f) => f.keepSession).map((f) => f.key), ...FLOW_DEFS.flatMap((f) => f.followups ?? [])]);

/**
 * Whether a prompt carries on the flow a link is pinned to, rather than another flow: one
 * of its follow-ups, or a chip its own script leads to. Flow 6 leads into the work queue.
 */
export function continuesFlow(flowKey: string, prompt: string): boolean {
  const flow = FLOW_DEFS.find((f) => f.key === flowKey || f.altEntries?.some((e) => e.key === flowKey));
  const reached = new Set([flowKey, ...(flow?.followups ?? [])]);
  // A Set keeps growing while it is walked, so this follows every chip to its end.
  for (const key of reached) {
    for (const chip of CONCEPT_SCRIPTED_CONVERSATIONS[key]?.flatMap((t) => t.suggestions ?? []) ?? []) {
      if (CONCEPT_NO_RESET_PROMPTS.has(chip)) reached.add(chip);
    }
  }
  return prompt !== flowKey && reached.has(prompt);
}

// Flows that step one turn per suggestion-pill click instead of auto-playing.
// Defaults to the Merchant Money section; a flow's `manual` prop overrides it.
// Includes each flow's followup/alt-entry keys so continuations step too.
export const CONCEPT_MANUAL_PROMPTS = new Set<string>(
  FLOW_DEFS.filter((f) => !f.destination && (f.manual ?? f.section === "merchant")).flatMap((f) => [f.key, ...(f.followups ?? []), ...(f.altEntries?.map((e) => e.key) ?? [])]),
);

// Flows that play again instead of stopping, for a demo left running on a screen.
// Only under ?autoplay: a flow someone opened themselves ends where its script ends.
export const CONCEPT_LOOP_PROMPTS = new Set<string>(FLOW_DEFS.filter((f) => f.loop).map((f) => f.key));

// ─── Sheet action data (populated at module load) ─────────────────────────────

const FLOW1_SHEET: SheetActionData = {
  field: "Phone Number",
  fromValue: "(512) 334-7821",
  toValue: "(415) 867-5309",
  timestamp: new Date().toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }),
  status: "completed",
  iconKind: "phone",
};

const FLOW5_SHEET: SheetActionData = {
  field: "Business Name",
  fromValue: "Walker's Books",
  toValue: "Walker Bistro",
  timestamp: "Today, 11:20 AM",
  status: "submitted",
  reference: "NAME-4416",
  sentTo: "Merchant Support team",
  iconKind: "name",
};

const FLOW19_SHEET: SheetActionData = {
  field: "Business Address",
  fromValue: "142 Oak Street, Austin, TX 78701",
  toValue: "1100 S Congress Ave, Austin, TX 78704",
  timestamp: "Today, 2:14 PM",
  status: "submitted",
  reference: "AD-3307",
  sentTo: "Account Services team",
  iconKind: "address",
};

// ─── Scripted conversations ───────────────────────────────────────────────────

// Flow 28 speaks small counts as words, the way an owner would hear them.
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
export const spellCount = (n: number) => NUMBER_WORDS[n] ?? String(n);
const ORDINAL_WORDS = ["zeroth", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth"];
const spellOrdinal = (n: number) => ORDINAL_WORDS[n] ?? `${n}th`;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const joinNames = (names: string[]) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names.join(""));
const FLOW28_CANCELLED = partiesWithReply("cancelled")[0];
// The answer that offers the follow-up. Flow 28 waits on "Send it" only while it is the
// last thing in the chat.
const FLOW28_ASK_TO_SEND = `${capitalize(spellCount(UNCONFIRMED.length))} parties, ${UNCONFIRMED_COVERS} covers, didn't answer yesterday's 4pm confirmation text, including the ${LARGEST_UNCONFIRMED.time} party of ${LARGEST_UNCONFIRMED.party}. It matters: in October, ${UNCONFIRMED_NO_SHOW_PCT}% of unconfirmed covers didn't show against ${CONFIRMED_NO_SHOW_PCT}% of confirmed ones, and no-shows have cost you ${formatWholeCurrency(NO_SHOW_COST)} at your ${formatWholeCurrency(CARD_PER_COVER)} a cover, with ${formatWholeCurrency(FEES_CHARGED)} back in fees. Want me to send Resy's confirmation follow-up to these ${spellCount(UNCONFIRMED.length)} now?`;

const FLOW27_ASK_TO_CONNECT = "Yes, but you have to connect Resy first. Right now I can only see your card sales. Connect it from the listing and I can read your book, waitlist, Notify list, guestbook, events and surveys. Want me to connect it now?";

/** True while flow 27 is parked on its connect step: idle, with the offer as the last message. */
export const isAwaitingFlow27Connect = (messages: { role: string; content: string }[], chatState: string) => isAwaitingTurn(messages, chatState, FLOW27_ASK_TO_CONNECT);

/** True while flow 28 is parked on its confirm step: idle, with the offer as the last message. */
export const isAwaitingFlow28Send = (messages: { role: string; content: string }[], chatState: string) => isAwaitingTurn(messages, chatState, FLOW28_ASK_TO_SEND);

export const tableList = (tables: number[]) => joinNames(tables.map((t) => `T${t}`));
// The answers that offer flow 29's two changes. Each confirm waits on its turn only
// while its offer is the last thing in the chat.
const FLOW29_ASK_TO_MOVE = `Yes. Table ${MOVE.to.table} frees at ${MOVE_TABLE.frees} when its ${MOVE_TABLE.earlier} party turns, and ${PACING_CHECK.time} has room in your pacing, ${PACING_CHECK.before} of ${PACING_CHECK.cap}. Moving them also frees their ${MOVE.from.time} ${spellCount(MOVE.party)}-top.`;
const FLOW29_ASK_TO_OPEN = `I can release ${tableList(RELEASED_TABLES)}, the four-tops you keep back for walk-ins, and lift ${OPEN_INCREMENT} pacing from ${AVAILABILITY.pacing.before} to ${AVAILABILITY.pacing.after} covers. Booked, a Friday four-top earns you ${formatWholeCurrency(FOUR_TOP_SEAT_HOUR)} a seat-hour after card fees. Held for walk-ins at 8, those two sat empty ${HELD_EMPTY_PCT}% of the time, which works out to ${formatWholeCurrency(Math.round(HELD_SEAT_HOUR))}.`;

/** True while flow 29 is parked on its move confirm, with the move offer as the last message. */
export const isAwaitingFlow29Move = (messages: { role: string; content: string }[], chatState: string) => isAwaitingTurn(messages, chatState, FLOW29_ASK_TO_MOVE);
/** True while flow 29 is parked on its open-tables confirm, with that offer as the last message. */
export const isAwaitingFlow29Open = (messages: { role: string; content: string }[], chatState: string) => isAwaitingTurn(messages, chatState, FLOW29_ASK_TO_OPEN);

// The answers that offer flow 30's two changes. Each confirm waits on its turn only
// while its offer is the last thing in the chat.
const FLOW30_ASK_TO_TAG = `Add the tag ${GUEST_UPDATE.tag} and the guest note '${GUEST_UPDATE.note}' to ${GUEST.name}'s profile, so it shows on every future booking. I'll also put it on tonight's visit note so the kitchen sees it at ${GUEST.time}. OK?`;
const FLOW30_ASK_TO_SEND = `${SEGMENT.parties} parties marked an anniversary in ${SEGMENT.month}, and ${SEGMENT.emailable} can be emailed. Your five biggest spenders among them have spent ${formatWholeCurrency(TOP_FIVE_TOTAL)} with us, and ${SEGMENT.amex} of the ${SEGMENT.matched} whose checks I could match paid with an Amex that night. Here's a draft, sent from Tallis through Resy, with no offer unless you want one.`;

/** True while flow 30 is parked on its tag-and-note confirm, with that offer as the last message. */
export const isAwaitingFlow30Tag = (messages: { role: string; content: string }[], chatState: string) => isAwaitingTurn(messages, chatState, FLOW30_ASK_TO_TAG);
/** True while flow 30 is parked on its send confirm, with the draft as the last message. */
export const isAwaitingFlow30Send = (messages: { role: string; content: string }[], chatState: string) => isAwaitingTurn(messages, chatState, FLOW30_ASK_TO_SEND);

// The answer that offers flow 31's charge. The confirm waits on its turn only while the
// offer is the last thing in the chat.
const FLOW31_ASK_TO_CHARGE = `Not yet. The ${NO_SHOW_BOOKING.guest} party booked under your ${formatWholeCurrency(FEE_POLICY.perGuest)}-a-guest policy, confirmed by text on Thursday and never arrived, so ${formatWholeCurrency(NO_SHOW_FEE)} is eligible in Resy. Want me to charge the card on file?`;

/** True while flow 31 is parked on its charge confirm, with the offer as the last message. */
export const isAwaitingFlow31Charge = (messages: { role: string; content: string }[], chatState: string) => isAwaitingTurn(messages, chatState, FLOW31_ASK_TO_CHARGE);

// Flow 32 reads only. Each answer names the window it covers, so "last week" and
// "October" never mean more than the data behind them.
const { covers: W_COVERS, turn: W_TURN, cardSales: W_SALES, cancellations: W_CANCELLED, repeatPct: W_REPEAT, amexShare: W_AMEX } = WEEK_REPORT;
const FLOW32_WEEK = `Up. ${W_COVERS.latest.toLocaleString("en-US")} covers against ${W_COVERS.prior.toLocaleString("en-US")}, ${W_COVERS.changePct}% more, and tables turned ${W_TURN.minutesFaster} minutes faster at ${W_TURN.latest}. Cancellations fell from ${W_CANCELLED.prior} to ${W_CANCELLED.latest}, and ${W_REPEAT.latest}% of parties were repeat guests, up from ${W_REPEAT.prior}%. Card sales rose ${W_SALES.changePct}% to ${formatWholeCurrency(W_SALES.latest)}, with Amex cards at ${W_AMEX.latest}% of it.`;
const FRIDAY_TIMES = FRIDAY_LOW_RATINGS.map((r) => r.time.replace(" PM", ""));
const FLOW32_SURVEYS = `${capitalize(spellCount(LOW_RATINGS.length))} of ${SURVEY_SUMMARY.responses} survey responses rated ${spellCount(SURVEY_SUMMARY.lowAtMost)} stars or less, against a ${SURVEY_SUMMARY.average} average. ${capitalize(spellCount(FRIDAY_LOW_RATINGS.length))} of them were Friday's ${FRIDAY_TIMES.join(" and ")} tables, both about waiting 20-plus minutes past the booking, and the third said the back room was too loud last Saturday. Both Friday guests are returning, on their ${FRIDAY_LOW_RATINGS.map((r) => spellOrdinal(r.visits)).join(" and ")} visits. Worth watching now that next Friday has ${spellCount(RELEASED_TABLES.length)} more ${OPEN_INCREMENT} four-tops.`;
// "Here" is the flagship; the third venue is whichever is neither it nor the highest rate.
const [THIRD_VENUE] = VENUES.filter((v) => v !== FLAGSHIP_VENUE && v !== HIGHEST_RATE);
const FEES_BACK = HIGHEST_RATE.fees === 0
  ? `${HIGHEST_RATE.short} charges no fee, so none of that came back. A card-on-file fee like yours would recover part of it.`
  : `${HIGHEST_RATE.short} has charged ${formatWholeCurrency(HIGHEST_RATE.fees)} in fees.`;
const FLOW32_LOCATIONS = `By count, ${MOST_NO_SHOWS.name}, with ${MOST_NO_SHOWS.noShows} covers so far. By rate it's ${HIGHEST_RATE.name} at ${HIGHEST_RATE.ratePct}%, against ${FLAGSHIP_VENUE.ratePct}% here and ${THIRD_VENUE.ratePct}% at ${THIRD_VENUE.name}. That cost ${HIGHEST_RATE.short} ${formatWholeCurrency(HIGHEST_RATE.cost)} at its ${formatWholeCurrency(HIGHEST_RATE.perCover)} a cover. ${FEES_BACK}`;

export const CONCEPT_SCRIPTED_CONVERSATIONS: Record<string, ConceptScriptedTurn[]> = {
  // Aperia Risk theme — landing quick-action / Nanci's-take chat answers.
  ...RISK_LANDING_CONVERSATIONS,
  // ── Flow 1: Simple Update ─────────────────────────────────────────────────
  "Update my phone number": [
    { role: "user", content: "Update my phone number" },
    { role: "assistant", content: "No problem. Your current phone number on file is (512) 334-7821, used for account verification and support callbacks.\n\nWhat's the new number you'd like to use?" },
    { role: "user", content: "(415) 867-5309" },
    { role: "assistant", content: "To confirm — updating your contact number from (512) 334-7821 to (415) 867-5309. Correct?" },
    { role: "user", content: "That's right." },
    {
      role: "assistant",
      content: "Done — phone number updated to (415) 867-5309. If you ever need to verify your account, that's the number we'll use going forward.",
      sheetAction: FLOW1_SHEET,
      suggestions: ["Change my deposit bank account", "Pull up the case for Oak Street Coffee"],
    },
  ],

  // ── Flow 2: Data Lookup ───────────────────────────────────────────────────
  [CONCEPT_FLOW2_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW2_PROMPT },
    {
      role: "assistant",
      content: "Here's your merchant volume for the week of May 15–21. I've opened the full breakdown in the panel — you can sort by any column.",
      panel: "merchant-volume",
      pauseAfter: 800,
    },
  ],

  // ── Flow 3: Panel-as-form ─────────────────────────────────────────────────
  "Change my deposit bank account": [
    { role: "user", content: "Change my deposit bank account" },
    { role: "assistant", content: "Sure. I've pulled up your current deposit account details in the panel. Review and update as needed, then hit Submit." },
    { role: "assistant", content: "Your current deposit account on file: routing •••• 4892, account •••• 7823 (Checking).", panel: "bank-account-form" },
  ],

  // ── Flow 4: Step-up Auth ──────────────────────────────────────────────────
  "I need to change my deposit account to a new bank": [
    { role: "user", content: "I need to change my deposit account to a new bank" },
    {
      role: "assistant",
      content: "That's a financial change — I'll need to verify it's you first. Sending a 6-digit code to your phone ending in 0142. Enter it in the panel when you have it.",
      panel: "step-up-auth",
    },
    { role: "user", content: "Done" },
    {
      role: "assistant",
      content: "Verified. Enter your new bank account details in the panel — routing number, account number, and account type.",
      panel: "step-up-auth",
      view: "2",
    },
    { role: "user", content: "Submitted" },
    {
      role: "assistant",
      content: "Review your new account details in the panel and confirm when ready.",
      panel: "step-up-auth",
      view: "3",
    },
  ],

  // ── Flow 5: Error Recovery ────────────────────────────────────────────────
  "Can I get a new merchant ID?": [
    { role: "user", content: "Can I get a new merchant ID?" },
    {
      role: "assistant",
      content:
        "That's one thing I can't change — your merchant ID is assigned by your payment processor when the account is set up, so a new one would mean a whole new application. But if what you're really after is a different business name on your receipts and statements, that I can update for you right now.",
      suggestions: ["Update my business name"],
    },
  ],

  "Update my business name": [
    { role: "user", content: "Update my business name" },
    { role: "assistant", content: 'Your business name on file is "Walker\'s Books". What would you like customers to see instead?' },
    { role: "user", content: "Walker Bistro" },
    { role: "assistant", content: 'To confirm — submit a request to change the name on your receipts and cardholder statements from "Walker\'s Books" to "Walker Bistro"?' },
    { role: "user", content: "Yes, go ahead." },
    {
      role: "assistant",
      content:
        'Your name change request has been submitted. Once it\'s processed, "Walker Bistro" will appear on your receipts and statements — this usually takes about a week. You\'ll get an email confirmation when it\'s done.',
      sheetAction: FLOW5_SHEET,
      suggestions: CONCEPT_FLOW5_FOLLOWUPS,
    },
  ],

  // ── Flow 7: Case Management ───────────────────────────────────────────────
  "Pull up the case for Oak Street Coffee": [
    { role: "user", content: "Pull up the case for Oak Street Coffee" },
    {
      role: "assistant",
      content:
        "Reopening Case #CS-8821 — chargeback dispute for a $284.50 transaction on May 14. Last activity: you uploaded the signed receipt yesterday. The merchant called this morning — call notes are linked.",
      panel: "case",
    },
    { role: "user", content: "Show me the transaction and the receipt side by side" },
    {
      role: "assistant",
      content: "Transaction detail on the left, uploaded receipt on the right. Signature looks consistent with the cardholder's prior transactions — I checked the last six.",
      panel: "transaction-receipt",
    },
    { role: "user", content: "Draft a response to the chargeback citing the signed receipt and the customer's prior history" },
    {
      role: "assistant",
      content: "Draft ready. References the receipt, the six prior signed transactions, and the no-refund policy printed on the receipt itself. Review and submit?",
      panel: "dispute-draft",
    },
    { role: "user", content: "Submit" },
    {
      role: "assistant",
      content: "Submitted to the processor. Case status updated to Dispute Filed. Next deadline: processor response due May 28.",
      suggestions: ["Show me everything unusual about Bayside Imports in the last 90 days", "Show me my work queue"],
    },
  ],

  // ── Flow 8: Bulk Action ───────────────────────────────────────────────────
  "Show me merchants with decline rates above 15% last week": [
    { role: "user", content: "Show me merchants with decline rates above 15% last week" },
    { role: "assistant", content: "Found 38 merchants across 5 ISOs sorted by decline rate. Panel open — you can sort by column.", panel: "decline-report", suggestions: [CONCEPT_FLOW8_FOLLOWUP] },
  ],
  [CONCEPT_FLOW8_FOLLOWUP]: [
    { role: "user", content: CONCEPT_FLOW8_FOLLOWUP },
    { role: "assistant", content: "Filtered to 22 merchants — all with no contact in the last 30 days.", filterDeclineReport: true, suggestions: ["Draft an outreach email for all of them"] },
  ],
  "Draft an outreach email for all of them": [
    { role: "user", content: "Draft an outreach email for all of them" },
    {
      role: "assistant",
      content: "Drafted. Each email pulls the merchant's name, decline rate, and routes replies to their ISO. Review the template in the panel.",
      panel: "email-draft",
      suggestions: [CONCEPT_FLOW8_FINAL],
    },
  ],
  [CONCEPT_FLOW8_FINAL]: [
    { role: "user", content: CONCEPT_FLOW8_FINAL },
    {
      role: "assistant",
      content: "Sent to 22 merchants. Routed to their respective ISOs based on account assignments.",
      suggestions: ["Show me everything unusual about Bayside Imports in the last 90 days", "Show me my work queue"],
    },
  ],

  // ── Flow 10: Risk Investigation ───────────────────────────────────────────
  "Show me everything unusual about Bayside Imports in the last 90 days": [
    { role: "user", content: "Show me everything unusual about Bayside Imports in the last 90 days" },
    {
      role: "assistant",
      content:
        "Six flags worth a look:\n- Transaction volume up 340% in last 30 days\n- Average ticket size doubled\n- 23% of transactions are CNP from new BINs\n- Three chargebacks filed this week (prior 90: zero)\n- Settlement account changed 18 days ago\n- Business address updated 12 days ago\n\nPull the underlying data for any of these?",
      panel: "risk-flags",
      suggestions: [CONCEPT_FLOW10_FOLLOWUP],
    },
  ],
  [CONCEPT_FLOW10_FOLLOWUP]: [
    { role: "user", content: CONCEPT_FLOW10_FOLLOWUP },
    {
      role: "assistant",
      content: "Volume chart on the left, account change history on the right with old and new account details.",
      panel: "volume-settlement",
      suggestions: [CONCEPT_FLOW10_FOLLOWUP2],
    },
  ],
  [CONCEPT_FLOW10_FOLLOWUP2]: [
    { role: "user", content: CONCEPT_FLOW10_FOLLOWUP2 },
    {
      role: "assistant",
      content: "Three users — two from the assigned ISO, one from your team last month. Want me to flag the case for senior review?",
      panel: "change-log",
      suggestions: ["Yes, and put a temporary funding hold on the account"],
    },
  ],
  "Yes, and put a temporary funding hold on the account": [
    { role: "user", content: "Yes, and put a temporary funding hold on the account" },
    {
      role: "assistant",
      content: "Hold placed, case escalated to Risk Lead, merchant and ISO notified. Funding hold active as of 2:47pm. Audit entry logged.",
      suggestions: ["Show me my work queue", CONCEPT_FLOW12_PROMPT],
    },
  ],

  // ── Flow 11: Work Queue ───────────────────────────────────────────────────
  "Show me my work queue": [
    {
      role: "assistant",
      content: "Here's where your queue stands today — **47 open cases**, and I've already gone through them. A few need your attention soon:",
      widget: "ai-triage-summary",
      suggestions: [CONCEPT_FLOW11_QUICKWINS],
    },
  ],
  [CONCEPT_FLOW11_QUICKWINS]: [
    { role: "user", content: CONCEPT_FLOW11_QUICKWINS },
    {
      role: "assistant",
      content:
        "Filtered to 12 document-approval cases. All need your sign-off — the merchant submitted the doc, I've flagged anything that looks off. Review them one at a time or batch-approve after a quick scan?",
      panel: "work-queue",
      suggestions: [CONCEPT_FLOW11_APPROVE],
    },
  ],
  [CONCEPT_FLOW11_APPROVE]: [
    { role: "user", content: CONCEPT_FLOW11_APPROVE },
    { role: "assistant", content: "Approved 11 cases. Case #SR-4412 left open — flagged for senior review.", suggestions: ["Now show me the Processor X cases"] },
  ],
  "Now show me the Processor X cases": [
    { role: "user", content: "Now show me the Processor X cases" },
    {
      role: "assistant",
      content:
        "8 cases grouped under one issue — Processor X posted an outage at 6:14am, ETA noon. Suggested action: send a templated update to all 8, mark as Waiting on Vendor, auto-close on resolution. Do that?",
      panel: "work-queue",
      view: "outage",
      suggestions: ["Yes, send the template and mark them"],
    },
  ],
  "Yes, send the template and mark them": [
    { role: "user", content: "Yes, send the template and mark them" },
    {
      role: "assistant",
      content: "Done — 8 merchants notified, cases marked Waiting on Vendor. Auto-close will trigger when Processor X confirms resolution.",
      suggestions: [CONCEPT_FLOW12_PROMPT, "Show me merchants with decline rates above 15% last week"],
    },
  ],

  // ── Flow 11 + 12: Detection Queue (step-driven) ───────────────────────────

  // Ask button (mode=concept-embed&flow=11) → greeting + triage widget
  [CONCEPT_DETECT_WELCOME_KEY]: [
    {
      role: "assistant",
      content: "Good morning, Teresa. A few things came in while you were away — I've gone through everything and sorted it for you. Here's where your queue stands:",
      widget: "ai-triage-summary",
      widgetDelay: 1500,
      pauseAfter: 2500,
    },
  ],

  // Widget "Detection Queue" button → DQ assignment (no preceding user message)
  [CONCEPT_FLOW12_CONTINUE_KEY]: [
    {
      role: "assistant",
      content: "Your Detection Queue has an active assignment: **High Velocity Watch**. 14 merchants triggered since yesterday — 3 with risk scores above 80.\n\nWant me to open the Barometer Report?",
      panel: "detection-queue",
      suggestions: [CONCEPT_DQ_OPEN_KEY],
    },
  ],

  // ConceptWelcomeView Flow 12 button → same DQ conversation, shows user message first
  [CONCEPT_FLOW12_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW12_PROMPT },
    {
      role: "assistant",
      content:
        "Morning. Your Detection Queue has an active assignment: **High Velocity Watch**. 14 merchants triggered since yesterday — 3 with risk scores above 80.\n\nWant me to open the Barometer Report?",
      panel: "detection-queue",
      suggestions: [CONCEPT_DQ_OPEN_KEY],
    },
  ],

  [CONCEPT_DQ_OPEN_KEY]: [
    { role: "user", content: CONCEPT_DQ_OPEN_KEY },
    {
      role: "assistant",
      content: "Opening Barometer Report for High Velocity Watch. 3 merchants are flagged above risk score 80. Coastal Merchant Solutions is the highest — score 89, triggered on 4 rules.",
      panel: "barometer-report",
      closePanel: "detection-queue",
      suggestions: [CONCEPT_DQ_COASTAL_KEY],
    },
  ],

  [CONCEPT_DQ_COASTAL_KEY]: [
    { role: "user", content: CONCEPT_DQ_COASTAL_KEY },
    {
      role: "assistant",
      content: "Score climbed from 44 to 89 in 52 days. Settlement account and address both changed within the last 10 days.",
      panel: "coastal-risk",
      suggestions: [CONCEPT_DQ_ESCALATE_KEY],
    },
  ],

  [CONCEPT_DQ_ESCALATE_KEY]: [
    { role: "user", content: CONCEPT_DQ_ESCALATE_KEY },
    {
      role: "assistant",
      content: "Done — case opened for Coastal Merchant Solutions (Case #RR-7291). Escalated to Risk Lead. Merchant and ISO notified. Funding hold placed pending senior review.",
      closeAllPanels: true,
    },
  ],

  // ── Flow 6: Proactive ─────────────────────────────────────────────────────
  [CONCEPT_FLOW6_KEY]: [
    {
      role: "assistant",
      content: "Welcome back. Two things:\n- Your batch from yesterday hasn't settled yet — usually clears by 9am. Want me to check?\n- Your April statement is ready.",
      suggestions: ["Check the batch", "Show my statement"],
    },
    { role: "user", content: "Check the batch" },
    {
      role: "assistant",
      content:
        "Looking… Batch #4471 is held for review. One transaction over your single-ticket limit: $2,840 from a regular customer. I've opened the batch details in the panel. Want me to submit a review request?",
      panel: "batch-detail",
      suggestions: ["Yes, submit the review request", "Show me the transaction"],
    },
    { role: "user", content: "Yes, submit the review request" },
    {
      role: "assistant",
      content: "Review request submitted for Batch #4471. You'll hear back within 1 business day. The rest of the batch will settle on its normal schedule.",
      suggestions: ["Show me my work queue", CONCEPT_FLOW12_PROMPT],
    },
  ],

  // ── Flow 13: Deposit Tracker ──────────────────────────────────────────────
  [CONCEPT_FLOW13_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW13_PROMPT },
    {
      role: "assistant",
      content:
        "You have $8,435 coming in total. Your $940 in cash deposits already posted. On the card side, three batches are pending: Friday and Saturday are in transit, expected in your account ending ••4432 tomorrow morning, and Sunday's batch is on a temporary hold.",
      panel: "pending-deposits",
    },
    { role: "user", content: "Why's Sunday held?" },
    {
      role: "assistant",
      content:
        "A single $2,190 transaction triggered a routine review — larger than your typical ticket. No action needed on your end. It usually clears within one business day, so expected Wednesday. I can notify you the moment it funds.",
      panel: "pending-deposits",
      view: "flagged",
    },
    { role: "user", content: CONCEPT_FLOW13_NOTIFY },
    {
      role: "assistant",
      content: "Done. You'll get a notification when Sunday's batch funds. Friday and Saturday total $4,860, landing tomorrow.",
      panel: "pending-deposits",
      view: "notified",
      suggestions: CONCEPT_FLOW13_FOLLOWUPS,
    },
  ],

  // ── Flow 14: Fee Change Explainer ─────────────────────────────────────────
  [CONCEPT_FLOW14_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW14_PROMPT },
    {
      role: "assistant",
      content: "They rose $117 versus April. Almost all of it is one driver: your volume was up 18%, so per-transaction fees scaled with it. Your rate barely moved.",
      panel: "fee-summary",
    },
    { role: "user", content: "so it's just because I sold more?" },
    {
      role: "assistant",
      content:
        "Correct. Your effective rate held roughly steady — 2.67% to 2.71%. You paid more in total mostly because you processed more. The one exception is a $15 chargeback fee from a single dispute on May 3, which is what nudged the rate up slightly.",
      panel: "fee-summary",
      view: "highlighted",
    },
    { role: "user", content: "ok that makes sense. show me that chargeback" },
    {
      role: "assistant",
      content: "Here it is. It is already resolved in your favor, so the $15 will be credited back on next month's statement.",
      panel: "fee-summary",
      view: "chargeback",
      suggestions: CONCEPT_FLOW14_FOLLOWUPS,
    },
  ],

  // ── Flow 15: Sales Snapshot ────────────────────────────────────────────────
  [CONCEPT_FLOW15_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW15_PROMPT },
    {
      role: "assistant",
      content: "Up. $18,240 this week against $15,900 last week, a 15% lift. Saturday was your best day at $4,110.",
      panel: "sales-snapshot",
    },
    { role: "user", content: "what drove saturday?" },
    {
      role: "assistant",
      content: "Higher ticket count, not bigger tickets. You ran 96 transactions versus a weekday average of 60. Average ticket held steady around $43.",
      panel: "sales-drilldown",
      suggestions: [CONCEPT_FLOW15_FOLLOWUP],
    },
  ],
  [CONCEPT_FLOW15_FOLLOWUP]: [
    { role: "user", content: CONCEPT_FLOW15_FOLLOWUP },
    {
      role: "assistant",
      content: "Tuesday, at $1,980 — your slowest by a good margin. I can't tell why from the sales data alone; anything different in-store that day?",
      panel: "sales-snapshot",
      view: "slow",
      suggestions: CONCEPT_FLOW15_FOLLOWUPS_FAKE,
    },
  ],

  // ── Flow 16: Account Change (Guardrail Write, chunked) ────────────────────
  // Steps 1→2→3 are advanced by direct panel button pushes (submitAccountChangeDetails /
  // confirmAccountChange in AskNanciContext), not scripted turns — see AccountChangePanel.tsx.
  [CONCEPT_FLOW16_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW16_PROMPT },
    {
      role: "assistant",
      content: "I can update that. Current account ends 4432. Enter the new routing and account number and I will validate them before anything changes.",
      panel: "account-change",
    },
  ],

  // ── Address Change (chat + inline map) — ported from the persona embed flow ──
  [CONCEPT_ADDRESS_PROMPT]: [
    { role: "user", content: CONCEPT_ADDRESS_PROMPT },
    {
      role: "assistant",
      content: "Sure. Your current business address on file is:\n\n142 Oak Street, Austin, TX 78701\n\nWhat would you like to change it to? Please include street, city, state, and ZIP.",
      map: { address: "142 Oak Street, Austin, TX 78701", lat: 30.2645, lng: -97.743 },
    },
    { role: "user", content: "1100 S Congress Ave, Austin, TX 78704" },
    {
      role: "assistant",
      content:
        "Got it — just to confirm, you'd like to update your business address from 142 Oak Street, Austin, TX 78701 to:\n\n1100 S Congress Ave, Austin, TX 78704\n\nIs that correct?\n\n{{MAP}}",
      // South Congress, ~1.5 miles south of the current downtown address — a real
      // relocation the map can show, without leaving the city the merchant trades in.
      map: { address: "1100 S Congress Ave, Austin, TX 78704", lat: 30.2515, lng: -97.7494 },
    },
    { role: "user", content: "Yes, that's correct." },
    {
      role: "assistant",
      content:
        "Your change request has been submitted for review — I can't update account details like your business address directly, so this goes to the team that can. Once it's approved, the change to 1100 S Congress Ave, Austin, TX 78704 will be reflected on your account, typically within 1–2 business days. You'll get a confirmation email at your primary address.",
      sheetAction: FLOW19_SHEET,
      suggestions: CONCEPT_FLOW19_FOLLOWUPS,
    },
  ],

  // ── Flow 9: Escalation ─────────────────────────────────────────────────────
  [CONCEPT_FLOW17_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW17_PROMPT },
    {
      role: "assistant",
      content:
        "That is worth a person's eyes, and I do not want to guess on missing money. Here is what I have gathered so you do not have to repeat it: expected payout $3,400, received $2,800, for the batch dated May 12.",
      panel: "escalation",
    },
    { role: "user", content: "yeah exactly" },
    {
      role: "assistant",
      content:
        "I can get you to the settlement team two ways. Book a call, next slot is today at 4:30, or file a ticket now and they reach you within 4 business hours. Both carry the batch details I just pulled.",
      panel: "escalation",
      view: "paths",
    },
    { role: "user", content: "book the 4:30" },
    {
      role: "assistant",
      content: "Booked for 4:30 today. Reference SR-2205. The team will have the batch discrepancy in front of them, so you can pick up where we left off.",
      panel: "escalation",
      view: "booked",
      suggestions: otherMerchantPrompts(CONCEPT_FLOW17_PROMPT),
    },
  ],

  // ── Menu Margin Truth (Merchant, Read-Only) ───────────────────────────────
  [CONCEPT_INVENTORY_PROMPT]: [
    { role: "user", content: CONCEPT_INVENTORY_PROMPT },
    {
      role: "assistant",
      content:
        "Six items are running low, based on how fast they are selling, not just what is left. Fresh mozzarella is the tightest. You have 8 pounds and you are moving about 5 a day, so you run out Wednesday.",
      panel: "running-low",
    },
    // "more", not "fewer": 40 rolls against 8 lb is the merchant reading raw count and
    // expecting the rolls to be the safe one. The reply only lands as a lesson about days
    // of cover if the bigger number is the one they are pointing at.
    { role: "user", content: "wait, I have way more ciabatta rolls than mozzarella though" },
    {
      role: "assistant",
      content:
        "You do, 40 rolls against 8 pounds of mozzarella. But the rolls move slower relative to stock, about 2.9 days of cover. The mozzarella has 1.6. Days of cover is what matters here, not the raw count.",
      // Opens beside Running Low rather than replacing it — the pushback is about two
      // items, so the list has to stay on screen while the tightest one is singled out.
      panel: "runs-out-first",
      suggestions: CONCEPT_FLOW18_FOLLOWUPS,
    },
  ],

  // ── Flow 20: Credit Card Offer ────────────────────────────────────────────
  // A cost-spike answer nudges toward a card; "Yes" opens the ranked offer list.
  // The application form + pending-review success live in the panel (submitOfferApplication).
  [CONCEPT_CREDIT_CARD_PROMPT]: [
    { role: "user", content: CONCEPT_CREDIT_CARD_PROMPT },
    {
      role: "assistant",
      content:
        `Your largest food-cost vendor over the last 30 days is **Sysco Foodservice** — ${CARD_FIGURES.monthlySpend}, about ${CARD_FIGURES.foodSpendShare} of total food spend, up 6% from last month.\n\nYou're paying that by ACH, so it isn't earning anything back. A business card could help you manage this spend and return about ${CARD_FIGURES.monthlyReturn}/mo on Sysco alone.\n\nI've pre-filled an application from your connected accounts, you'd just confirm your credit limit. Want me to open it?`,
      source: "Vendor Spend Breakdown",
      suggestions: [CONCEPT_OFFER_YES, CONCEPT_OFFER_NO],
    },
    // "Yes, show me" opens the panel directly — no assistant bubble (per Figma);
    // the panel's own NanciInsight carries the framing.
    { role: "user", content: CONCEPT_OFFER_YES, panel: "credit-card-offer" },
  ],

  // ── Flow 21: Business Loan Offer ──────────────────────────────────────────
  [CONCEPT_BUSINESS_LOAN_PROMPT]: [
    { role: "user", content: CONCEPT_BUSINESS_LOAN_PROMPT },
    {
      role: "assistant",
      content:
        "Looking at your current balance and upcoming payroll run, you're projected to be **$4,230 short** on Friday. Two open invoices ($6,800 total) aren't expected to land until early next week — after payroll is due.\n\nBased on your processing history, you're already qualified for an option that can help you manage this spend and close the gap. Want me to show you the terms?",
      source: "Cash Flow Forecast",
      suggestions: [CONCEPT_OFFER_YES, CONCEPT_OFFER_NO],
    },
    // "Yes, show me" opens the panel directly — no assistant bubble (per Figma).
    { role: "user", content: CONCEPT_OFFER_YES, panel: "business-loan-offer" },
  ],

  // ── Flow 39: Place Order ──────────────────────────────────────────────────
  // The explain turn ends with no pills on purpose: the next user turn (ORDER_APPROVE)
  // is sent by the panel's Approve button, the one place money can move.
  [CONCEPT_ORDER_PROMPT]: [
    { role: "user", content: CONCEPT_ORDER_PROMPT },
    {
      role: "assistant",
      content: ORDER_REPLIES.answer,
      source: "Inventory and Sales",
      panel: "place-order",
    },
    { role: "user", content: CONCEPT_ORDER_WHY },
    { role: "assistant", content: ORDER_REPLIES.explain, suggestions: [] },
    { role: "user", content: ORDER_APPROVE },
    {
      role: "assistant",
      content: ORDER_REPLIES.placed,
      panel: "place-order",
      view: "placed",
      suggestions: [CONCEPT_ORDER_AUTO_YES, CONCEPT_ORDER_AUTO_NO],
    },
    { role: "user", content: CONCEPT_ORDER_AUTO_YES },
    {
      role: "assistant",
      content: ORDER_REPLIES.auto,
      panel: "place-order",
      view: "auto",
      suggestions: [CONCEPT_INVENTORY_PROMPT, CONCEPT_FLOW23_PROMPT],
    },
  ],

  // ── Flow 23: Busiest Times ────────────────────────────────────────────────
  [CONCEPT_FLOW23_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW23_PROMPT },
    {
      role: "assistant",
      content:
        "Your busiest stretch is Friday and Saturday, around midday and again from 6 to 8. Weekday lunch, noon to 1, runs hot every day of the week. Saturday 12 to 1 is your single busiest hour.",
      panel: "busiest-times",
      suggestions: [CONCEPT_FLOW23_FOLLOWUP],
    },
  ],
  [CONCEPT_FLOW23_FOLLOWUP]: [
    { role: "user", content: CONCEPT_FLOW23_FOLLOWUP },
    {
      role: "assistant",
      content:
        "Tuesday and Wednesday, 2 to 4 in the afternoon, are your quietest windows all week. Sales there run about a third of your lunch peak, so that is the safest place to trim hours.",
      panel: "slowest-windows",
      suggestions: CONCEPT_FLOW23_FOLLOWUPS_FAKE,
    },
  ],

  // ── Flow 24: Mobile Adaptation (Location Review) ──────────────────────────
  // Three exchanges play on their own: two answers draw a chart in the conversation and
  // the third opens the panel, which is where the demo rests. The Midtown question is a
  // pill from there, for a reader who wants the watch view. The numbers are quoted from
  // data/panels/location-review.ts so the answers and the panel cannot disagree.
  //
  // Under ?autoplay it runs on a loop (`loop` on the flow def): it holds on the panel,
  // winds the screen back to empty, and starts again. Nothing here changes for it: the
  // rewind is the player's, not the script's.
  [CONCEPT_FLOW24_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW24_PROMPT },
    {
      role: "assistant",
      content: `Up ${REVIEW_TOTAL_CHANGE_PCT}% on last quarter, ${formatWholeCurrency(REVIEW_TOTAL_SALES)} across four locations. ${REVIEW_LEADER.name} leads at ${formatWholeCurrency(REVIEW_LEADER.sales)}. ${REVIEW_WATCH.name} is the one to watch: it fell ${Math.abs(REVIEW_WATCH.changePct)}% while the other three grew.`,
      chart: REVIEW_SALES_CHART,
    },
    { role: "user", content: CONCEPT_FLOW24_TREND, pauseBefore: CONCEPT_FLOW24_READ_MS },
    {
      role: "assistant",
      content: `${REVIEW_LOCATIONS[3].name} climbed every week and finished ${REVIEW_LOCATIONS[3].changePct}% up. ${REVIEW_WATCH.name} went the other way: it started April as your second-biggest location and ended June as the smallest. ${REVIEW_LEADER.name} and ${REVIEW_LOCATIONS[2].name} held steady.`,
      chart: REVIEW_TREND_CHART,
    },
    { role: "user", content: CONCEPT_FLOW24_BREAKDOWN, pauseBefore: CONCEPT_FLOW24_READ_MS },
    {
      role: "assistant",
      content: "Here is every location side by side. Change the period at the top, and drag the table sideways for refunds, chargebacks and who runs each site.",
      panel: "location-review",
      // The last step: the sheet slides up on the breakdown, and the demo rests there.
      revealPanel: true,
      suggestions: [CONCEPT_FLOW24_WATCH],
    },
  ],
  [CONCEPT_FLOW24_WATCH]: [
    { role: "user", content: CONCEPT_FLOW24_WATCH },
    {
      role: "assistant",
      content: `Fewer lunch transactions. ${REVIEW_WATCH.name} ran ${WATCH_TRANSACTIONS.to.count.toLocaleString()} in ${WATCH_TRANSACTIONS.to.month} against ${WATCH_TRANSACTIONS.from.count.toLocaleString()} in ${WATCH_TRANSACTIONS.from.month}, while the average ticket held around ${formatWholeCurrency(averageTicket(REVIEW_WATCH))}. That points at foot traffic, not pricing. I can flag it for ${REVIEW_WATCH.manager} from the panel.`,
      panel: "location-review",
      view: "watch",
      revealPanel: true,
      suggestions: CONCEPT_FLOW24_FOLLOWUPS_FAKE,
    },
  ],

  // ── Flow 27: Connect Resy (Resy concept) ──────────────────────────────────
  // The owner asks before anything is connected. The answer opens the Marketplace's
  // Resy listing as a panel and parks on the connect step: the chip and the panel's
  // Connect button both send it. Resy starts connected in this mode, so the opening
  // question disconnects it. Sending the connect step connects it, so the listing reads
  // Connected before the answer confirms it. The last question shows the book is now
  // readable.
  // Figures are quoted from data/panels/resy-tonight.ts.
  [CONCEPT_FLOW27_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW27_PROMPT, marketplace: { resy: false } },
    {
      role: "assistant",
      content: FLOW27_ASK_TO_CONNECT,
      panel: "resy-connect",
      revealPanel: true,
    },
    // Under ?autoplay, a beat on the listing before the connect goes through.
    // The listing flips to Disconnect, holds there, and only then does Nanci confirm.
    { role: "user", content: CONCEPT_FLOW27_CONNECT, pauseBefore: 2500, pauseAfter: 1500, marketplace: { resy: true } },
    {
      role: "assistant",
      content: "Connected. Resy now sits beside your card sales, so one question can answer from both. I read your book, waitlist and guestbook, and I act in Resy only when you confirm.",
    },
    { role: "user", content: CONCEPT_FLOW27_CHECK },
    {
      role: "assistant",
      content: `Yes. Tonight's book at the Tallis flagship is full: ${BOOK_COVERS} covers across ${BOOK_PARTIES} parties, peaking at ${BOOK_PEAK.time} with ${BOOK_PEAK.covers}. Ask how tonight looks for who hasn't confirmed and the wait at the door.`,
      source: "Resy reservations",
    },
  ],

  // ── Flow 28: Tonight's service (Resy concept) ─────────────────────────────
  // Saturday at the Tallis flagship, in three owner questions. The confirm step is a
  // scripted user turn: the chip and the panel's Send button both send it, and the
  // answer flips the confirm panel to its sent view. Figures are quoted from
  // data/panels/resy-tonight.ts and resy-group.ts, so the chat and panels agree.
  [CONCEPT_FLOW28_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW28_PROMPT },
    {
      role: "assistant",
      content: `Full. ${BOOK_COVERS} covers across ${BOOK_PARTIES} parties, peaking at ${BOOK_PEAK.time} with ${BOOK_PEAK.covers}, right at your pacing. ${capitalize(spellCount(LARGE_PARTIES.length))} large parties, ${spellCount(TO_KNOW.allergies)} allergy notes and ${spellCount(CELEBRATIONS)} celebrations, ${spellCount(TO_KNOW.birthdays)} of them birthdays.`,
      panel: "resy-shift",
      source: "Resy reservations",
    },
    { role: "user", content: CONCEPT_FLOW28_UNCONFIRMED },
    {
      role: "assistant",
      content: FLOW28_ASK_TO_SEND,
      panel: "resy-confirm",
      closePanel: "resy-shift",
      revealPanel: true,
      source: "Resy reservations + card transactions",
    },
    { role: "user", content: CONCEPT_FLOW28_SEND },
    {
      role: "assistant",
      content: `${capitalize(spellCount(partiesWithReply("confirmed").length))} have confirmed, ${coversWithReply("confirmed")} covers. The ${FLOW28_CANCELLED.name} ${spellCount(FLOW28_CANCELLED.party)}-top at ${FLOW28_CANCELLED.time} cancelled, so Resy has alerted your Notify list for it. The ${joinNames(partiesWithReply("none").map((p) => `${p.name}s`))} haven't replied, so I've flagged them for a call from the host stand.`,
      panel: "resy-confirm",
      view: "sent",
      source: "Resy reservations",
    },
    { role: "user", content: CONCEPT_FLOW28_WAIT },
    {
      role: "assistant",
      content: `${capitalize(spellCount(WAITING.length))} parties, ${WAITING_GUESTS} guests, quoted ${quoteFor(2)} minutes for twos and ${quoteFor(4)} for fours. Your quotes are running long: the ${spellCount(WAIT_SUMMARY.seated)} parties seated tonight waited ${WAIT_SUMMARY.avgWaited} minutes against ${WAIT_SUMMARY.avgQuoted} quoted. ${capitalize(spellCount(WAIT_SUMMARY.left))} parties quoted ${LEFT_QUOTES.join(" and ")} minutes left before they were seated.`,
      panel: "resy-waitlist",
      closePanel: "resy-confirm",
      revealPanel: true,
      source: "Resy waitlist + card transactions",
    },
  ],

  // ── Flow 29: Filling the book (Resy concept) ──────────────────────────────
  // Next Friday at the Tallis flagship, where each step causes the next: the move
  // frees a six-top, Notify refills it, and the demand left over justifies opening
  // two held four-tops. Both changes are scripted confirm turns, sent by the chip or
  // the panel's button. Figures are quoted from data/panels/resy-friday.ts.
  [CONCEPT_FLOW29_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW29_PROMPT },
    {
      role: "assistant",
      content: FLOW29_ASK_TO_MOVE,
      panel: "resy-change",
      closePanel: "resy-availability",
      revealPanel: true,
      source: "Resy reservations",
    },
    { role: "user", content: CONCEPT_FLOW29_MOVE },
    {
      role: "assistant",
      content: `Done in Resy. The ${MOVE.guest} party is now at ${MOVE.to.time} on Table ${MOVE.to.table}, and Resy will send them the updated booking. Their ${MOVE.from.time} ${spellCount(MOVE.party)}-top on Table ${MOVE.from.table} is open online.`,
      panel: "resy-change",
      view: "done",
      source: "Resy reservations",
    },
    { role: "user", content: CONCEPT_FLOW29_NOTIFY },
    {
      role: "assistant",
      content: `${NOTIFY_PARTIES} parties, ${NOTIFY_GUESTS} guests, and the ${spellCount(MOVE.party)}-top you just freed is already gone: a party of ${REBOOK.party} took it off Notify in ${REBOOK.minutes} minutes, ${formatWholeCurrency(REBOOK.value)} back on the book. Most of the rest want ${PEAK_WINDOW.label.replace("–", " to ")} for two or four, and you have nothing open there.`,
      panel: "resy-notify",
      closePanel: "resy-change",
      source: "Resy Notify + card transactions",
    },
    { role: "user", content: CONCEPT_FLOW29_OPEN_ASK },
    {
      role: "assistant",
      content: FLOW29_ASK_TO_OPEN,
      panel: "resy-availability",
      closePanel: "resy-notify",
      revealPanel: true,
      source: "Resy reservations + card transactions",
    },
    { role: "user", content: CONCEPT_FLOW29_OPEN },
    {
      role: "assistant",
      content: `Done in Resy. Notify alerted the ${spellCount(PEAK_WINDOW.fours)} four-top parties waiting for that window. One booked T${POST_OPEN.table} for ${POST_OPEN.time} within ${POST_OPEN.minutes} minutes, ${formatWholeCurrency(POST_OPEN.value)} at Friday's four-top check, and ${tableList(STILL_OPEN)} is still open.`,
      panel: "resy-availability",
      view: "done",
      source: "Resy reservations + card transactions",
    },
  ],

  // ── Flow 30: Know your guests (Resy concept) ──────────────────────────────
  // Today at the Tallis flagship: the 8:15 guest's profile beside the cards he pays
  // with, a tag and an allergy note, then a thank-you to September's anniversary
  // guests. Both changes are scripted confirm turns, sent by the chip or the panel's
  // button. Figures are quoted from data/panels/resy-guests.ts and resy-group.ts.
  [CONCEPT_FLOW30_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW30_PROMPT },
    {
      role: "assistant",
      content: `${GUEST.name}, party of ${GUEST.party} in booth ${GUEST.booth}, ${spellCount(GUEST.flagship.visits)} visits since ${GUEST.firstVisit}, the last on ${GUEST.lastVisit}. He averages ${formatWholeCurrency(GUEST.flagship.averageSpend)} a visit, and he's paid with an Amex on ${GUEST.amexChecks} of the ${GUEST.matchedChecks} checks I could match. Amex cards are ${Math.round(Number(CARD_BRANDS.amexSharePct))}% of your card sales this month and average ${formatWholeCurrency(CARD_BRANDS.amex.averagePayment)} a payment, against ${formatWholeCurrency(CARD_BRANDS.other.averagePayment)} for other cards.`,
      panel: "resy-guest",
      closePanel: "resy-outreach",
      source: "Resy guestbook + card transactions",
    },
    { role: "user", content: CONCEPT_FLOW30_TAG_ASK },
    {
      role: "assistant",
      content: FLOW30_ASK_TO_TAG,
      panel: "resy-guest",
      view: "proposed",
      revealPanel: true,
      source: "Resy guestbook",
    },
    { role: "user", content: CONCEPT_FLOW30_TAG },
    {
      role: "assistant",
      content: `Done. Both are on his profile in Resy and on tonight's ${GUEST.time} chit.`,
      panel: "resy-guest",
      view: "done",
      source: "Resy guestbook",
    },
    { role: "user", content: CONCEPT_FLOW30_THANK },
    {
      role: "assistant",
      content: FLOW30_ASK_TO_SEND,
      panel: "resy-outreach",
      closePanel: "resy-guest",
      revealPanel: true,
      source: "Resy guestbook + card transactions",
    },
    { role: "user", content: CONCEPT_FLOW30_SEND },
    {
      role: "assistant",
      content: `Sent. The email went from Tallis through Resy to the ${SEGMENT.emailable} guests, and it now sits in each one's message history. The ${spellCount(SEGMENT.excluded)} without email consent were left out.`,
      panel: "resy-outreach",
      view: "done",
      source: "Resy guestbook",
    },
  ],

  // ── Flow 31: No-show fees and events (Resy concept) ────────────────────────
  // Today at the Tallis flagship: last night's no-show fee, charged with the owner's
  // OK, its evidence pack, then the ticketed events and how their money reaches the
  // bank. The charge is a scripted confirm turn, sent by the chip or the panel's
  // button. Figures are quoted from data/panels/resy-deposits.ts and resy-group.ts.
  [CONCEPT_FLOW31_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW31_PROMPT },
    {
      role: "assistant",
      content: FLOW31_ASK_TO_CHARGE,
      panel: "resy-fee",
      closePanel: "resy-events",
      revealPanel: true,
      source: "Resy reservations",
    },
    { role: "user", content: CONCEPT_FLOW31_CHARGE },
    {
      role: "assistant",
      content: `Charged. It pays out to your bank account, so it won't appear in your card deposits here. October's fees are now ${formatWholeCurrency(FEES_AFTER_CHARGE)}.`,
      panel: "resy-fee",
      view: "charged",
      source: "Resy reservations",
    },
    { role: "user", content: CONCEPT_FLOW31_DISPUTE },
    {
      role: "assistant",
      content: `You have a strong case. They booked on ${NO_SHOW_BOOKING.bookedOn} and accepted the policy with a card on file. They replied CONFIRM to Thursday's text, and Resy shows no cancellation. I've put it into one evidence pack. A dispute on this charge arrives in your bank account, not your card processing, so that's where you'd upload it.`,
      panel: "resy-fee",
      view: "evidence",
      source: "Resy reservations",
    },
    { role: "user", content: CONCEPT_FLOW31_EVENTS },
    {
      role: "assistant",
      content: `${capitalize(spellCount(WINE_DINNER.open))} of ${WINE_DINNER.seats} for the ${WINE_DINNER.date.slice(4)} Harvest dinner, and ${WINE_DINNER.addOn?.sold} guests added the ${WINE_DINNER.addOn?.label}, so ${formatWholeCurrency(WINE_DINNER.soldValue)} is already sold. Across your ${spellCount(EVENTS.length)} events through New Year's you've sold ${formatWholeCurrency(EVENT_TOTALS.soldValue)}, which reaches your bank account typically a couple of business days after each sale. The ${EVENT_TOTALS.open} open seats are worth ${formatWholeCurrency(EVENT_TOTALS.openValue)} more, and on-the-night spend goes through your card processing and settles the next business day: ${formatWholeCurrency(NIGHT_SPEND_PER_GUEST)} a guest at last year's wine dinner.`,
      panel: "resy-events",
      closePanel: "resy-fee",
      source: "Resy events + card transactions",
    },
  ],

  // ── Flow 32: How we're doing (Resy concept) ───────────────────────────────
  // Today at the Tallis group: last week against the week before, the low survey
  // ratings, then no-shows by location. Read-only, so no step has a confirm or a
  // reveal. Figures are quoted from data/panels/resy-reports.ts and resy-group.ts.
  [CONCEPT_FLOW32_PROMPT]: [
    { role: "user", content: CONCEPT_FLOW32_PROMPT },
    {
      role: "assistant",
      content: FLOW32_WEEK,
      panel: "resy-report",
      closePanel: "resy-locations",
      source: "Resy reports + card transactions",
    },
    { role: "user", content: CONCEPT_FLOW32_SURVEYS },
    {
      role: "assistant",
      content: FLOW32_SURVEYS,
      panel: "resy-surveys",
      closePanel: "resy-report",
      source: "Resy Surveys",
    },
    { role: "user", content: CONCEPT_FLOW32_LOCATIONS },
    {
      role: "assistant",
      content: FLOW32_LOCATIONS,
      panel: "resy-locations",
      closePanel: "resy-surveys",
      source: "Resy multi-location + card transactions",
    },
  ],
  // ── Flows 33–38: the carrier stories (?mode=carrier) ─────────────────────────
  ...CARRIER_CONVERSATIONS,
};

// A beat on the answer before its follow-up chip is sent, as a reader would take.
const AUTOPLAY_FOLLOWUP_PAUSE_MS = 2500;

/**
 * The script a flow plays under ?autoplay. Nobody taps the chips there, so a flow whose
 * last answer offers one of its own `followups` plays on into it, and into that one's
 * follow-up in turn. A looping flow rests on its last step instead.
 */
export function getAutoplayScript(key: string): ConceptScriptedTurn[] {
  const script = [...(CONCEPT_SCRIPTED_CONVERSATIONS[key] ?? [])];
  const flow = FLOW_DEFS.find((f) => f.key === key || f.altEntries?.some((e) => e.key === key));
  if (!flow || flow.loop) return script;
  const played = new Set([key]);
  for (;;) {
    const last = script[script.length - 1];
    const next = last?.role === "assistant" ? last.suggestions?.find((s) => flow.followups?.includes(s) && !played.has(s) && CONCEPT_SCRIPTED_CONVERSATIONS[s]) : undefined;
    if (!next) return script;
    played.add(next);
    const [first, ...rest] = CONCEPT_SCRIPTED_CONVERSATIONS[next];
    script.push({ ...first, pauseBefore: first.pauseBefore ?? AUTOPLAY_FOLLOWUP_PAUSE_MS }, ...rest);
  }
}
