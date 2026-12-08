# Adversarial audit: our redesign vs Issa today

**Compared:** our prototype in all four states (before the check, not ready yet, collecting, ready to file) against Issa's live DTV case page, both read on 8 Dec 2026. Issa was only read, nothing was changed.
**Stance:** assume our page is wrong until it proves otherwise. Look for facts that clash with Issa, our page clashing with itself, and wording that doesn't sound like Issa.

## Verdict
The structure holds up: one plan built around dates, a page that changes with the result, and side bars that follow your state. But the copy has two kinds of problem:
- **It promises things Issa doesn't.** A lawyer, "nothing is refused", a case manager on DIY, "about 2 minutes", "you're eligible".
- **It talks about Issa from the outside** ("Issa checks", "Checked by Issa"), when the page is meant to be Issa speaking.

And one state, Collecting, contradicts itself. A reviewer at Issa would spot most of this within a minute.

## Critical: the page contradicts itself or Issa's facts

| # | Finding | Evidence | Fix |
|---|---|---|---|
| C1 | **Collecting says to file today, with 8 documents still to go.** | "You can file in London today." The filing step reads "8 Dec 2026 · File in London". "Any day before 8 Dec 2026" means today. The police certificate in the same list "can take weeks to arrive". | Base the filing date on the slowest open document, not only on the money. For example: "Earliest you can file: about 5 Jan, once your police certificate arrives." |
| C2 | **The draft plan says to start the costly item before the check.** | Before the check, the plan says "Draft plan", but still has "Start today: ACRO police certificate". | This is the exact waste we criticise Issa for. Before the check, say "After your check" and keep "Start today" for the statement upload only. |
| C3 | **Our check time doesn't match what happened.** | Ours says "Free · about 2 minutes". Issa says "Our legal team reviews this". The real statement went in on 3 Dec and the result was there by 6 Dec. | Say what's true: "Reviewed by Issa's legal team, usually within X days. We'll notify you." Drop "2 minutes" unless Issa confirms it. |
| C4 | **We give the user a case manager that's part of a paid plan.** | Our right bar on DIY says "Your case manager… Replies within 1 business day, Mon–Fri." Issa's Full Service card lists "Dedicated case manager" as a Full Service feature. | On DIY, make it "Ask Issa" (support), or label it as a Full Service feature. Drop the reply-time promise unless Issa states it. |
| C5 | **The Full Service offer overpromises.** | Ours: "An Issa lawyer can review your documents now, so nothing is refused on the day." Issa: "A dedicated immigration consultant…" and a fee refund if "an eligible, prequalified Full Service application" is declined. | Use Issa's terms: "consultant", and "fee refunded if declined (see terms)". Never "nothing is refused". |

## High: nuances we got wrong or left out

| # | Finding | Evidence | Fix |
|---|---|---|---|
| H1 | **The money rule ignores the exchange rate.** | Ours: "Keep at least 500,000 THB in this account every day." Issa shows the amount in the user's own currency (≈ INR 1,365,470). Money held in INR or GBP can drop below 500k THB when the rate moves, without the user moving anything. | Show the amount in the account's currency, plus a buffer: "Keep at least ₹14 lakh, about 5% above the minimum, so a rate swing doesn't count as a dip." |
| H2 | **Our identity count doesn't match Issa's.** | Ours: "8 of 16 filled". Issa: "1 of 38 filled". | Use Issa's real field list, or drop the number and show sections only. A smaller number than the live product looks invented. |
| H3 | **Our ready date differs from Issa's.** | Ours: "1 Mar 2027". Issa's note: "target date: 2027-03-03". | Show Issa's date when it exists. That date is the truth, as our own rule says. |
| H4 | **"You're eligible" is stronger than anything Issa says.** | Collecting: "You're eligible." Issa only says "preliminary review" and "prequalified". | "Your money passed Issa's check." Leave the eligibility decision to the embassy. |
| H5 | **The page speaks as an outside tool, not as Issa.** | "Issa checks", "Checked by Issa", "Issa would ask for a newer one", "Passed Issa's check". Issa itself says "Our legal team", "your preliminary check". | Say "we" and "our legal team", the way Issa does. Use one term for the check throughout: Issa's word, "preliminary check". |
| H6 | **The salary step gives the wrong reason.** | "30 Jan 2027 · Earlier, it would expire before you file." Salary slips don't expire. They have to cover the last 6 months. | Use each document's own reason as the step line. Don't use the general "expire" line. |

## Medium: tone and consistency

| # | Finding | Evidence | Fix |
|---|---|---|---|
| M1 | **A clickbait-style heading.** | "Five things the portal rejects without telling you why." Issa never writes like this. | "Before you submit: 5 checks." |
| M2 | **One action under two names.** | "Upload early" on the statement in the plan, "Check a newer statement" in the right bar. "Remind me on each date" in the header, "Remind me" in the right bar. | Keep one place for each action, or use the same label in both. |
| M3 | **A permanent negative label in the left nav.** | "Not ready · 1 Mar" sits in the nav for weeks. | Say what's coming instead: "Ready 3 Mar". |
| M4 | **Odd wording when the count hits zero.** | Ready to file: "0 documents and 5 checks to go". | When no documents are left, say "5 checks to go". |
| M5 | **Document names in a different case style from Issa's.** | Issa: "Passport Biodata Page", "Proof of Salary (Last 6 Months)". Ours: sentence case. | Either is fine. Make it a stated decision in the About page so it doesn't look accidental. |
| M6 | **Unsourced claims about what happens after filing.** | "About 5–15 working days." "Stay in the United Kingdom until you hear back." | Link these to the embassy source, as we do for the documents, or mark them as estimates. |
| M7 | **"Rough guess" is ours. Issa's word is "Free preview".** | Two words for the early, unofficial read. | Keep "Rough guess" (it's clearer), but don't also show "Free preview" anywhere. |

## Where ours is genuinely stronger (this survived the audit)
- When Issa says "not yet", our whole page changes. Issa's header still says "Upload your documents" and the count still says "1 of 1".
- Documents are ordered by how long they take and when they expire. Issa shows 7 rows with the same "REQUIRED" tag.
- A locked document now has "Upload early" with the risk stated first. Before this fix, we blocked people who were ready.
- Ours says plainly "Don't move the money. One dip restarts the clock." Issa hides that rule in a collapsed note, with 3 months in one place and 6 in another.

## What to fix first
1. C1 and C2: the date logic. Filing date = the slowest open document. Before the check, no "Start today" police certificate.
2. C3, C4, C5, H4: remove every promise Issa doesn't make.
3. H5: rewrite the copy as Issa speaking ("we", "our legal team", "preliminary check").
4. H1: the money rule in the account's currency, with a buffer.

## Status after fixes (8 Dec 2026)
- **Fixed:**
  - Critical: C1 to C5.
  - High: H1, H2, H4, H5, H6.
  - Medium: M1, M3, M4.
- **C1 (filing today):** the filing date now waits about 3 weeks for the police certificate until it's uploaded. Collecting reads "File in London from 29 Dec 2026", and once the certificate passes, it moves to today.
- **H3 (1 Mar vs 3 Mar) is not a bug.** The prototype's sample case (UK, London, 6 months, since Sep 2026) isn't the same case as the live account (India, 3 months). The remaining nuance: we count from the first of the month, while Issa counts from the day. That's a known limit of answering by month.
- **Open after the first pass (all fixed below):**
  - M2: one action under two names.
  - M5: case style of document names.
  - M6: sources for processing time and "stay in the country".
  - M7: "Rough guess" and "Free preview".
- **Medium findings fixed (8 Dec, second pass):**
  - **M2:** each action has one name. The statement in the plan and the right bar both say "Check a newer statement". Both reminder buttons say "Remind me on each date".
  - **M5:** document names now match Issa's own, in Title Case: "Proof of Salary (Last 6 Months)", "CV / Resume", "Certificate of Criminal Record Clearance". The country-specific detail moved into the line below ("Order an ACRO police certificate…"). The one exception is "Address in the United Kingdom", kept over Issa's "Address in Submission Country" because it's clearer.
  - **M6:** processing time now reads "usually 5–15 working days, though it varies". "Stay in the country" became "ask your case manager before you travel to Thailand".
  - **M7:** "Free preview" (Issa's word) is used only for the statement check. "Rough guess" is used only for the read from your answers. The result tag says "Preliminary review", as Issa does.
