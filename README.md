<div align="center">

<img src="docs/logo.svg" width="56" alt="">

# Issa Compass · DTV plan

**A redesign of the DTV application page in [Issa Compass](https://issacompass.com).**<br>
It turns a checklist of uploads into a dated plan that answers two questions:<br>
*when can I file, and what do I do today?*

**[Open the live prototype →](https://murdeshwarsaiel.github.io/Issa-Compass-DTV/)**<br><br>[Jump to a state](#jump-to-a-state) · [Why it's built this way](#design-decisions) · [Research](#research)

<br>

<img src="docs/screenshots/wait.png" alt="The plan in the 'Not ready yet' state: a large filing date of 6 April, a timeline of six months with two held, today's one task, and the rule about keeping the money in the account." width="900">

</div>

<br>

## The problem

Applying for a Destination Thailand Visa is a **timing problem disguised as a paperwork problem**.

- The money (500,000 THB) has to sit in one account for months before it counts. One dip restarts the clock.
- Some documents expire. A police certificate lasts 3 to 6 months; a bank statement, weeks.
- Others can only be got near the end. Upload too early and you're asked again.

Issa's current page lists ten documents in three stages, and its preliminary review checks the bank statement. But nothing turns that into a date. Applicants work the calendar out themselves, or ask their case manager.

## What changes

| | Issa today | This redesign |
|---|---|---|
| **First thing you see** | A list of ten uploads | The day you can file, and how many days away it is |
| **Statement check result** | Passed or not | A date: when the money qualifies, and when you can file |
| **Order of work** | Three stages, no dates | Each document on the day it can be uploaded, plus Issa's three stages as a List view |
| **What to do now** | Work it out | One task on the first screen ("Order an ACRO police certificate") |
| **The rule that gets people rejected** | Beside the statement upload, once you're there | "Don't move the money", on the first screen, in your own currency, with a margin for exchange rates |
| **Documents that expire** | Upload any time | Locked until they'd still be valid on your filing day, with *Upload early* if you want to anyway |
| **Embassy differences** | Not shown | Each embassy's own rules, with the source, and a note where a rule isn't published |

## The four states

The page is one plan that moves through four states. The panel's colour changes with each, so you can tell where you stand at a glance.

<table>
<tr>
<td width="50%"><img src="docs/screenshots/guess.png" alt="Before the check: a rough guess from your answers, asking for a bank statement."><br><b>Before the check.</b> A rough guess from three answers, and one action: upload a statement for Issa's free review.</td>
<td width="50%"><img src="docs/screenshots/wait.png" alt="Not ready yet: the filing date, months held, and today's task."><br><b>Not ready yet.</b> The review says when the money qualifies. The plan works back from that date.</td>
</tr>
<tr>
<td><img src="docs/screenshots/collect.png" alt="Collecting: the statement passed, a strip showing documents passed and still to go."><br><b>Collecting.</b> The money passed. Documents still to go, each on its own date.</td>
<td><img src="docs/screenshots/file.png" alt="Ready to file: all documents passed, four last checks, and identity details to copy into the e-visa form."><br><b>Ready to file.</b> Four last checks before the non-refundable fee, and the e-visa form's fields ready to copy.</td>
</tr>
</table>

<details>
<summary><b>On a phone</b></summary>
<br>
<img src="docs/screenshots/phone-wait.png" alt="The 'Not ready yet' state on a phone." width="320">
</details>

## Run it

Live at **<https://murdeshwarsaiel.github.io/Issa-Compass-DTV/>**, served by GitHub Pages. To run it yourself: no build step, no dependencies, plain HTML, CSS and JavaScript.

Clone or download this repository, then from its folder:

```bash
python3 -m http.server 4330
```

Open <http://localhost:4330>. Any static server works, and so does GitHub Pages ([below](#deploy-to-github-pages)).

### Jump to a state

Skip the three questions and open the plan as a sample UK remote worker:

| State | Live link |
|---|---|
| Before the check | [`?demo=guess`](https://murdeshwarsaiel.github.io/Issa-Compass-DTV/?demo=guess) |
| Not ready yet | [`?demo=wait`](https://murdeshwarsaiel.github.io/Issa-Compass-DTV/?demo=wait) |
| Collecting | [`?demo=collect`](https://murdeshwarsaiel.github.io/Issa-Compass-DTV/?demo=collect) |
| Ready to file | [`?demo=file`](https://murdeshwarsaiel.github.io/Issa-Compass-DTV/?demo=file) |

Running it locally, add the same `?demo=` to <http://localhost:4330>.

Inside the prototype, the bar above the plan switches between the same four states.

## How the date is worked out

```mermaid
flowchart LR
  A[Three questions] --> B[Embassy<br>where you can file]
  B --> C{Issa's statement<br>review}
  C -- short --> D[Top up, then hold]
  D --> E
  C -- not yet --> E[Money qualifies<br>on date X]
  C -- passed --> F[Money qualifies today]
  E --> G[Filing date =<br>later of money + review<br>and police certificate]
  F --> G
  G --> H[Each document placed<br>on the day it can be uploaded]
```

The filing date is the later of two things: the day the money qualifies plus time for the review, and the day the police certificate can be in hand. Every other date in the plan is worked back from it.

## Design decisions

- **Lead with the date, not the list.** The question people bring is "when?", so the answer is the largest thing on the page. The list is still one click away.
- **Keep Issa's world.** Same sidebar, logo, stages, document names and checks as the live app. Applicants who know Issa shouldn't have to relearn it, and the List view is Issa's three stages exactly.
- **Build on Issa's own check.** The date comes from Issa's existing preliminary review of the statement, not from what people say they have.
- **One task at a time.** The first screen shows a single next step instead of ten open items.
- **Say what isn't known.** Where an embassy doesn't publish a rule, the page says so next to it and plans for the stricter reading. No approval odds, because no embassy publishes rejection rates.
- **Rules are data.** Every rule in [`rules.js`](rules.js) carries a source link and a status: official, secondary, unverified or sample. 42 rules are from official pages, across 6 embassies.

The longer version, with the evidence behind each choice, is in [`about.html`](about.html).

## What's real and what's assumed

**Real:** rules read on Thai government and embassy pages on 1 Dec 2026 (Washington DC, London, Budapest, Singapore, Ho Chi Minh City, and the foreign ministry's 31 Aug notice), Issa's document list and stages, and its guarantee terms as of 29 Nov 2026.

**Assumed, and labelled in the prototype:**

- **Reviews are simulated.** In the real product they're Issa's preliminary review and document checks.
- **A police certificate takes 21 days.** Real times are about 2 to 4 weeks.
- **A review takes 5 days.**
- **Exchange rates are fixed.** The real product would use a live rate.
- **The statement and identity details are samples.** Nothing is uploaded and nothing leaves the browser.

## Quality checks

- **Contrast:** text on every state's coloured panel measured against each gradient stop, in light and dark. The lowest is 4.64:1, above WCAG AA's 4.5:1.
- **Keyboard and screen readers:** visible focus, a skip link, named controls, and the sidebar opens on keyboard focus as well as hover.
- **Motion:** every animation is switched off for people who ask for reduced motion.
- **Layout:** checked at phone and desktop widths with no horizontal scroll, and spacing measured across every state, view and sheet.
- **Reviews:** two design critiques, a technical audit, and an adversarial audit against Issa's live page. The findings are in [`docs/research`](docs/research).

**Known issues:** each click redraws the page, so an open section can close and focus can jump after an action. Changing your savings in *Manage* re-runs the statement check, which is intended, but the page doesn't warn you before it does.

## Project structure

```
index.html            the prototype
about.html            the case: problem, evidence, what's assumed, what's next
app.js                state, date logic and rendering (no framework)
rules.js              embassy rules as data, each with a source and status
styles.css            design tokens, light and dark themes
docs/screenshots/     images in this README
docs/research/        the research and audits behind the design
```

## Research

Written while the work was in progress, so the earlier reports call the concept by its working name, *DTV Readiness*.

| | |
|---|---|
| [Problem statement](docs/research/01-problem-statement.md) | The root cause and the evidence for it |
| [DTV and competitor landscape](docs/research/02-dtv-and-competitor-landscape.md) | The rules by embassy, and how other services handle them |
| [Competitor gaps](docs/research/03-competitor-gaps-teardown.md) | Features and patterns from visa, tax and mortgage tools |
| [Audit of Issa's application page](docs/research/04-audit-of-issa-application-page.md) | What the current page does and doesn't do |
| [Issa app audit](docs/research/05-issa-app-audit.md) | The signed-in app, page by page |
| [Our design vs Issa today](docs/research/06-our-design-vs-issa-today.md) | Where this is better, and where Issa still is |
| [Adversarial audit of the redesign](docs/research/07-adversarial-audit-of-our-redesign.md) | Everything wrong with this design, and what was fixed |

## Deploy to GitHub Pages

1. Push this folder to the root of a public repository's `main` branch.
2. In the repository, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`.
4. The site appears at `https://<username>.github.io/<repo>/` within a couple of minutes. This one is at <https://murdeshwarsaiel.github.io/Issa-Compass-DTV/>.

<br>

---

<sub>A design concept for a take-home exercise. Not affiliated with or endorsed by Issa Compass, and not legal advice. Issa Compass's name and logo belong to Issa Compass.</sub>
