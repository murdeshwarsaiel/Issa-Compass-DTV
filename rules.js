/*
  Rules as data.
  Every rule carries a status so the interface can say how much to trust it:
    official   – read on an official Thai government or embassy page
    secondary  – reported by a reputable secondary source, not on an official page
    unverified – reported, but sources conflict or no official page could be found
    sample     – illustrative data for this prototype (would come from Issa's community reports)
  Checked: 1 Dec 2026. Full sources: issa-research/reports/DTV visa and competitor landscape.md

  Rule parts: residence (who may apply here), holder (account type), balance,
  date (statement age), police (criminal record certificate), other.
  exceptCitizens hides a rule from citizens of the listed countries.

  residence.permits: what lets a non-citizen live in this country, and whether
  this embassy accepts it as "proof of permanent residence" (since 31 Aug 2026).
  police.within: months the certificate stays valid for this embassy.
  months: how long 500,000 THB must be held. monthsStatus says how sure we are.
*/
(function () {
  const DC = "https://washingtondc.thaiembassy.org/en/page/dtv-visa";
  const LON = "https://london.thaiembassy.org/en/content/adjustment-of-supporting-docdtv";
  const LON_FUNDS = "https://ask.in.th/question/what-are-the-requirements-for-applying-for-a-dtv-visa-through-the-london-embassy-regarding-bank-funds-and-statements";
  const TVS_FEES = "https://www.thai-visa-services.com/dtv-visa/dtv-best-embassy-to-apply";
  const TVS_REJ = "https://www.thai-visa-services.com/dtv-visa/dtv-rejected-reasons-2026";
  const BUD = "https://budapest.thaiembassy.org/en/publicservice/destination-thailand-visa-dtv";
  const SG = "https://singapore.thaiembassy.org/en/page/dtv-visa-workcation";
  const HCMC = "https://hochiminh.thaiembassy.org/en/page/destination-thailand-visa-dtv-th%E1%BB%8B-th%E1%BB%B1c-%C4%91i%E1%BB%83m-%C4%91%E1%BA%BFn-th";
  const FRA = "https://frankfurt.thaiembassy.org/de/page/destination-thailand-visa-dtv-workation";
  const MFA = "https://moscow.thaiembassy.org/en/publicservice/adjustment-to-supporting-documents-for-destination-thailand-visa-dtv-a";
  const TERMS = "https://www.issacompass.com/terms";
  const SEOUL = "https://seoul.thaiembassy.org/en/publicservice/required-documents-for-visa-application-and-import%3Fmenu%3D5fa4b2b321ace90bbc52e372%26page%3D5fa4ac18af46ee3780556b72";
  const EVISA_GUIDE = "https://image.mfa.go.th/mfa/0/umufy3EgqL/Guide_to_Thailand_evisa_v0.2.pdf";
  const ASK_FLIP = "https://ask.in.th/question/why-does-my-visa-application-status-change-from-pending-approval-to-pending-document-check-without-additional-requests";
  const ASK_STUCK = "https://ask.in.th/question/what-should-i-do-if-my-destination-thailand-visa-application-is-stuck-on-pending-document-check";
  const TRUSTPILOT = "https://www.trustpilot.com/review/www.thaievisa.go.th";
  const THAIGER = "https://thethaiger.com/guides/visa-information/how-to-secure-your-muay-thai-dtv-visa-without-the-risk";
  const TAT ="https://www.tatnews.org/2026/09/thailand-introduces-new-30-day-and-15-day-visa-exemption-rules-from-15-september/";

  const MFA_INFO = "https://image.mfa.go.th/mfa/0/xJ3BrCz2xe/DTV_Infographic.pdf";
  const THAIGER_DTV = "https://thethaiger.com/visas/dtv/";
  const TAX = "https://www.expattaxthailand.com/ufaq/what-happens-tax-wise-if-i-exceed-180-days-on-dtv/";

  window.RULES = {
    // The DTV at a glance. Route-specific lines come from purposes below. [icon, title, detail, status, url]
    overview: {
      get: [
        ["event_repeat", "5 years, multiple entry", "Come and go as often as you like", "official", BUD],
        ["date_range", "Up to 180 days each entry", "The clock restarts every time you enter", "official", BUD],
        ["sync", "Extend once by 180 days", "At an immigration office in Thailand, about 1,900 THB", "secondary", THAIGER_DTV],
        ["family_restroom", "Spouse and children under 20 can join", "Each applies for their own DTV", "official", DC]
      ],
      not: [
        ["flight", "Applying from inside Thailand", "Be in the embassy's country when you apply", "official", MFA_INFO]
      ],
      there: [
        ["home", "Report your address every 90 days", "Only if you stay 90 days in a row", "secondary", THAIGER_DTV],
        ["receipt_long", "180+ days in a year can mean Thai tax", "The DTV has no tax exemption. Ask a tax adviser.", "secondary", TAX]
      ]
    },
    checked: "2026-12-01",

    dtv: {
      name: "Destination Thailand Visa (DTV)",
      minFunds: 500000,
      minFundsUSD: 16000, // Washington DC's own figure
      validity: "5 years, multiple entry, up to 180 days per entry",
      source: { label: "Royal Thai Embassy, Washington DC", url: DC, status: "official" }
    },

    embassies: {
      "us-dc": {
        name: "Royal Thai Embassy, Washington DC",
        short: "Washington DC",
        country: "US",
        code: "WAS",
        months: 3,
        monthsStatus: "official",
        residence: {
          permits: [
            { id: "pr", label: "Green card", ok: true },
            { id: "visa", label: "A US visa with 6+ months left", ok: true },
            { id: "short", label: "A US visa with under 6 months left", ok: false }
          ],
          needs: "a green card or a US visa with 6+ months left",
          status: "official", url: DC
        },
        police: { name: "FBI background check", within: 3, status: "official", url: DC },
        rules: [
          { text: "Non-US citizens: green card or US visa with 6+ months left", part: "residence", exceptCitizens: ["US"], status: "official", url: DC },
          { text: "Savings or checking account. A family account counts with a birth or marriage certificate", part: "holder", status: "official", url: DC },
          { text: "500,000 THB at each month-end, for 3 months", part: "balance", status: "official", url: DC },
          { text: "FBI background check issued in the last 3 months", part: "police", status: "official", url: DC },
          { text: "Non-US citizens: signed HR or manager letter. No pay stubs", part: "other", exceptCitizens: ["US"], status: "official", url: DC },
          { text: "Fee: USD 400, non-refundable", part: "other", status: "official", url: DC }
        ],
        processing: null,
        tripups: [
          { text: "Large deposit in the 90 days before applying", part: "balance", status: "secondary", url: TVS_REJ }
        ]
      },

      "uk-london": {
        name: "Royal Thai Embassy, London",
        short: "London",
        country: "GB",
        code: "LON",
        months: 6,
        monthsStatus: "unverified", // reports range from 30 days to 6 months; we assume the strictest
        residence: {
          permits: [
            { id: "ilr", label: "Indefinite leave to remain or settled status", ok: true },
            { id: "irish", label: "Irish citizen or long-term Irish residency", ok: true },
            { id: "visa", label: "A work, study or family visa", ok: false }
          ],
          needs: "indefinite leave to remain, or Irish long-term residency",
          status: "official", url: LON
        },
        police: { name: "ACRO police certificate", within: 6, status: "official", url: LON },
        rules: [
          { text: "Non-UK citizens: indefinite leave to remain or Irish long-term residency", part: "residence", exceptCitizens: ["GB"], status: "official", url: LON },
          { text: "500,000 THB held. Period not published; we assume 6 months", part: "balance", status: "unverified", url: LON_FUNDS },
          { text: "Statement under 30 days old (reported)", part: "date", status: "unverified", url: LON_FUNDS },
          { text: "ACRO police certificate issued in the last 6 months", part: "police", status: "official", url: LON },
          { text: "Fee: GBP 300", part: "other", status: "secondary", url: TVS_FEES }
        ],
        processing: "5–15 working days",
        tripups: [
          { text: "Large deposit in the 90 days before applying", part: "balance", status: "secondary", url: TVS_REJ }
        ]
      },

      "hu-budapest": {
        name: "Royal Thai Embassy, Budapest",
        short: "Budapest",
        country: "HU",
        code: "BUD",
        months: 6,
        monthsStatus: "official",
        residence: {
          permits: [
            { id: "permit", label: "A Hungarian residence permit", ok: true }
          ],
          needs: "a Hungarian residence permit (page not yet updated for the 31 Aug rule)",
          status: "unverified", url: BUD
        },
        police: { name: "criminal record certificate", within: null, status: "official", url: MFA },
        rules: [
          { text: "Non-Hungarian citizens: residence permit. Page not yet updated for the 31 Aug rule", part: "residence", exceptCitizens: ["HU"], status: "unverified", url: BUD },
          { text: "Bank account. No crypto or investment statements", part: "holder", status: "official", url: BUD },
          { text: "500,000 THB on a 6-month statement, or a sponsor letter", part: "balance", status: "official", url: BUD },
          { text: "Criminal record certificate (required since 31 Aug)", part: "police", status: "official", url: MFA },
          { text: "Fee: EUR 350, non-refundable", part: "other", status: "official", url: BUD }
        ],
        processing: null,
        tripups: []
      },

      "sg-singapore": {
        name: "Royal Thai Embassy, Singapore",
        short: "Singapore",
        country: "SG",
        code: "SIN",
        months: 3,
        monthsStatus: "official",
        residence: {
          permits: [
            { id: "pr", label: "Permanent resident", ok: true },
            { id: "pass", label: "Employment Pass or another work pass", ok: false }
          ],
          needs: "Singapore PR. Employment Pass holders can't apply here",
          status: "official", url: SG
        },
        police: { name: "criminal record certificate", within: null, status: "secondary", url: MFA },
        rules: [
          { text: "Citizens and permanent residents only. No Employment Pass holders", part: "residence", exceptCitizens: ["SG"], status: "official", url: SG },
          { text: "Singapore or Thai savings account. No investment or CPF accounts", part: "holder", status: "official", url: SG },
          { text: "500,000 THB (about SGD 20,000) on 3 months of statements", part: "balance", status: "official", url: SG },
          { text: "Criminal record certificate: required by Thailand, not on Singapore's list", part: "police", status: "secondary", url: MFA },
          { text: "Remote workers: stamped company letter, 3 months of pay slips, ACRA profile", part: "other", status: "official", url: SG },
          { text: "Fee: SGD 500, non-refundable. Apply 21 working days ahead", part: "other", status: "official", url: SG }
        ],
        processing: "21 working days",
        tripups: []
      },

      "vn-hcmc": {
        name: "Royal Thai Consulate-General, Ho Chi Minh City",
        short: "Ho Chi Minh City",
        country: "VN",
        code: "SGN",
        months: 3,
        monthsStatus: "unverified", // the page sets no period; 3 months is our assumption
        residence: {
          permits: [
            { id: "trc", label: "Temporary or permanent residence card (TRC/PRC)", ok: true },
            { id: "evisa", label: "An e-visa or NA17/CT07 registration", ok: false }
          ],
          needs: "a temporary or permanent residence card. E-visas and NA17/CT07 don't count",
          status: "official", url: HCMC
        },
        police: { name: "Criminal Record Certificate No. 2", within: null, status: "official", url: HCMC },
        rules: [
          { text: "Foreigners: residence card (TRC or PRC). NA17 and CT07 not accepted", part: "residence", exceptCitizens: ["VN"], status: "official", url: HCMC },
          { text: "At least 500,000 THB. No period stated; we assume 3 months", part: "balance", status: "official", url: HCMC },
          { text: "Criminal Record Certificate No. 2", part: "police", status: "official", url: HCMC },
          { text: "Fee: USD 340 by card, non-refundable", part: "other", status: "official", url: HCMC }
        ],
        processing: "5 working days",
        tripups: [
          { text: "Money split across accounts", part: "holder", status: "secondary", url: TVS_REJ }
        ]
      },

      "de-berlin": {
        name: "Royal Thai Embassy, Berlin",
        short: "Berlin",
        country: "DE",
        code: "BER",
        months: 3,
        monthsStatus: "unverified",
        residence: {
          permits: [
            { id: "permit", label: "A German residence permit", ok: true }
          ],
          needs: "a German residence permit (no official Berlin page found)",
          status: "unverified", url: null
        },
        police: { name: "criminal record certificate", within: null, status: "official", url: MFA },
        rules: [
          { text: "Non-German citizens: residence permit. No official Berlin page found", part: "residence", exceptCitizens: ["DE"], status: "unverified", url: null },
          { text: "500,000 THB, e.g. statements for the last 3 months, or a sponsor letter", part: "balance", status: "secondary", url: FRA },
          { text: "Criminal record certificate (required since 31 Aug)", part: "police", status: "official", url: MFA },
          { text: "Documents in Thai or English, or a certified translation", part: "other", status: "secondary", url: TVS_REJ }
        ],
        processing: null,
        tripups: []
      }
    },

    countries: [
      { code: "GB", name: "United Kingdom", embassy: "uk-london" },
      { code: "US", name: "United States", embassy: "us-dc" },
      { code: "DE", name: "Germany", embassy: "de-berlin" },
      { code: "HU", name: "Hungary", embassy: "hu-budapest" },
      { code: "SG", name: "Singapore", embassy: "sg-singapore" },
      { code: "VN", name: "Vietnam", embassy: "vn-hcmc" },
      { code: "IN", name: "India", embassy: null },
      { code: "AU", name: "Australia", embassy: null }
    ],

    changes: [
      {
        date: "2026-08-31",
        title: "Proof of permanent residence and a police certificate now required",
        body: "You can only apply where you're a citizen or permanent resident, and each embassy defines residence its own way. A criminal record certificate is now required too.",
        status: "official",
        url: MFA,
        affects: "all"
      },
      {
        date: "2026-09-15",
        title: "Visa-free stays cut to 30 days",
        body: "Visa exemption dropped from 60 to 30 days for about 60 countries, so 'come in visa-free and sort it out later' is a shorter runway.",
        status: "official",
        url: TAT,
        affects: "waiting"
      }
    ],

    purposes: {
      remote: {
        label: "I work remotely",
        route: "Remote work route",
        why: "You work for a company outside Thailand. The DTV lets you live here and keep doing that job.",
        allows: [["laptop_mac", "Work for your employer abroad"], ["date_range", "Up to 180 days a stay"], ["event_repeat", "Valid for 5 years"], ["family_restroom", "Spouse and children under 20 can join"]],
        not: [["block", "No Thai employer or clients"]],
        status: "official",
        url: DC
      },
      freelance: {
        label: "I'm a freelancer",
        route: "Remote work route",
        why: "Your clients or business are outside Thailand. Freelancers use the same route as remote employees.",
        allows: [["work", "Clients or business abroad"], ["date_range", "Up to 180 days a stay"], ["event_repeat", "Valid for 5 years"]],
        not: [["block", "No Thai clients or employer"]],
        status: "official",
        url: BUD
      },
      softpower: {
        label: "Muay Thai, cooking or a course",
        route: "Soft Power route",
        why: "You're joining a Thai programme, like Muay Thai, cooking or medical treatment, with a registered Thai provider.",
        allows: [["sports_martial_arts", "Train at a registered Thai school"], ["timer", "Course of 6+ months; 9+ is safer"], ["date_range", "Up to 180 days a stay"], ["event_repeat", "Valid for 5 years"]],
        not: [["block", "No paid work. Language schools often refused"]],
        status: "official",
        url: BUD
      }
    },

    proof: {
      remote: "Signed letter or contract from a company outside Thailand",
      freelance: "Portfolio, invoices or client contracts from outside Thailand",
      softpower: "Enrolment letter from a registered Thai school or camp, for 6+ months"
    },

    // Issa's money-back guarantee, as its terms read on 29 Nov 2026 (§7.3).
    guarantee: {
      checked: "2026-11-29",
      url: TERMS,
      covers: "Issa's service fee",
      notCovered: "the embassy fee"
    },

    // After you submit: the e-visa portal's statuses, in the order you'll usually see them.
    portal: {
      statuses: [
        { name: "Pending Payment", means: "Not fully submitted yet. Pay the embassy fee to send it.", status: "official", url: SEOUL },
        { name: "Pending Document Check", means: "The embassy is screening your documents. It can come back here more than once; check your email for requests.", status: "official", url: SEOUL },
        { name: "Pending Approval", means: "Documents passed screening and a consular officer is deciding. Reported to flip back to document check without a request.", status: "unverified", url: ASK_FLIP },
        { name: "Approved", means: "Your e-visa arrives by email as a PDF. Print it and carry it when you fly.", status: "secondary", url: ASK_STUCK }
      ],
      // The avoidable mistakes behind most 2026 portal complaints. Fees aren't refunded.
      precheck: [
        { id: "photo", title: "Photo under 200 KB", sub: "Recent, passport-style, saved as a JPG", text: "Photo is a recent passport-style JPG under 200 KB", status: "official", url: EVISA_GUIDE },
        { id: "files", title: "Each file under 3 MB", sub: "JPG or PDF, one per field. Merge statement pages.", text: "Each file is a JPG or PDF under 3 MB, one file per field. Merge multi-page statements into one PDF", status: "official", url: SEOUL },
        { id: "passport", title: "Passport details match", sub: "Number and issue date, exactly as scanned", text: "Passport number and issue date match the scan exactly", status: "secondary", url: TRUSTPILOT },
        { id: "outside", title: "Outside Thailand", sub: "Be in the embassy's country when you submit", text: "You'll be in the embassy's country when you submit, not in Thailand", status: "official", url: MFA },
        { id: "language", title: "English or Thai only", sub: "Anything else needs a translation", text: "Every document is in English or Thai, or has a translation", status: "secondary", url: TVS_REJ }
      ]
    },

    // What a clean Soft Power enrolment letter shows. Gyms rarely tell you.
    letter: {
      status: "secondary",
      url: THAIGER,
      items: ["School's licence number on the letterhead", "Signed by the registered director", "A real address you can look up", "A course plan with dates and hours, not a gym membership", "6 months or longer; 9+ is safer"]
    }
  };
})();
