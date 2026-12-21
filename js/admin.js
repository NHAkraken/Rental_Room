import { sb, t, applyI18n, renderNav, setNavUser, esc, money, options, CITIES, TYPES, getProfile, toEmail, toUsername } from "./common.js";
import { msgBox, loadData, reportList, onReportAction, roomItems, onRoomAction, onRoomInput, calcTotalPayment, roomFormFields, roomRowFromForm, paymentEditorHtml, bindPaymentEditor } from "./ui.js";

const app = document.getElementById("app");

function randomPassword(len = 10) {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const a = crypto.getRandomValues(new Uint32Array(len));
  return [...a].map((n) => chars[n % chars.length]).join("");
}

function showAdmin(me) {
  app.innerHTML = `
  <div class="stack">
    <h1>${esc(t("adminPanel"))}</h1>

    <section class="panel"><h2 data-i18n="stats"></h2><div id="stats" class="facts stats-grid"></div></section>

    <section class="panel">
      <h2 data-i18n="createUser"></h2>
      <form id="userForm">
        <div class="form-grid">
          <label class="field"><span data-i18n="username"></span>
            <input name="email" type="text" required autocomplete="off" autocapitalize="none" pattern="[A-Za-z0-9._@\-]+"></label>
          <label class="field"><span data-i18n="password"></span>
            <div class="inline"><input name="password" type="text" required minlength="6" autocomplete="off" value="${randomPassword()}">
            <button class="btn ghost sm" type="button" id="genPw" data-i18n="generate"></button></div></label>
          <label class="field"><span data-i18n="role"></span>
            <select name="role">
              <option value="owner">${esc(t("role_owner"))}</option>
              <option value="renter">${esc(t("role_renter"))}</option>
              <option value="admin">${esc(t("role_admin"))}</option>
            </select></label>
        </div>
        <div id="userMsg"></div>
        <button class="btn" type="submit" data-i18n="createUser"></button>
      </form>
      <div id="credBox"></div>
    </section>

    <section class="panel">
      <div class="section-head"><h2 data-i18n="users"></h2><span id="usersCount" class="count-pill">0</span></div>
      <div id="users"></div>
    </section>

    ${paymentEditorHtml(true)}

    <section class="panel">
      <h2 data-i18n="newRoom"></h2>
      <form id="roomForm">
        <div class="form-grid">
          <label class="field full"><span data-i18n="owner"></span>
            <select name="owner_id" id="ownerSelect" required></select></label>
          ${roomFormFields(options, CITIES, TYPES)}
        </div>
        <div id="formMsg"></div>
        <button class="btn" type="submit" data-i18n="addRoom"></button>
      </form>
    </section>

    <section class="panel">
      <div class="section-head"><h2 data-i18n="allRooms"></h2><span id="roomsCount" class="count-pill">0</span></div>
      <div id="rooms"></div>
    </section>
    <section class="panel">
      <div class="section-head"><h2 data-i18n="reports"></h2><span id="reportsCount" class="count-pill">0</span></div>
      <div id="reports"></div>
    </section>
  </div>`;
  applyI18n(app);

  let latestProfMap = {};
  let paymentFilled = false;
  const paymentEditor = bindPaymentEditor((id) => latestProfMap[id], () => reload());

  const reload = async () => {
    const d = await loadData();
    const roomMap = Object.fromEntries(d.rooms.map((r) => [r.id, r]));
    const profMap = Object.fromEntries(d.profiles.map((p) => [p.id, p]));
    latestProfMap = profMap;
    const stat = (label, n, cls = "") => `<div class="fact-card ${cls}"><span class="muted">${esc(label)}</span><strong>${n}</strong></div>`;
    const count = (role) => d.profiles.filter((p) => p.role === role).length;
    const totalRev = d.rooms.filter((r) => r.renter_id).reduce((sum, r) => sum + calcTotalPayment(r), 0);

    document.getElementById("stats").innerHTML =
      stat(t("role_owner"), count("owner"), "fact-primary") +
      stat(t("role_renter"), count("renter"), "fact-ok") +
      stat(t("rooms"), d.rooms.length) +
      stat(t("openReports"), d.reports.filter((p) => p.status === "open").length, "fact-warn") +
      stat(t("totalRevenue"), money(totalRev), "fact-accent");

    document.getElementById("usersCount").textContent = d.profiles.length;
    document.getElementById("roomsCount").textContent = d.rooms.length;
    document.getElementById("reportsCount").textContent = d.reports.length;

    document.getElementById("users").innerHTML = d.profiles.length
      ? d.profiles.map((p) => {
        const uname = toUsername(p.email);
        const init = (uname[0] || "?").toUpperCase();
        return `
        <div class="user-row" data-id="${esc(p.id)}" data-email="${esc(uname)}">
          <span class="user-ident">
            <span class="avatar-sm">${esc(init)}</span>
            <strong>${esc(uname)}</strong>
            ${p.id === me.id ? `<span class="tag tag-info">${esc(t("you"))}</span>` : ""}
          </span>
          <span class="actions">
            <select name="role" ${p.id === me.id ? "disabled" : ""}>
              ${["owner", "renter", "admin"].map((r) => `<option value="${r}" ${p.role === r ? "selected" : ""}>${esc(t("role_" + r))}</option>`).join("")}
            </select>
            <button class="btn ghost sm" data-act="resetpw">${esc(t("resetPw"))}</button>
            ${p.id === me.id ? "" : `<button class="btn danger sm" data-act="deluser">${esc(t("del"))}</button>`}
          </span>
        </div>`;
      }).join("")
      : `<p class="empty-state">${esc(t("noUsers"))}</p>`;

    const owners = d.profiles.filter((p) => p.role === "owner" || p.role === "admin");
    const ownerOpts = owners.map((p) => `<option value="${esc(p.id)}">${esc(toUsername(p.email))}</option>`).join("");
    document.getElementById("ownerSelect").innerHTML = ownerOpts;
    const payOwnerSel = document.getElementById("paymentOwnerSelect");
    if (payOwnerSel) {
      const prev = payOwnerSel.value || me.id;
      payOwnerSel.innerHTML = ownerOpts;
      if (owners.some((o) => o.id === prev)) payOwnerSel.value = prev;
      if (!paymentFilled) {
        paymentEditor.fill(profMap[payOwnerSel.value] || me);
        paymentFilled = true;
      }
    }

    document.getElementById("rooms").innerHTML = roomItems(d.rooms, profMap, true);
    document.getElementById("reports").innerHTML = reportList(d.reports, roomMap, profMap, true);
  };

  // ── create a user and show the login details to send ──
  const pwInput = document.querySelector("#userForm [name=password]");
  document.getElementById("genPw").onclick = () => (pwInput.value = randomPassword());
  document.getElementById("userForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const msg = document.getElementById("userMsg");
    const btn = f.querySelector("button[type=submit]");
    const email = toEmail(f.email.value);
    const password = f.password.value;
    const role = f.role.value;
    msg.innerHTML = "";
    btn.disabled = true;
    const { error } = await sb.rpc("admin_create_user", { p_email: email, p_password: password, p_role: role });
    btn.disabled = false;
    if (error) return msgBox(msg, "err", error.message);

    const loginUrl = new URL("login.html", location.href).href;
    const text = `${t("brand")}\n${t("loginUrl")}: ${loginUrl}\n${t("username")}: ${toUsername(email)}\n${t("passwordShort")}: ${password}\n${t("role")} ${t("role_" + role)}`;
    document.getElementById("credBox").innerHTML = `
      <div class="msg okk"><strong>${esc(t("userCreated"))}</strong> ${esc(t("sendCredentials"))}
        <pre class="cred">${esc(text)}</pre>
        <button class="btn sm" id="copyCred" type="button">${esc(t("copy"))}</button></div>`;
    document.getElementById("copyCred").onclick = async (ev) => {
      try { await navigator.clipboard.writeText(text); ev.target.textContent = t("copied"); } catch { /* ignore */ }
    };
    f.reset();
    pwInput.value = randomPassword();
    reload();
  };

  // ── user list actions ──
  const users = document.getElementById("users");
  users.addEventListener("change", async (e) => {
    const sel = e.target.closest("select[name=role]");
    if (!sel) return;
    const { error } = await sb.from("profiles").update({ role: sel.value }).eq("id", sel.closest(".user-row").dataset.id);
    if (error) alert(error.message);
    reload();
  });
  users.addEventListener("click", async (e) => {
    const btn = e.target.closest("button[data-act]");
    if (!btn) return;
    const row = btn.closest(".user-row");
    const id = row.dataset.id;
    if (btn.dataset.act === "resetpw") {
      const pw = prompt(t("newPasswordPrompt"), randomPassword());
      if (!pw) return;
      const { error } = await sb.rpc("admin_set_password", { p_id: id, p_password: pw });
      alert(error ? error.message : `${t("pwChanged")}\n${row.dataset.email}\n${pw}`);
    } else if (btn.dataset.act === "deluser") {
      if (!confirm(t("confirmDeleteUser") + "\n" + row.dataset.email)) return;
      const { error } = await sb.rpc("admin_delete_user", { p_id: id });
      if (error) alert(error.message);
      reload();
    }
  });

  // ── rooms ──
  document.getElementById("roomForm").onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const box = document.getElementById("formMsg");
    const { error } = await sb.from("rooms").insert({ ...roomRowFromForm(f), owner_id: f.owner_id.value });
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

try {
  const session = await renderNav();
  if (!session) location.replace("login.html");
  else {
    const profile = await getProfile(session.user);
    if (!profile) app.innerHTML = `<div class="msg err">${esc(t("noProfile"))}</div>`;
    else if (profile.role !== "admin") location.replace("dashboard.html");
    else { setNavUser(profile); showAdmin(profile); }
  }
} catch (err) {
  console.error(err);
  app.innerHTML = `<div class="msg err">${esc(err.message || t("error"))}</div>`;
}
