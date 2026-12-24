import { sb, t, applyI18n, renderNav, setNavUser, esc, icon, showToast, toUsername, fmtShortDate, options, CITIES, TYPES, getProfile } from "./common.js";
import {
  msgBox, loadData, portalHeroHtml, bindPortalHero, updateHeroStatus,
  quickAccessHtml, shortcutsHtml, glanceHtml, bindGlanceToggle, renderGlance,
  utilityBlock, reportList, onReportAction, roomItems, onRoomAction, onRoomInput,
  calcTotalPayment, calcTotalKhr, roomFormFields, roomRowFromForm,
  paymentEditorHtml, bindPaymentEditor, paymentViewHtml, onPaymentViewClick
} from "./ui.js";

const app = document.getElementById("app");

/* ───────────── Owner ───────────── */
function showOwner(me) {
  const uname = toUsername(me.email);
  let activeTab = "rooms";
  let roomFilter = "all";
  let roomQuery = "";
  const openRoomIds = new Set();

  const qaTiles = [
    { id: "rooms", orb: "purple", icon: "door", label: t("myRooms"), active: true, badge: 0, badgeId: "roomsCount" },
    { id: "payment", orb: "orange", icon: "qr", label: t("tabPayment") },
    { id: "reports", orb: "teal", icon: "alert", label: t("tabReports"), badge: 0, badgeId: "reportsCount" },
    { id: "new-room", orb: "blue", icon: "plus", label: t("addRoom") },
  ];

  const shortcuts = [
    { id: "all-rooms", color: "teal", icon: "door", label: t("myRooms") },
    { id: "occ-rooms", color: "green", icon: "check", label: t("occupied") },
    { id: "vac-rooms", color: "amber", icon: "home", label: t("vacant") },
    { id: "go-pay", color: "purple", icon: "qr", label: t("tabPayment") },
    { id: "go-rep", color: "rose", icon: "alert", label: t("openReports") },
    { id: "add-room", dashed: true, label: "+ " + t("addRoom") },
  ];

  app.innerHTML = `
  <div class="portal-stack">
    ${portalHeroHtml(uname)}
    ${quickAccessHtml(qaTiles)}
    ${shortcutsHtml(shortcuts)}
    ${glanceHtml("atAGlance")}

    <div id="workspaceAnchor"></div>

    <div class="tab-pane is-active" data-pane="rooms">
      <div class="stack">
        <details class="panel drawer-panel" id="addRoomDrawer">
          <summary class="drawer-summary">
            <span class="drawer-title">${icon("plus", 16)}<span data-i18n="newRoom"></span></span>
            <span class="drawer-chevron">${icon("chevron", 16)}</span>
          </summary>
          <form id="roomForm" class="drawer-body">
            <div class="form-grid">${roomFormFields(options, CITIES, TYPES)}</div>
            <div id="formMsg"></div>
            <button class="btn" type="submit">${icon("plus", 15)}<span data-i18n="addRoom"></span></button>
          </form>
        </details>

        <section class="panel">
          <div class="section-head">
            <h2 class="portal-h2" data-i18n="myRooms"></h2>
          </div>
          <div class="toolbar">
            <div class="search-box">
              ${icon("search", 15)}
              <input type="search" id="roomSearch" data-i18n-placeholder="searchRoomsPh">
            </div>
            <div class="filter-pills" id="roomFilters">
              <button type="button" class="pill is-active" data-filter="all">${esc(t("filterAll"))}</button>
              <button type="button" class="pill" data-filter="occupied">${esc(t("occupied"))}</button>
              <button type="button" class="pill" data-filter="vacant">${esc(t("vacant"))}</button>
            </div>
          </div>
          <div id="rooms"></div>
        </section>
      </div>
    </div>

    <div class="tab-pane" data-pane="payment">
      ${paymentEditorHtml(false)}
    </div>

    <div class="tab-pane" data-pane="reports">
      <section class="panel">
        <div class="section-head"><h2 class="portal-h2" data-i18n="reports"></h2></div>
        <div id="reports"></div>
      </section>
    </div>
  </div>`;
  applyI18n(app);

  const switchTab = (tab, scroll = false) => {
    activeTab = tab;
    document.querySelectorAll("#qaRow .qa-tile").forEach((b) => b.classList.toggle("is-active", b.dataset.qa === tab));
    document.querySelectorAll(".tab-pane").forEach((p) => p.classList.toggle("is-active", p.dataset.pane === tab));
    if (scroll) document.getElementById("workspaceAnchor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const openAddRoom = () => {
    switchTab("rooms");
    const d = document.getElementById("addRoomDrawer");
    d.open = true;
    d.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  bindPortalHero(() => switchTab("reports", true));
  bindGlanceToggle();

  document.getElementById("qaRow").addEventListener("click", (e) => {
    const b = e.target.closest("[data-qa]");
    if (!b) return;
    if (b.dataset.qa === "new-room") openAddRoom();
    else switchTab(b.dataset.qa, true);
  });

  const applyRoomFilter = (f) => {
    roomFilter = f;
    document.querySelectorAll("#roomFilters .pill").forEach((p) => p.classList.toggle("is-active", p.dataset.filter === f));
    renderRooms();
  };

  document.getElementById("scGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sc]");
    if (!b) return;
    const id = b.dataset.sc;
    if (id === "all-rooms") { switchTab("rooms", true); applyRoomFilter("all"); }
    else if (id === "occ-rooms") { switchTab("rooms", true); applyRoomFilter("occupied"); }
    else if (id === "vac-rooms") { switchTab("rooms", true); applyRoomFilter("vacant"); }
    else if (id === "go-pay") switchTab("payment", true);
    else if (id === "go-rep") switchTab("reports", true);
    else if (id === "add-room") openAddRoom();
  });

  let cached = { rooms: [], reports: [], profiles: [] };
  let profMap = {};
  let paymentFilled = false;
  const paymentEditor = bindPaymentEditor(() => me, () => reload());

  const renderRooms = () => {
    const q = roomQuery.toLowerCase();
    const filtered = cached.rooms.filter((r) => {
      if (roomFilter === "occupied" && !r.renter_id) return false;
      if (roomFilter === "vacant" && r.renter_id) return false;
      if (!q) return true;
      const renter = r.renter_id ? toUsername(profMap[r.renter_id]?.email || "") : "";
      const hay = `${r.title} ${r.address || ""} ${t("city_" + r.city)} ${renter}`.toLowerCase();
      return hay.includes(q);
    });
    document.getElementById("rooms").innerHTML =
      cached.rooms.length && !filtered.length
        ? `<div class="empty-state">${icon("search", 20)}<p>${esc(t("noMatch"))}</p></div>`
        : roomItems(filtered, profMap, false, openRoomIds);
  };

  document.getElementById("roomSearch").addEventListener("input", (e) => {
    roomQuery = e.target.value.trim();
    renderRooms();
  });
  document.getElementById("roomFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (b) applyRoomFilter(b.dataset.filter);
  });

  const reload = async () => {
    const d = await loadData();
    cached = d;
    const roomMap = Object.fromEntries(d.rooms.map((r) => [r.id, r]));
    profMap = Object.fromEntries(d.profiles.map((p) => [p.id, p]));
    if (!paymentFilled) {
      paymentEditor.fill(profMap[me.id] || me);
      paymentFilled = true;
    }
    const occupiedRooms = d.rooms.filter((r) => r.renter_id);
    const occupied = occupiedRooms.length;
    const vacant = d.rooms.length - occupied;
    const openReports = d.reports.filter((p) => p.status === "open").length;
    const resolvedReports = d.reports.length - openReports;
    const totalRevUsd = occupiedRooms.reduce((sum, r) => sum + calcTotalPayment(r), 0);
    const totalRevKhr = occupiedRooms.reduce((sum, r) => sum + calcTotalKhr(r), 0);

    updateHeroStatus({
      openReports,
      secondChipHtml: `<span class="chip-glass">✅ ${occupied} ${esc(t("occupied"))}</span>`,
    });

    renderGlance(
      { totalRooms: d.rooms.length, occupied, vacant, openReports, resolvedReports, totalRevUsd, totalRevKhr },
      () => switchTab("reports", true)
    );

    const rc = document.getElementById("roomsCount");
    if (rc) rc.textContent = d.rooms.length;
    const repBadge = document.getElementById("reportsCount");
    if (repBadge) {
      repBadge.textContent = openReports || d.reports.length;
      repBadge.classList.toggle("is-alert", openReports > 0);
    }

    renderRooms();
    document.getElementById("reports").innerHTML = reportList(d.reports, roomMap, profMap, true);
    switchTab(activeTab);
  };

  document.getElementById("roomForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const box = document.getElementById("formMsg");
    const { error } = await sb.from("rooms").insert(roomRowFromForm(f));
    if (error) return msgBox(box, "err", error.message);
    f.reset();
    showToast(t("published"));
    msgBox(box, "okk", t("published"));
    document.getElementById("addRoomDrawer").open = false;
    reload();
  };
  document.getElementById("rooms").addEventListener("click", (e) => onRoomAction(e, reload, openRoomIds));
  document.getElementById("rooms").addEventListener("input", onRoomInput);
  document.getElementById("reports").addEventListener("click", (e) => onReportAction(e, reload));
  reload();
}

/* ───────────── Renter (read-only + report) ───────────── */
function showRenter(me) {
  const uname = toUsername(me.email);
  const qaTiles = [
    { id: "bill", orb: "purple", icon: "receipt", label: t("billSummary"), active: true },
    { id: "pay", orb: "orange", icon: "qr", label: t("scanToPay") },
    { id: "report", orb: "teal", icon: "alert", label: t("reportProblem") },
    { id: "history", orb: "blue", icon: "check", label: t("myReports") },
  ];

  app.innerHTML = `
  <div class="portal-stack">
    ${portalHeroHtml(uname)}
    ${quickAccessHtml(qaTiles)}
    <div id="rooms" class="stack"></div>
    <section class="panel" id="myReportsSection">
      <div class="section-head"><h2 class="portal-h2" data-i18n="myReports"></h2></div>
      <div id="reports"></div>
    </section>
  </div>`;
  applyI18n(app);

  bindPortalHero(() => document.getElementById("myReportsSection")?.scrollIntoView({ behavior: "smooth" }));

  document.getElementById("qaRow").addEventListener("click", (e) => {
    const b = e.target.closest("[data-qa]");
    if (!b) return;
    document.querySelectorAll("#qaRow .qa-tile").forEach((el) => el.classList.toggle("is-active", el === b));
    const q = b.dataset.qa;
    if (q === "bill") document.querySelector(".invoice-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
    else if (q === "pay") document.querySelector(".pay-card")?.scrollIntoView({ behavior: "smooth", block: "center" });
    else if (q === "report") {
      const ta = document.querySelector(".reportForm textarea");
      ta?.scrollIntoView({ behavior: "smooth", block: "center" });
      ta?.focus();
    } else if (q === "history") document.getElementById("myReportsSection")?.scrollIntoView({ behavior: "smooth" });
  });

  const reload = async () => {
    const d = await loadData();
    const roomMap = Object.fromEntries(d.rooms.map((r) => [r.id, r]));
    const profMap = Object.fromEntries(d.profiles.map((p) => [p.id, p]));
    if (!profMap[me.id]) profMap[me.id] = me;
    const box = document.getElementById("rooms");

    const openReports = d.reports.filter((p) => p.status === "open").length;
    const firstRoom = d.rooms[0];
    updateHeroStatus({
      openReports,
      secondChipHtml: firstRoom ? `<span class="chip-glass">🏠 ${esc(firstRoom.title)}</span>` : "",
    });

    box.innerHTML = d.rooms.length
      ? d.rooms.map((r) => `
        <section class="panel renter-room" data-room="${esc(r.id)}">
          <div class="renter-room-head">
            <div>
              <div class="room-title-wrap">
                <h2 class="portal-h2" style="margin:0;font-size:1.3rem">${esc(r.title)}</h2>
                <span class="tag tag-ok"><span class="status-dot dot-ok"></span>${esc(t("occupied"))}</span>
                ${r.room_type ? `<span class="tag">${esc(t("type_" + r.room_type))}</span>` : ""}
              </div>
              <p class="muted room-loc">${icon("pin", 14)} <span>${esc([r.address, t("city_" + r.city)].filter(Boolean).join(", "))}</span></p>
            </div>
            ${r.move_in_date ? `<span class="tag tag-info">${icon("calendar", 13)} ${esc(t("livingSince"))}: ${esc(fmtShortDate(r.move_in_date))}</span>` : ""}
          </div>

          <div class="renter-grid">
            ${utilityBlock(r)}
            ${paymentViewHtml(profMap[r.owner_id], r)}
          </div>

          <div class="divider"></div>
          <div class="report-compose">
            <h3>${icon("alert", 16)} <span>${esc(t("reportProblem"))}</span></h3>
            <form class="reportForm stack" style="gap:10px">
              <textarea name="message" rows="3" required minlength="3" maxlength="2000" placeholder="${esc(t("reportPh"))}"></textarea>
              <div class="row-msg"></div>
              <div><button class="btn" type="submit">${esc(t("sendReport"))}</button></div>
            </form>
          </div>
        </section>`).join("")
      : `<section class="panel"><div class="empty-state">${icon("home", 24)}<p>${esc(t("noRentedRoom"))}</p></div></section>`;

    document.getElementById("reports").innerHTML = reportList(d.reports, roomMap, profMap, false);
  };

  document.getElementById("rooms").addEventListener("click", onPaymentViewClick);

  document.getElementById("rooms").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target;
    const msg = form.querySelector(".row-msg");
    const { error } = await sb.from("reports").insert({
      room_id: form.closest(".renter-room").dataset.room,
      message: form.message.value.trim(),
    });
    if (error) return msgBox(msg, "err", error.message);
    showToast(t("reportSent"));
    await reload();
    const fresh = document.querySelector(".renter-room .row-msg");
    if (fresh) msgBox(fresh, "okk", t("reportSent"));
  });
  reload();
}

/* ───────────── Start ───────────── */
try {
  const session = await renderNav();
  if (!session) location.replace("login.html");
  else {
    const profile = await getProfile(session.user);
    if (!profile) app.innerHTML = `<div class="msg err">${esc(t("noProfile"))}</div>`;
    else if (profile.role === "admin") location.replace("admin.html");
    else {
      setNavUser(profile);
      if (profile.role === "owner") showOwner(profile);
      else showRenter(profile);
    }
  }
} catch (err) {
  console.error(err);
  app.innerHTML = `<div class="msg err">${esc(err.message || t("error"))}</div>`;
}
