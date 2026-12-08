(function () {
  "use strict";

  const R = window.RULES;
  const MIN = R.dtv.minFunds;
  const DAY = 86400000;
  const STORE = "dtv-readiness-v1";
  const app = document.getElementById("app");

  /* ---------- Dates ---------- */
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const monthStart = (d) => new Date(d.getFullYear(), d.getMonth(), 1);
  const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, 1);
  // Issa writes dates as "13 Jul 2026" (three-letter months, no "Sept").
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const fmtDate = (d) => `${d.getDate()} ${MON[d.getMonth()]} ${d.getFullYear()}`;
  const fmtMonth = (d) => `${MON[d.getMonth()]} ${d.getFullYear()}`;
  const fmtMonthShort = (d) => MON[d.getMonth()];
  const toMonthValue = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  const fromMonthValue = (v) => { const [y, m] = v.split("-").map(Number); return new Date(y, m - 1, 1); };
  const daysUntil = (d) => Math.max(0, Math.ceil((d - today) / DAY));
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const shiftMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, d.getDate());
  const thb = (n) => `${Math.round(n).toLocaleString("en-US")} THB`;
  const thbShort = (n) => n >= 1000 ? `${Math.round(n / 1000)}k` : String(Math.round(n));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Sample statement (monthly lowest balance) ---------- */
  function sampleStatement() {
    const lows = [505000, 532000, 548000, 521000, 539000, 476000, 568000, 612000];
    return lows.map((low, i) => ({ month: toMonthValue(addMonths(monthStart(today), i - lows.length)), low }));
  }

  /* ---------- State (kept in the browser, never wiped by editing) ---------- */
  const defaults = {
    step: 0,
    purpose: null,
    citizenship: "GB",
    residence: "GB",
    fundsMode: null,
    since: toMonthValue(addMonths(monthStart(today), -2)),
    amount: 440000,
    statement: null,
    hasProof: false,
    passportOk: true,
    resType: null,
    policeOk: false,
    embassy: null,
    reminder: false,
    view: "plan",
    docs: {},
    pre: {},
    fileOn: null,   // the date you plan to file; every document window is timed to it
    review: {},     // doc id -> "review" while Issa checks it
    results: {},    // doc id -> what the check found, in words
    showAdvisor: false,
    check: null,    // what Issa's statement check said: { status: "pass" | "wait" | "short", at }
    rejected: {},   // doc id -> why our check didn't accept it
    photoTried: false
  };
  // Answers a plan link carries. Bank data never goes in the link.
  const SHARE_KEYS = ["purpose", "citizenship", "residence", "resType", "fundsMode", "since", "amount", "embassy", "hasProof", "passportOk", "policeOk"];
  let state = fromLink() || load();

  function fromLink() {
    const m = location.hash.match(/^#plan=([A-Za-z0-9_-]+)$/);
    if (!m) return null;
    try {
      const data = JSON.parse(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")));
      const picked = {};
      SHARE_KEYS.forEach((k) => { if (k in data) picked[k] = data[k]; });
      const s = Object.assign({}, defaults, picked, { step: 3, view: "plan" });
      if (s.fundsMode === "statement") s.statement = sampleStatement();
      history.replaceState(null, "", location.pathname + location.search);
      localStorage.setItem(STORE, JSON.stringify(s));
      return s;
    } catch (e) { return null; }
  }
  function planLink() {
    const data = {};
    SHARE_KEYS.forEach((k) => { data[k] = state[k]; });
    const code = btoa(JSON.stringify(data)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `${location.origin}${location.pathname}#plan=${code}`;
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORE);
      if (raw) return Object.assign({}, defaults, JSON.parse(raw));
    } catch (e) { /* storage unavailable: run without it */ }
    return Object.assign({}, defaults);
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch (e) { /* ignore */ }
  }
  function set(patch, opts) {
    state = Object.assign({}, state, patch);
    save();
    render(opts);
  }

  /* ---------- Rules engine ---------- */
  const country = (code) => R.countries.find((c) => c.code === code);

  // Since 31 Aug 2026 you apply where you're a citizen, or where your residence
  // permit counts as permanent residence. Each embassy decides what counts.
  function eligibleEmbassies() {
    const codes = [...new Set([state.citizenship, state.residence])];
    return codes.map((code) => {
      const c = country(code);
      const why = code === state.citizenship && code === state.residence ? "Citizen and resident"
        : code === state.citizenship ? "Citizen" : "Resident";
      const embassy = c && c.embassy ? R.embassies[c.embassy] : null;
      let permit = null, blocked = false;
      if (embassy && why === "Resident") {
        const permits = embassy.residence.permits;
        permit = permits.length === 1 ? permits[0] : permits.find((x) => x.id === state.resType) || null;
        blocked = !!permit && !permit.ok;
      }
      return { code, country: c, id: c && c.embassy, embassy, why, permit, blocked };
    });
  }
  const usableEmbassies = () => eligibleEmbassies().filter((e) => e.embassy && !e.blocked);
  const residentPermits = () => {
    if (state.citizenship === state.residence) return null;
    const c = country(state.residence);
    const emb = c && c.embassy && R.embassies[c.embassy];
    return emb && emb.residence.permits.length > 1 ? emb : null;
  };
  const processing = (emb) => emb.processing ? `~${emb.processing}` : "Time varies";
  // The police certificate expires, so order it to land inside its window.
  function policeFrom(emb, ev) {
    const applyOn = applyDate(ev);
    if (!applyOn || !emb.police.within) return null;
    const d = addMonths(applyOn, -emb.police.within);
    return d > today ? d : null;
  }
  // The day you could apply: today if ready, otherwise the projected date.
  // The police certificate "can take weeks", so until it's in, the earliest filing day is about three weeks out.
  const POLICE_LEAD_DAYS = 21;
  const policeArrives = () => (docDone("police") || state.review.police) ? null : addDays(today, POLICE_LEAD_DAYS);
  // A fresh statement can only be downloaded once the money qualifies, and our legal team needs a few days to review it.
  const REVIEW_DAYS = 5;
  const moneyDate = (ev) => {
    if (ev.status === "ready") return today;
    const r = ev.readyDate || ev.readyIfTopUp || null;
    return r ? addDays(r, REVIEW_DAYS) : null;
  };
  // The day you could file: when the money is ready AND the slowest document can be in hand.
  const earliestDate = (ev) => { const m = moneyDate(ev); if (!m) return null; const p = policeArrives(); return p && p > m ? p : m; };
  const isoDay = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const fromIso = (v) => { const [y, m, d] = String(v).split("-").map(Number); return y ? new Date(y, m - 1, d) : null; };
  const applyDate = (ev) => {
    const e = earliestDate(ev), f = state.fileOn ? fromIso(state.fileOn) : null;
    return e && f && f > e ? f : e;
  };
  const embFee = (emb) => {
    const r = emb.rules.find((x) => /^Fee:/.test(x.text));
    const m = r && r.text.match(/^Fee: ([A-Z]{3} \d[\d,]*)/);
    return m ? m[1].replace(/,$/, "") : null;
  };
  // How sure the date is: an estimate from answers, or checked against a statement.
  // Advisor review is the third tier; in the prototype nobody has reached it yet.
  const evidenceTier = () => state.fundsMode === "statement" ? 1 : 0;

  // When did the balance last start staying at or above the minimum?
  function seasonedStartFromStatement(rows) {
    let start = null;
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i].low >= MIN) start = fromMonthValue(rows[i].month);
      else break;
    }
    return start;
  }

  // Core evaluation for one embassy.
  function evaluate(emb) {
    const months = emb.months;
    const mode = state.fundsMode;
    if (mode === "unsure") return { status: "unsure", months };

    if (mode === "under") {
      const short = Math.max(0, MIN - Number(state.amount || 0));
      if (short === 0) return evaluateSeasoned(monthStart(today), months, "since");
      const topUpBy = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return { status: "short", short, months, topUpBy, readyIfTopUp: addMonths(monthStart(today), months) };
    }

    let start;
    if (mode === "statement" && state.statement) {
      start = seasonedStartFromStatement(state.statement);
      if (!start) {
        const latest = state.statement[state.statement.length - 1].low;
        return { status: "short", short: MIN - latest, months, topUpBy: new Date(today.getFullYear(), today.getMonth() + 1, 0), readyIfTopUp: addMonths(monthStart(today), months), fromStatement: true };
      }
    } else {
      start = fromMonthValue(state.since);
    }
    return evaluateSeasoned(start, months, mode);
  }

  function evaluateSeasoned(start, months, mode) {
    const readyDate = addMonths(start, months);
    const held = Math.max(0, (monthStart(today).getFullYear() - start.getFullYear()) * 12 + monthStart(today).getMonth() - start.getMonth());
    return { status: readyDate <= today ? "ready" : "soon", start, readyDate, months, held, mode };
  }

  function primaryEmbassy() {
    const options = usableEmbassies();
    if (!options.length) return null;
    const chosen = options.find((o) => o.id === state.embassy);
    if (chosen) return chosen;
    // Default to the embassy where you'd be ready soonest.
    return options.slice().sort((a, b) => {
      const ea = evaluate(a.embassy), eb = evaluate(b.embassy);
      return (ea.readyDate || ea.readyIfTopUp || 0) - (eb.readyDate || eb.readyIfTopUp || 0);
    })[0];
  }

  /* ---------- Rendering helpers ---------- */
  // All icons are Google Material Symbols (Rounded), loaded as a subset font in index.html.
  const ICONS = { shield: "verified", info: "info", flask: "experiment", passport: "badge", refresh: "sync", route: "alt_route", lock: "lock" };
  // Phosphor icons (regular, filled for states). Call sites keep the old names; this maps them.
  const PH = {
    account_balance: "bank", alt_route: "arrows-split", approval: "stamp", arrow_back: "arrow-left", arrow_downward: "arrow-down",
    arrow_outward: "arrow-up-right", badge: "identification-card", block: "prohibit", business_center: "briefcase", cancel: "x-circle",
    chat_bubble: "chat-circle", check: "check", check_circle: "check-circle", close: "x", contact_page: "address-book",
    content_copy: "copy", date_range: "calendar-dots", description: "file-text", error: "warning-circle", event: "calendar-blank",
    event_repeat: "calendar-check", expand_more: "caret-down", experiment: "flask", family_restroom: "users-three", flag: "flag",
    flight: "airplane", grid_view: "squares-four", help: "question", home: "house", hotel: "bed", info: "info", laptop_mac: "laptop",
    link: "link", local_police: "shield-check", location_on: "map-pin", lock: "lock-simple", mail: "envelope", menu: "list",
    notifications: "bell", payments: "money", pending: "clock", person: "user", photo_camera: "camera", progress_activity: "spinner-gap",
    radio_button_unchecked: "circle", receipt_long: "receipt", redeem: "gift", restart_alt: "arrow-counter-clockwise", schedule: "clock",
    sports_martial_arts: "person-simple-tai-chi", sync: "arrows-clockwise", timer: "timer", translate: "translate", tune: "sliders-horizontal",
    upload: "upload-simple", verified: "seal-check", warning: "warning", wb_sunny: "sun", work: "briefcase"
  };
  const ms = (name, cls = "", fill = false) => {
    const ph = /^clock_loader_/.test(name) ? "circle-half" : (PH[name] || "circle");
    return `<i class="${fill ? "ph-fill" : "ph"} ph-${ph} ms${cls ? " " + cls : ""}" aria-hidden="true"></i>`;
  };
  const ico = (name) => ms(ICONS[name] || name);

  const SRC_LABEL = { official: "Official", secondary: "Secondary", unverified: "Unverified", sample: "Sample" };
  const SRC_ICON = { official: "shield", secondary: "info", unverified: "help", sample: "flask" };

  const SRC_TITLE = { official: "Official source", secondary: "Secondary source", unverified: "Unverified", sample: "Sample data" };
  const SRC_WHAT = {
    official: "Read on a Thai government or embassy page.",
    secondary: "From an established visa guide, not an official page.",
    unverified: "Sources disagree, or no official page exists. The plan assumes the stricter reading.",
    sample: "Made-up data for this prototype. Nothing real was read."
  };
  // Every source marker is a button: it explains what the label means, then links out.
  const srcIcon = (status, url) => `<button type="button" class="src-ico src-ico-${status}" data-pop="src" data-status="${status}" data-url="${url ? esc(url) : ""}" aria-haspopup="dialog" aria-label="${SRC_TITLE[status]}. What this means">${ico(SRC_ICON[status])}</button>`;

  // Step-status circles: done, active (dashed, in progress), partial, todo, blocked.
  function st(kind, pct) {
    if (kind === "done") return ms("check_circle", "st st-done", true);
    if (kind === "blocked") return ms("error", "st st-blocked", true);
    if (kind === "no") return ms("cancel", "st st-no", true);
    if (kind === "active") return ms("pending", "st st-active");
    if (kind === "partial") {
      // Material clock_loader icons show progress in steps.
      const p = Math.max(0, Math.min(1, pct || 0));
      const step = [10, 20, 40, 60, 80, 90].reduce((best, v) => Math.abs(v - p * 100) < Math.abs(best - p * 100) ? v : best, 10);
      return ms("clock_loader_" + step, "st st-partial");
    }
    return ms("radio_button_unchecked", "st st-todo");
  }


  // Timeline marker: filled check when done, ringed dot for now, grey dot for later.
  const mark = (kind) => {
    const k = kind === "done" ? "done" : kind === "partial" || kind === "active" ? "now" : "todo";
    return `<span class="mk mk-${k}" aria-hidden="true">${k === "done" ? ms("check") : ""}</span>`;
  };

  // Progress bar with a label and value above it.
  function ruler(pct, left, right, tone, foot) {
    const p = Math.max(0, Math.min(1, pct));
    return `<div class="ruler">
      <div class="ruler-top"><span>${left}</span><span class="mono">${right}</span></div>
      <div class="ruler-track" role="img" aria-label="${Math.round(p * 100)}% complete">
        <div class="ruler-fill" style="width:${(p * 100).toFixed(1)}%"></div>
      </div>
      ${foot ? `<div class="ruler-foot">${foot}</div>` : ""}
    </div>`;
  }

  const pill = (tone, text) => `<span class="pill pill-${tone}">${text}</span>`;
  const option = (field, value, title, sub) => `
    <button type="button" class="option" data-set="${field}" data-value="${value}" aria-pressed="${state[field] === value}">
      <span class="option-dot" aria-hidden="true"></span>
      <span><span class="option-title">${title}</span>${sub ? `<span class="option-sub">${sub}</span>` : ""}</span>
    </button>`;
  const permitField = (idp) => {
    const emb = residentPermits();
    if (!emb) return "";
    const res = country(state.residence);
    return `<div class="field"><label for="${idp}-permit">What lets you live in ${(/^United /.test(res.name) ? "the " : "") + esc(res.name)}?</label>
      <select id="${idp}-permit" data-field="resType">
        <option value="" ${state.resType ? "" : "selected"}>Choose one</option>
        ${emb.residence.permits.map((x) => `<option value="${x.id}" ${x.id === state.resType ? "selected" : ""}>${esc(x.label)}</option>`).join("")}
      </select></div>`;
  };
  const countryOptions = (selected) => R.countries.map((c) => `<option value="${c.code}" ${c.code === selected ? "selected" : ""}>${c.name}</option>`).join("");

  /* ---------- Wizard ---------- */
  function renderWizard() {
    const s = state.step;
    const bar = [0, 1, 2].map((i) => `<span class="${i <= s ? "on" : ""}"></span>`).join("");
    let body = "";

    if (s === 0) {
      body = `
        <p class="eyebrow">01 / 03 · Purpose</p>
        <h1>What brings you to Thailand?</h1>
        <p class="lede">Pick what fits you best. We'll show when you can apply, and where.</p>
        <div class="options" role="group" aria-label="Purpose">
          ${option("purpose", "remote", "I work remotely", "For a company outside Thailand")}
          ${option("purpose", "freelance", "I'm a freelancer", "Or I run a business outside Thailand")}
          ${option("purpose", "softpower", "Muay Thai, cooking or a course", "With a registered Thai school or camp")}
          ${option("purpose", "other", "Something else", "Retirement, family or a Thai job")}
        </div>
        ${state.purpose === "other" ? `<p class="callout note">${ico("info")}<span>This concept covers the DTV only. Retirement, family and work visas would use the same engine.</span></p>` : ""}`;
    }

    if (s === 1) {
      body = `
        <p class="eyebrow">02 / 03 · Embassy</p>
        <h1>Where are you a citizen, and where do you live?</h1>
        <p class="lede">Since 31 Aug 2026, you can only apply where you're a citizen or permanent resident. Each embassy decides what counts as residence.</p>
        <div class="field-row">
          <div class="field"><label for="w-cit">Citizenship</label><select id="w-cit" data-field="citizenship">${countryOptions(state.citizenship)}</select></div>
          <div class="field"><label for="w-res">Country you live in</label><select id="w-res" data-field="residence">${countryOptions(state.residence)}</select></div>
        </div>
        ${permitField("w")}`;
    }

    if (s === 2) {
      const m = state.fundsMode;
      body = `
        <p class="eyebrow">03 / 03 · Savings</p>
        <h1>What's in your bank account?</h1>
        <p class="lede">The DTV needs ${thb(MIN)}, held for 3 to 6 months. How long counts as much as how much.</p>
        <div class="options" role="group" aria-label="Savings">
          ${option("fundsMode", "statement", "Check my bank statement", "Most accurate · Read, then deleted")}
          ${m === "statement" ? `<div class="upload">
              <button type="button" class="btn" data-action="sample">${state.statement ? `${ms("check")}Sample statement loaded` : "Use a sample statement"}</button>
              <div class="privacy">${ico("lock")}<span>In the real product, you'd upload a PDF, see what we read, then it's deleted. This prototype uses an 8-month sample.</span></div>
            </div>` : ""}
          ${option("fundsMode", "since", "I've had 500,000 THB or more since…", "")}
          ${m === "since" ? `<div class="inline-field"><label for="w-since" class="small">Since</label><input id="w-since" type="month" data-field="since" value="${state.since}" max="${toMonthValue(today)}"></div>` : ""}
          ${option("fundsMode", "under", "I have less than 500,000 THB", "")}
          ${m === "under" ? `<div class="inline-field"><label for="w-amt" class="small">Roughly how much, in THB?${FX[state.residence] ? ` 500,000 THB is about ${fxAmount(FX[state.residence], 1)} today.` : ""}</label><input id="w-amt" type="number" min="0" step="10000" data-field="amount" value="${state.amount}"></div>` : ""}
          ${option("fundsMode", "unsure", "I'm not sure", "We'll show each case, not guess")}
        </div>`;
    }

    const canNext = (s === 0 && state.purpose && state.purpose !== "other") || s === 1 ||
      (s === 2 && state.fundsMode && (state.fundsMode !== "statement" || state.statement));
    app.innerHTML = `
      <section class="wizard">
        <div class="progress" aria-hidden="true">${bar}</div>
        ${body}
        <div class="btn-row">
          ${s > 0 ? `<button type="button" class="btn btn-ghost" data-action="back">Back</button>` : ""}
          <button type="button" class="btn btn-primary" data-action="next" ${canNext ? "" : "aria-disabled=\"true\""}>${s === 2 ? "See when I can apply" : "Continue"}</button>
          ${s === 0 ? `<span class="btn-meta">3 questions · About 1 minute</span>` : ""}
        </div>
        <p class="hint" id="next-hint" role="status"></p>
      </section>`;
  }

  /* ---------- Dashboard ---------- */
  /* ---------- The plan: one state at a time, every step on its date ----------
     Issa's statement check is the truth. Before it, the date is only a guess from answers.
     guess   → no check yet: a rough date, and the free check as the one action
     wait    → Issa said "not yet": a countdown, the one rule, what's safe now, what's locked till when
     collect → eligible: only what's open now, the rest on its date
     file    → every document passed: the final checks and the portal */
  function phaseOf(list) {
    const c = state.check;
    if (!c) return "guess";
    if (c.status !== "pass") return "wait";
    return list.every((d) => docDone(d.id)) ? "file" : "collect";
  }
  const monthsWord = (n) => `${n} more month${n === 1 ? "" : "s"}`;

  function renderDemoBar(ph) {
    const b = (k, label) => `<button type="button" class="demo-btn" data-demo="${k}" aria-pressed="${ph === k}">${label}</button>`;
    return `<div class="demo-bar" role="group" aria-label="Prototype: see each state">
      <span class="demo-label">${ms("experiment")}Prototype · reviews are simulated</span>
      <span class="demo-btns">${b("guess", "Before the check")}${b("wait", "Not ready yet")}${b("collect", "Collecting")}${b("file", "Ready to file")}</span>
    </div>`;
  }


  // One cell per month of the holding period, today marked, the filing day as the last stop.
  function journey(ev, fileDay, guess) {
    if (!ev.start || !ev.readyDate) return "";
    const n = ev.months, held = Math.min(ev.held, n);
    const cells = Array.from({ length: n }, (_, i) => {
      const m = MON[(ev.start.getMonth() + i) % 12];
      const cls = i < held ? "is-held" : i === held ? "is-now" : "";
      return `<li class="jr-cell ${cls}"><span class="jr-bar"></span><span class="jr-m">${m}</span>${i === held ? `<span class="jr-today">Today</span>` : ""}</li>`;
    }).join("");
    const label = `${guess ? "Probably held" : "Held"} since ${fmtMonth(ev.start)}, ${held} of ${n} months. Money ready ${fmtDate(ev.readyDate)}; file from ${fmtDate(fileDay)}.`;
    return `<div class="journey${guess ? " is-guess" : ""}" role="img" aria-label="${label}">
      <ol class="jr-track" aria-hidden="true">${cells}<li class="jr-stop"><span class="jr-bar jr-link"></span><span class="jr-flag">${ms("flag")}</span><span class="jr-m">${fmtDate(fileDay).replace(/ \d{4}$/, "")}</span></li></ol>
      <div class="jr-keys" aria-hidden="true"><span><b>${held} of ${n}</b> months held</span><span>Money ready <b>${fmtDate(ev.readyDate).replace(/ \d{4}$/, "")}</b> · file <b>${fmtDate(fileDay).replace(/ \d{4}$/, "")}</b></span></div>
    </div>`;
  }

  // Every document as an icon, coloured by where it stands: progress you can count at a glance.
  function docStrip(list) {
    const passed = list.filter((d) => docDone(d.id)).length;
    return `<div class="docstrip" role="img" aria-label="${passed} of ${list.length} documents passed">
      <ul aria-hidden="true">${list.map((d) => `<li class="ds ds-${docState(d)}" title="${esc(d.title)}"></li>`).join("")}</ul>
      <p class="ds-key"><b>${passed} of ${list.length}</b> passed</p>
    </div>`;
  }

  function reviewBox(d, ev) {
    return `<div class="review" role="status">
      <p class="review-head">${ms("progress_activity")}Our legal team is checking it</p>
      <ul>${reviewChecks(d, ev).map((c) => `<li>${esc(c)}</li>`).join("")}</ul>
      <p class="review-foot">We'll notify you when it's done. You can keep going.</p>
      <p class="review-proto">${ms("experiment")}Simulated in this prototype. In the real product, this is Issa's existing preliminary review, and its result sets these dates.</p>
    </div>`;
  }

  // About 500,000 THB in the account's currency. Illustrative rates; the real product would use a live rate, as Issa does.
  const FX = { GB: ["£", 0.023, "pounds"], US: ["US$", 0.03, "dollars"], DE: ["€", 0.027, "euros"], HU: ["€", 0.027, "euros"], SG: ["S$", 0.039, "Singapore dollars"], AU: ["A$", 0.045, "Australian dollars"], IN: ["₹", 2.73, "rupees"] };
  const fxAmount = (fx, f) => `${fx[0]}${(Math.ceil(MIN * fx[1] * f / 100) * 100).toLocaleString("en-GB")}`;
  // compact: the one-line reminder for after the check passes, when spending gets tempting.
  function moneyRule(compact) {
    const fx = FX[state.residence];
    if (compact) return `<p class="rule rule-compact">${ms("account_balance")}<span><strong>Keep the money where it is.</strong> 500,000 THB${fx ? ` (about ${fxAmount(fx, 1)})` : ""} stays in this account every day until your visa is approved. One dip restarts the clock.</span></p>`;
    return `<p class="rule">${ms("account_balance")}<span><strong>Don't move the money.</strong> Keep 500,000 THB${fx ? ` (about ${fxAmount(fx, 1)})` : ""} in this account every day until your visa is approved. One dip restarts the clock.${fx ? `<span class="rule-more">Savings in ${fx[2]}? Keep about ${fxAmount(fx, 1.05)}, so a weaker ${fx[2].replace(/s$/, "")} can't take you under.</span>` : ""}</span><button type="button" class="link-btn rule-check" data-upload="statement">Check a newer statement</button></p>`;
  }

  function renderPlanHead(prim, ev, list, ph) {
    const short = esc(prim.embassy.short);
    const checkedOn = state.check && state.check.at ? fmtDate(fromIso(state.check.at)) : fmtDate(today);
    const where = `<div class="v-top v-top-plan"><p class="v-where">${ms("location_on")}Submitting in <strong>${short}</strong> · ${prim.why === "Resident" ? "where you live" : "you're a citizen"}</p><button type="button" class="link-btn v-change" data-action="edit-answers">Change</button></div>`;
    const left = list.filter((d) => !docDone(d.id)).length;
    let tag, big = "", bigSub = "", title, sub = "", body = "", actions = "", evidence = "";

    if (ph === "guess") {
      const st0 = state.review.statement === "review";
      tag = `<span class="ev-tag ev-tag-0">Rough guess</span><span>From your answers, not your statement</span>`;
      // Same anatomy as every other state: a big figure, then the sentence that explains it.
      const gd = applyDate(ev) || ev.readyDate;
      if (ev.status === "soon" && gd) { big = `${gd.getDate()} ${MON[gd.getMonth()]}`; bigSub = `${gd.getFullYear()} · ${daysUntil(gd)} days to go`; }
      else if (ev.status === "ready") { big = "Now"; bigSub = "if your statement agrees"; }
      else if (ev.status === "short") { big = thbShort(ev.short); bigSub = "THB short, roughly"; }
      title = ev.status === "ready" ? `Probably ready to file in ${short} now.`
        : ev.status === "soon" ? `Probably your filing day.`
        : ev.status === "short" ? `Probably short of 500,000 THB.`
        : "Your statement will tell us.";
      sub = "Our legal team checks your statement for free and confirms the date.";
      if (ev.status === "soon") evidence = journey(ev, applyDate(ev) || ev.readyDate, true);
      const d = list.find((x) => x.id === "statement");
      body = st0 ? reviewBox(d, ev) : "";
      actions = st0 ? "" : `<button type="button" class="btn btn-primary" data-upload="statement">${ms("upload")}Upload my bank statement</button><span class="btn-meta">Free preview · we'll notify you with the result</span>`;
    } else if (ph === "wait") {
      tag = `<span class="ev-tag ev-tag-1">Preliminary review</span><span>${checkedOn} · date from the review</span>`;
      if (state.check.status === "short") {
        big = thbShort(ev.short || 0); bigSub = "THB to go";
        title = `Not yet. Top up ${thb(ev.short || 0)}, then hold it ${ev.months} months.`;
        sub = ev.readyIfTopUp ? `Top up this month and you can file in ${short} from ${fmtDate(ev.readyIfTopUp)}.` : "";
      } else {
        const rd = applyDate(ev) || ev.readyDate || today;
        big = `${rd.getDate()} ${MON[rd.getMonth()]}`; bigSub = `${rd.getFullYear()} · ${daysUntil(rd)} days to go`;
        title = `Not yet. Your money needs ${monthsWord(Math.max(1, ev.months - ev.held))}.`;
        const monthsSrc = prim.embassy.rules.find((r) => r.part === "balance");
        sub = prim.embassy.monthsStatus === "unverified"
          ? `${short} doesn't publish how long. We've planned for ${ev.months} months.${monthsSrc ? ` ${srcIcon("unverified", monthsSrc.url)}` : ""}`
          : `${short} wants it held for ${ev.months} months.`;
        evidence = journey(ev, applyDate(ev) || ev.readyDate, false);
      }
      body += moneyRule();
      const nDates = reminderList(prim, ev).length;
      actions = `<button type="button" class="btn" data-action="remind">${state.reminder ? `${ms("check")}Calendar file downloaded` : `${ms("event")}Add ${nDates} dates to my calendar`}</button><span class="btn-meta">Downloads a calendar file (.ics)</span>`;
    } else if (ph === "collect") {
      tag = `<span class="ev-tag ev-tag-1">Statement passed</span><span>${checkedOn}</span>`;
      const fd = applyDate(ev) || today;
      big = `${fd.getDate()} ${MON[fd.getMonth()]}`; bigSub = fd <= today ? "Today" : `${fd.getFullYear()} · ${daysUntil(fd)} days to go`;
      const waitingOnPolice = policeArrives() && fd > moneyDate(ev);
      title = `Your money passed. ${left} document${left === 1 ? "" : "s"} to go.`;
      evidence = docStrip(list);
      sub = waitingOnPolice ? `Police certificates usually take 2 to 4 weeks, so we've allowed ${POLICE_LEAD_DAYS / 7}. It's an estimate: the date moves when yours arrives.` : "Every document below can be done before then.";
      body = moneyRule(true);
    } else {
      tag = `<span class="ev-tag ev-tag-1">All documents passed</span><span>${checkedOn}</span>`;
      const fd = applyDate(ev) || today;
      big = `${fd.getDate()} ${MON[fd.getMonth()]}`; bigSub = fd <= today ? `${fd.getFullYear()} · today` : `${fd.getFullYear()} · ${daysUntil(fd)} days to go`;
      title = `Everything's passed. You can file in ${short}.`;
      sub = `${preChecks().length} last checks below, then the e-visa portal.`;
      evidence = docStrip(list);
      body = moneyRule(true);
    }

    // The one thing to do today, so it's on the first screen, not 1.5 screens down on a phone.
    const todayDoc = (ph === "wait" || ph === "collect") ? list.find((d) => d.lead && docState(d) === "open") : null;
    const todayHtml = todayDoc ? `<button type="button" class="head-today" data-jump="${todayDoc.id}">${ms("arrow_downward")}<span><strong>Today</strong> ${esc(todayDoc.lead.split(". ")[0])}.</span></button>` : "";
    const stamp = { guess: "Draft", wait: state.check && state.check.status === "short" ? "Saving" : "Not yet", collect: `${left} to go`, file: "Ready" }[ph];
    const pass = `<span class="head-pass" aria-hidden="true"><span class="hp-code">${esc(prim.embassy.code)}</span><span class="hp-path"><i></i>${ms("flight")}<i></i></span><span class="hp-code">BKK</span><span class="hp-stamp hp-${ph}">${stamp}</span></span>`;
    const doNow = `${todayHtml}${body}${actions ? `<div class="btn-row">${actions}</div>` : ""}`;
    return `<section class="panel verdict plan-head plan-${ph}" aria-labelledby="verdict-title">
      <div class="head-panel">
      <div class="head-meta">
        <p class="v-where">${ms("location_on")}Submitting in <span class="nowrap"><strong>${short}</strong> · ${prim.why === "Resident" ? "where you live" : "you're a citizen"}</span> <button type="button" class="link-btn v-change" data-action="edit-answers">Change</button></p>
        ${pass}
      </div>
      <div class="head-answer">
        <p class="ev-line">${tag}</p>
        ${big ? `<div class="hero"><div class="big">${big}</div><div class="big-sub">${bigSub}</div></div>` : ""}
        <h1 id="verdict-title">${title}</h1>
        ${sub ? `<p class="lede">${sub}</p>` : ""}
        ${evidence}
      </div>
      </div>
      ${doNow.trim() ? `<div class="head-do">${doNow}</div>` : ""}
      <p class="toast" id="toast" role="status"></p>
      ${renderEmbassySwitch(prim)}
    </section>
    ${state.showAdvisor ? renderHandoff(prim, ev) : ""}`;
  }

  // Which locked document is asking "upload before its date?". Not saved: it's a passing question.
  let earlyAsk = null;
  function earlyBox(d, ev) {
    const fileDay = applyDate(ev) || today;
    return `<div class="task-early" role="group" aria-label="Upload early">
      <p><strong>Upload before ${fmtDate(d.uploadFrom)}?</strong> Uploaded now, it may not count on ${fmtDate(fileDay)}, and we'd ask you for a newer one.</p>
      <div class="btn-row"><button type="button" class="btn btn-sm" data-upload="${d.id}">${ms("upload")}Upload anyway</button><button type="button" class="link-btn" data-early-cancel="${d.id}">Wait till ${fmtDate(d.uploadFrom)}</button></div>
    </div>`;
  }

  function planTask(d, ph, ev, compact) {
    const s = docState(d);
    const title = d.id === "statement" && ph === "wait" ? "Download a fresh statement and re-upload it" : d.title;
    const line = s === "passed" ? (state.results[d.id] || "Passed our check.")
      : s === "wait" ? (d.why || "Getting it earlier would expire before you file.")
      : s === "review" ? (docDone(d.id) ? "Checking your new file. The old one still counts until this passes." : "Our legal team is checking it.")
      : s === "rejected" ? state.rejected[d.id]
      : compact ? (d.checks[0] || "") : d.lead || d.when || `From: ${d.from}`;
    const right = s === "passed" ? `<button type="button" class="link-btn" data-replace="${d.id}">Replace</button>`
      : s === "review" ? pill("info", "In review")
      : s === "rejected" ? `<button type="button" class="btn btn-sm btn-primary" data-upload="${d.id}">${ms("upload")}Upload again</button>`
      : s === "wait" && d.id === "statement" ? `<button type="button" class="link-btn" data-upload="statement">Check a newer statement</button>`
      : s === "wait" ? (earlyAsk === d.id ? "" : `<button type="button" class="link-btn" data-early="${d.id}" aria-label="Upload ${esc(d.title)} early">Upload early</button>`)
      : compact ? `<button type="button" class="link-btn task-up" data-upload="${d.id}">Upload</button>` : `<button type="button" class="btn btn-sm btn-primary" data-upload="${d.id}">${ms("upload")}Upload</button>`;
    const rightHtml = ph === "guess" && s !== "passed" ? "" : right;
    const lead = { rejected: ms("error", "task-st st-bad", true), passed: ms("check_circle", "task-st st-ok", true), review: ms("progress_activity", "task-st st-review"), wait: ms(DOC_ICON[d.id] || "description", "task-st"), open: ms(DOC_ICON[d.id] || "description", "task-st") }[s];
    const checks = s === "open" && !compact ? `<details class="task-more"><summary>What we check</summary><ul>${d.checks.map((c) => `<li>${ms("check")}${esc(c)}</li>`).join("")}</ul>${d.note ? `<p class="task-note">${esc(d.note)}</p>` : ""}</details>` : "";
    return `<li class="task task-${s}" id="doc-${d.id}">
      ${lead}
      <span class="task-body"><span class="task-title">${esc(title)}</span><span class="task-line">${esc(line)}</span>${checks}</span>
      ${rightHtml ? `<span class="task-right">${rightHtml}</span>` : ""}
      ${s === "review" ? `<div class="task-review">${reviewBox(d, ev)}</div>` : ""}
      ${s === "wait" && earlyAsk === d.id ? earlyBox(d, ev) : ""}
    </li>`;
  }

  // The portal checks we ask you to confirm. Passport details are matched from your scan, so we don't ask.
  const preChecks = () => R.portal.precheck.filter((p) => p.id !== "passport");
  function renderPlan(prim, ev, list, ph) {
    const known = !!applyDate(ev);
    const fileDay = applyDate(ev) || today;
    const fileKey = isoDay(fileDay);
    const groups = new Map();
    const add = (key, date, d) => { if (!groups.has(key)) groups.set(key, { key, date, items: [] }); groups.get(key).items.push(d); };
    list.forEach((d) => {
      if (ph === "guess" && d.id === "statement") return; // the head owns it until it's checked
      const from = !docDone(d.id) && d.uploadFrom && d.uploadFrom > today ? d.uploadFrom : null;
      add(from ? isoDay(from) : "now", from || today, d);
    });
    const onFileDay = groups.get(fileKey); groups.delete(fileKey);
    const steps = [...groups.values()].sort((a, b) => a.date - b.date);
    const open = (g) => g.items.filter((d) => !docDone(d.id));
    const done = (g) => g.items.filter((d) => docDone(d.id));

    // Now: the slow one gets a card of its own; the rest is a short checklist you can do any day.
    const nowHtml = (o) => {
      const urgent = ph === "guess" ? [] : o.filter((d) => d.lead || docState(d) === "review"), rest = o.filter((d) => !urgent.includes(d));
      // Who you need is the useful difference: the employer takes days of chasing, the rest is you.
      const when = ph === "guess" ? "after your check" : `any day before ${fmtDate(fileDay)}`;
      const byWho = [["Ask your employer", rest.filter((d) => /employer/i.test(d.from))], ["From you", rest.filter((d) => !/employer/i.test(d.from))]].filter(([, ds]) => ds.length);
      const rows = (ds) => ds.map((d) => planTask(d, ph, ev, docState(d) !== "review")).join("");
      const restHtml = byWho.map(([who, ds]) => {
        const label = urgent.length || byWho.length > 1 ? who : "";
        const head = ds.slice(0, 3), more = ds.slice(3);
        return `${label ? `<p class="tasks-label">${label}</p>` : ""}<ul class="tasks tasks-compact">${rows(head)}</ul>${more.length ? `<details class="more-fold"><summary>${ms("expand_more")}${more.length} more</summary><ul class="tasks tasks-compact">${rows(more)}</ul></details>` : ""}`;
      }).join("");
      return `${urgent.length ? `<p class="tasks-label">Start today</p><ul class="tasks">${urgent.map((d) => planTask(d, ph, ev)).join("")}</ul>` : ""}${restHtml}`;
    };
    const stepHtml = (g) => {
      const isNow = g.key === "now";
      const o = open(g), dn = done(g);
      const when = isNow ? (ph === "guess" ? "After your check" : "Now") : fmtDate(g.date);
      const sub = isNow
        ? (ph === "guess" ? "A preview. Nothing opens until your statement is checked." : o.length ? `All of these fit before ${fmtDate(fileDay)}.` : "All done.")
        : `In ${daysUntil(g.date)} days.`;
      return `<li class="step ${isNow ? "step-now" : "step-later"}">
        <span class="step-dot" aria-hidden="true"></span>
        <div class="step-head"><h3 class="step-when">${when}</h3><p class="step-sub">${sub}</p></div>
        ${isNow ? nowHtml(o) : o.length ? `<ul class="tasks">${o.map((d) => planTask(d, ph, ev)).join("")}</ul>` : ""}
        ${dn.length ? `<details class="done-fold"><summary>${ms("check_circle", "", true)}${dn.length} passed</summary><ul class="tasks tasks-compact">${dn.map((d) => planTask(d, ph, ev, true)).join("")}</ul></details>` : ""}
      </li>`;
    };

    // The last step: the day you file. Anything due that day, the portal checks, the button, and what comes after.
    const pre = preChecks();
    const preDone = pre.filter((p) => state.pre[p.id]).length;
    const all = list.every((d) => docDone(d.id));
    const canSubmit = all && ev.status === "ready" && preDone === pre.length;
    const e = earliestDate(ev);
    const emb = prim.embassy;
    const res = country(emb.country) || country(state.residence);
    const place = (/^United /.test(res.name) ? "the " : "") + esc(res.name);
    const fileStep = `<li class="step step-file" id="file-step">
      <span class="step-dot" aria-hidden="true">${ms("flag")}</span>
      <div class="step-head">
        <h3 class="step-when">${known ? fmtDate(fileDay) : "Date to come"}<span class="step-what">File in ${esc(emb.short)}</span></h3>
        <p class="step-sub">${e ? `<span class="file-on-inline"><button type="button" class="link-btn" data-action="pick-date">${ms("event")}<span>Move filing date</span></button><input type="date" id="file-on" class="date-hidden" data-field="fileOn" min="${isoDay(e)}" value="${isoDay(fileDay)}" tabindex="-1" aria-hidden="true"></span>` : "Your statement check sets this date."}</p>
      </div>
      ${onFileDay ? `<ul class="tasks">${onFileDay.items.map((d) => planTask(d, ph, ev)).join("")}</ul>` : ""}
      <details class="prechecks"${ph === "file" ? " open" : ""}>
        <summary><span>Before you submit: ${pre.length} checks</span><span class="small">${preDone} of ${pre.length}</span></summary>
        <ul class="todos">${pre.map((p) => `<li><label class="todo${state.pre[p.id] ? " is-done" : ""}">
          <input type="checkbox" id="cb-pre-${p.id}" data-pre="${p.id}" ${state.pre[p.id] ? "checked" : ""}>${ms(DOC_ICON[p.id] || "description", "todo-ic")}
          <span class="todo-body"><span class="todo-title">${esc(p.title)}</span><span class="todo-meta">${esc(p.sub)}</span></span>
        </label></li>`).join("")}</ul>
      </details>
      <div class="btn-row">
        <button type="button" class="btn btn-primary" data-action="submit" ${canSubmit ? "" : 'aria-disabled="true"'}>File on the e-visa portal</button>
        <span class="btn-meta">${canSubmit ? `${esc(embFee(emb) || "The embassy fee")} isn't refunded, so everything is checked first.` : !known ? "Opens once your statement is checked" : ev.status !== "ready" ? `Opens ${fmtDate(e || fileDay)}` : (() => { const n = list.filter((d) => !docDone(d.id)).length, c = pre.length - preDone; return [n ? `${n} document${n === 1 ? "" : "s"}` : "", c ? `${c} check${c === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ") + " to go"; })()}</span>
      </div>
      ${ph === "file" ? `<details class="done-fold"><summary>${ms("check_circle", "", true)}${list.length} documents passed</summary><ul class="tasks tasks-compact">${list.map((d) => planTask(d, ph, ev, true)).join("")}</ul></details>` : ""}
      <p class="step-after"><span><strong>After you file.</strong> ${emb.processing ? `Then usually ${esc(emb.processing)}, though it varies. ` : "Then wait for the decision. "}Keep the money where it is until you hear back, and ask your case manager before you travel to Thailand.</span></p>
    </li>`;

    const title = ph === "guess" ? "Plan preview" : ph === "wait" ? `Your plan to ${fmtDate(fileDay)}` : ph === "file" ? "Filing" : "Your plan";
    // Plan (by date) or List (Issa's familiar three stages). Same documents, same actions, two ways to read them.
    const asList = state.view === "list" && ph !== "file"; // at filing there is nothing left to sort
    const toggle = `<div class="view-seg" role="group" aria-label="How to show your documents">
        <button type="button" class="view-btn" data-set="view" data-value="plan" aria-pressed="${!asList}">Plan</button>
        <button type="button" class="view-btn" data-set="view" data-value="list" aria-pressed="${asList}">List</button>
      </div>`;
    const hint = ph !== "file" && !asList && !state.hintSeen ? `<p class="plan-hint"><span>Your documents are sorted by when it's safe to get each one. Prefer one list? Switch to <b>List</b>.</span><button type="button" class="link-btn" data-action="hint-ok">Got it</button></p>` : "";
    const STAGES = [
      ["Start here", "Quick documents you probably have on hand.", ["passport", "photo"]],
      ["Eligibility check", "Our legal team reviews this to confirm you meet the DTV financial requirement.", ["statement"]],
      ["Remaining visa documents", "The rest of your embassy submission package.", null]
    ];
    const listHtml = STAGES.map(([name, intro, ids], i) => {
      const ds = list.filter((d) => ids ? ids.includes(d.id) : !["passport", "photo", "statement"].includes(d.id));
      if (!ds.length) return "";
      const passed = ds.filter((d) => docDone(d.id)).length;
      return `<div class="stage">
        <div class="stage-head"><span class="stage-n">${i + 1}</span><span><span class="stage-name">${name}</span><span class="stage-intro">${intro}</span></span><span class="stage-count">${passed} of ${ds.length} passed</span></div>
        <ul class="tasks tasks-compact">${ds.map((d) => planTask(d, ph, ev, docState(d) !== "review")).join("")}</ul>
      </div>`;
    }).join("");
    return `<section class="panel plan${asList ? " is-list" : ""}${ph === "file" ? " plan-filing" : ""}" id="docs" aria-labelledby="h-plan">
      <div class="panel-head"><h2 id="h-plan">${asList ? "Your documents" : title}</h2>${ph === "file" ? "" : toggle}</div>
      ${hint}
      ${asList ? `<div class="stages">${listHtml}</div><ol class="steps steps-list">${fileStep}</ol>` : `<ol class="steps">${ph === "file" ? "" : steps.map(stepHtml).join("")}${fileStep}</ol>`}
    </section>`;
  }

  // The plain list, for anyone who wants Issa's view: one line per document, nothing to do here.
  function renderAllDocs(list) {
    const label = (d) => { const s = docState(d); return s === "passed" ? pill("ok", "Passed") : s === "review" ? pill("info", "In review") : s === "wait" ? `<span class="pill pill-neutral">${fmtDate(d.uploadFrom)}</span>` : `<span class="pill pill-neutral">Open</span>`; };
    return `<ul class="alldocs">${list.map((d) => `<li>${ms(DOC_ICON[d.id] || "description")}<span>${esc(d.title)}</span>${label(d)}</li>`).join("")}</ul>`;
  }

  function openSheet(id, title, html) {
    let dlg = document.getElementById(id);
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = id; dlg.className = "sheet"; dlg.setAttribute("aria-label", title); document.body.appendChild(dlg); }
    dlg.innerHTML = `<div class="sheet-head"><h2>${title}</h2><button type="button" class="icon-btn" data-close aria-label="Close">${ms("close")}</button></div><div class="sheet-body">${html}</div>`;
    dlg.querySelector("[data-close]").onclick = () => dlg.close();
    dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
    dlg.showModal();
  }

  // Prototype only: jump between the four states without uploading anything.
  function applyDemo(kind) {
    const ago = (n) => toMonthValue(addMonths(monthStart(today), -n));
    const base = { fundsMode: "since", statement: null, review: {}, results: {}, docs: {}, pre: {}, fileOn: null, check: null, reminder: false, showAdvisor: false, rejected: {}, photoTried: false };
    const at = isoDay(today);
    if (kind === "guess") return set(Object.assign(base, { since: ago(3) }));
    if (kind === "wait") {
      state = Object.assign({}, state, base, { fundsMode: "statement", statement: sampleStatement() });
      const p = primaryEmbassy(), ev = p && evaluate(p.embassy);
      return set({ check: { status: "wait", at }, results: ev && ev.readyDate ? { statement: `Not yet. Re-upload a fresh statement on ${fmtDate(ev.readyDate)}.` } : {} });
    }
    state = Object.assign({}, state, base, { since: ago(9) });
    const p = primaryEmbassy(), ev = p && evaluate(p.embassy);
    const list = p ? docList(p, ev) : [];
    const ids = kind === "file" ? list.map((d) => d.id) : ["statement", "passport"];
    const docs = {}, results = {};
    ids.forEach((id) => { docs[id] = true; results[id] = `Passed ${fmtDate(today)}.`; });
    set({ check: { status: "pass", at }, docs, results });
  }

  function renderDashboard() {
    const embs = eligibleEmbassies();
    const prim = primaryEmbassy();
    const ev = prim ? evaluate(prim.embassy) : null;

    const list = prim ? docList(prim, ev) : [];
    const ph = prim ? phaseOf(list) : null;
    const main = prim ? `${renderDemoBar(ph)}${renderPlanHead(prim, ev, list, ph)}${ph === "wait" && state.fundsMode === "statement" && state.statement ? renderChart(ev) : ""}${renderPlan(prim, ev, list, ph)}`
      : `${renderVerdict(prim, ev)}${renderNoEmbassy(embs)}`;

    app.innerHTML = `
      <div class="shell">
        ${renderRail(railStatus(prim, ev, list, ph))}
        <div class="shell-main">
          <header class="appbar">
            <button type="button" class="icon-btn rail-toggle" data-action="rail" aria-label="Open menu" aria-expanded="false">${ms("menu")}</button>
            <p class="appbar-title">Destination Thailand Visa</p>
            <div class="appbar-actions">
              <a class="appbar-link" href="about.html">About this redesign</a>
              <button type="button" class="btn btn-green" data-action="case-manager" aria-label="Case manager">${ms("chat_bubble")}<span class="btn-label">Case manager</span></button>
              <button type="button" class="btn" data-action="manage" aria-label="Manage">${ms("tune")}<span class="btn-label">Manage</span></button>
              <button type="button" class="icon-btn" data-action="help" aria-label="Help">${ms("help")}</button>
            </div>
          </header>
          <div class="shell-body">
            <div class="dash-main">
              ${renderMobileSummary()}
              ${main}
            </div>
            <aside class="rrail" id="answers" aria-label="Your case">${renderRight(prim, ev, list, ph)}</aside>
          </div>
        </div>
      </div>`;
  }

  function fundsSummary() {
    return { statement: "Bank statement checked", since: `500k THB+ since ${fmtMonth(fromMonthValue(state.since))}`, under: `${thbShort(state.amount)} THB saved`, unsure: "Savings unconfirmed" }[state.fundsMode] || "";
  }

  // Issa's left navigation, as in the live app. The one change: DTV Application says where you stand.
  function renderRail(status) {
    const item = (icon, label, active, sub) => `<li><button type="button" class="rail-item${active ? " is-active" : ""}" ${active ? 'aria-current="page"' : 'data-action="nav"'}>${ms(icon)}<span class="rail-text"><span>${label}</span>${sub ? `<span class="rail-status">${sub}</span>` : ""}</span></button></li>`;
    return `<nav class="rail" id="rail" aria-label="Issa Compass">
      <div class="rail-brand"><svg class="brand-mark" viewBox="0 0 315 315" aria-hidden="true" focusable="false"><path d="M112.275 113.521C76.3979 149.996 75.7646 239.341 75.7646 239.341C75.7646 239.341 170.849 238.423 207.144 198.864C240.851 162.128 239.243 75.2996 239.243 75.2996C239.243 75.2996 148.587 76.6044 112.275 113.521ZM157.497 186.772C141.331 186.772 128.226 173.667 128.226 157.5C128.226 141.334 141.331 128.229 157.497 128.229C173.664 128.229 186.769 141.334 186.769 157.5C186.769 173.667 173.664 186.772 157.497 186.772Z"/><path d="M157.5 0C70.5137 0 0 70.5137 0 157.5C0 244.486 70.5137 315 157.5 315C244.486 315 315 244.486 315 157.5C315 70.5137 244.486 0 157.5 0ZM157.5 294.774C82.9075 294.774 20.2263 232.092 20.2263 157.5C20.2263 82.9075 82.9075 20.2263 157.5 20.2263C232.092 20.2263 294.774 82.9075 294.774 157.5C294.774 232.092 232.092 294.774 157.5 294.774Z"/></svg><span class="rail-brand-name">Issa Compass</span></div>
      <ul class="rail-list">${item("grid_view", "Overview")}</ul>
      <p class="rail-label">Active</p>
      <ul class="rail-list">${item("wb_sunny", "DTV Application", true, status)}</ul>
      <p class="rail-label">Manage</p>
      <ul class="rail-list">${item("home", "Partners")}${item("business_center", "Other services")}${item("redeem", "Referrals")}${item("person", "Account")}</ul>
      <div class="rail-me"><span class="rail-avatar" aria-hidden="true">AM</span><span class="rail-me-text"><span class="rail-tier">DIY</span><span class="rail-name">Alex Morgan</span></span></div>
    </nav>`;
  }
  function railStatus(prim, ev, list, ph) {
    if (!prim) return "";
    if (ph === "guess") return "Check your statement";
    if (ph === "wait") return state.check.status === "short" ? "Saving up" : (ev.readyDate ? `Ready ${ev.readyDate.getDate()} ${MON[ev.readyDate.getMonth()]}` : "Not ready yet");
    if (ph === "collect") { const n = list.filter((d) => !docDone(d.id)).length; return `${n} document${n === 1 ? "" : "s"} to go`; }
    return "Ready to file";
  }

  // Identity for the e-visa form, filled as documents pass. Sections and fields as the form asks for them.
  const ID_SECTIONS = [
    { id: "personal", title: "Personal information", doc: "passport", from: "passport biodata page", fields: ["Full name", "Date of birth", "Nationality", "Sex"] },
    { id: "travel", title: "Travel document", doc: "passport", from: "passport biodata page", fields: ["Passport number", "Issue date", "Expiry date", "Issuing country"] },
    { id: "address", title: "Address information", doc: "address", from: "address in your country", fields: ["Street", "City", "Postcode", "Country"] },
    { id: "thai", title: "Address in Thailand", doc: "thaddress", from: "address in Thailand", fields: ["Hotel or building", "Street", "District", "Province"] }
  ];
  // Prototype values, as Issa would read them from the passed documents.
  const ID_VALUES = {
    "Full name": "ALEX MORGAN", "Date of birth": "14 Mar 1991", "Nationality": "British", "Sex": "Male",
    "Passport number": "551203918", "Issue date": "2 Jun 2022", "Expiry date": "2 Jun 2032", "Issuing country": "United Kingdom",
    "Street": "14 Elmore Road", "City": "London", "Postcode": "E11 3BT", "Country": "United Kingdom",
    "Hotel or building": "Ariyasom Villa", "District": "Khlong Toei", "Province": "Bangkok"
  };
  const ID_THAI_STREET = "65 Sukhumvit Soi 1";
  const idValue = (s, f) => s.id === "thai" && f === "Street" ? ID_THAI_STREET : (ID_VALUES[f] || "");
  function renderIdentity(ph) {
    const total = ID_SECTIONS.length;
    const filled = ID_SECTIONS.filter((s) => docDone(s.doc)).length;
    const main = ph === "file";
    const row = (s) => {
      const ok = docDone(s.doc);
      if (main && ok) return `<li class="is-filled id-section"><span class="rr-title">${s.title}</span><dl class="id-fields">${s.fields.map((f) => `<div class="id-field"><dt>${f}</dt><dd>${esc(idValue(s, f))}</dd><button type="button" class="icon-btn icon-btn-sm" data-copy="${esc(idValue(s, f))}" aria-label="Copy ${f}">${ms("content_copy")}</button></div>`).join("")}</dl></li>`;
      return `<li class="${ok ? "is-filled" : ""}"><span><span class="rr-title">${s.title}</span><span class="rr-sub">${ok ? `From your ${s.from}` : `Fills when your ${s.from} passes`}</span></span>${ok ? ms("check_circle", "rr-ok", true) : ms("lock")}</li>`;
    };
    return `<section class="panel rr-card${main ? " rr-main" : ""}" aria-labelledby="h-id">
      <div class="rr-head rr-head-stack"><h2 id="h-id" class="rr-label">${main ? "Copy into the e-visa form" : "Identity for your e-visa"}</h2><span class="small">${filled} of ${total} sections ready</span></div>
      <p class="rr-intro">${main ? "Read from your documents and matched to your passport scan. Copy each field into the portal." : "Filled from each document as it passes, so you never type it twice."}</p>
      ${ruler(filled / total, "", "", "ok")}
      <ul class="rr-list">${ID_SECTIONS.map(row).join("")}</ul>
    </section>`;
  }

  // Issa's right column, rebuilt: it shows what helps in the state you're in, not the same cards every time.
  function renderRight(prim, ev, list, ph) {
    const p = R.purposes[state.purpose] || R.purposes.remote;
    const visa = `<button type="button" class="rr-visa" data-action="dtv">
        <span class="rr-eyebrow">DTV · ${esc(p.route.replace(/ route$/, ""))}</span>
        <span class="rr-visa-title">Destination Thailand Visa</span>
        <span class="rr-visa-more">What it gives you, and the guarantee ${ms("arrow_outward")}</span>
      </button>`;
    const advisor = `<section class="panel rr-card" aria-labelledby="h-help">
        <div class="rr-head"><h2 id="h-help" class="rr-label">Questions?</h2></div>
        <p class="rr-intro">Your case manager can already see this plan.</p>
        <button type="button" class="btn btn-block" data-action="advisor">${ms("chat_bubble")}Message your case manager</button>
      </section>`;
    if (!prim) return advisor + visa;
    let cards = "";

    if (ph === "wait") {
      const reviewing = state.review.statement === "review";
      cards += `<section class="panel rr-card rr-money" aria-labelledby="h-money">
        <div class="rr-head"><h2 id="h-money" class="rr-label">Your money</h2><span class="small">Checked ${fmtDate(fromIso(state.check.at))}</span></div>
        ${balanceGauge()}
        <p class="rr-intro">${state.check.status === "short" ? `About ${thb(ev.short || 0)} short of 500,000 THB.` : `Above 500,000 THB since ${fmtMonth(ev.start)}.`}</p>
        <button type="button" class="btn btn-block" data-upload="statement" ${reviewing ? 'aria-disabled="true" disabled' : ""}>${reviewing ? `${ms("progress_activity")}Checking…` : `${ms("upload")}Check a newer statement`}</button>
      </section>`;
      // Issa's upgrade, offered at the one moment it helps, instead of on every page.
      cards += `<section class="panel rr-card rr-offer" aria-labelledby="h-offer">
        <div class="rr-head"><h2 id="h-offer" class="rr-label">Full Service</h2><span class="pill pill-ok">Optional</span></div>
        <p class="rr-intro">Waiting until ${ev.readyDate ? fmtDate(ev.readyDate) : "you're ready"}? A consultant can check every document and file for you. Issa refunds its fee if a prequalified application is declined.</p>
        <button type="button" class="btn btn-block" data-action="offer">Compare plans</button>
      </section>`;
    } else if (ph === "collect" || ph === "file") {
      cards += renderIdentity(ph);
    }
    return cards + advisor + visa;
  }

  // The lowest balance this month against the 500,000 THB line. Only drawn from a real statement read.
  function balanceGauge() {
    if (state.fundsMode !== "statement" || !state.statement || !state.statement.length) return "";
    const low = state.statement[state.statement.length - 1].low;
    const max = Math.max(low, MIN) * 1.25;
    const pct = (v) => Math.min(100, (v / max) * 100).toFixed(1);
    const above = low - MIN;
    return `<div class="gauge" role="img" aria-label="Lowest balance this month ${thb(low)}, ${above >= 0 ? `${thb(above)} above` : `${thb(-above)} below`} 500,000 THB">
      <div class="g-track" aria-hidden="true"><span class="g-fill${above < 0 ? " is-under" : ""}" style="width:${pct(low)}%"></span><span class="g-line" style="left:${pct(MIN)}%"><i>500k</i></span></div>
      <p class="g-key" aria-hidden="true"><b>${thbShort(low)}</b> lowest this month · <span class="${above < 0 ? "g-under" : "g-over"}">${above >= 0 ? "+" : "−"}${thbShort(Math.abs(above))}</span></p>
    </div>`;
  }

  function openCase() {
    openSheet("case-sheet", "Edit case details", `<div class="panel"><p class="panel-intro">Change anything and your plan updates. Your uploads stay. Changing your citizenship, where you live or your savings re-runs your statement check.</p>${renderSide()}</div>`);
  }

  function renderMobileSummary() {
    const p = R.purposes[state.purpose];
    const cit = country(state.citizenship), res = country(state.residence);
    const where = state.citizenship === state.residence ? `${cit.name}` : `${cit.name} citizen in ${res.name}`;
    return `<div class="mobile-summary">
      <span class="muted">${esc(p ? p.label : "")} · ${esc(where)} · ${esc(fundsSummary())}</span>
      <button type="button" class="btn" data-action="edit-answers">Edit</button>
    </div>`;
  }

  // The DTV at a glance: what it gives you, what it doesn't, and what comes with living on it.
  function renderWhy() {
    const p = R.purposes[state.purpose] || R.purposes.remote;
    const o = R.overview;
    // Only rules that aren't from an official page carry a marker; official is the default and says nothing.
    const mark = (status, url) => status && status !== "official" ? ` ${srcIcon(status, url)}` : "";
    const routeGet = p.allows.slice(0, state.purpose === "softpower" ? 2 : 1).map(([, text]) => [null, text, "", p.status, p.url]);
    const routeNot = p.not.map(([, text]) => [null, text, "", p.status, p.url]);
    const facts = routeGet.concat(o.get);
    const item = ([, title, sub, status, url]) => `<li><span class="ov-t">${esc(title)}${mark(status, url)}</span>${sub ? `<span class="ov-s">${esc(sub)}</span>` : ""}</li>`;
    return `<section class="panel ov" id="dtv" aria-labelledby="h-why">
      <div class="ov-head">
        <p class="ov-eyebrow">${esc(p.route.charAt(0).toUpperCase() + p.route.slice(1))}</p>
        <h2 id="h-why" class="sr-only">Destination Thailand Visa</h2>
        <p class="ov-intro">${esc(p.why)}</p>
      </div>
      <div class="ov-body">
        <h3 class="ov-label">What you get</h3>
        <ul class="ov-facts">${facts.map(item).join("")}</ul>
        <div class="ov-two">
          <div><h3 class="ov-label">Not allowed</h3><ul class="ov-list ov-no">${routeNot.concat(o.not).map(item).join("")}</ul></div>
          <div><h3 class="ov-label">Once you're there</h3><ul class="ov-list">${o.there.map(item).join("")}</ul></div>
        </div>
      </div>
    </section>`;
  }

  /* ---------- Document pack ---------- */
  function docList(prim, ev) {
    const emb = prim.embassy;
    const res = country(state.residence);
    const fileDay = applyDate(ev) || today;
    const qualifies = (ev.status === "ready" ? today : (ev.readyDate || ev.readyIfTopUp)) || today; // the day the money qualifies, before review time
    const stFrom = new Date(Math.max(qualifies, addDays(fileDay, -30), today));
    const statementDate = stFrom;
    const rule = (part) => emb.rules.find((r) => r.part === part && !(r.exceptCitizens || []).includes(state.citizenship));
    const holder = rule("holder"), balance = rule("balance"), ageRule = rule("date");
    const citizenHere = prim.why !== "Resident";
    const pFrom = policeFrom(emb, ev);
    const purpose = R.purposes[state.purpose] || R.purposes.remote;
    const applyOn = applyDate(ev) || today;
    const within = emb.police.within;
    const policeWhen = pFrom ? `Order on or after ${fmtDate(pFrom)}, so it's still valid on ${fmtDate(applyOn)}.`
      : within ? `Order now. Issued today, it's valid until ${fmtDate(shiftMonths(today, within))}.` : "";
    const place = (/^United /.test(res.name) ? "the " : "") + res.name;
    // Same names, order and two stages as Issa's case page, so the plan hands straight into the upload.
    // checks: Issa's own two quality checks per document. when: the date to hit. note: where the embassy is stricter.
    const list = [
      { id: "passport", stage: 1, title: "Passport Biodata Page", checks: ["All four corners visible", "No glare, shadow or fingers"], when: `Valid until at least ${fmtDate(shiftMonths(applyOn, 6))}, with two blank pages.`, from: "You", status: "secondary" },
      { id: "statement", stage: 1, title: "Bank statement of 500,000 THB", checks: [`${emb.months} months of history, as a full PDF`, "Not a screenshot or balance summary"], uploadFrom: stFrom > today ? stFrom : null, when: `Download it on or after ${fmtDate(stFrom)}. It stays valid for filing until ${fmtDate(addDays(stFrom, 30))}.`, why: "It has to show the full holding period and be under 30 days old when you file.", note: `Keep it above 500,000 THB every day. One dip restarts the ${emb.months}-month clock.`, from: "Your bank", status: balance.status, url: balance.url },
      { id: "stamps", stage: 2, title: "Thai Visas & Stamps", checks: ["Every Thai visa, including e-visas", "Every Thai entry and exit stamp"], from: "Your passport", status: "secondary" },
      { id: "photo", stage: 2, title: "Passport-Style Photo", checks: ["Facing the camera, plain white background", "A JPG under 200 KB for the e-visa form"], when: `Taken after ${fmtDate(shiftMonths(applyOn, -6))}.`, uploadFrom: shiftMonths(applyOn, -6) > today ? shiftMonths(applyOn, -6) : null, why: "It must be under 6 months old when you file.", from: "You", status: "secondary" },
      { id: "address", stage: 2, title: `Address in ${place}`, checks: citizenHere ? [ADDRESS_PROOF[state.residence] || "National ID card, residence certificate or a utility bill", "Your name and address are visible"] : [`${emb.residence.needs.charAt(0).toUpperCase() + emb.residence.needs.slice(1)}`, "Your name is visible"], from: "You", status: citizenHere ? "secondary" : emb.residence.status, url: citizenHere ? null : emb.residence.url },
      { id: "thaddress", stage: 2, title: "Address in Thailand", checks: ["Hotel, Airbnb or lease confirmation as a PDF", "Your name and the address are readable"], from: "Your booking", status: "secondary" }
    ];
    if (state.purpose === "remote") {
      list.push(
        { id: "proof", stage: 2, title: "Employment Certificate", checks: ["On company letterhead, signed", "Says you work remotely and they pay you"], from: "Your employer", status: purpose.status, url: purpose.url },
        { id: "salary", stage: 2, title: "Proof of Salary (Last 6 Months)", uploadFrom: addDays(applyOn, -30) > today ? addDays(applyOn, -30) : null, why: "It has to cover the 6 months right before you file.", checks: ["Payslips or bank credits", "Your name and the amounts are visible"], from: "Your employer or bank", status: "secondary" },
        { id: "cv", stage: 2, title: "CV / Resume", checks: ["A PDF, not a LinkedIn screenshot", "Current role matches your employment certificate"], from: "You", status: "secondary" }
      );
    } else if (state.purpose === "freelance") {
      list.push({ id: "proof", stage: 2, title: "Client Contracts or Invoices", checks: [`${R.proof.freelance}`, "Your name is on them"], from: "You", status: purpose.status, url: purpose.url });
    } else {
      list.push({ id: "proof", stage: 2, title: "Enrolment Letter", checks: [`${R.proof.softpower || "From a registered Thai school"}`, "On the school's letterhead, signed"], from: "Your school", status: purpose.status, url: purpose.url, checklist: R.letter });
    }
    list.push({ id: "police", stage: 2, lead: `Order ${/^[AEIOU]/.test(emb.police.name) ? "an" : "a"} ${emb.police.name}. It can take weeks to arrive, so start it first.`, uploadFrom: pFrom, why: within ? `It must be under ${within} months old when you file.` : "", title: "Certificate of Criminal Record Clearance", checks: [within ? `Issued in the last ${within} months` : "Issued recently", "Name matches your passport"], when: policeWhen, from: "Your police records office", status: emb.police.status, url: emb.police.url });
    const ORDER = ["passport", "statement", "police", "proof", "salary", "cv", "stamps", "photo", "address", "thaddress"];
    list.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
    const proofDoc = list.find((d) => d.id === "proof");
    if (prim.id === "us-dc" && state.citizenship !== "US" && state.purpose === "remote" && proofDoc) {
      proofDoc.checks = ["Signed by HR or your manager", "Washington DC doesn't take pay stubs from non-US citizens"];
      proofDoc.url = emb.rules[0].url;
    }
    return list;
  }

  // A document counts as ready if ticked here, or if the person already told us earlier.
  function docDone(id) {
    return state.docs[id] === true;
  }

const DOC_ICON = { passport: "badge", photo: "photo_camera", statement: "account_balance", stamps: "approval", address: "location_on", thaddress: "hotel", proof: "work", salary: "payments", cv: "contact_page", police: "local_police", files: "description", outside: "flight", language: "translate" };
// Where a document stands. Only a passed check counts as done.
  // What proves a home address in each country. The UK has no national ID card.
  const ADDRESS_PROOF = {
    GB: "Utility bill, council tax bill or bank letter from the last 3 months",
    US: "Utility bill, lease or bank statement from the last 3 months",
    DE: "Meldebescheinigung (residence registration) or a utility bill",
    AU: "Utility bill, rates notice or bank statement from the last 3 months",
    IN: "Aadhaar card, utility bill or bank statement"
  };
  function docState(d) {
    if (state.review[d.id] === "review") return "review";
    if (state.rejected && state.rejected[d.id] && !docDone(d.id)) return "rejected";
    if (docDone(d.id)) return "passed";
    if (d.uploadFrom && d.uploadFrom > today) return "wait";
    return "open";
  }
  // What Issa checks while a document is in review, in plain words.
  function reviewChecks(d, ev) {
    const extra = {
      statement: [`Above 500,000 THB for all ${ev.months} months, not just the last day`, `Dated within 30 days of ${fmtDate(applyDate(ev) || today)}`],
      passport: [`Valid until at least ${fmtDate(shiftMonths(applyDate(ev) || today, 6))}`],
      police: ["Issued in the window for your filing date"],
      photo: ["Taken in the last 6 months"]
    }[d.id] || [];
    return ["Your name matches your passport"].concat(d.checks, extra);
  }


  function renderHandoff(prim, ev) {
    const p = R.purposes[state.purpose];
    const status = ev.status === "ready" ? "Ready now" : ev.status === "soon" ? `Ready from ${fmtDate(ev.readyDate)}` : ev.status === "short" ? `${thb(ev.short)} short` : "Savings unconfirmed";
    const all = docList(prim, ev);
    const docs = `${all.filter((d) => docDone(d.id)).length} of ${all.length} ready`;
    return `<section class="panel handoff" aria-labelledby="h-handoff">
      <div class="panel-head"><h2 id="h-handoff">Your case manager sees your plan</h2><span class="small muted">So you don't explain it twice</span></div>
      <dl>
        <dt>Route</dt><dd>${esc(p ? p.route : "DTV")}</dd>
        <dt>Embassy</dt><dd>${esc(prim.embassy.name)}</dd>
        <dt>Readiness</dt><dd>${esc(status)}</dd>
        <dt>Savings</dt><dd>${esc(fundsSummary())}${state.fundsMode === "statement" && ev.start ? `, above 500k since ${fmtMonth(ev.start)}` : ""}</dd>
        <dt>Documents</dt><dd>${esc(docs)}</dd>
        <dt>Date is</dt><dd>${evidenceTier() ? "Checked against a statement" : "An estimate from answers"}</dd>
      </dl>
      <div class="btn-row"><button type="button" class="btn btn-primary" data-action="book">Book a call</button><button type="button" class="btn" data-action="share">Copy plan link</button></div>
    </section>`;
  }

  function renderSide() {
    const m = state.fundsMode;
    return `
      <div class="case-fields">
        <div class="field"><label for="s-purpose">Purpose</label>
          <select id="s-purpose" data-field="purpose">
            <option value="remote" ${state.purpose === "remote" ? "selected" : ""}>I work remotely</option>
            <option value="freelance" ${state.purpose === "freelance" ? "selected" : ""}>I'm a freelancer</option>
            <option value="softpower" ${state.purpose === "softpower" ? "selected" : ""}>Muay Thai, cooking or a course</option>
          </select></div>
        <div class="field"><label for="s-cit">Citizenship</label><select id="s-cit" data-field="citizenship">${countryOptions(state.citizenship)}</select></div>
        <div class="field"><label for="s-res">Country you live in</label><select id="s-res" data-field="residence">${countryOptions(state.residence)}</select></div>
        ${permitField("s")}
        <div class="field"><label for="s-funds">Savings</label>
          <select id="s-funds" data-field="fundsMode">
            <option value="statement" ${m === "statement" ? "selected" : ""}>From my bank statement</option>
            <option value="since" ${m === "since" ? "selected" : ""}>500,000 THB+ since…</option>
            <option value="under" ${m === "under" ? "selected" : ""}>Under 500,000 THB</option>
            <option value="unsure" ${m === "unsure" ? "selected" : ""}>Not sure</option>
          </select></div>
        ${m === "since" ? `<div class="field"><label for="s-since">Since</label><input id="s-since" type="month" data-field="since" value="${state.since}" max="${toMonthValue(today)}"></div>` : ""}
        ${m === "under" ? `<div class="field"><label for="s-amt">Savings now (THB)</label><input id="s-amt" type="number" min="0" step="10000" data-field="amount" value="${state.amount}"></div>` : ""}
      </div>
      <div class="side-actions">
        <button type="button" class="btn" data-action="share">${ms("link")}Copy plan link</button>
        <button type="button" class="btn btn-ghost" data-action="restart">${ms("restart_alt")}Start again</button>
      </div>`;
  }

  // Boarding-pass strip: the trip this visa is for, from your embassy city to Thailand.
  const flag = (cc) => cc ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : "";

  function renderVerdict(prim, ev) {
    const blocked = eligibleEmbassies().find((e) => e.blocked);
    if (!prim && blocked) {
      const cit = country(state.citizenship);
      return `<section class="panel verdict">
        <span class="badge tone-neutral">Check where you apply</span>
        <h1>You can't apply in ${esc(blocked.embassy.short)} with this permit.</h1>
        <p class="lede">Since 31 Aug 2026, ${esc(blocked.embassy.short)} needs ${esc(blocked.embassy.residence.needs)}. As a citizen of ${(/^United /.test(cit.name) ? "the " : "") + esc(cit.name)}, you apply there instead, and we don't have that embassy's rules yet. Your case manager can confirm them.</p>
        <div class="btn-row"><button type="button" class="btn btn-primary" data-action="advisor-blocked">Message your case manager</button></div>
        <p class="toast" id="toast" role="status"></p>
      </section>`;
    }
    if (!prim) {
      return `<section class="panel verdict">
        <span class="badge tone-neutral">Not covered yet</span>
        <h1>We don't have this embassy's rules yet.</h1>
        <p class="lede">Rather than guess, we'll say so. Your case manager would confirm the rules and add them for everyone.</p>
      </section>`;
    }
    const short = esc(prim.embassy.short);
    const docsLeftNow = docList(prim, ev).filter((d) => !docDone(d.id)).length;
    let tone, badge, title, sub, big = "", bigSub = "", bar = "", actions = "", extra = "";

    if (ev.status === "ready") {
      tone = "ok"; badge = "Ready to apply";
      title = docsLeftNow ? `You can file now.` : `Everything's checked. You can file.`;
      sub = `You've held ${thb(MIN)} for ${ev.held} months; ${short} needs ${ev.months}. ${docsLeftNow ? `${docsLeftNow} documents to go, each timed below.` : "Every document has passed our check."}`;
      big = "Now";
      bigSub = `you can file in ${short}`;
      actions = `<button type="button" class="btn btn-primary" data-action="apply">${docsLeftNow ? "Start the eligibility check" : "Go to filing"}</button>
        <button type="button" class="btn" data-action="advisor">Message your case manager</button>`;
    } else if (ev.status === "soon") {
      tone = "soon"; badge = "Ready soon";
      title = `You can apply from <span class="nowrap">${fmtDate(ev.readyDate)}</span>.`;
      sub = `You have enough. ${short} needs it held for ${ev.months} months, and you've held it since ${fmtMonth(ev.start)}.`;
      big = String(daysUntil(ev.readyDate));
      bigSub = "days to go";
      actions = `<button type="button" class="btn btn-primary" data-action="remind">${state.reminder ? `${ms("check")}Reminder added` : "Remind me"}</button>
        <button type="button" class="btn" data-action="prep">See what to do now</button>`;
    } else if (ev.status === "short") {
      // Recoverable, so amber, not red. The gap is said once, in the big number.
      const have = MIN - ev.short;
      tone = "soon"; badge = "Saving up";
      title = `You're ${Math.floor((have / MIN) * 100)}% of the way there.`;
      sub = `Top up to ${thb(MIN)} whenever you can, then hold it for ${ev.months} months. Top up this month and you can apply in ${short} from ${fmtDate(ev.readyIfTopUp)}.`;
      big = thbShort(ev.short);
      bigSub = "THB to go";
      bar = ruler(have / MIN, `Savings toward ${thb(MIN)}`, `${thbShort(have)} / 500k`, "soon");
      actions = `<button type="button" class="btn btn-primary" data-action="remind">${state.reminder ? `${ms("check")}Reminder added` : "Remind me"}</button>
        <button type="button" class="btn" data-action="advisor">Message your case manager</button>`;
    } else {
      // Not sure: the cases are the answer, so they lead. One way forward.
      const m = ev.months;
      tone = "neutral"; badge = "One detail missing";
      title = "It depends on your savings.";
      sub = `We won't guess. Here's what each case means in ${short}.`;
      extra = `<ul class="cases" aria-label="What you'd get in each case">
        <li>${st("done")}<span><span class="case-if">Above 500k for ${m}+ months</span><span class="case-then">Apply now</span></span></li>
        <li>${st("active")}<span><span class="case-if">Above 500k, but more recently</span><span class="case-then">Apply once you've held it ${m} months</span></span></li>
        <li>${st("todo")}<span><span class="case-if">Below 500k</span><span class="case-then">Top up, then hold it ${m} months</span></span></li>
      </ul>`;
      actions = `<button type="button" class="btn btn-primary" data-action="use-statement">Check my statement</button><span class="btn-meta">About a minute</span>`;
    }

    // Three groups, read top to bottom: the answer, the trip, what to do next.
    return `<section class="panel verdict" aria-labelledby="verdict-title">
        <div class="v-answer">
          <div class="v-top v-top-plan"><p class="v-where">${ms("location_on")}Submitting in <strong>${short}</strong> · ${prim.why === "Resident" ? "where you live" : "you're a citizen"}</p><button type="button" class="link-btn v-change" data-action="edit-answers">Change</button></div>
          ${big ? `<div class="hero">
            <div class="big">${big}</div>
            <div class="big-sub">${bigSub}</div>
          </div>` : ""}
          <h1 id="verdict-title">${title}</h1>
          <p class="lede">${sub}</p>
          ${bar}
          ${extra}
        </div>
        <div class="v-next">
          ${renderFileOn(ev)}
          <div class="btn-row">${actions}</div>
          ${ev.status !== "unsure" ? renderEvidence() : ""}
          <p class="toast" id="toast" role="status"></p>
        </div>
        ${renderEmbassySwitch(prim)}
    </section>
    ${state.showAdvisor ? renderHandoff(prim, ev) : ""}`;
  }

  // The filing date: defaults to the first day you're eligible; every document window follows it.
  function renderFileOn(ev) {
    const e = earliestDate(ev);
    if (!e) return "";
    const on = applyDate(ev);
    return `<div class="file-on">
      <label for="file-on">${ms("event")}Filing date</label>
      <input type="date" id="file-on" data-field="fileOn" min="${isoDay(e)}" value="${isoDay(on)}">
      <span class="file-on-note">${on > e ? `You chose a later date. Earliest is ${fmtDate(e)}.` : "The first day you can file. Every document below is timed to it."}</span>
    </div>`;
  }

  // How sure the date is, in one quiet line (Estimate, Checked, Advisor-reviewed).
  function renderEvidence() {
    const tier = evidenceTier();
    const label = ["Estimate", "Checked", "Advisor-reviewed"][tier];
    const text = tier === 0 ? "from your answers." : "from your statement.";
    const next = tier === 0
      ? `<button type="button" class="link-btn" data-action="use-statement">Check my statement</button>`
      : `<button type="button" class="link-btn" data-action="advisor">Ask your case manager to check it</button>`;
    return `<p class="ev-line"><span class="ev-tag ev-tag-${tier}">${label}</span><button type="button" class="info-btn" data-pop="evidence" aria-haspopup="dialog" aria-label="How sure is this date?">${ico("info")}</button><span>This date is worked out ${text} ${next}</span></p>`;
  }



  // Issa's guarantee conditions, shown as plan steps instead of legal small print.
  function renderGuarantee(prim, ev) {
    const emb = prim.embassy;
    const g = R.guarantee;
    const fee = embFee(emb);
    const left = docList(prim, ev).filter((d) => !docDone(d.id)).length;
    const rows = [
      [prim.why !== "Resident" || prim.permit ? "done" : "todo", `Apply where you're a citizen or permanent resident`, prim.why !== "Resident" || prim.permit ? emb.short : "Confirm your permit"],
      [left ? "todo" : "done", "Every required document, including a police certificate", left ? `${left} to go` : "Ready"],
      [ev.status === "ready" ? "done" : ev.status === "soon" ? "partial" : "todo", `Funds held ${ev.months} months before you apply`, ev.status === "ready" ? "Done" : ev.status === "soon" ? `From ${fmtDate(ev.readyDate)}` : "Not yet"],
      ["todo", "Funds stay in the same account until the decision", "After you apply"],
      ["todo", "You stay in the country while it's processed", "After you apply"]
    ];
    const preApply = rows.slice(0, 3).every((r) => r[0] === "done");
    return `<section class="panel" aria-labelledby="h-guarantee">
      <div class="panel-head"><h2 id="h-guarantee">Issa's money-back guarantee</h2>${pill(preApply ? "ok" : "soon", preApply ? "On track" : "Not yet")}</div>
      <ul class="checks">
        ${rows.map(([kind, text, note]) => `<li>${st(kind, ev.held / ev.months)}<span class="check-rule">${text}</span><span class="check-note">${esc(note)}</span></li>`).join("")}
      </ul>
      <p class="panel-foot">If you're refused, it refunds ${esc(g.covers)}, not ${fee ? `the ${esc(fee)} embassy fee` : esc(g.notCovered)}. Issa's legal team confirms each case before you pay. <span class="muted">Terms as of ${fmtDate(new Date(g.checked))}</span> ${srcIcon("official", g.url)}</p>
    </section>`;
  }


  // Every nudge between now and the ready day, not just one calendar file.
  function reminderList(prim, ev) {
    const applyOn = ev.readyDate || ev.readyIfTopUp;
    if (!applyOn) return [];
    const short = prim.embassy.short;
    const list = [];
    const pFrom = !state.policeOk && policeFrom(prim.embassy, ev);
    if (pFrom) list.push([pFrom, `Order your ${prim.embassy.police.name}`]);
    const span = Math.round((applyOn - today) / DAY);
    if (span > 60) list.push([addDays(today, Math.round(span / 2)), "Halfway. Check the balance hasn't dipped"]);
    if (span > 21) list.push([addDays(applyOn, -14), "Two weeks to go. Book your photo, gather documents"]);
    list.push([applyOn, `Ready day. Download your statement and apply in ${short}`]);
    return list.sort((a, b) => a[0] - b[0]);
  }

  function renderChart(ev) {
    const rows = state.statement;
    // Zoomed scale so a dip of a few percent is visible, not lost against a zero baseline.
    const W = 640, H = 130, pad = { l: 44, r: 12, t: 10, b: 24 };
    const lows = rows.map((r) => r.low);
    const floor = Math.floor((Math.min(MIN, ...lows) * 0.9) / 10000) * 10000;
    const max = Math.max(MIN * 1.05, ...lows) * 1.03;
    const bw = (W - pad.l - pad.r) / rows.length;
    const y = (v) => pad.t + (H - pad.t - pad.b) * (1 - (v - floor) / (max - floor));
    const lineY = y(MIN);
    const start = seasonedStartFromStatement(rows);
    const bars = rows.map((r, i) => {
      const x = pad.l + i * bw + bw * 0.18, w = bw * 0.64, top = y(r.low);
      const below = r.low < MIN;
      const inRun = start && fromMonthValue(r.month) >= start;
      const fill = below ? "var(--bad)" : inRun ? "var(--ok)" : "var(--line-2)";
      return `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${w.toFixed(1)}" height="${(H - pad.b - top).toFixed(1)}" rx="5" fill="${fill}"><title>${fmtMonth(fromMonthValue(r.month))}: lowest ${thb(r.low)}</title></rect>
        <text x="${(x + w / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${fmtMonthShort(fromMonthValue(r.month))}</text>`;
    }).join("");
    const dip = rows.filter((r) => r.low < MIN).pop();
    return `<section class="panel" aria-labelledby="h-chart">
      <div class="panel-head"><h2 id="h-chart">What we read from your statement</h2><span class="small">Sample</span></div>
      <p class="panel-intro">The lowest balance in each month, the strictest reading.</p>
      <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lowest monthly balance for the last ${rows.length} months against the 500,000 THB line">
        <line x1="${pad.l}" x2="${W - pad.r}" y1="${lineY.toFixed(1)}" y2="${lineY.toFixed(1)}" stroke="var(--ink)" stroke-dasharray="4 4" stroke-width="1"/>
        <text x="${pad.l - 6}" y="${(lineY + 4).toFixed(1)}" text-anchor="end">500k</text>
        ${bars}
      </svg>
      <div class="legend"><span><i style="background:var(--ok)"></i>Counts toward your ${ev.months} months</span><span><i style="background:var(--bad)"></i>Dipped below 500k</span><span><i style="background:var(--line-2)"></i>Doesn't count</span></div>
      ${dip ? `<p class="chart-note">It dipped to ${thb(dip.low)} in ${fmtMonth(fromMonthValue(dip.month))}, so the clock restarted. This is a common reason people with enough money still get rejected.</p>` : ""}
    </section>`;
  }



  // Two usable embassies: the choice moves the date, so it sits in the result card.
  function renderEmbassySwitch(prim) {
    const usable = usableEmbassies();
    if (usable.length < 2) return "";
    const whenFor = (r) => r.status === "ready" ? "Ready now" : r.status === "soon" ? fmtDate(r.readyDate) : r.status === "short" ? `~${fmtDate(r.readyIfTopUp)}` : `${r.months}-month rule`;
    return `<div class="emb-switch">
      <p class="emb-switch-label">You can apply in either. Same money, different date.</p>
      <div class="seg" role="group" aria-label="Embassy">
        ${usable.map((e) => `<button type="button" class="seg-btn" data-embassy="${e.id}" aria-pressed="${e.id === prim.id}"><span class="seg-name">${esc(e.embassy.short)}</span><span class="seg-when">${whenFor(evaluate(e.embassy))}</span></button>`).join("")}
      </div>
    </div>`;
  }

  function renderNoEmbassy(embs) {
    if (embs.some((e) => e.blocked)) return "";
    return `<section class="panel">
      <h2>Your embassies</h2>
      <p class="muted">${embs.map((e) => esc(e.country.name)).join(" and ")}: we haven't added these embassies' rules yet. Try United Kingdom, United States, Germany, Hungary, Singapore or Vietnam to see a full plan.</p>
    </section>`;
  }

  /* ---------- Render + focus management ---------- */
  function render(opts) {
    const keepFocus = opts && opts.keepFocus;
    const active = document.activeElement;
    const activeId = active && active.id;
    // Anchor the page to the control you just used, so nothing moves under your cursor.
    const anchorTop = keepFocus && activeId && active.getBoundingClientRect().top;
    document.body.classList.toggle("in-app", state.step >= 3);
    if (state.step < 3) renderWizard(); else renderDashboard();
    // Keep the Edit case details sheet in step with the answers; close sheets when leaving the app.
    document.querySelectorAll("dialog.sheet[open]").forEach((d) => {
      if (state.step < 3) d.close();
      else if (d.id === "case-sheet") { const body = d.querySelector(".sheet-body"); body.innerHTML = `<div class="panel"><p class="panel-intro">Change anything and your plan updates. Your uploads stay. Changing your citizenship, where you live or your savings re-runs your statement check.</p>${renderSide()}</div>`; }
    });
    if (keepFocus && activeId) {
      const el = document.getElementById(activeId);
      if (el) {
        el.focus({ preventScroll: true });
        const shift = el.getBoundingClientRect().top - anchorTop;
        if (shift) window.scrollBy(0, shift);
      }
    } else if (opts && opts.focusHeading) {
      const h = app.querySelector("h1");
      if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: false }); }
    }
  }

  // Prototype of Issa's check: in review for a moment, then a result that says why, with dates.
  function startReview(id) {
    set({ review: Object.assign({}, state.review, { [id]: "review" }) });
    const row = document.getElementById("doc-" + id); if (row) row.querySelector(".review")?.focus?.();
    setTimeout(() => {
      const prim = primaryEmbassy(); if (!prim) return;
      const ev = evaluate(prim.embassy), d = docList(prim, ev).find((x) => x.id === id); if (!d) return;
      const on = applyDate(ev) || today;
      const why = {
        statement: `Above 500,000 THB since ${fmtMonth(ev.start || today)}, ${ev.months} months covered, dated within 30 days of ${fmtDate(on)}. Keep the money in this account until the decision.`,
        passport: `Valid past ${fmtDate(shiftMonths(on, 6))}, all four corners readable.`,
        police: `Issued in time to be valid on ${fmtDate(on)}. Name matches your passport.`,
        photo: "Plain background, under 200 KB, taken in the last 6 months."
      }[id] || d.checks.join(". ") + ".";
      const rv = Object.assign({}, state.review); delete rv[id];
      if (id === "photo" && !state.photoTried) {
        state = Object.assign({}, state, { review: rv, photoTried: true, rejected: Object.assign({}, state.rejected, { photo: "Not accepted: this file is 640 KB. The e-visa form takes JPGs under 200 KB. Export it smaller and upload again." }) });
        save(); render();
        notify("Your photo needs a smaller file. See what to change.");
        return;
      }
      if (id === "statement" && ev.status !== "ready") {
        const notYet = ev.status === "short" ? `Not enough yet. Top up ${thb(ev.short || 0)}, then hold it ${ev.months} months.` : `Not yet. Above 500,000 THB since ${fmtMonth(ev.start)}; ${prim.embassy.short} needs ${ev.months} months. Re-upload a fresh statement on ${fmtDate(ev.readyDate)}.`;
        state = Object.assign({}, state, { review: rv, check: { status: ev.status === "short" ? "short" : "wait", at: isoDay(today) }, results: Object.assign({}, state.results, { statement: notYet }) });
        save(); render();
        notify(ev.status === "short" ? "We checked your statement: not enough yet." : `We checked your statement: you can file from ${fmtDate(ev.readyDate)}.`);
        return;
      }
      if (id === "statement") state = Object.assign({}, state, { check: { status: "pass", at: isoDay(today) } });
      const early = d.uploadFrom && d.uploadFrom > today;
      const earlyNote = early ? ` Uploaded early: we'll check it's still in date before you file on ${fmtDate(on)}.` : "";
      const rj = Object.assign({}, state.rejected); delete rj[id];
      state = Object.assign({}, state, { review: rv, rejected: rj, docs: Object.assign({}, state.docs, { [id]: true }), results: Object.assign({}, state.results, { [id]: `Passed ${fmtDate(today)}. ${why}${earlyNote}` }) });
      save(); render({ keepFocus: true });
      notify(`${d.title} passed our check.`);
    }, 2200);
  }
  // A small notice, as Issa's notifications would send.
  function notify(msg) {
    let n = document.getElementById("notice");
    if (!n) { n = document.createElement("div"); n.id = "notice"; n.className = "notice"; n.setAttribute("role", "status"); document.body.appendChild(n); }
    n.innerHTML = `${ms("notifications")}<span>${esc(msg)}</span>`;
    n.classList.add("is-on");
    clearTimeout(notify.t); notify.t = setTimeout(() => n.classList.remove("is-on"), 4000);
  }

  function toast(msg) {
    const t = document.getElementById("toast");
    if (t) t.textContent = msg;
  }

  function downloadReminder(events) {
    const d = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}`;
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Issa Compass DTV plan concept//EN",
      ...events.flatMap(([date, title], i) => [
        "BEGIN:VEVENT", `UID:${Date.now()}-${i}@dtv-readiness`, `DTSTAMP:${d(today)}T000000Z`,
        `DTSTART;VALUE=DATE:${d(date)}`, `DTEND;VALUE=DATE:${d(addDays(date, 1))}`,
        `SUMMARY:DTV: ${title}`, "DESCRIPTION:From your DTV plan in Issa Compass. Some embassies want the statement under 30 days old.",
        "END:VEVENT"
      ]),
      "END:VCALENDAR"
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "dtv-ready-reminder.ics";
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* ---------- Info popover (dark, opened from an (i) or a source marker) ---------- */
  const pop = document.createElement("div");
  pop.className = "pop"; pop.id = "pop"; pop.setAttribute("role", "dialog"); pop.hidden = true;
  document.body.appendChild(pop);
  let popFrom = null;

  function popContent(btn) {
    if (btn.dataset.pop === "evidence") {
      const tier = evidenceTier();
      const steps = [["Estimate", "From your answers"], ["Checked", "From your statement"], ["Advisor-reviewed", "Confirmed by Issa"]];
      const art = `<ol class="pop-art pop-ladder" aria-label="Three levels">${steps.map(([l, h], i) => `<li class="${i < tier ? "is-past" : i === tier ? "is-now" : ""}"${i === tier ? ' aria-current="step"' : ""} title="${h}"><span class="pop-dot">${i < tier ? ms("check") : ""}</span><b>${l}</b></li>`).join("")}</ol>`;
      const text = tier === 0 ? "This date comes from what you told us. Checking your statement moves it to Checked." : "We read this date from your statement. Your case manager can confirm it before you apply.";
      const act = tier === 0 ? `<button type="button" class="pop-btn" data-pop-action="use-statement">Check my statement <span>About a minute</span></button>`
        : `<button type="button" class="pop-btn" data-pop-action="advisor">Ask your case manager to check it</button>`;
      return `<p class="pop-title" id="pop-title">How sure is this date?</p>${art}<p class="pop-text">${text}</p>${act}`;
    }
    const status = btn.dataset.status, url = btn.dataset.url;
    let host = "";
    try { host = url ? new URL(url).hostname.replace(/^www\./, "") : ""; } catch (err) { host = ""; }
    return `<p class="pop-title" id="pop-title"><span class="pop-ic pop-ic-${status}">${ico(SRC_ICON[status])}</span>${SRC_TITLE[status]}</p>
      <p class="pop-text">${SRC_WHAT[status]}</p>
      <p class="pop-meta">${host ? `${esc(host)} · ` : ""}Checked ${fmtDate(new Date(R.checked))}</p>
      ${url ? `<a class="pop-btn" href="${esc(url)}" target="_blank" rel="noopener">Open source${ms("arrow_outward")}</a>` : ""}`;
  }
  function placePop(btn) {
    const r = btn.getBoundingClientRect();
    const w = pop.offsetWidth, h = pop.offsetHeight, gap = 10, edge = 16;
    const cx = r.left + r.width / 2;
    const left = Math.max(edge, Math.min(cx - w / 2, document.documentElement.clientWidth - w - edge));
    const below = r.bottom + gap + h < window.innerHeight || r.top < h + gap;
    const top = below ? r.bottom + gap : r.top - gap - h;
    pop.style.left = (left + window.scrollX) + "px";
    pop.style.top = (top + window.scrollY) + "px";
    pop.style.setProperty("--arrow", (cx - left) + "px");
    pop.classList.toggle("pop-above", !below);
  }
  function openPop(btn) {
    if (popFrom === btn) { closePop(); return; }
    closePop(false);
    pop.innerHTML = popContent(btn);
    pop.setAttribute("aria-labelledby", "pop-title");
    pop.hidden = false;
    placePop(btn);
    popFrom = btn; btn.setAttribute("aria-expanded", "true");
    const first = pop.querySelector("a, button");
    if (first) first.focus({ preventScroll: true });
  }
  function closePop(restore = true) {
    if (!popFrom) return;
    popFrom.setAttribute("aria-expanded", "false");
    if (restore && document.contains(popFrom)) popFrom.focus({ preventScroll: true });
    popFrom = null; pop.hidden = true; pop.innerHTML = "";
  }
  document.addEventListener("click", (e) => {
    const trigger = e.target.closest("[data-pop]");
    if (trigger) { e.preventDefault(); openPop(trigger); return; }
    const act = e.target.closest("[data-pop-action]");
    if (act) {
      const a = act.dataset.popAction; closePop(false);
      const target = app.querySelector(`[data-action="${a}"]`);
      if (target) target.click();
      return;
    }
    if (popFrom && !pop.contains(e.target)) closePop(false);
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && popFrom) closePop(); });
  // The slide-out menu on small screens closes on Escape or a tap outside it.
  function closeRail(focusToggle) {
    const r = document.getElementById("rail"), t = document.querySelector('[data-action="rail"]');
    if (!r || !r.classList.contains("is-open")) return;
    r.classList.remove("is-open");
    if (t) { t.setAttribute("aria-expanded", "false"); if (focusToggle) t.focus(); }
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeRail(true); });
  document.addEventListener("click", (e) => { if (!e.target.closest("#rail, [data-action=rail]")) closeRail(false); });
  // The overview link glides to the DTV card and puts focus on its title.
  document.addEventListener("click", (e) => {
    const link = e.target.closest(".v-link");
    if (!link) return;
    const card = document.getElementById("dtv");
    if (!card) return;
    e.preventDefault();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    const h = document.getElementById("h-why");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  });
  window.addEventListener("resize", () => { if (popFrom) placePop(popFrom); });

  /* ---------- Completion card: everything is ready to submit ---------- */
  function openDone() {
    const prim = primaryEmbassy(); if (!prim) return;
    const ev = evaluate(prim.embassy), emb = prim.embassy;
    const docs = docList(prim, ev).length, checks = preChecks().length;
    const items = [
      `${docs} documents ready for ${esc(emb.short)}`,
      `${checks} portal checks done`,
      `${thb(MIN)} held for ${ev.held >= ev.months ? `${ev.months}+` : ev.held} months`
    ];
    let dlg = document.getElementById("done");
    if (!dlg) { dlg = document.createElement("dialog"); dlg.id = "done"; dlg.className = "done-card"; dlg.setAttribute("aria-labelledby", "done-title"); document.body.appendChild(dlg); }
    dlg.innerHTML = `
      <div class="done-art" aria-hidden="true">
        <div class="done-pass">
          <span class="done-code">${esc(emb.code)}</span>
          <span class="done-path"><i></i>${ms("flight")}<i></i></span>
          <span class="done-code">BKK</span>
          <span class="done-stamp">${ms("check")}Ready</span>
        </div>
      </div>
      <div class="done-body">
        <h2 id="done-title">You're ready to submit</h2>
        <p class="done-sub">Here's what you've got ready.</p>
        <ul class="done-items">${items.map((t) => `<li>${ms("check_circle", "", true)}<span>${t}</span></li>`).join("")}</ul>
        <p class="done-note">${ms("account_balance")}<span>Keep the money in this account until your visa is approved. The ${esc(embFee(emb) || "embassy fee")} isn't refunded.</span></p>
        <div class="done-actions">
          <button type="button" class="btn btn-primary" data-done="go">Open the e-visa form</button>
          <button type="button" class="btn" data-done="close">Not yet</button>
        </div>
      </div>`;
    dlg.querySelector('[data-done="close"]').onclick = () => dlg.close();
    dlg.querySelector('[data-done="go"]').onclick = () => { dlg.close(); toast("Prototype: the Thai e-visa form would open here, pre-filled."); };
    dlg.onclick = (e) => { if (e.target === dlg) dlg.close(); };
    dlg.showModal();
  }

  /* ---------- Events ---------- */
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;

    if (btn.dataset.set) {
      const field = btn.dataset.set, value = btn.dataset.value;
      const patch = { [field]: value };
      if (field === "view") patch.hintSeen = true;
      if (field === "fundsMode" && value === "statement" && !state.statement) patch.statement = sampleStatement();
      set(patch);
      const again = app.querySelector(`[data-set="${field}"][data-value="${value}"]`);
      if (again) again.focus();
      return;
    }
    if (btn.dataset.embassy) { set({ embassy: btn.dataset.embassy }); return; }
    if (btn.dataset.jump) {
      const row = document.getElementById("doc-" + btn.dataset.jump);
      if (row) { row.scrollIntoView({ behavior: "smooth", block: "center" }); const up = row.querySelector("[data-upload]"); if (up) up.focus({ preventScroll: true }); }
      return;
    }
    if (btn.dataset.early) {
      earlyAsk = btn.dataset.early; render();
      const b = document.querySelector(`#doc-${earlyAsk} .task-early [data-upload]`); if (b) b.focus({ preventScroll: true });
      return;
    }
    if (btn.dataset.earlyCancel) {
      const id = btn.dataset.earlyCancel; earlyAsk = null; render();
      const b = document.querySelector(`[data-early="${id}"]`); if (b) b.focus({ preventScroll: true });
      return;
    }
    if (btn.dataset.upload) {
      if (earlyAsk === btn.dataset.upload) earlyAsk = null;
      if (btn.dataset.upload === "statement" && (state.fundsMode === "unsure" || state.fundsMode === "under")) state = Object.assign({}, state, { fundsMode: "statement", statement: state.statement || sampleStatement() });
      startReview(btn.dataset.upload); return;
    }
    if (btn.dataset.copy) { const v = btn.dataset.copy; try { navigator.clipboard.writeText(v); } catch (err) { /* prototype */ } notify(`Copied "${v}". Paste it into the e-visa form.`); return; }
    if (btn.dataset.demo) { applyDemo(btn.dataset.demo); const b = app.querySelector(`[data-demo="${btn.dataset.demo}"]`); if (b) b.focus({ preventScroll: true }); return; }
    if (btn.dataset.replace) { startReview(btn.dataset.replace); return; } // the old file keeps counting until the new one passes

    const action = btn.dataset.action;
    if (action === "next") {
      if (btn.getAttribute("aria-disabled") === "true") {
        const hint = document.getElementById("next-hint");
        if (hint) hint.textContent = state.step === 0 && state.purpose === "other" ? "Pick one of the first three to continue." : "Pick an option to continue.";
        return;
      }
      set({ step: state.step + 1, embassy: null }, { focusHeading: true });
    }
    if (action === "back") set({ step: Math.max(0, state.step - 1) }, { focusHeading: true });
    if (action === "sample") set({ statement: sampleStatement() });
    if (action === "use-statement") set({ fundsMode: "statement", statement: state.statement || sampleStatement() }, { focusHeading: true });
    if (action === "restart") {
      if (!window.confirm("Start again? This clears your answers, uploads and checks in this plan. It can't be undone.")) return;
      set(Object.assign({}, defaults), { focusHeading: true });
    }
    if (action === "remind") {
      const prim = primaryEmbassy(), ev = prim && evaluate(prim.embassy);
      const events = ev ? reminderList(prim, ev) : [];
      if (events.length) downloadReminder(events);
      set({ reminder: true });
      toast(`Downloaded a calendar file with ${events.length} dates. Open it to add them to your calendar.`);
    }
    if (action === "hint-ok") { set({ hintSeen: true }); return; }
    if (action === "pick-date") { const i = document.getElementById("file-on"); if (i) { try { i.showPicker(); } catch (err) { i.focus(); } } }
    if (action === "to-file") { const t = document.getElementById("file-step"); if (t) { t.scrollIntoView({ behavior: "smooth", block: "start" }); const pc = t.querySelector(".prechecks"); if (pc) pc.open = true; } }
    if (action === "all-docs") { const p = primaryEmbassy(); if (p) openSheet("all-docs", "All documents", renderAllDocs(docList(p, evaluate(p.embassy)))); }
    if (action === "dtv") { const p = primaryEmbassy(); openSheet("dtv-sheet", "Destination Thailand Visa", renderWhy() + (p ? renderGuarantee(p, evaluate(p.embassy)) : "")); }
    if (action === "prep" || action === "apply") {
      const target = document.getElementById("docs");
      if (target) { target.scrollIntoView({ behavior: "smooth", block: "start" }); const h = target.querySelector("h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
    }
    if (action === "advisor") {
      set({ showAdvisor: !state.showAdvisor });
      const h = document.getElementById("h-handoff");
      if (h) h.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    if (action === "advisor-blocked") toast("Prototype: your case manager would confirm your embassy's rules and add them for everyone.");
    if (action === "upload-issa") toast("Prototype: this opens your Issa case, with these documents in the Eligibility check.");
    if (action === "book") toast("Prototype: booking would open here, with your plan attached.");
    if (action === "share") {
      const url = planLink();
      const done = () => toast("Link copied. It holds your answers, never your bank data.");
      try { navigator.clipboard.writeText(url).then(done, () => toast(url)); } catch (err) { toast(url); }
    }
    if (action === "submit") {
      if (btn.getAttribute("aria-disabled") === "true") { toast("Tick off every document and every check first. The form opens on the day you're ready."); return; }
      openDone();
    }
    if (action === "nav") toast("Prototype: this page is Issa's as it is today. The concept changes DTV Application.");
    if (action === "case-manager") { set({ showAdvisor: true }); const h = document.getElementById("h-handoff"); if (h) h.scrollIntoView({ behavior: "smooth", block: "center" }); }
    if (action === "manage") openCase();
    if (action === "help") toast("Prototype: Help opens Issa's tour.");
    if (action === "offer") notify("Prototype: Issa's Full Service page would open here.");
    if (action === "rail") { const r = document.getElementById("rail"); const open = !r.classList.contains("is-open"); r.classList.toggle("is-open", open); btn.setAttribute("aria-expanded", String(open)); }
    if (action === "edit-answers") openCase();
  });

  document.addEventListener("change", (e) => {
    const el = e.target;
    if (el.dataset && el.dataset.doc) {
      set({ docs: Object.assign({}, state.docs, { [el.dataset.doc]: el.checked }) }, { keepFocus: true });
      return;
    }
    if (el.dataset && el.dataset.pre) {
      set({ pre: Object.assign({}, state.pre, { [el.dataset.pre]: el.checked }) }, { keepFocus: true });
      return;
    }
    const field = el.dataset && el.dataset.field;
    if (!field) return;
    let value = el.type === "checkbox" ? el.checked : el.value;
    if (field === "amount") value = Math.max(0, Number(value) || 0);
    // Picking the earliest day (or clearing it) means "as soon as I can", so the date follows the plan.
    if (field === "fileOn") {
      const p = primaryEmbassy(), e = p && earliestDate(evaluate(p.embassy)), v = fromIso(value);
      if (!v || (e && v <= e)) value = null;
    }
    const patch = { [field]: value, reminder: false };
    if (field === "citizenship" || field === "residence") { patch.embassy = null; patch.resType = null; }
    if (field === "resType") { patch.embassy = null; patch.resType = value || null; }
    if (field === "fundsMode" && value === "statement" && !state.statement) patch.statement = sampleStatement();
    if (["fundsMode", "since", "amount", "citizenship", "residence", "resType"].includes(field)) { patch.check = null; patch.docs = Object.assign({}, state.docs, { statement: false }); }
    set(patch, { keepFocus: true });
  });

  // ?demo=guess|wait|collect|file opens the prototype in that state, as the sample UK remote worker.
  // Links in the README use it, so a reviewer lands on the state they want without the questions.
  const demoQ = new URLSearchParams(location.search).get("demo");
  if (["guess", "wait", "collect", "file"].includes(demoQ)) {
    state = Object.assign({}, defaults, { step: 3, view: "plan", purpose: "remote", fundsMode: "since" });
    history.replaceState(null, "", location.pathname + location.hash);
    applyDemo(demoQ);
  } else render();
})();
