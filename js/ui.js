import { sb, t, esc, money, toEmail, toUsername, todayIso, fmtShortDate } from "./common.js";

export const fmtDate = (s) => fmtShortDate(s);
export const msgBox = (el, cls, text) => (el.innerHTML = text ? `<div class="msg ${cls}">${esc(text)}</div>` : "");

export async function loadData() {
  // Row Level Security decides what each role can see.
  const [rooms, reports, profiles] = await Promise.all([
    sb.from("rooms").select("*").order("created_at", { ascending: false }),
    sb.from("reports").select("*").order("created_at", { ascending: false }),
    sb.from("profiles").select("id,email,role").order("created_at", { ascending: false }),
  ]);
  return { rooms: rooms.data || [], reports: reports.data || [], profiles: profiles.data || [] };
}

export function utilityBlock(r) {
  return `
    <div class="facts">
      <div class="fact-card fact-primary">
        <span class="muted">💵 ${esc(t("price"))}</span>
        <strong>${money(r.price_usd)}<span class="fact-unit">${esc(t("perMonth"))}</span></strong>
      </div>
      <div class="fact-card">
        <span class="muted">🔒 ${esc(t("deposit"))}</span>
        <strong>${money(r.deposit_usd)}</strong>
      </div>
      <div class="fact-card">
        <span class="muted">⚡ ${esc(t("electricity"))}</span>
        <strong>${esc(r.electricity_rate || "—")}</strong>
      </div>
      <div class="fact-card">
        <span class="muted">💧 ${esc(t("water"))}</span>
        <strong>${esc(r.water_rate || "—")}</strong>
      </div>
      <div class="fact-card fact-accent">
        <span class="muted">📅 ${esc(t("moveInDate"))}</span>
        <strong>${esc(r.move_in_date ? fmtShortDate(r.move_in_date) : t("notSet"))}</strong>
      </div>
    </div>`;
}

export function reportList(reports, roomMap, profMap, canManage) {
  if (!reports.length) return `<p class="empty-state">${esc(t("noReports"))}</p>`;
  return reports.map((p) => `
    <div class="report ${p.status}" data-id="${esc(p.id)}">
      <div class="report-head">
        <strong>${esc(roomMap[p.room_id]?.title || "?")}</strong>
        <span class="tag ${p.status === "open" ? "tag-warn" : "tag-ok"}">${esc(t(p.status === "open" ? "open" : "resolved"))}</span>
      </div>
      <p class="report-body">${esc(p.message)}</p>
      <div class="muted report-meta">👤 ${esc(toUsername(profMap[p.reporter_id]?.email || ""))} · ${esc(fmtDate(p.created_at))}</div>
      ${canManage ? `<div class="actions" style="margin-top:10px">
        <button class="btn ghost sm" data-act="${p.status === "open" ? "resolve" : "reopen"}">${esc(t(p.status === "open" ? "resolve" : "reopen"))}</button>
        <button class="btn danger sm" data-act="delreport">${esc(t("del"))}</button>
      </div>` : ""}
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

export function roomItems(rooms, profMap, withOwner) {
  if (!rooms.length) return `<p class="empty-state">${esc(t("noMyRooms"))}</p>`;
  const today = todayIso();
  return rooms.map((r) => `
    <div class="room-item ${r.renter_id ? "is-occupied" : "is-vacant"}" data-id="${esc(r.id)}">
      <div class="room-head">
        <div class="room-title-wrap">
          <strong class="room-title">${esc(r.title)}</strong>
          <span class="tag ${r.renter_id ? "tag-ok" : "tag-warn"}">${esc(t(r.renter_id ? "occupied" : "vacant"))}</span>
          ${r.room_type ? `<span class="tag">${esc(t("type_" + r.room_type))}</span>` : ""}
        </div>
        ${withOwner ? `<span class="muted">👤 ${esc(t("owner"))}: <strong>${esc(toUsername(profMap[r.owner_id]?.email || "?"))}</strong></span>` : ""}
      </div>
      <div class="muted room-loc">📍 ${esc([r.address, t("city_" + r.city)].filter(Boolean).join(", "))}</div>

      <div class="form-grid edit-grid">
        <label class="field"><span>${esc(t("price"))}</span>
          <input name="price_usd" type="number" min="0" step="any" value="${esc(r.price_usd)}"></label>
        <label class="field"><span>${esc(t("depositUsd"))}</span>
          <input name="deposit_usd" type="number" min="0" step="any" value="${esc(r.deposit_usd)}"></label>
        <label class="field"><span>${esc(t("electricity"))}</span>
          <input name="electricity_rate" maxlength="80" value="${esc(r.electricity_rate || "")}"></label>
        <label class="field"><span>${esc(t("water"))}</span>
          <input name="water_rate" maxlength="80" value="${esc(r.water_rate || "")}"></label>
        <label class="field"><span>${esc(t("moveInDate"))}</span>
          <input name="move_in_date" type="date" value="${esc(r.move_in_date || "")}"></label>
      </div>
      <div class="actions">
        <button class="btn ghost sm" data-act="save">${esc(t("save"))}</button>
        <button class="btn danger sm" data-act="delete">${esc(t("del"))}</button>
      </div>

      <div class="renter-box">
        <div class="renter-summary">
          <span class="muted">${esc(t("renter"))}: <strong>${esc(r.renter_id ? toUsername(profMap[r.renter_id]?.email || "?") : t("noRenter"))}</strong></span>
          ${r.renter_id && r.move_in_date ? `<span class="tag tag-info">📅 ${esc(t("livingSince"))}: ${esc(fmtShortDate(r.move_in_date))}</span>` : ""}
        </div>
        <div class="renter-controls">
          <input name="renter_email" type="text" autocapitalize="none" placeholder="${esc(t("renterEmail"))}" value="">
          <input name="assign_move_in_date" type="date" title="${esc(t("moveInDate"))}" value="${esc(r.move_in_date || today)}">
          <button class="btn sm" data-act="assign">${esc(t("assign"))}</button>
          ${r.renter_id ? `<button class="btn ghost sm" data-act="unassign">${esc(t("removeRenter"))}</button>` : ""}
        </div>
      </div>
      <div class="row-msg"></div>
    </div>`).join("");
}

export async function onRoomAction(e, reload) {
  const btn = e.target.closest("button[data-act]");
  const item = e.target.closest(".room-item");
  if (!btn || !item) return;
  const id = item.dataset.id;
  const act = btn.dataset.act;
  const msg = item.querySelector(".row-msg");
  const val = (n) => item.querySelector(`[name=${n}]`)?.value.trim() || "";
  msg.innerHTML = "";
  btn.disabled = true;

  let error = null;
  if (act === "save") {
    ({ error } = await sb.from("rooms").update({
      price_usd: Number(val("price_usd")) || 0,
      deposit_usd: Number(val("deposit_usd")) || 0,
      electricity_rate: val("electricity_rate") || null,
      water_rate: val("water_rate") || null,
      move_in_date: val("move_in_date") || null,
    }).eq("id", id));
    if (!error) { msgBox(msg, "okk", t("saved")); btn.disabled = false; reload(); return; }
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
  } else if (act === "unassign") {
    ({ error } = await sb.rpc("assign_renter", { p_room: id, p_email: "", p_move_in_date: null }));
  }
  if (error) { msgBox(msg, "err", error.message); btn.disabled = false; return; }
  reload();
}

// the "add room" form fields, shared by owner and admin pages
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
