# Our design vs Issa today

**Compared:** our prototype (remote-work sample case) against Issa's live DTV case page, both read on 6 Dec 2026. Issa was read without changing anything. Personal figures left out.

## Verdict
Below the "when can I file" header, our page has Issa's layout, Issa's order and Issa's interaction: a list of 10 documents, each with an Upload button. What we added is more text inside the same rows and more sections underneath. A reviewer would see a reskin with extra reading, not a better tool.

## New evidence: Issa's review came back
The real bank statement (uploaded 3 Dec) now shows **"Action required · Re-upload"** with this note:
- Upload another personal statement that shows 500,000 THB held for the required window, **or** keep the money in one account and **re-upload after 3 consecutive months (target date about 3 months out)**.

What this proves:
1. **Issa does work out a "ready from" date.** "Issa can't tell you when you're ready" is wrong, and we have to stop saying it.
2. But the date arrives **only after uploading and waiting**, inside a collapsed note, as an ISO date (2027-03-03), with the amount in a different currency.
3. **Nothing else on the page reacts to it.** The header still says "Upload your documents". The stage counter still says "1 of 1". The other 9 documents stay open to upload today, even though most would expire before that date.
4. **It contradicts itself.** The note says 3 consecutive months; the instructions below it still say 6 months of history.
5. The free check really does judge the holding period, not only the ending balance. Our note "Issa checks the ending balance" is now wrong.

Also changed since our last read: Issa now has three stages. Stage 1 is "Start here" (passport and photo), stage 2 is the statement only, stage 3 is the other 7.

## Section by section

| Section | Issa today | Ours | Same or different? |
|---|---|---|---|
| Left rail, top bar | Rail, Case manager, Manage, Help | The same | **Copy** |
| Header | "Upload your documents" | "Now · You can file in London", filing date, Estimate label | **Different**: the only real difference |
| Documents | 3 stages, rows with Required + Upload | 3 stages, rows with checks, a date line + Upload | **Same pattern**: the dates are text inside identical rows |
| Review result | Note in a collapsed row, page doesn't change | "Passed" with reasons; page doesn't change either | **Slightly better copy, same model** |
| Before you file | Journey step "Confirm you are abroad" | 5-item checklist | Small addition |
| Timeline, London checks, After you apply, Guarantee, DTV overview | DTV modal; guarantee in terms | Five more sections below the documents | **More to read**, mostly reference |
| Right rail | DTV card, Identity, Full Service upsell | DTV card, Your case form, Identity, Advisor | **Copy** plus a form |

## UX problems in our design
1. **The main thing you do is identical.** You scroll a list of 10 rows and press Upload. Nothing about the experience changes until you read the small print.
2. **The header contradicts the button.** "You can file now" sits above "Start the eligibility check". If I'm eligible, what is being checked?
3. **Our verdict comes from what people say, and the real test shows that's unreliable.** Self-reported savings said "ready"; Issa's real check said "not for about 3 months". A giant "Now" built on an estimate is exactly the false confidence we criticised.
4. **The same facts are repeated 3–4 times.** "Submitting in London" appears in the header and in "What London checks". "Held 9 months" appears in the header, timeline, London checks and guarantee. "10 to go" appears three times. Your answers appear in the top strip and again in the right rail.
5. **Everything has the same weight.** A CV and a police certificate look identical. Ten rows of the same shape tell you nothing about what matters this week.
6. **Too long.** Nine sections in one scroll. The DTV overview, guarantee and e-visa statuses are reference material, not things to do.
7. **Jargon for trust.** "Official / Secondary / Unverified / Sample" is a legend people have to learn before they can read the page.

## What would actually be better
Issa's weak moment is the one we just saw happen for real. It tells you "**not yet**" in a note and then leaves you with the same upload list. Most people applying are in this state for weeks or months. That's where the tool should be different.

**Change the page's shape: show one state at a time, not one list.**

| State | What the page shows | What Issa shows today |
|---|---|---|
| **Not ready yet** | "Ready on 3 Mar 2027" and a countdown. One rule, big: keep the money in this account. What's safe to do now (CV, employment letter). What's locked until a date, and why (statement, police certificate, photo). Reminders set. | A note in a collapsed row; all 10 uploads open |
| **Collecting** | Only the documents whose window is open now, most urgent first (police certificate before CV). Everything else waits, with its date. | All 10, same weight |
| **Ready to file** | The final checks and one button: file on the e-visa portal. | Journey step 4–5 |

Rules for the redesign:
- **The statement read is the truth; answers only give a first guess.** Show the guess small ("Probably March, check your statement to be sure"), never as a giant "Now".
- **When a result comes back, the whole page changes.** Header, counts and which documents are open all follow the result. Not a note.
- **Say each fact once.** One place for the embassy, one for the ready date, one for your answers.
- **Move reference material out.** The DTV overview, guarantee and statuses go behind the DTV card. The main page holds only what to do.
- **Keep Issa's upload and checker.** We change what the page decides to show you and when, not how files are checked.

## Corrections to earlier reports
- Adversarial audit H3 ("checks the ending balance only"): **wrong**. The review judged the holding window.
- Adversarial audit C1/C2: **partly wrong**. Issa does give a date, but only after the upload and the wait, and nothing else reacts to it.
- Adversarial audit H1 (counts uploads, not passes): **confirmed**. "1 of 1" is shown with Action required.
- Adversarial audit H2 (stale guidance): **confirmed**. The header still says "Upload your documents".
