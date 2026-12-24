import { sb, t, esc, money, riel, icon, showToast, timeGreeting, formatClockNow, toEmail, toUsername, todayIso, fmtShortDate, PROFILE_COLS } from "./common.js";

export const fmtDate = (s) => fmtShortDate(s);
export const msgBox = (el, cls, text) =>
  (el.innerHTML = text ? `<div class="msg ${cls}">${icon(cls === "err" ? "alert" : "check", 16)}<span>${esc(text)}</span></div>` : "");
export const DEFAULT_KHR_RATE = 4000;
export const getKhrRate = (r) => (Number(r?.khr_rate) > 0 ? Number(r.khr_rate) : DEFAULT_KHR_RATE);
export const calcTotalPayment = (r) => {
  const rate = getKhrRate(r);
  const elecUsd = (Number(r?.electricity_khr) || 0) / rate;
  const waterUsd = (Number(r?.water_khr) || 0) / rate;
  return (Number(r?.price_usd) || 0) + elecUsd + waterUsd + (Number(r?.other_fee_usd) || 0);
};
export const calcTotalKhr = (r) => Math.round(calcTotalPayment(r) * getKhrRate(r));

export async function loadData() {
  const [rooms, reports, profiles] = await Promise.all([
    sb.from("rooms").select("*").order("created_at", { ascending: false }),
    sb.from("reports").select("*").order("created_at", { ascending: false }),
    sb.from("profiles").select(PROFILE_COLS).order("created_at", { ascending: false }),
  ]);
  return { rooms: rooms.data || [], reports: reports.data || [], profiles: profiles.data || [] };
}

/* ───────────── Atmospheric Twilight Hero Banner ───────────── */
export function portalHeroHtml(username) {
  const { time, date } = formatClockNow();
  return `
    <section class="sky-hero">
      <div class="sky-bokeh" aria-hidden="true">
        <span style="left:6%;top:18%;width:5px;height:5px"></span>
        <span style="left:14%;top:68%;width:7px;height:7px"></span>
        <span style="left:24%;top:26%;width:4px;height:4px"></span>
        <span style="left:35%;top:78%;width:6px;height:6px"></span>
        <span style="left:48%;top:15%;width:5px;height:5px"></span>
        <span style="left:59%;top:82%;width:6px;height:6px"></span>
        <span style="left:71%;top:20%;width:7px;height:7px"></span>
        <span style="left:83%;top:74%;width:5px;height:5px"></span>
        <span style="left:92%;top:28%;width:6px;height:6px"></span>
      </div>
      <svg class="sky-waves" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0,70 C280,120 520,20 840,75 C1020,105 1120,85 1200,65 L1200,120 L0,120 Z" fill="rgba(255,255,255,0.07)"/>
        <path d="M0,92 C320,40 660,125 1200,72 L1200,120 L0,120 Z" fill="rgba(255,255,255,0.09)"/>
      </svg>

      <div class="sky-left">
        <h1 class="sky-greeting">
          <span class="greet-light" id="heroGreet">${esc(timeGreeting())}</span>
          <strong>${esc(username)}.</strong>
          <span class="greet-heart" aria-hidden="true">❤️</span>
        </h1>
        <div class="sky-clock-row">
          <span class="sky-time" id="heroTime">${esc(time)}</span>
          <span class="sky-date-pill" id="heroDate">${esc(date)}</span>
        </div>
        <div class="sky-chips" id="heroChips">
          <span class="chip-lime">🎉 ${esc(t("nothingUrgent"))}</span>
        </div>
      </div>

      <div class="motd-card" id="motdCard">
        <div class="motd-quote">“ <span class="greet-heart">❤️</span> <span id="motdText">${esc(t("quote1"))}</span> ”</div>
        <div class="motd-sub">✦ ${esc(t("msgOfDay"))}</div>
        <div class="motd-dots" id="motdDots">
          <button type="button" class="motd-dot is-active" data-q="0" aria-label="1"></button>
          <button type="button" class="motd-dot" data-q="1" aria-label="2"></button>
          <button type="button" class="motd-dot" data-q="2" aria-label="3"></button>
          <button type="button" class="motd-dot" data-q="3" aria-label="4"></button>
        </div>
      </div>

      <div class="sky-right">
        <div class="weather-card" id="weatherCard">
          <div class="weather-ico">☁️</div>
          <div class="weather-info">
            <div class="weather-temp" id="wTemp">31°C</div>
            <div class="weather-city">${esc(t("cloudy"))} · ${esc(t("city_phnom_penh"))}</div>
            <div class="weather-sub" id="wSub">H 32° · L 24° · Humidity 57%</div>
          </div>
        </div>
        <button type="button" class="bell-btn" id="heroBell" title="${esc(t("reports"))}">
          <span class="bell-emoji">🔔</span>
          <span class="bell-badge" id="heroBellBadge" style="display:none">0</span>
        </button>
      </div>
    </section>`;
}

export function bindPortalHero(onBellClick) {
  const quotes = ["quote1", "quote2", "quote3", "quote4"];
  let qIdx = 0;
  const textEl = document.getElementById("motdText");
  const dotsWrap = document.getElementById("motdDots");

  const setQuote = (i) => {
    qIdx = i % quotes.length;
    if (textEl) textEl.textContent = t(quotes[qIdx]);
    if (dotsWrap) {
      dotsWrap.querySelectorAll(".motd-dot").forEach((d, idx) => d.classList.toggle("is-active", idx === qIdx));
    }
  };
  if (dotsWrap) {
    dotsWrap.addEventListener("click", (e) => {
      const b = e.target.closest("[data-q]");
      if (b) setQuote(Number(b.dataset.q));
    });
  }
  const qTimer = setInterval(() => {
    if (!document.body.contains(textEl)) return clearInterval(qTimer);
    setQuote((qIdx + 1) % quotes.length);
  }, 6000);

  const cTimer = setInterval(() => {
    const tEl = document.getElementById("heroTime");
    const dEl = document.getElementById("heroDate");
    const gEl = document.getElementById("heroGreet");
    if (!tEl) return clearInterval(cTimer);
    const { time, date } = formatClockNow();
    tEl.textContent = time;
    if (dEl) dEl.textContent = date;
    if (gEl) gEl.textContent = timeGreeting();
  }, 20000);

  const bell = document.getElementById("heroBell");
  if (bell && onBellClick) bell.onclick = onBellClick;

  // Silent live weather fetch for Phnom Penh (falls back cleanly if offline)
  fetch("https://api.open-meteo.com/v1/forecast?latitude=11.5564&longitude=104.9282&current=temperature_2m,relative_humidity_2m&daily=temperature_2m_max,temperature_2m_min&timezone=Asia%2FBangkok&forecast_days=1")
    .then((r) => (r.ok ? r.json() : null))
    .then((w) => {
      if (!w?.current) return;
      const wTemp = document.getElementById("wTemp");
      const wSub = document.getElementById("wSub");
      if (wTemp) wTemp.textContent = `${Math.round(w.current.temperature_2m)}°C`;
      if (wSub && w.daily) {
        const hi = Math.round(w.daily.temperature_2m_max?.[0] ?? 32);
        const lo = Math.round(w.daily.temperature_2m_min?.[0] ?? 24);
        const hum = Math.round(w.current.relative_humidity_2m ?? 57);
        wSub.textContent = `H ${hi}° · L ${lo}° · Humidity ${hum}%`;
      }
    })
    .catch(() => {});
}

export function updateHeroStatus({ openReports = 0, secondChipHtml = "" }) {
  const chips = document.getElementById("heroChips");
  if (chips) {
    const first = openReports > 0
      ? `<span class="chip-warn">⚠️ ${openReports} ${esc(t("urgentReports"))}</span>`
      : `<span class="chip-lime">🎉 ${esc(t("nothingUrgent"))}</span>`;
    chips.innerHTML = first + (secondChipHtml ? secondChipHtml : "");
  }
  const badge = document.getElementById("heroBellBadge");
  if (badge) {
    badge.textContent = openReports;
    badge.style.display = openReports > 0 ? "inline-flex" : "none";
  }
}

/* ───────────── Quick Access Squircle App Tiles ───────────── */
export function quickAccessHtml(tiles) {
  return `
    <section class="qa-section">
      <div class="qa-header">
        <h2 class="portal-h2">${esc(t("quickAccess"))}</h2>
      </div>
      <div class="qa-row" id="qaRow">
        ${tiles.map((item) => `
          <button type="button" class="qa-tile ${item.active ? "is-active" : ""}" data-qa="${esc(item.id)}">
            <span class="qa-orb orb-${esc(item.orb)}">${icon(item.icon, 22)}</span>
            <span class="qa-label">${esc(item.label)}</span>
            ${item.badge !== undefined ? `<span class="qa-badge" id="${esc(item.badgeId || "")}">${esc(item.badge)}</span>` : ""}
          </button>`).join("")}
      </div>
    </section>`;
}

/* ───────────── Shortcuts Pill Chips Row ───────────── */
export function shortcutsHtml(shortcuts) {
  return `
    <section class="sc-section">
      <div class="sc-header">
        <strong>${esc(t("myShortcuts"))}</strong>
        <span class="muted">— ${esc(t("shortcutsHint"))}</span>
      </div>
      <div class="sc-grid" id="scGrid">
        ${shortcuts.map((s) => `
          <button type="button" class="sc-chip ${s.dashed ? "sc-dashed" : ""}" data-sc="${esc(s.id)}">
            ${s.dashed ? "" : `<span class="sc-ico sc-${esc(s.color || "teal")}">${icon(s.icon, 13)}</span>`}
            <span class="sc-text">${esc(s.label)}</span>
            ${s.dashed ? "" : `<span class="sc-dot"></span>`}
          </button>`).join("")}
      </div>
    </section>`;
}

/* ───────────── "Your property at a glance" Bento + Ring + Bar Cards ───────────── */
export function glanceHtml(titleKey = "atAGlance") {
  return `
    <section class="glance-section">
      <div class="glance-head">
        <div>
          <h2 class="portal-h2" style="font-size:1.25rem">${esc(t(titleKey))}</h2>
          <div class="glance-sub">
            <span class="glance-status" id="glanceStatus">${esc(t("nothingUrgent"))}</span>
            <span class="muted">· ${esc(t("fromModules"))}</span>
          </div>
        </div>
        <button type="button" class="pill-action" id="toggleGlanceBtn">
          <span id="toggleGlanceText">${esc(t("hide"))}</span>
          ${icon("chevron", 14)}
        </button>
      </div>
      <div id="glanceBody" class="glance-body"></div>
    </section>`;
}

export function bindGlanceToggle() {
  const btn = document.getElementById("toggleGlanceBtn");
  const body = document.getElementById("glanceBody");
  const txt = document.getElementById("toggleGlanceText");
  if (!btn || !body) return;
  btn.onclick = () => {
    const hidden = body.classList.toggle("is-collapsed");
    if (txt) txt.textContent = t(hidden ? "show" : "hide");
    btn.classList.toggle("is-collapsed", hidden);
  };
}

function weekPillsHtml() {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const jsDay = new Date().getDay(); // 0=Sun..6=Sat
  const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
  return `<div class="week-pills">
    ${days.map((d, i) => `<span class="wp ${i === todayIdx ? "is-today" : ""}">${d}</span>`).join("")}
  </div>`;
}

function miniChartBarsHtml(val, maxVal, colorClass) {
  const days = ["M", "T", "W", "T", "F", "S", "S"];
  const jsDay = new Date().getDay();
  const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
  const pct = maxVal > 0 ? Math.max(14, Math.round((val / maxVal) * 100)) : 0;
  return `
    <div class="mini-bars">
      ${days.map((d, i) => `
        <div class="mbar-col ${i === todayIdx ? "is-today" : ""}">
          <div class="mbar-track">
            ${i === todayIdx
              ? `<span class="mbar-num ${colorClass}-txt">${esc(val)}</span><div class="mbar-fill ${colorClass}" style="height:${pct}%"></div>`
              : `<div class="mbar-base"></div>`}
          </div>
          <span class="mbar-day">${d}</span>
        </div>`).join("")}
    </div>`;
}

export function renderGlance({ totalRooms = 0, occupied = 0, vacant = 0, openReports = 0, resolvedReports = 0, totalRevUsd = 0, totalRevKhr = 0 }, onOpenReportsClick = null) {
  const body = document.getElementById("glanceBody");
  const statusEl = document.getElementById("glanceStatus");
  if (!body) return;

  if (statusEl) {
    statusEl.textContent = openReports > 0 ? `${openReports} ${t("urgentReports")}` : t("nothingUrgent");
    statusEl.className = `glance-status ${openReports > 0 ? "is-warn" : "is-ok"}`;
  }

  const pct = totalRooms > 0 ? Math.round((occupied / totalRooms) * 100) : 0;
  const r = 36;
  const circ = 2 * Math.PI * r;
  const dash = Math.max(totalRooms > 0 && occupied > 0 ? 12 : 0, (pct / 100) * circ);

  body.innerHTML = `
    <div class="bento-top">
      <div class="focus-card ${openReports > 0 ? "is-clickable" : ""}" id="focusCardAction">
        <div class="focus-head">
          <span class="focus-title">🎯 ${esc(t("todaysFocus"))}</span>
          <span class="muted">${esc(t(openReports > 0 ? "needsAction" : "allClear"))}</span>
        </div>
        <div class="focus-main">
          <div class="focus-emoji">${openReports > 0 ? "🛠️" : "🎉"}</div>
          <div>
            <strong>${esc(openReports > 0 ? `${openReports} — ${t("focusAlertTitle")}` : t("focusClearTitle"))}</strong>
            <p class="muted">${esc(t(openReports > 0 ? "focusAlertSub" : "focusClearSub"))}</p>
          </div>
        </div>
      </div>

      <div class="streak-card">
        <div class="ring-wrap">
          <svg width="92" height="92" viewBox="0 0 92 92">
            <circle cx="46" cy="46" r="${r}" fill="none" stroke="rgba(255,255,255,0.2)" stroke-width="8"/>
            <circle cx="46" cy="46" r="${r}" fill="none" stroke="#c8f560" stroke-width="8"
              stroke-linecap="round" stroke-dasharray="${dash} ${circ}" transform="rotate(-90 46 46)"/>
          </svg>
          <div class="ring-center">
            <strong>${occupied}</strong>
            <span>${esc(t("occupied"))}</span>
          </div>
        </div>
        <div class="streak-info">
          <div class="streak-title">${esc(t("yourOccupancy"))}</div>
          <div class="streak-sub">🎉 ${esc(t("bestMonth"))}: <strong>${money(totalRevUsd)}</strong></div>
          ${weekPillsHtml()}
          <div class="streak-foot">✨ ${occupied} ${esc(t("occupied"))} · ${vacant} ${esc(t("vacant"))} · ${totalRooms} ${esc(t("rooms"))}</div>
        </div>
      </div>
    </div>

    <div class="mini-charts-grid">
      <div class="mchart-card">
        <div class="mchart-head"><span>${esc(t("occupied"))}</span><span class="muted">${esc(t("thisMonth"))}</span></div>
        <div class="mchart-kpi">
          <strong>${occupied}</strong>
          <span class="delta-ok">▲ ${pct}%</span>
          <span class="muted">/ ${totalRooms} ${esc(t("rooms"))}</span>
        </div>
        ${miniChartBarsHtml(occupied, Math.max(totalRooms, 1), "bar-purple")}
      </div>

      <div class="mchart-card">
        <div class="mchart-head"><span>${esc(t("resolvedReports"))}</span><span class="muted">${esc(t("thisMonth"))}</span></div>
        <div class="mchart-kpi">
          <strong>${resolvedReports}</strong>
          <span class="${openReports > 0 ? "delta-warn" : "delta-ok"}">${openReports} ${esc(t("open"))}</span>
        </div>
        ${miniChartBarsHtml(resolvedReports, Math.max(resolvedReports + openReports, 1), "bar-teal")}
      </div>

      <div class="mchart-card">
        <div class="mchart-head"><span>${esc(t("monthlyCollection"))}</span><span class="muted">${esc(t("thisMonth"))}</span></div>
        <div class="mchart-kpi">
          <strong>${money(totalRevUsd)}</strong>
          <span class="muted">≈ ${riel(totalRevKhr)}</span>
        </div>
        ${miniChartBarsHtml(occupied > 0 ? Math.round(totalRevUsd) : 0, Math.max(Math.round(totalRevUsd), 1), "bar-blue")}
      </div>
    </div>`;

  if (openReports > 0 && onOpenReportsClick) {
    const fc = document.getElementById("focusCardAction");
    if (fc) fc.onclick = onOpenReportsClick;
  }
}

/* ───────────── QR Lightbox Modal ───────────── */
export function openQrModal(src, title = "") {
  if (!src) return;
  let modal = document.getElementById("qrLightbox");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "qrLightbox";
    modal.className = "qr-modal";
    modal.addEventListener("click", (e) => {
      if (e.target === modal || e.target.closest("[data-close-qr]")) modal.classList.remove("is-open");
    });
    document.body.appendChild(modal);
  }
  modal.innerHTML = `
    <div class="qr-modal-card">
      <div class="qr-modal-head">
        <strong>${esc(title || t("scanToPay"))}</strong>
        <button class="pill-action" type="button" data-close-qr>${esc(t("close"))}</button>
      </div>
      <img src="${esc(src)}" alt="QR Code" class="qr-modal-img">
      <div class="actions" style="justify-content:center">
        <a class="btn sm" href="${esc(src)}" download="payment-qr.png">${icon("download", 15)}<span>${esc(t("downloadQr"))}</span></a>
      </div>
    </div>`;
  requestAnimationFrame(() => modal.classList.add("is-open"));
}

/* ───────────── Renter Monthly Invoice Block ───────────── */
export function utilityBlock(r) {
  const rent = Number(r.price_usd) || 0;
  const elecKhr = Number(r.electricity_khr) || 0;
  const waterKhr = Number(r.water_khr) || 0;
  const other = Number(r.other_fee_usd) || 0;
  const rate = getKhrRate(r);
  const totalUsd = calcTotalPayment(r);
  const totalKhr = calcTotalKhr(r);

  return `
    <div class="invoice-card">
      <div class="invoice-head">
        <span class="invoice-title">${icon("receipt", 17)}<span>${esc(t("billSummary"))}</span></span>
        <span class="tag">${esc(riel(rate))} / $1</span>
      </div>
      <div class="invoice-rows">
        <div class="invoice-row">
          <div class="invoice-item">
            <span class="item-ico ico-blue">${icon("cash", 15)}</span>
            <div>
              <strong>${esc(t("price"))}</strong>
              <div class="muted">${esc(t("perMonth"))}</div>
            </div>
          </div>
          <div class="invoice-amt"><strong>${money(rent)}</strong></div>
        </div>
        <div class="invoice-row">
          <div class="invoice-item">
            <span class="item-ico ico-amber">${icon("bolt", 15)}</span>
            <div>
              <strong>${esc(t("electricityBill"))}</strong>
              ${r.electricity_rate ? `<div class="muted">${esc(r.electricity_rate)}</div>` : ""}
            </div>
          </div>
          <div class="invoice-amt">
            <strong>${riel(elecKhr)}</strong>
            <div class="muted">≈ ${money(elecKhr / rate)}</div>
          </div>
        </div>
        <div class="invoice-row">
          <div class="invoice-item">
            <span class="item-ico ico-cyan">${icon("drop", 15)}</span>
            <div>
              <strong>${esc(t("waterBill"))}</strong>
              ${r.water_rate ? `<div class="muted">${esc(r.water_rate)}</div>` : ""}
            </div>
          </div>
          <div class="invoice-amt">
            <strong>${riel(waterKhr)}</strong>
            <div class="muted">≈ ${money(waterKhr / rate)}</div>
          </div>
        </div>
        <div class="invoice-row">
          <div class="invoice-item">
            <span class="item-ico ico-purple">${icon("receipt", 15)}</span>
            <div><strong>${esc(t("otherFee"))}</strong></div>
          </div>
          <div class="invoice-amt"><strong>${money(other)}</strong></div>
        </div>
      </div>

      <div class="invoice-meta-grid">
        <div class="meta-pill">
          ${icon("shield", 14)}
          <span class="muted">${esc(t("deposit"))}:</span>
          <strong>${money(r.deposit_usd)}</strong>
        </div>
        <div class="meta-pill">
          ${icon("calendar", 14)}
          <span class="muted">${esc(t("moveInDate"))}:</span>
          <strong>${esc(r.move_in_date ? fmtShortDate(r.move_in_date) : t("notSet"))}</strong>
        </div>
      </div>

      <div class="total-banner">
        <div>
          <div class="total-label">${esc(t("totalPayment"))}</div>
          <div class="total-breakdown">
            ${money(rent)} + ${riel(elecKhr)} + ${riel(waterKhr)}${other > 0 ? ` + ${money(other)}` : ""}
          </div>
        </div>
        <div class="total-right">
          <div class="total-value">${money(totalUsd)}</div>
          <div class="total-khr">≈ ${riel(totalKhr)}</div>
        </div>
      </div>
    </div>`;
}

/* ───────────── Reports List ───────────── */
export function reportList(reports, roomMap, profMap, canManage) {
  if (!reports.length) return `<div class="empty-state">${icon("check", 22)}<p>${esc(t("noReports"))}</p></div>`;
  return reports.map((p) => `
    <div class="report ${p.status}" data-id="${esc(p.id)}">
      <div class="report-head">
        <div class="room-title-wrap">
          <span class="status-dot ${p.status === "open" ? "dot-warn" : "dot-ok"}"></span>
          <strong>${esc(roomMap[p.room_id]?.title || "?")}</strong>
        </div>
        <span class="tag ${p.status === "open" ? "tag-warn" : "tag-ok"}">${esc(t(p.status === "open" ? "open" : "resolved"))}</span>
      </div>
      <p class="report-body">${esc(p.message)}</p>
      <div class="report-foot">
        <span class="muted report-meta">${icon("user", 13)} ${esc(toUsername(profMap[p.reporter_id]?.email || ""))} · ${esc(fmtDate(p.created_at))}</span>
        ${canManage ? `<div class="actions">
          <button class="btn ghost sm" data-act="${p.status === "open" ? "resolve" : "reopen"}">${icon("check", 14)}<span>${esc(t(p.status === "open" ? "resolve" : "reopen"))}</span></button>
          <button class="btn danger sm" data-act="delreport">${icon("trash", 14)}<span>${esc(t("del"))}</span></button>
        </div>` : ""}
      </div>
    </div>`).join("");
}

export async function onReportAction(e, reload) {
  const btn = e.target.closest("button[data-act]");
  const row = e.target.closest(".report");
  if (!btn || !row) return;
  const id = row.dataset.id;
  btn.disabled = true;
  if (btn.dataset.act === "delreport") {
    if (!confirm(t("confirmDeleteReport"))) { btn.disabled = false; return; }
    await sb.from("reports").delete().eq("id", id);
  } else {
    await sb.from("reports").update({ status: btn.dataset.act === "resolve" ? "resolved" : "open" }).eq("id", id);
  }
  reload();
}

/* ───────────── Room Cards (Owner & Admin) ───────────── */
export function roomItems(rooms, profMap, withOwner, openIds = new Set()) {
  if (!rooms.length) return `<div class="empty-state">${icon("door", 22)}<p>${esc(t("noMyRooms"))}</p></div>`;
  const today = todayIso();
  return rooms.map((r) => {
    const isOpen = openIds.has(r.id);
    const totalUsd = calcTotalPayment(r);
    const totalKhr = calcTotalKhr(r);
    const renterName = r.renter_id ? toUsername(profMap[r.renter_id]?.email || "?") : "";
    const loc = [r.address, t("city_" + r.city)].filter(Boolean).join(", ");

    return `
    <div class="room-item ${r.renter_id ? "is-occupied" : "is-vacant"} ${isOpen ? "is-open" : ""}" data-id="${esc(r.id)}">
      <div class="room-head">
        <div>
          <div class="room-title-wrap">
            <strong class="room-title">${esc(r.title)}</strong>
            <span class="tag ${r.renter_id ? "tag-ok" : "tag-warn"}">
              <span class="status-dot ${r.renter_id ? "dot-ok" : "dot-warn"}"></span>
              ${esc(t(r.renter_id ? "occupied" : "vacant"))}
            </span>
            ${r.room_type ? `<span class="tag">${esc(t("type_" + r.room_type))}</span>` : ""}
            ${withOwner ? `<span class="tag tag-info">${icon("user", 12)} ${esc(toUsername(profMap[r.owner_id]?.email || "?"))}</span>` : ""}
          </div>
          <div class="muted room-loc">${icon("pin", 13)} <span>${esc(loc)}</span></div>
        </div>
        <button class="pill-action toggle-edit-btn" type="button" data-act="toggle-edit">
          ${icon("edit", 13)}
          <span data-edit-label>${esc(t(isOpen ? "hideBilling" : "editBilling"))}</span>
        </button>
      </div>

      <div class="room-kpi-strip">
        <div class="kpi-cell">
          <span class="muted">${esc(t("price"))}</span>
          <strong>${money(r.price_usd)}<span class="fact-unit">${esc(t("perMonth"))}</span></strong>
        </div>
        <div class="kpi-cell">
          <span class="muted">${esc(t("utilities"))}</span>
          <strong>⚡ ${riel(r.electricity_khr || 0)} · 💧 ${riel(r.water_khr || 0)}</strong>
        </div>
        <div class="kpi-cell">
          <span class="muted">${esc(t("renter"))}</span>
          <strong>${esc(renterName || t("noRenter"))}</strong>
          ${r.renter_id && r.move_in_date ? `<span class="kpi-sub">${esc(t("livingSince"))}: ${esc(fmtShortDate(r.move_in_date))}</span>` : ""}
        </div>
        <div class="kpi-cell kpi-total">
          <span class="muted">${esc(t("totalPayment"))}</span>
          <strong data-card-total>${money(totalUsd)}</strong>
          <span class="kpi-sub" data-card-total-khr>≈ ${riel(totalKhr)}</span>
        </div>
      </div>

      <div class="room-editor">
        <div class="editor-group">
          <div class="editor-group-title">${icon("receipt", 14)} <span>${esc(t("monthlyBilling"))}</span></div>
          <div class="form-grid edit-grid">
            <label class="field"><span>${esc(t("price"))}</span>
              <input name="price_usd" type="number" min="0" step="any" value="${esc(r.price_usd)}"></label>
            <label class="field"><span>${esc(t("electricityBill"))}</span>
              <input name="electricity_khr" type="number" min="0" step="100" value="${esc(r.electricity_khr || 0)}"></label>
            <label class="field"><span>${esc(t("waterBill"))}</span>
              <input name="water_khr" type="number" min="0" step="100" value="${esc(r.water_khr || 0)}"></label>
            <label class="field"><span>${esc(t("otherFee"))}</span>
              <input name="other_fee_usd" type="number" min="0" step="any" value="${esc(r.other_fee_usd || 0)}"></label>
            <label class="field"><span>${esc(t("exchangeRate"))}</span>
              <input name="khr_rate" type="number" min="1" step="any" value="${esc(getKhrRate(r))}"></label>
          </div>
        </div>

        <div class="editor-group">
          <div class="editor-group-title">${icon("shield", 14)} <span>${esc(t("ratesAndDetails"))}</span></div>
          <div class="form-grid edit-grid">
            <label class="field"><span>${esc(t("depositUsd"))}</span>
              <input name="deposit_usd" type="number" min="0" step="any" value="${esc(r.deposit_usd)}"></label>
            <label class="field"><span>${esc(t("electricity"))}</span>
              <input name="electricity_rate" maxlength="80" placeholder="${esc(t("electricityPh"))}" value="${esc(r.electricity_rate || "")}"></label>
            <label class="field"><span>${esc(t("water"))}</span>
              <input name="water_rate" maxlength="80" placeholder="${esc(t("waterPh"))}" value="${esc(r.water_rate || "")}"></label>
            <label class="field"><span>${esc(t("moveInDate"))}</span>
              <input name="move_in_date" type="date" value="${esc(r.move_in_date || "")}"></label>
          </div>
        </div>

        <div class="total-bar">
          <span>${esc(t("totalPayment"))}</span>
          <strong data-total-amount>${money(totalUsd)} <span class="muted">(${riel(totalKhr)})</span></strong>
        </div>
        <div class="actions" style="justify-content:space-between">
          <button class="btn sm" data-act="save">${icon("check", 14)}<span>${esc(t("save"))}</span></button>
          <button class="btn danger sm" data-act="delete">${icon("trash", 14)}<span>${esc(t("del"))}</span></button>
        </div>
      </div>

      <div class="renter-box">
        <div class="renter-summary">
          <span class="renter-badge">
            ${icon("user", 14)}
            <span class="muted">${esc(t("renter"))}:</span>
            <strong>${esc(renterName || t("noRenter"))}</strong>
          </span>
          ${r.renter_id && r.move_in_date ? `<span class="tag tag-info">${icon("calendar", 12)} ${esc(t("livingSince"))}: ${esc(fmtShortDate(r.move_in_date))}</span>` : ""}
        </div>
        <div class="renter-controls">
          <input name="renter_email" type="text" autocapitalize="none" placeholder="${esc(t("renterEmail"))}" value="">
          <input name="assign_move_in_date" type="date" title="${esc(t("moveInDate"))}" value="${esc(r.move_in_date || today)}">
          <button class="btn sm" data-act="assign">${esc(t("assign"))}</button>
          ${r.renter_id ? `<button class="btn ghost sm" data-act="unassign">${esc(t("removeRenter"))}</button>` : ""}
        </div>
      </div>
      <div class="row-msg"></div>
    </div>`;
  }).join("");
}

export function onRoomInput(e) {
  const item = e.target.closest(".room-item");
  if (!item) return;
  const n = (name) => Number(item.querySelector(`[name=${name}]`)?.value) || 0;
  const rate = n("khr_rate") > 0 ? n("khr_rate") : DEFAULT_KHR_RATE;
  const totalUsd = n("price_usd") + (n("electricity_khr") + n("water_khr")) / rate + n("other_fee_usd");
  const totalKhr = Math.round(totalUsd * rate);
  const out = item.querySelector("[data-total-amount]");
  if (out) out.innerHTML = `${money(totalUsd)} <span class="muted">(${riel(totalKhr)})</span>`;
  const cardUsd = item.querySelector("[data-card-total]");
  const cardKhr = item.querySelector("[data-card-total-khr]");
  if (cardUsd) cardUsd.textContent = money(totalUsd);
  if (cardKhr) cardKhr.textContent = `≈ ${riel(totalKhr)}`;
}

export async function onRoomAction(e, reload, openIds = null) {
  const btn = e.target.closest("button[data-act]");
  const item = e.target.closest(".room-item");
  if (!btn || !item) return;
  const id = item.dataset.id;
  const act = btn.dataset.act;

  if (act === "toggle-edit") {
    const nowOpen = item.classList.toggle("is-open");
    if (openIds) {
      if (nowOpen) openIds.add(id);
      else openIds.delete(id);
    }
    const lbl = btn.querySelector("[data-edit-label]");
    if (lbl) lbl.textContent = t(nowOpen ? "hideBilling" : "editBilling");
    return;
  }

  const msg = item.querySelector(".row-msg");
  const val = (n) => item.querySelector(`[name=${n}]`)?.value.trim() || "";
  msg.innerHTML = "";
  btn.disabled = true;

  let error = null;
  if (act === "save") {
    ({ error } = await sb.from("rooms").update({
      price_usd: Number(val("price_usd")) || 0,
      electricity_khr: Math.round(Number(val("electricity_khr")) || 0),
      water_khr: Math.round(Number(val("water_khr")) || 0),
      other_fee_usd: Number(val("other_fee_usd")) || 0,
      khr_rate: Number(val("khr_rate")) > 0 ? Number(val("khr_rate")) : DEFAULT_KHR_RATE,
      deposit_usd: Number(val("deposit_usd")) || 0,
      electricity_rate: val("electricity_rate") || null,
      water_rate: val("water_rate") || null,
      move_in_date: val("move_in_date") || null,
    }).eq("id", id));
    if (!error) {
      showToast(t("saved"));
      btn.disabled = false;
      reload();
      return;
    }
  } else if (act === "delete") {
    if (!confirm(t("confirmDelete"))) { btn.disabled = false; return; }
    ({ error } = await sb.from("rooms").delete().eq("id", id));
  } else if (act === "assign") {
    const email = toEmail(val("renter_email"));
    if (!email) { msgBox(msg, "err", t("renterEmail")); btn.disabled = false; return; }
    ({ error } = await sb.rpc("assign_renter", {
      p_room: id,
      p_email: email,
      p_move_in_date: val("assign_move_in_date") || todayIso(),
    }));
    if (!error) showToast(t("saved"));
  } else if (act === "unassign") {
    ({ error } = await sb.rpc("assign_renter", { p_room: id, p_email: "", p_move_in_date: null }));
    if (!error) showToast(t("saved"));
  }
  if (error) { msgBox(msg, "err", error.message); btn.disabled = false; return; }
  reload();
}

export function roomFormFields(options, CITIES, TYPES) {
  return `
    <label class="field full"><span data-i18n="roomName"></span>
      <input name="title" required maxlength="120"></label>
    <label class="field"><span data-i18n="city"></span>
      <select name="city" required>${options(CITIES, "city_")}</select></label>
    <label class="field"><span data-i18n="roomType"></span>
      <select name="room_type" required>${options(TYPES, "type_")}</select></label>
    <label class="field full"><span data-i18n="address"></span>
      <input name="address" maxlength="200"></label>
    <label class="field"><span data-i18n="price"></span>
      <input name="price_usd" type="number" min="0" step="any" required inputmode="decimal"></label>
    <label class="field"><span data-i18n="depositUsd"></span>
      <input name="deposit_usd" type="number" min="0" step="any" value="0" inputmode="decimal"></label>
    <label class="field"><span data-i18n="electricity"></span>
      <input name="electricity_rate" maxlength="80" data-i18n-placeholder="electricityPh"></label>
    <label class="field"><span data-i18n="water"></span>
      <input name="water_rate" maxlength="80" data-i18n-placeholder="waterPh"></label>`;
}

export function roomRowFromForm(f) {
  return {
    title: f.title.value.trim(),
    city: f.city.value,
    room_type: f.room_type.value,
    address: f.address.value.trim() || null,
    price_usd: Number(f.price_usd.value),
    deposit_usd: Number(f.deposit_usd.value) || 0,
    electricity_rate: f.electricity_rate.value.trim() || null,
    water_rate: f.water_rate.value.trim() || null,
  };
}

/* ───────────── Payment method & QR code ───────────── */
export function makeQrDataUrl(text, size = 260) {
  if (!text || typeof window.qrcode !== "function") return "";
  try {
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    const count = qr.getModuleCount();
    const margin = 4;
    const cells = count + margin * 2;
    const scale = Math.max(2, Math.floor(size / cells));
    const dim = cells * scale;
    const canvas = document.createElement("canvas");
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = "#0f172a";
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.isDark(r, c)) ctx.fillRect((c + margin) * scale, (r + margin) * scale, scale, scale);
      }
    }
    return canvas.toDataURL("image/png");
  } catch (err) {
    console.error("QR generation failed:", err);
    return "";
  }
}

export function buildPaymentPayload(info, room = null) {
  if (!info) return "";
  if (info.payment_qr_text && info.payment_qr_text.trim()) return info.payment_qr_text.trim();
  const lines = [];
  if (info.payment_bank) lines.push(`${t("paymentBank")}: ${info.payment_bank}`);
  if (info.payment_account_name) lines.push(`${t("accountName")}: ${info.payment_account_name}`);
  if (info.payment_account_number) lines.push(`${t("accountNumber")}: ${info.payment_account_number}`);
  if (room) {
    lines.push(`${t("roomName")}: ${room.title}`);
    lines.push(`${t("totalPayment")}: ${money(calcTotalPayment(room))} (${riel(calcTotalKhr(room))})`);
  }
  return lines.join("\n");
}

function compressQrImage(file, maxDim = 520) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const ratio = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * ratio));
        const h = Math.max(1, Math.round(img.height * ratio));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function paymentEditorHtml(withOwnerSelect = false) {
  return `
    <section class="panel" id="paymentPanel">
      <div class="section-head">
        <div>
          <h2 data-i18n="paymentMethod"></h2>
          <p class="muted" style="margin:4px 0 0" data-i18n="qrImageHint"></p>
        </div>
      </div>
      <div class="payment-layout">
        <form id="paymentForm" class="payment-form">
          <div class="form-grid">
            ${withOwnerSelect ? `<label class="field full"><span data-i18n="owner"></span>
              <select name="owner_id" id="paymentOwnerSelect"></select></label>` : ""}
            <label class="field"><span data-i18n="paymentBank"></span>
              <input name="payment_bank" list="bankPresets" maxlength="80" data-i18n-placeholder="paymentBankPh">
              <datalist id="bankPresets">
                <option value="ABA Bank"></option>
                <option value="ACLEDA Bank"></option>
                <option value="Wing"></option>
                <option value="KHQR"></option>
                <option value="Canadia Bank"></option>
                <option value="Cash"></option>
              </datalist></label>
            <label class="field"><span data-i18n="accountName"></span>
              <input name="payment_account_name" maxlength="100" data-i18n-placeholder="accountNamePh"></label>
            <label class="field"><span data-i18n="accountNumber"></span>
              <input name="payment_account_number" maxlength="80" data-i18n-placeholder="accountNumberPh"></label>
            <label class="field full"><span data-i18n="qrText"></span>
              <input name="payment_qr_text" maxlength="500" data-i18n-placeholder="qrTextPh"></label>
            <label class="field full"><span data-i18n="uploadQr"></span>
              <input name="qr_file" type="file" accept="image/*" class="file-input"></label>
          </div>
          <div id="paymentMsg"></div>
          <div class="actions">
            <button class="btn" type="submit">${icon("check", 15)}<span data-i18n="savePayment"></span></button>
            <button class="btn ghost" type="button" id="genQrBtn">${icon("qr", 15)}<span data-i18n="generateQr"></span></button>
            <button class="btn danger sm" type="button" id="removeQrBtn" data-i18n="removeQr" style="display:none"></button>
          </div>
        </form>
        <div class="khqr-card" id="qrPreviewBox"></div>
      </div>
    </section>`;
}

export function bindPaymentEditor(getProfileById, onSaved) {
  const form = document.getElementById("paymentForm");
  const msg = document.getElementById("paymentMsg");
  const preview = document.getElementById("qrPreviewBox");
  const removeBtn = document.getElementById("removeQrBtn");
  const genBtn = document.getElementById("genQrBtn");
  const ownerSel = document.getElementById("paymentOwnerSelect");
  if (!form) return { fill: () => {} };

  let currentQrImage = "";

  const renderPreview = (overrideUrl = "", labelKey = "ownerQr") => {
    const imgUrl = overrideUrl || currentQrImage;
    const bankTitle = form.payment_bank.value.trim() || "KHQR";
    const accName = form.payment_account_name.value.trim();
    removeBtn.style.display = currentQrImage ? "" : "none";

    if (!imgUrl) {
      const payload = buildPaymentPayload({
        payment_bank: form.payment_bank.value.trim(),
        payment_account_name: accName,
        payment_account_number: form.payment_account_number.value.trim(),
        payment_qr_text: form.payment_qr_text.value.trim(),
      });
      const autoQr = payload ? makeQrDataUrl(payload) : "";
      if (!autoQr) {
        preview.innerHTML = `
          <div class="khqr-head"><span>KHQR</span><span class="khqr-sub">${esc(t("scanToPay"))}</span></div>
          <div class="khqr-body"><div class="qr-empty muted">${icon("qr", 28)}<div>${esc(t("scanToPay"))}</div></div></div>`;
        return;
      }
      preview.innerHTML = `
        <div class="khqr-head"><span>${esc(bankTitle)}</span><span class="tag tag-info">${esc(t("generatedQr"))}</span></div>
        <div class="khqr-body">
          ${accName ? `<div class="khqr-acc">${esc(accName)}</div>` : ""}
          <img class="qr-img qr-zoomable" data-zoom-qr="${autoQr}" src="${autoQr}" alt="QR Code" title="${esc(t("enlargeQr"))}">
          <a class="btn ghost sm" href="${autoQr}" download="payment-qr.png">${icon("download", 14)}<span>${esc(t("downloadQr"))}</span></a>
        </div>`;
      return;
    }
    preview.innerHTML = `
      <div class="khqr-head"><span>${esc(bankTitle)}</span><span class="tag tag-ok">${esc(t(labelKey))}</span></div>
      <div class="khqr-body">
        ${accName ? `<div class="khqr-acc">${esc(accName)}</div>` : ""}
        <img class="qr-img qr-zoomable" data-zoom-qr="${imgUrl}" src="${imgUrl}" alt="QR Code" title="${esc(t("enlargeQr"))}">
        <a class="btn ghost sm" href="${imgUrl}" download="payment-qr.png">${icon("download", 14)}<span>${esc(t("downloadQr"))}</span></a>
      </div>`;
  };

  preview.addEventListener("click", (e) => {
    const img = e.target.closest("[data-zoom-qr]");
    if (img) openQrModal(img.dataset.zoomQr, form.payment_bank.value.trim() || t("scanToPay"));
  });

  const fill = (profile) => {
    if (!profile) return;
    form.payment_bank.value = profile.payment_bank || "";
    form.payment_account_name.value = profile.payment_account_name || "";
    form.payment_account_number.value = profile.payment_account_number || "";
    form.payment_qr_text.value = profile.payment_qr_text || "";
    form.qr_file.value = "";
    currentQrImage = profile.payment_qr_image || "";
    renderPreview();
  };

  if (ownerSel) {
    ownerSel.addEventListener("change", () => {
      msg.innerHTML = "";
      fill(getProfileById(ownerSel.value));
    });
  }

  form.qr_file.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    msg.innerHTML = "";
    try {
      currentQrImage = await compressQrImage(file);
      renderPreview(currentQrImage, "ownerQr");
    } catch (err) {
      msgBox(msg, "err", err.message);
    }
  });

  genBtn.addEventListener("click", () => {
    msg.innerHTML = "";
    const payload = buildPaymentPayload({
      payment_bank: form.payment_bank.value.trim(),
      payment_account_name: form.payment_account_name.value.trim(),
      payment_account_number: form.payment_account_number.value.trim(),
      payment_qr_text: form.payment_qr_text.value.trim(),
    });
    if (!payload) return msgBox(msg, "err", t("qrEmpty"));
    const dataUrl = makeQrDataUrl(payload);
    if (!dataUrl) return msgBox(msg, "err", t("error"));
    currentQrImage = dataUrl;
    form.qr_file.value = "";
    renderPreview(currentQrImage, "generatedQr");
  });

  removeBtn.addEventListener("click", () => {
    currentQrImage = "";
    form.qr_file.value = "";
    renderPreview();
  });

  form.onsubmit = async (e) => {
    e.preventDefault();
    msg.innerHTML = "";
    const btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    const { error } = await sb.rpc("save_payment_method", {
      p_bank: form.payment_bank.value.trim(),
      p_account_name: form.payment_account_name.value.trim(),
      p_account_number: form.payment_account_number.value.trim(),
      p_qr_text: form.payment_qr_text.value.trim(),
      p_qr_image: currentQrImage || null,
      p_owner_id: ownerSel ? ownerSel.value : null,
    });
    btn.disabled = false;
    if (error) return msgBox(msg, "err", error.message);
    showToast(t("paymentSaved"));
    msgBox(msg, "okk", t("paymentSaved"));
    if (onSaved) onSaved();
  };

  return { fill };
}

export function paymentViewHtml(owner, room) {
  const hasAny = owner && (owner.payment_bank || owner.payment_account_name || owner.payment_account_number || owner.payment_qr_text || owner.payment_qr_image);
  if (!hasAny) {
    return `
      <div class="pay-card">
        <div class="invoice-head"><span class="invoice-title">${icon("qr", 17)}<span>${esc(t("paymentMethod"))}</span></span></div>
        <div class="empty-state">${icon("qr", 22)}<p>${esc(t("noPaymentMethod"))}</p></div>
      </div>`;
  }
  const payload = buildPaymentPayload(owner, room);
  const generatedUrl = payload ? makeQrDataUrl(payload) : "";
  const primaryQr = owner.payment_qr_image || generatedUrl;
  const isUploaded = Boolean(owner.payment_qr_image);
  const bankLabel = owner.payment_bank || "KHQR";

  return `
    <div class="pay-card payment-view" data-gen-qr="${esc(generatedUrl)}" data-owner-qr="${esc(owner.payment_qr_image || "")}">
      <div class="khqr-card">
        <div class="khqr-head">
          <span>${esc(bankLabel)}</span>
          <span class="tag ${isUploaded ? "tag-ok" : "tag-info"}" data-qr-badge>${esc(t(isUploaded ? "ownerQr" : "generatedQr"))}</span>
        </div>
        <div class="khqr-body">
          ${owner.payment_account_name ? `<div class="khqr-acc">${esc(owner.payment_account_name)}</div>` : ""}
          <div class="khqr-amount">${money(calcTotalPayment(room))} <span>≈ ${riel(calcTotalKhr(room))}</span></div>
          ${primaryQr ? `
            <img class="qr-img qr-zoomable" data-qr-img data-zoom-qr="${esc(primaryQr)}" src="${primaryQr}" alt="Payment QR Code" title="${esc(t("enlargeQr"))}">
            <div class="muted" style="font-size:.76rem">${esc(t("enlargeQr"))}</div>
            <div class="actions" style="justify-content:center">
              <a class="btn ghost sm" data-qr-dl href="${primaryQr}" download="payment-qr.png">${icon("download", 14)}<span>${esc(t("downloadQr"))}</span></a>
              ${isUploaded && generatedUrl ? `<button class="btn ghost sm" type="button" data-toggle-qr="gen">${icon("qr", 14)}<span>${esc(t("generateQr"))}</span></button>` : ""}
            </div>` : ""}
        </div>
      </div>
      ${owner.payment_account_number ? `
        <div class="acc-copy-bar">
          <div>
            <span class="muted">${esc(t("accountNumber"))}</span>
            <strong>${esc(owner.payment_account_number)}</strong>
          </div>
          <button class="pill-action" type="button" data-copy-acc="${esc(owner.payment_account_number)}">${icon("copy", 13)}<span>${esc(t("copyAccount"))}</span></button>
        </div>` : ""}
    </div>`;
}

export async function onPaymentViewClick(e) {
  const zoomImg = e.target.closest("[data-zoom-qr]");
  if (zoomImg) {
    openQrModal(zoomImg.src || zoomImg.dataset.zoomQr, t("scanToPay"));
    return;
  }
  const copyBtn = e.target.closest("button[data-copy-acc]");
  if (copyBtn) {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copyAcc);
      showToast(t("copied"));
    } catch { /* ignore */ }
    return;
  }
  const toggleBtn = e.target.closest("button[data-toggle-qr]");
  if (toggleBtn) {
    const box = toggleBtn.closest(".payment-view");
    const img = box.querySelector("[data-qr-img]");
    const dl = box.querySelector("[data-qr-dl]");
    const badge = box.querySelector("[data-qr-badge]");
    const showGen = toggleBtn.dataset.toggleQr === "gen";
    const url = showGen ? box.dataset.genQr : box.dataset.ownerQr;
    if (!url) return;
    img.src = url;
    img.dataset.zoomQr = url;
    dl.href = url;
    badge.textContent = t(showGen ? "generatedQr" : "ownerQr");
    badge.className = `tag ${showGen ? "tag-info" : "tag-ok"}`;
    toggleBtn.dataset.toggleQr = showGen ? "owner" : "gen";
    toggleBtn.innerHTML = `${icon("qr", 14)}<span>${esc(t(showGen ? "ownerQr" : "generateQr"))}</span>`;
  }
}
