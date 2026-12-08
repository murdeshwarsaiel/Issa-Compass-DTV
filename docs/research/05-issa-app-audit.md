# Issa's signed-in app vs DTV Readiness

Audit of Issa Compass's signed-in app (DIY plan, DTV remote-employment case), read on 3 Dec 2026 without changing anything. Personal details left out.

## 1. What Issa's app already has

### Shell
- **Left rail:** Overview · ACTIVE: DTV Application · MANAGE: Partners, Other Services, Referrals, Account · profile card with plan tier (DIY).
- **Top bar:** terms notice · Messages · Notifications · **Case manager** (support chat, "replies within 1 business day, Mon–Fri 10–6 Bangkok") · **Manage** (Edit case details, Contact us, Change visa type) · **Help** (Take the tour).

### Overview (dashboard)
- Hero: "Destination Thailand Visa · DIY · Step 2 of 7" + Upgrade.
- Tour nudge ("about a minute, ends at your first upload").
- **Do this next · 0 of 2:** Start your document checklist.
- **Your progress, 7 steps** (visible: 2 Add your documents securely · 3 We check your files against embassy rules · 4 Confirm you are abroad and ready to file · 5 File on the Thai e-Visa portal with confidence).
- Quick actions: explore other visas, visit the office, support.
- Right rail: **Getting started 0 of 3** (tour, first upload, say hi to your advisor) · **In-house legal / Full Service** upsell · Notifications.
- Activity tab: an event log ("Application step completed").

### DTV Application (case page)
- "Upload your documents" hero + **See how DIY works** (5 steps: Find visa → Upload → Pre-check → Results → Submit; DIY Plus and Full Service upsells inside).
- **Documents in two stages:** Eligibility check (passport biodata, bank statement; "Free preview") then Remaining (8). Each row: Required tag, Upload, 2 quick checks, and a full-instruction page with 8–11 checks.
- Bank statement full instructions already say: personal account only (no crypto or business accounts); **keep the 500,000 THB in the account until the visa is approved**; **statements dated within 30 days of submission**; "your embassy may want a stamp, a daily balance or a different currency amount. We will tell you before you upload."
- **Right rail:** DTV card (opens the overview modal: highlights, what's included incl. "99%+ approval rate", requirements) · **Identity for your e-visa** (fields extracted from uploads, tap to copy, ask for corrections) · In-house legal upsell.
- **Edit case details:** name, nationality, marital status, other passport, permanent residency elsewhere → **"Submitting in" set automatically**; current visa situation; WhatsApp; DTV purpose; applied before.
- **Change visa type:** wipes all uploads, progress and visa answers (keeps personal info).

### Other pages
- **Other Services:** 90-Day Report tracker (needs a Thai visa added), UK/US passport renewal, Thailand Privilege, work permit renewal, Thai bank account (**"DTV and TR holders cannot open a Thai bank account"**), Thai phone number, PR (coming soon).
- **Partners:** housing, moving, health cover, wealth, and **Muay Thai gyms and cooking schools** (Soft Power providers) via email intros.
- **Referrals:** give 5%, get 10%.
- **Account:** identity, channels, referrals, security, privacy.

## 2. What our prototype duplicates
| Our prototype | Issa already has |
|---|---|
| Embassy chosen from citizenship/residence | Edit case details → "Submitting in", automatic |
| Document checklist with checks | Two-stage upload with 8–11 checks per document and a live preliminary check |
| "Keep funds until the decision" | Statement instructions say the same |
| Statement under 30 days old | Statement instructions say the same |
| Advisor handoff | Case manager chat + In-house legal |
| DTV overview card | DTV card → overview modal |
| Progress steps | 7-step journey + Getting started checklist |

## 3. Where Issa appears to have nothing (the possible upgrade)
Status of each claim: **Seen** = on screen before any upload. **Inferred** = from Issa's own copy, not tested. **Untested** = needs an upload or an answer from Issa.

1. **Time.** *Seen:* no screen before upload mentions a holding period, a "ready from" date, reminders before applying, or when to order the police certificate. *Untested:* whether the statement check or its results add any of this after an upload.
2. **Being not quite ready.** *Inferred:* the eligibility check runs on uploaded files ("Passport and financial proof we review first to confirm your DTV path"). The checks listed are the *ending* balance and file format. Issa's DIY page says the instant check covers "legibility, format and type", and the walkthrough says the issue-by-issue breakdown needs DIY Plus ($89). *Untested:* whether the check reads month-by-month balances or dips, whether a person reviews it, and what the free result says to someone who isn't ready.
3. **Embassy differences, up front.** Issa says it "will tell you before you upload". Ours shows each embassy's rules with sources before any upload, and when two embassies give different dates.
4. **Changing your mind costs everything.** Change visa type deletes uploads and progress. Ours keeps every answer editable.
5. **Life after approval.** The 90-day tool needs a visa to be added by hand and isn't linked to the DTV case. Nothing tracks 180-day stays, the extension or the 180-day tax line.
6. **Honesty.** "99%+ approval rate" in the overview vs "DIY approval chances vary significantly by embassy" in the DIY walkthrough; ours shows sources and no odds.

## 4. Recommendation
Rebuild the prototype **inside Issa's app shell** instead of as a separate site:
- Same left rail and top bar, so it reads as Issa's product.
- Readiness becomes the missing step at the start of Issa's journey ("Step 1 · Check when you're ready"), and the dashboard's "Do this next" points to it when you aren't ready yet.
- Right rail keeps Issa's pattern: the DTV card (our overview), **Your case** (our editable answers, replacing the Edit case details modal and the destructive Change visa type) and the guarantee.
- Cut what Issa already does better (our separate document checklist) and hand off to its upload with dates added: "download your statement between A and B".
- Link "Once you're there" to Issa's own 90-Day Report and to its Muay Thai and cooking partners for the Soft Power route.
