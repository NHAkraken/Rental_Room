import { sb, t, applyI18n, renderNav, setNavUser, esc, money, options, CITIES, TYPES, getProfile } from "./common.js";
import { msgBox, loadData, utilityBlock, reportList, onReportAction, roomItems, onRoomAction, onRoomInput, calcTotalPayment, roomFormFields, roomRowFromForm, paymentEditorHtml, bindPaymentEditor, paymentViewHtml, onPaymentViewClick } from "./ui.js";

const app = document.getElementById("app");

/* ───────────── Owner ───────────── */
function showOwner(me) {
  app.innerHTML = `
  <div class="stack">
    <div class="page-head">
      <h1>${esc(t("ownerPanel"))}</h1>
    </div>
    <section class="panel"><h2 data-i18n="stats"></h2><div id="stats" class="facts stats-grid"></div></section>
    ${paymentEditorHtml(false)}
    <section class="panel">
      <h2 data-i18n="newRoom"></h2>
      <form id="roomForm">
        <div class="form-grid">${roomFormFields(options, CITIES, TYPES)}</div>
        <div id="formMsg"></div>
        <button class="btn" type="submit" data-i18n="addRoom"></button>
      </form>
    </section>
    <section class="panel">
      <div class="section-head"><h2 data-i18n="myRooms"></h2><span id="roomsCount" class="count-pill">0</span></div>
      <div id="rooms"></div>
    </section>
    <section class="panel">
      <div class="section-head"><h2 data-i18n="reports"></h2><span id="reportsCount" class="count-pill">0</span></div>
      <div id="reports"></div>
    </section>
  </div>`;
  applyI18n(app);

  let paymentFilled = false;
  const paymentEditor = bindPaymentEditor(() => me, () => reload());

  const reload = async () => {
    const d = await loadData();
    const roomMap = Object.fromEntries(d.rooms.map((r) => [r.id, r]));
    const profMap = Object.fromEntries(d.profiles.map((p) => [p.id, p]));
    if (!paymentFilled) {
      paymentEditor.fill(profMap[me.id] || me);
      paymentFilled = true;
    }
    const occupiedRooms = d.rooms.filter((r) => r.renter_id);
    const occupied = occupiedRooms.length;
    const vacant = d.rooms.length - occupied;
    const openReports = d.reports.filter((p) => p.status === "open").length;
    const totalRev = occupiedRooms.reduce((sum, r) => sum + calcTotalPayment(r), 0);
    const stat = (label, n, cls = "") => `<div class="fact-card ${cls}"><span class="muted">${esc(label)}</span><strong>${n}</strong></div>`;

    document.getElementById("stats").innerHTML =
      stat(t("rooms"), d.rooms.length, "fact-primary") +
      stat(t("occupied"), occupied, "fact-ok") +
      stat(t("vacant"), vacant, "fact-warn") +
      stat(t("openReports"), openReports) +
      stat(t("totalRevenue"), money(totalRev), "fact-accent");
    document.getElementById("roomsCount").textContent = d.rooms.length;
    document.getElementById("reportsCount").textContent = d.reports.length;
    document.getElementById("rooms").innerHTML = roomItems(d.rooms, profMap, false);
    document.getElementById("reports").innerHTML = reportList(d.reports, roomMap, profMap, true);
  };

  document.getElementById("roomForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const box = document.getElementById("formMsg");
    const { error } = await sb.from("rooms").insert(roomRowFromForm(f));
    if (error) return msgBox(box, "err", error.message);
    f.reset();
    msgBox(box, "okk", t("published"));
    reload();
  };
  document.getElementById("rooms").addEventListener("click", (e) => onRoomAction(e, reload));
  document.getElementById("rooms").addEventListener("input", onRoomInput);
  document.getElementById("reports").addEventListener("click", (e) => onReportAction(e, reload));
  reload();
}

/* ───────────── Renter (read-only + report) ───────────── */
function showRenter(me) {
  app.innerHTML = `
  <div class="stack">
    <h1>${esc(t("renterPanel"))}</h1>
    <div id="rooms" class="stack"></div>
    <section class="panel"><h2 data-i18n="myReports"></h2><div id="reports"></div></section>
  </div>`;
  applyI18n(app);

  const reload = async () => {
    const d = await loadData();
    const roomMap = Object.fromEntries(d.rooms.map((r) => [r.id, r]));
    const profMap = Object.fromEntries(d.profiles.map((p) => [p.id, p]));
    if (!profMap[me.id]) profMap[me.id] = me;
    const box = document.getElementById("rooms");

    box.innerHTML = d.rooms.length
      ? d.rooms.map((r) => `
        <section class="panel renter-room" data-room="${esc(r.id)}">
          <div class="room-head" style="margin-bottom:6px">
            <div class="room-title-wrap">
              <h2 style="margin:0">${esc(r.title)}</h2>
              ${r.room_type ? `<span class="tag">${esc(t("type_" + r.room_type))}</span>` : ""}
            </div>
          </div>
          <p class="muted room-loc">📍 ${esc([r.address, t("city_" + r.city)].filter(Boolean).join(", "))}</p>
          ${utilityBlock(r)}
          ${paymentViewHtml(profMap[r.owner_id], r)}
          <div class="divider"></div>
          <h3>${esc(t("reportProblem"))}</h3>
          <form class="reportForm stack" style="gap:10px">
            <textarea name="message" rows="3" required minlength="3" maxlength="2000" placeholder="${esc(t("reportPh"))}"></textarea>
            <div class="row-msg"></div>
            <div><button class="btn" type="submit">${esc(t("sendReport"))}</button></div>
          </form>
        </section>`).join("")
      : `<section class="panel"><p class="empty-state">${esc(t("noRentedRoom"))}</p></section>`;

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
