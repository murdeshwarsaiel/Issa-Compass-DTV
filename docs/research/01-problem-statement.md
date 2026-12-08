# Issa Compass — Visa Finder: Problem Statement & Evidence

_Last updated: 1 Dec 2026_

---

## Reframe at scale

### Root cause
Eligibility isn't a moment — it's a state that changes over months and years. Issa treats it as a one-time quiz answer.
- **Time:** savings must be held 3 months; people turn 50; income grows toward LTR; 180-day stays and extensions.
- **Place:** embassies differ; since Aug 2026 you must apply where you're a citizen or resident.
- **Rules:** they change often (visa exemption cut to 30 days; Aug 2026 embassy rule).
- **Countries:** leftover "Vietnam" / "Indonesia" titles suggest Issa is expanding beyond Thailand.
- **Architecture:** the rules are hard-coded in the client bundle (`Hre` / `Ure`) — they can't vary by embassy, can't be audited, and can't change without a release.

### Problem statement (at scale)
> Issa's eligibility logic is a one-time, Thailand-only snapshot built on self-reported answers and hard-coded in the app. Real eligibility shifts with time, embassy, rule changes and country. As Issa adds countries and users, that gap multiplies into wrong recommendations, avoidable rejections, support load and lost lifetime value. Users get one answer when what they need is someone tracking it for them.

### Six bigger ideas
1. **Visa readiness, not eligibility** — a readiness state per visa with blockers and when each clears; Issa tracks it and nudges ("your savings are now seasoned"). The quiz becomes a pipeline of future customers and a demand forecast.
2. **Embassy intelligence (the moat)** — Issa claims 24,200+ live reports across 87 embassies. Use them for embassy-specific results: approval patterns and the most common rejection reason for people like you. A quiz can be copied; this data can't.
3. **Documents, not questions** — upload a bank statement; check minimum monthly balance, holding period, account type and name. Kills "not sure" and cuts rejections. Privacy-first: process and discard, show exactly what was read. (Issa already has a docs API.)
4. **Rules as maintained data, with sources** — versioned rules, each with official source and last-checked date. When a rule changes, re-check every affected user and tell them. This is how one engine scales to more countries: destination × nationality × residence × embassy.
5. **Household planning** — plan couples, unmarried partners, children and dependants together. Closes today's gaps and multiplies applications per plan.
6. **Finder as the start of a lifecycle** — the same profile drives 90-day reports, extensions, re-entry, the 180-day tax-residency warning, and "you now qualify for LTR". Today's "Switch Visa Type" hints at this but destroys data.

### North-star map

| | Discover | **Get ready** ★ | **Apply** ★ | Stay | Renew / upgrade |
|---|---|---|---|---|---|
| **User asks** | Which visa fits me? | What's stopping me, and when does it clear? | Will this embassy approve me? | What do I owe, and when? | What's next for me? |
| **Today** | One-off quiz, locked answers, wrong copy | Nothing — near-miss gets Tourist and leaves | Generic checklist; rules vary by embassy | Not covered | Switching visa wipes data |
| **North star** | Fast answer with reasoning, editable assumptions | Readiness per visa, dated blockers, nudge when ready | Embassy-specific rules and outcomes; documents pre-checked | 90-day reports, extensions, re-entry, 180-day tax flag | "You now qualify for LTR"; household changes |
| **Ideas** | 1, 5 | 1, 3 | 2, 3, 4 | 4, 6 | 5, 6 |

**Shared foundations:** living profile (kept, editable, never wiped) · rules as data (versioned, sourced, dated) · embassy intelligence (community reports → outcome patterns) · document checks (read, not self-reported; process and discard).

★ = the slice this concept builds: DTV from readiness to application.

### Scope for this concept
1. **North-star map (one page):** discover → ready → apply → stay → renew/upgrade, with the six ideas placed on it.
2. **One deep, working slice:** DTV readiness for one profile across embassies — readiness timeline, embassy-specific rules and outcomes (clearly labelled sample data), rules shown with source and last-checked date, editable assumptions, "notify me when ready".
3. **Metrics:** rejection rate · quiz → application conversion · near-miss reactivation · support tickets per application · time for a rule change to reach affected users.
4. **Risks, named up front:** legal liability for showing approval odds; quality of crowd-sourced reports; sensitivity of bank-statement data.

The quiz-level findings below are the evidence for this reframe, not the whole pitch.

---

## Quiz-level problem (evidence layer)

### Problem statement (quiz level)

> Issa's visa finder reduces eligibility to a few self-reported answers — mainly one savings amount — and returns a single confident verdict. But real approval depends on **how long** the money has been held, **what form** it's in, **which embassy** you apply at, and facts the quiz never asks (like **age** or whether you're **employed or self-employed**). The result hides its reasoning, quietly treats "not sure" as "no", and can't be edited. So applicants near a requirement either pass the quiz and get rejected later, or get downgraded with no idea how close they were — costing them the right visa and costing Issa leads it could have kept.

### Primary user
**The borderline DTV applicant** — a remote worker or freelancer with roughly 400k–600k THB, or with enough money that hasn't been held long enough or sits in the wrong kind of account. The DTV is Issa's core product, so this is a core-revenue problem, not an edge case.

### Supporting users
1. **Would-be retirees under 50** — pick "Retire", get a retirement visa they're too young for.
2. **Freelancers / self-employed** — grouped with employees; shown LTR, which requires an employment contract with a large company.

### How might we…
- …show people *why* they got a result and *what it assumed*?
- …turn a near-miss into a plan ("you qualify from March") instead of a downgrade?
- …make the result reflect the embassy someone will actually apply at?
- …let people change an answer without losing their application?

### Redesign direction
An explainable, editable result: reasoning → assumptions → "what would change this" → a timeline and an embassy-aware document checklist, with answers editable in place.

---

## Design principle: no longer quiz, smarter result

**Concern:** more questions = more drop-off. Issa promises "about a minute".

**Rule:** a question earns its place only if a different answer would change the recommendation. Everything else moves to the result page as an editable assumption or a confirm-before-applying checklist.

### Question budget
| Story need | Handling | Added questions (primary user) |
|---|---|---|
| Holding period | Merged into the savings question: "500k+ held 3+ months" / "500k+ but recently" / "Under 500k" / "Not sure" | 0 |
| Age | Only after choosing **Retire**: "Are you 50 or over?" (one tap) | 0 (retirees +1) |
| Employed vs self-employed | Use the existing income-type answer properly | 0 |
| Embassy | Only if DTV-bound and living outside home country; otherwise shown on the result | 0–1 |
| Form of money | Not a question — checklist item on the result | 0 |
| "Not sure" | Not a question — conditional result ("If 500k+ → DTV; if not → …") | 0 |
| Wrong step-1 answer | Editable on the result; no reset needed | removes a destructive flow |

**Net for the primary user: 0–1 extra questions.**

### Result-page pattern
> **DTV — likely ✅**
> Based on: *500k+ held 3+ months* ✎ · *remote employee* ✎ · *UK passport* ✎
> Confirm before applying: ☐ one personal bank account ☐ statement within 30 days ☐ apply at London embassy

- Assumptions as editable chips → result updates live (stories 8, 9).
- Non-deciding checks become a checklist, not questions (story 3).
- Near-miss shows the gap and an "eligible from" date on the same screen (stories 1, 2).

**Write-up line:** "I didn't add questions for everyone — I made existing ones conditional and moved the detail to the result, where it helps instead of blocking."

---

## Competitor teardown (tested 1 Dec 2026)

Test profile where interactive: remote worker / freelancer, 1–5 years, modest income; a UK retiree with "unsure" funds.

| Tool | Asks money as | Handles "not sure" | Shows reasoning / thresholds | Results | Near-miss help | Nationality / embassy aware | Editable |
|---|---|---|---|---|---|---|---|
| **Issa Compass** (app quiz) | Savings tiers | Treated as "no" | Generic copy, sometimes wrong for the visa | Ranked best + alternates | ❌ | Location used in copy only | ❌ Step 1 locked |
| **[Thailand Path](https://thailand-path.vercel.app/tools/visa-finder)** | Monthly income bands — never asks savings | — | Requirement checklist + pros/cons on result | Single best match | ❌ | Claims to use nationality & age; didn't ask | ✅ Back / Start over |
| **[Thai Law Online](https://www.thailawonline.com/thai-visa-finder/)** (law firm) | Yes / No / **Unsure** | Keeps matches open | Table: duration, extendable, proof needed, reporting | **Several** matches side by side | ❌ | ✅ Nationality (UK → shows O-X) | ✅ One form |
| **[Pattaya Visa Help](https://pattayavisahelp.pages.dev/tools/eligibility/)** (LTR map) | Doesn't ask — "don't enter financial details" | "I am not sure" option | Organises what to check against BOI wording | No verdict, by design | Partial — "what needs confirming" | ❌ | ✅ |
| **[Thai Visa Services](https://www.thai-visa-services.com/dtv-visa/dtv-eligibility-checker)** (DTV decision tree, article) | Yes/No checks: amount, **sole name, held 3 months (6 for US/London), account type** | — | Every rule spelled out, red flags, edge cases (self-employed, 50+, $80k earners) | Yes/no per scenario | ✅ "What to do if you don't qualify" | ✅ Which mission you can use | n/a (static) |
| **[Nomad Signal](https://nomadsignal.io/tools/digital-nomad-visa-checker)** (global DNV) | **Exact** monthly income | — | Threshold shown on every card; "email me the numbers behind it" | Live-filtered list | ❌ $2,400 hides a $2,500 programme | ❌ | ✅ Live |

### What this tells us
- **No interactive tool handles the near-miss.** Nomad Signal shows thresholds but hides anything you narrowly miss. The only "what to do if you don't qualify" lives in a static article. This is open ground for Issa.
- **The depth exists — but only as reading.** Thai Visa Services' article covers holding period, account type, sole name and per-mission rules. No quiz does. Issa's redesign can be the interactive version of that depth.
- **Better patterns to borrow:**
  - "Unsure" kept as a real answer (Thai Law Online).
  - Showing several matches with comparable attributes, not one verdict (Thai Law Online).
  - Showing the threshold next to the result (Nomad Signal).
  - Honest framing — "not an eligibility decision", "what needs confirming" (Pattaya Visa Help).
  - Nationality changing the options (Thai Law Online, O-X for UK).
- **Issa's existing strength:** it asks more than most (savings tiers, income type, follow-ups) and ranks alternates. The problem isn't too few questions — it's what it does with uncertainty and how it presents the answer.

### Rule changes surfaced (secondary sources — verify)
- Since **31 Aug 2026**, DTV applicants must file at the embassy for their nationality or legal residence (Thai Visa Services; also Issa's own article). Strengthens finding #4.
- Since **15 Sep 2026**, visa-exempt stays reportedly dropped to 30 days for 60 countries (Thai Visa Services, citing TAT). Makes a wrong "Tourist" result costlier.

---

## User stories

Primary user first. Each story has acceptance criteria the redesign can be tested against.

**1. The near-miss** — *As a freelancer with about 450k THB, I want to see how far I am from the DTV and what would close the gap, so I can plan for it instead of settling for a tourist visa.*
- Result shows the threshold, my answer and the gap.
- Tourist is framed as a stop-gap, with the DTV path alongside it.

**2. Money not held long enough** — *As a remote worker who moved 600k into my account last month, I want to know the earliest date I can apply, so I don't get rejected for applying too early.*
- Asks how long the balance has been held.
- Shows an "eligible from" date (3 months; flags 6 months for US/London missions).

**3. Money in the wrong form** — *As someone with savings split across a bank, a payment platform and a brokerage, I want to know which of it counts, so I can move it before I apply.*
- Asks where the money sits; flags forms embassies don't accept and the need for one personal account.

**4. Not sure of my numbers** — *As someone who doesn't know my exact savings, I want to see what I'd get at each level, so the tool doesn't assume the worst for me.*
- "Not sure" gives a conditional result ("If you have 500k+ → DTV; if not → …"), never a silent "no".

**5. Which embassy** — *As someone living outside my home country, I want to know which embassy I can apply at and its rules, so I don't apply somewhere that won't accept me.*
- Asks nationality and residence; shows the eligible mission and its statement rules, with a "rules last checked" date and official link.

**6. Under-50 "retiree"** — *As a 45-year-old who wants to stop working and live in Thailand, I want to be told retirement visas start at 50 and see what I can do instead.*
- Age is asked when retirement is chosen; under 50 gets alternatives with the reason.

**7. Freelancer and the LTR** — *As a self-employed person earning $90k, I want to know whether the LTR is open to me, so I don't pay for an application I can't win.*
- Employment type separates employees from self-employed; LTR is shown only when employer criteria can be met, otherwise explained as unavailable and why.

**8. Changing an answer** — *As someone who picked the wrong situation at the start, I want to change any answer from the results page without losing my application.*
- Every answer is editable in place; the result updates live; no destructive reset.

**9. Trusting the result** — *As a first-time applicant about to pay, I want to see why this visa was picked and what the tool assumed, so I can trust it.*
- Reasons refer to the recommended visa, not just my situation.
- Assumptions are listed and each can be corrected.

**10. Issa (business)** — *As Issa, we want people who don't qualify yet to stay with us, so a near-miss becomes a future customer instead of a lost lead.*
- Near-miss results offer "remind me when I'm eligible" or a consultation, tied to the eligibility date.

---

## Findings table

Evidence: **Code** = client bundle (`Hre` / `Ure`) · **UI** = reproduced in the app · **Official** = embassy / MFA / BOI page · **Users** = forum posts.

| # | Finding | Code | UI | Official | Users | Role |
|---|---|:-:|:-:|:-:|:-:|---|
| 1 | Savings is one amount; quiz ignores holding period (3 months, every month), form (single personal bank account) and embassy | ✅ | ✅ | ✅ | ✅ | **Headline** |
| 2 | Just under the DTV threshold → Tourist, no "you're X short" or "qualify from…" | | ✅ | ✅ | ✅ | **Headline** |
| 3 | "Not sure" about savings is treated as "no" → Tourist | ✅ | ✅ | | | Core |
| 4 | Location/embassy isn't used in the rules; choosing Vietnam gives Thailand's rules | ✅ | ✅ | ✅ | ✅ | Core |
| 5 | No age question; under-50 "retirees" are recommended retirement visas (all require 50+) | ✅ | | ✅ | ✅ | Core |
| 6 | Self-employed grouped with employees; LTR recommended on income alone (BOI requires listed employer or $50M revenue) | ✅ | ✅ | ✅ | ✅ | Core |
| 7 | Step-1 answer can't be changed; the only reset deletes the application | ✅ | ✅ | | | Core |
| 8 | LTR logic incomplete: misses $40k + master's, $40k + $250k investment, and the $500k Thai investment for Wealthy Global Citizen | ✅ | | ✅ | | Supporting |
| 9 | Retirement finances collapsed into one tier, though rules differ by visa and embassy (800k THB for O-A; $30k/month balance at DC for Non-O) | ✅ | | ✅ | | Supporting |
| 10 | Reason text follows the user's situation, not the visa — Tourist "work legally" | ✅ | ✅ | | | Supporting (copy bug) |
| 11 | Unmarried partner: no rule, likely empty result | ✅ | | | ~ | Supporting ("likely") |
| 12 | Thai-job seeker with 500k+: no rule, likely empty result | ✅ | | | | Supporting ("likely") |

### Parked (not in the problem statement)
- Wealth defaults to Elite; SMART never recommended — may be business choices. Raise as questions, not bugs.
- Generic "2–8 weeks" timeline — minor.
- Accessibility (zoom disabled, unnamed buttons, weak focus, non-semantic dropdowns) — fix as a baseline in the redesign.
- Dashboard dead buttons, deep links, fee mismatches, stale titles — out of scope.

---

## Evidence notes

**Official rules (verified 30 Nov 2026)**
- DTV: 500k THB (≈$16k) ending balance each month for the last 3 months, personal bank statements — [Thai Embassy DC](https://washingtondc.thaiembassy.org/en/page/dtv-visa). Statement period varies by embassy — [Budapest](https://budapest.thaiembassy.org/en/publicservice/destination-thailand-visa-dtv).
- Retirement: age 50+ — [MFA O-A](https://mfa.go.th/en/page/non-immigrant-visa-o-a), [DC Non-O](https://washingtondc.thaiembassy.org/en/page/non-o-retirement), [KL Non-O](https://kualalumpur.thaiembassy.org/en/publicservice/non-immigrant-visa-o-for-retirement). 800k THB / 65k monthly is the O-A rule (MFA page last updated 2022); DC's Non-O asks $30k/month balance or $2,500/month pension.
- LTR — [BOI](https://ltr.boi.go.th/): Wealthy Global Citizen $1M assets + $500k invested in Thailand; Wealthy Pensioner 50+ with $80k passive income (or $40k + $250k investment); Work-from-Thailand $80k (or $40k + master's) with a listed employer or one with $50M revenue over 3 years.
- Issa's own article says DTV rules vary by embassy and savings alone aren't sufficient — [Issa Compass](https://www.issacompass.com/insights/thailand-dtv-visa-rejections-why-applications-fail-and-per-embassy-rules-that-tr). Their content contradicts their quiz.

**User voice**
- asq.in.th (maintained by Thai Visa Centre, a competing agency — cite as user questions only, not answers):
  - [One statement month slightly under 500k](https://asq.in.th/question/will-i-be-rejected-for-a-thai-visa-application-if-one-of-my-bank-statements-is-under-500000-baht) (Nov 2025)
  - [Money in investments, not held long enough](https://asq.in.th/question/what-should-i-do-if-my-bank-account-situation-doesnt-meet-the-500000-thb-requirement-for-the-dtv-application) (Aug 2026)
  - [Rejected for "insufficient funds" despite enough](https://asq.in.th/question/why-was-my-dtv-visa-application-rejected-despite-meeting-the-financial-criteria) (Nov 2025)
  - [~520k across four accounts, rejected](https://asq.in.th/question/what-should-i-do-if-my-500000-baht-proof-for-a-visa-application-was-rejected) (Sep 2026)
  - [Extra statements requested despite 500k+](https://asq.in.th/question/why-did-the-embassy-request-additional-bank-statements-despite-meeting-the-500000-thb-requirement) (May 2026)
  - [Cairo: funds split bank + payment platform, rejected in a day](https://asq.in.th/question/what-should-i-do-after-my-dtv-visa-application-was-rejected-by-the-thai-embassy-due-to-financial-requirements) (Feb 2025)
  - [Self-employed web designer, no company](https://asq.in.th/question/can-i-apply-for-a-dtv-visa-if-im-self-employed-as-a-web-designer-and-manage-rental-properties) (Dec 2025)
  - [Digital agency owner](https://asq.in.th/question/are-self-employed-digital-agency-owners-eligible-for-the-5-year-digital-work-visa-dtv-in-thailand) (Aug 2024)
- AseanNow thread titles (content not readable — cite as signal of frequency): [retire under 50](https://aseannow.com/topic/1059238-want-to-retire-in-thailand-but-under-50-yrs-old-how/), [50 years old visa options](https://aseannow.com/topic/1112884-50-years-old-visa-options/), [marriage vs retirement](https://aseannow.com/topic/1260698-marriage-versus-retirement-visa/), [Elite vs retirement or marriage](https://aseannow.com/topic/1149691-visa-elite-best-option-vs-retirement-or-marriage/).

**Caveats**
- Eight forum posts is a small sample — use as examples, not prevalence.
- "No rule" findings (#11, #12) are from code; the app may fall back to something, so treat them as likely rather than certain.
- Embassy rules change often; re-check before submitting.
