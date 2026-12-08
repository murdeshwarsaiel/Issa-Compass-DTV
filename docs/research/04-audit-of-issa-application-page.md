# Adversarial audit: Issa's DTV Application page

**Page:** app.issacompass.com, DTV Application case (DIY plan, remote employment), with the dashboard and the document detail it links to.
**When:** 3 Dec 2026, after a real bank statement was uploaded and went into review.
**Method:** read-only walk of every element, state and dialog in Chrome, plus DOM, heading, landmark and contrast checks. Nothing was saved, sent or changed. Personal details and figures left out.
**Stance:** assume the page is wrong until it proves otherwise. Each finding has the evidence I saw. Anything I couldn't verify is listed at the end.

## Verdict
The page is an **upload queue, not an application guide**. It answers "what files do you want?" but not the three questions an applicant actually has:
1. **Am I eligible yet?**
2. **Where do I apply?**
3. **When should I do each thing?**

It collects documents before it knows the embassy or the filing date, then judges them against rules that depend on both. Users can do real, sometimes costly work (police certificate, translations) that turns out to be early, stale or for the wrong embassy.

## Critical

| # | Finding | Evidence | Why it hurts |
|---|---|---|---|
| C1 | **Eligibility is only found out by uploading and waiting.** | "Eligibility check: Passport and financial proof we review first". The only way in is Upload. Nothing asks about savings or timing first. | Someone 2 months into a 6-month hold, or with a dip, gathers documents and waits for a review to learn what a 30-second question could have told them. |
| C2 | **The page is time-blind.** It states time rules but never computes a date. | "Statements must be dated within 30 days of submission." The police certificate must be "issued within the last 6 months". The case has no filing date anywhere. | A statement uploaded today expires 30 days later. If filing is months away it's wasted, and the user isn't told. The police certificate has the same trap. |
| C3 | **The case doesn't know the embassy, but claims embassy-specific checks.** | Edit case details: Nationality "Select your nationality" (empty); "Submitting in: Set once your nationality is saved". Copy elsewhere: "checked against the embassy's exact requirements"; "Your embassy may want a stamp, a daily balance, or a different currency amount." | It can't check against an embassy it doesn't know. The statement is already in review with no embassy set. |
| C4 | **It promises guidance after the moment has passed.** | Shown on the uploaded statement: "…We will tell you **before you upload**." | The promise is broken by the screen it's on. Embassy-specific requirements come after the work, not before it. |
| C5 | **"In review" tells you nothing.** | Detail: "In review. We are checking this upload now." No time, no list of what's checked, no next step. The dashboard says "Notifications: You're all caught up." | The most anxious moment of the flow has no information and no follow-up. The DIY page promises "under 5 seconds" and "minutes". |

## High

| # | Finding | Evidence | Why it hurts |
|---|---|---|---|
| H1 | **Progress counts uploads, not passes.** | Eligibility "1 of 2" while the statement is "In review". Getting started ticks "Upload your first document". | It feels like progress when nothing has been confirmed. If the review fails, the count goes backwards. |
| H2 | **Guidance goes stale.** | After the upload the hero still says "Upload your files below to start your preliminary check". The dashboard still says "Do this next: Start your document checklist". | The app doesn't react to what the user has done, so its advice stops being trusted. |
| H3 | **It checks the ending balance only.** | Statement checks: "Ending balance of at least 500,000 THB". Nothing about how long it's been held or a dip. | Embassies judge holding, not just the last day. The official Washington DC page asks for 3 months of balance history; others ask for six. A passing preview can still be refused. |
| H4 | **The important rules come after the upload, in the wrong order.** | Detail screen: upload zone first; "Keep the 500,000 THB in the account until the visa is approved" and the 30-day rule appear beside it only once you're there; "Instructions · 8 checks" sits collapsed below the fold. | "Don't move the money" and "dated within 30 days" decide when to download the statement, so they belong before anyone does it. |
| H5 | **Changing your mind deletes your work.** | "Change visa type?" "…will be permanently removed: All uploaded documents · Your application progress · Visa-specific answers". | A user unsure between DTV routes, or DTV and another visa, is punished for exploring. |
| H6 | **A wrong dependency.** | Identity panel: "Address in Thailand: Waiting on **Address in Submission Country**". | A bug, and it points users at the wrong document. |
| H7 | **Claims that contradict each other.** | DTV overview: "99%+ Approval rate". DIY walkthrough: "your visa approval chances can vary significantly by embassy and situation". | One of them is wrong, and both sit on the page where trust matters most. |

## Medium

| # | Finding | Evidence | Better |
|---|---|---|---|
| M1 | "REQUIRED" on all 10 rows, at 9.5px. | Every row. | If everything is required, say it once. Use the row's slot for what varies: a date, the status, who it comes from. |
| M2 | All documents look the same effort. | Same icon, same row, same Upload. | The police certificate takes weeks and expires; a CV takes minutes. Lead time should set the order. |
| M3 | All 10 uploads are open before eligibility is confirmed. | Stage 2 rows have active Upload buttons while stage 1 is "In review". | Unlocking stage 2 after a pass stops wasted effort. If not, say why it's safe to start. |
| M4 | The journey hides its end. | "Step 2 of 7". "Show full journey" lists 2–5 only. | Show the whole road, including after you file: approval, entry, 90-day reports, the extension. |
| M5 | "Free preview" isn't explained. | A 9px badge on both eligibility rows. | Say what's free and what's paid in words. |
| M6 | Copy slips. | "your bank statement of 500,000 **thb**"; "Continue" with no destination; "Add another file" and "Add more files" on one screen. | Fix the casing, name where Continue goes, use one add action. |
| M7 | Upsell density. | Upgrade (hero), In-house legal card, Compare, plus two upsells inside the DIY tour. | Show one contextual upgrade at the point it helps, e.g. after a failed check. |

## Accessibility (measured)

| # | Finding | Evidence |
|---|---|---|
| A1 | **No usable headings.** | The only `<h1>` is a hidden "This page is taking too long to load." "Your documents" is a `<p>`. Screen-reader users can't jump between sections. |
| A2 | Two `<main>` landmarks (one empty). | DOM. |
| A3 | Duplicate controls. | 20 "Expand preview for …" buttons for 10 rows. |
| A4 | Text too small and too low contrast. | "REQUIRED" 9.5px; "Free preview" 9px, green on a 12% green tint; locked identity rows 12px at **3.54:1** (fails AA 4.5:1). |
| A5 | Generic page title. | Every page is "Effortless Visas for Thailand \| Issa Compass". |

## Not verified
- ~~What the review returns~~ **Checked 6 Dec 2026:** "Action required · Re-upload". The note asks for another statement showing the amount held for the required window, or to keep the money and re-upload after 3 consecutive months, with a target date. So the review does judge holding time, and H3 is wrong. C1 and C2 are softened: a date exists, but only after the upload and the wait, and nothing else on the page reacts to it. H1 and H2 are confirmed ("1 of 1" with Action required; the header still says "Upload your documents"). See `Our design vs Issa today.md`.
- Phone layout and keyboard focus order (not tested in your browser).
- Whether the embassy fills in once nationality is saved, and whether checks then change.

## Where the redesign should go (the upgrade, not a copy)
1. **Answer before you ask for files.** Replace "Upload your documents" with a readiness verdict from three answers and an optional statement read: *"You can file at London from 1 Apr 2027."* Eligibility first, uploads second. (Fixes C1, C3.)
2. **One filing date drives everything.** Set a target date, and every document gets a window: *get after X, valid until Y.* Uploads that would expire before filing are held with *"Upload from X"*. (C2, H4, M2.)
3. **Know the embassy up front, and show it.** "Submitting in London" sits on the page with that embassy's rules and sources before any upload. (C3, C4.)
4. **Make review a moment of information.** Say how long it takes and what's checked (name, 6 months, balance held since…, dips), send a notification, and give a result with reasons and dates. (C5, H3.)
5. **Count passes, show the whole road, never delete.** Progress counts confirmed documents. The journey shows steps 1–7 through to after approval. Changing route or visa keeps your work. (H1, H2, H5, M4.)
