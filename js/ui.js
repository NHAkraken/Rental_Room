import { sb, t, esc, money, riel, toEmail, toUsername, todayIso, fmtShortDate, PROFILE_COLS } from "./common.js";

export const fmtDate = (s) => fmtShortDate(s);
export const msgBox = (el, cls, text) => (el.innerHTML = text ? `<div class="msg ${cls}">${esc(text)}</div>` : "");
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
  // Row Level Security decides what each role can see.
  const [rooms, reports, profiles] = await Promise.all([
    sb.from("rooms").select("*").order("created_at", { ascending: false }),
    sb.from("reports").select("*").order("created_at", { ascending: false }),
    sb.from("profiles").select(PROFILE_COLS).order("created_at", { ascending: false }),
  ]);
  return { rooms: rooms.data || [], reports: reports.data || [], profiles: profiles.data || [] };
}

export function utilityBlock(r) {
  const rent = Number(r.price_usd) || 0;
  const elecKhr = Number(r.electricity_khr) || 0;
  const waterKhr = Number(r.water_khr) || 0;
  const other = Number(r.other_fee_usd) || 0;
  const rate = getKhrRate(r);
  const totalUsd = calcTotalPayment(r);
  const totalKhr = calcTotalKhr(r);
  return `
    <div class="facts">
      <div class="fact-card">
        <span class="muted">💵 ${esc(t("price"))}</span>
        <strong>${money(rent)}<span class="fact-unit">${esc(t("perMonth"))}</span></strong>
      </div>
      <div class="fact-card">
        <span class="muted">⚡ ${esc(t("electricityBill"))}</span>
        <strong>${riel(elecKhr)}</strong>
        <span class="muted fact-sub">≈ ${money(elecKhr / rate)}${r.electricity_rate ? ` · ${esc(r.electricity_rate)}` : ""}</span>
      </div>
      <div class="fact-card">
        <span class="muted">💧 ${esc(t("waterBill"))}</span>
        <strong>${riel(waterKhr)}</strong>
        <span class="muted fact-sub">≈ ${money(waterKhr / rate)}${r.water_rate ? ` · ${esc(r.water_rate)}` : ""}</span>
      </div>
      <div class="fact-card">
        <span class="muted">🧾 ${esc(t("otherFee"))}</span>
        <strong>${money(other)}</strong>
      </div>
      <div class="fact-card">
        <span class="muted">🔒 ${esc(t("deposit"))}</span>
        <strong>${money(r.deposit_usd)}</strong>
      </div>
      <div class="fact-card fact-accent">
        <span class="muted">📅 ${esc(t("moveInDate"))}</span>
        <strong>${esc(r.move_in_date ? fmtShortDate(r.move_in_date) : t("notSet"))}</strong>
      </div>
    </div>
    <div class="total-banner">
      <div>
        <div class="total-label">${esc(t("totalPayment"))}</div>
        <div class="muted total-breakdown">
          ${money(rent)} + ${riel(elecKhr)} + ${riel(waterKhr)}${other > 0 ? ` + ${money(other)}` : ""} · (${riel(rate)} / $1)
        </div>
      </div>
      <div style="text-align:right">
        <div class="total-value">${money(totalUsd)}</div>
        <div class="muted total-breakdown">≈ ${riel(totalKhr)}</div>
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
        <label class="field"><span>${esc(t("electricityBill"))}</span>
          <input name="electricity_khr" type="number" min="0" step="100" value="${esc(r.electricity_khr || 0)}"></label>
        <label class="field"><span>${esc(t("waterBill"))}</span>
          <input name="water_khr" type="number" min="0" step="100" value="${esc(r.water_khr || 0)}"></label>
        <label class="field"><span>${esc(t("otherFee"))}</span>
          <input name="other_fee_usd" type="number" min="0" step="any" value="${esc(r.other_fee_usd || 0)}"></label>
        <label class="field"><span>${esc(t("exchangeRate"))}</span>
          <input name="khr_rate" type="number" min="1" step="any" value="${esc(getKhrRate(r))}"></label>
        <label class="field"><span>${esc(t("depositUsd"))}</span>
          <input name="deposit_usd" type="number" min="0" step="any" value="${esc(r.deposit_usd)}"></label>
        <label class="field"><span>${esc(t("electricity"))}</span>
          <input name="electricity_rate" maxlength="80" value="${esc(r.electricity_rate || "")}"></label>
        <label class="field"><span>${esc(t("water"))}</span>
          <input name="water_rate" maxlength="80" value="${esc(r.water_rate || "")}"></label>
        <label class="field"><span>${esc(t("moveInDate"))}</span>
          <input name="move_in_date" type="date" value="${esc(r.move_in_date || "")}"></label>
      </div>
      <div class="total-bar">
        <span class="muted">${esc(t("totalPayment"))}:</span>
        <strong data-total-amount>${money(calcTotalPayment(r))} <span class="muted">(${riel(calcTotalKhr(r))})</span></strong>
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

export function onRoomInput(e) {
  const item = e.target.closest(".room-item");
  if (!item) return;
  const n = (name) => Number(item.querySelector(`[name=${name}]`)?.value) || 0;
  const rate = n("khr_rate") > 0 ? n("khr_rate") : DEFAULT_KHR_RATE;
  const totalUsd = n("price_usd") + (n("electricity_khr") + n("water_khr")) / rate + n("other_fee_usd");
  const totalKhr = Math.round(totalUsd * rate);
  const out = item.querySelector("[data-total-amount]");
  if (out) out.innerHTML = `${money(totalUsd)} <span class="muted">(${riel(totalKhr)})</span>`;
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
      electricity_khr: Math.round(Number(val("electricity_khr")) || 0),
      water_khr: Math.round(Number(val("water_khr")) || 0),
      other_fee_usd: Number(val("other_fee_usd")) || 0,
      khr_rate: Number(val("khr_rate")) > 0 ? Number(val("khr_rate")) : DEFAULT_KHR_RATE,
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
      <h2 data-i18n="paymentMethod"></h2>
      <p class="muted" style="margin:-6px 0 14px" data-i18n="qrImageHint"></p>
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
              <input name="qr_file" type="file" accept="image/*"></label>
          </div>
          <div id="paymentMsg"></div>
          <div class="actions">
            <button class="btn" type="submit" data-i18n="savePayment"></button>
            <button class="btn ghost" type="button" id="genQrBtn" data-i18n="generateQr"></button>
            <button class="btn danger sm" type="button" id="removeQrBtn" data-i18n="removeQr" style="display:none"></button>
          </div>
        </form>
        <div class="qr-preview-box" id="qrPreviewBox"></div>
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
    removeBtn.style.display = currentQrImage ? "" : "none";
    if (!imgUrl) {
      const payload = buildPaymentPayload({
        payment_bank: form.payment_bank.value.trim(),
        payment_account_name: form.payment_account_name.value.trim(),
        payment_account_number: form.payment_account_number.value.trim(),
        payment_qr_text: form.payment_qr_text.value.trim(),
      });
      const autoQr = payload ? makeQrDataUrl(payload) : "";
      if (!autoQr) {
        preview.innerHTML = `<div class="qr-empty muted">${esc(t("scanToPay"))}</div>`;
        return;
      }
      preview.innerHTML = `
        <span class="tag tag-info">${esc(t("generatedQr"))}</span>
        <img class="qr-img" src="${autoQr}" alt="QR Code">
        <a class="btn ghost sm" href="${autoQr}" download="payment-qr.png">${esc(t("downloadQr"))}</a>`;
      return;
    }
    preview.innerHTML = `
      <span class="tag tag-ok">${esc(t(labelKey))}</span>
      <img class="qr-img" src="${imgUrl}" alt="QR Code">
      <a class="btn ghost sm" href="${imgUrl}" download="payment-qr.png">${esc(t("downloadQr"))}</a>`;
  };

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
    msgBox(msg, "okk", t("paymentSaved"));
    if (onSaved) onSaved();
  };

  return { fill };
}

export function paymentViewHtml(owner, room) {
  const hasAny = owner && (owner.payment_bank || owner.payment_account_name || owner.payment_account_number || owner.payment_qr_text || owner.payment_qr_image);
  if (!hasAny) {
    return `
      <div class="divider"></div>
      <h3>💳 ${esc(t("paymentMethod"))}</h3>
      <p class="empty-state">${esc(t("noPaymentMethod"))}</p>`;
  }
  const payload = buildPaymentPayload(owner, room);
  const generatedUrl = payload ? makeQrDataUrl(payload) : "";
  const primaryQr = owner.payment_qr_image || generatedUrl;
  const isUploaded = Boolean(owner.payment_qr_image);

  return `
    <div class="divider"></div>
    <h3>💳 ${esc(t("paymentMethod"))}</h3>
    <div class="payment-view" data-gen-qr="${esc(generatedUrl)}" data-owner-qr="${esc(owner.payment_qr_image || "")}">
      <div class="payment-details">
        ${owner.payment_bank ? `<div><span class="muted">${esc(t("paymentBank"))}</span><strong>${esc(owner.payment_bank)}</strong></div>` : ""}
        ${owner.payment_account_name ? `<div><span class="muted">${esc(t("accountName"))}</span><strong>${esc(owner.payment_account_name)}</strong></div>` : ""}
        ${owner.payment_account_number ? `
          <div>
            <span class="muted">${esc(t("accountNumber"))}</span>
            <div class="inline">
              <strong>${esc(owner.payment_account_number)}</strong>
              <button class="btn ghost sm" type="button" data-copy-acc="${esc(owner.payment_account_number)}">${esc(t("copyAccount"))}</button>
            </div>
          </div>` : ""}
        <div>
          <span class="muted">${esc(t("totalPayment"))}</span>
          <strong class="payment-total">${money(calcTotalPayment(room))}</strong>
          <span class="muted">≈ ${riel(calcTotalKhr(room))}</span>
        </div>
      </div>
      ${primaryQr ? `
        <div class="qr-preview-box">
          <span class="tag ${isUploaded ? "tag-ok" : "tag-info"}" data-qr-badge>${esc(t(isUploaded ? "ownerQr" : "generatedQr"))}</span>
          <img class="qr-img" data-qr-img src="${primaryQr}" alt="Payment QR Code">
          <div class="actions" style="justify-content:center">
            <a class="btn ghost sm" data-qr-dl href="${primaryQr}" download="payment-qr.png">${esc(t("downloadQr"))}</a>
            ${isUploaded && generatedUrl ? `<button class="btn ghost sm" type="button" data-toggle-qr="gen">${esc(t("generateQr"))}</button>` : ""}
          </div>
        </div>` : ""}
    </div>`;
}

export async function onPaymentViewClick(e) {
  const copyBtn = e.target.closest("button[data-copy-acc]");
  if (copyBtn) {
    try {
      await navigator.clipboard.writeText(copyBtn.dataset.copyAcc);
      copyBtn.textContent = t("copied");
      setTimeout(() => (copyBtn.textContent = t("copyAccount")), 1500);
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
    dl.href = url;
    badge.textContent = t(showGen ? "generatedQr" : "ownerQr");
    badge.className = `tag ${showGen ? "tag-info" : "tag-ok"}`;
    toggleBtn.dataset.toggleQr = showGen ? "owner" : "gen";
    toggleBtn.textContent = t(showGen ? "ownerQr" : "generateQr");
  }
}
