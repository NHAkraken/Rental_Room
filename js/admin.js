import { sb, t, applyI18n, renderNav, setNavUser, esc, icon, showToast, options, CITIES, TYPES, getProfile, toEmail, toUsername } from "./common.js";
import {
  msgBox, loadData, portalHeroHtml, bindPortalHero, updateHeroStatus,
  quickAccessHtml, shortcutsHtml, glanceHtml, bindGlanceToggle, renderGlance,
  reportList, onReportAction, roomItems, onRoomAction, onRoomInput,
  calcTotalPayment, calcTotalKhr, roomFormFields, roomRowFromForm,
  paymentEditorHtml, bindPaymentEditor
} from "./ui.js";

const app = document.getElementById("app");

function randomPassword(len = 10) {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const a = crypto.getRandomValues(new Uint32Array(len));
  return [...a].map((n) => chars[n % chars.length]).join("");
}

function showAdmin(me) {
  const myName = toUsername(me.email);
  let activeTab = "rooms";
  let roomFilter = "all";
  let roomQuery = "";
  let userFilter = "all";
  let userQuery = "";
  let reportFilter = "all";
  const openRoomIds = new Set();

  const qaTiles = [
    { id: "rooms", orb: "purple", icon: "door", label: t("tabRooms"), active: true, badge: 0, badgeId: "roomsCount" },
    { id: "users", orb: "blue", icon: "users", label: t("tabUsers"), badge: 0, badgeId: "usersCount" },
    { id: "payment", orb: "orange", icon: "qr", label: t("tabPayment") },
    { id: "reports", orb: "teal", icon: "alert", label: t("tabReports"), badge: 0, badgeId: "reportsCount" },
    { id: "new-room", orb: "indigo", icon: "plus", label: t("addRoom") },
  ];

  const shortcuts = [
    { id: "all-rooms", color: "teal", icon: "door", label: t("allRooms") },
    { id: "occ-rooms", color: "green", icon: "check", label: t("occupied") },
    { id: "vac-rooms", color: "amber", icon: "home", label: t("vacant") },
    { id: "owners", color: "blue", icon: "users", label: t("role_owner") },
    { id: "renters", color: "purple", icon: "user", label: t("role_renter") },
    { id: "go-pay", color: "orange", icon: "qr", label: t("tabPayment") },
    { id: "go-rep", color: "rose", icon: "alert", label: t("openReports") },
    { id: "new-user", dashed: true, label: "+ " + t("createUser") },
  ];

  app.innerHTML = `
  <div class="portal-stack">
    ${portalHeroHtml(myName)}
    ${quickAccessHtml(qaTiles)}
    ${shortcutsHtml(shortcuts)}
    ${glanceHtml("atAGlance")}

    <div id="workspaceAnchor"></div>

    <!-- ROOMS TAB -->
    <div class="tab-pane is-active" data-pane="rooms">
      <div class="stack">
        <details class="panel drawer-panel" id="addRoomDrawer">
          <summary class="drawer-summary">
            <span class="drawer-title">${icon("plus", 16)}<span data-i18n="newRoom"></span></span>
            <span class="drawer-chevron">${icon("chevron", 16)}</span>
          </summary>
          <form id="roomForm" class="drawer-body">
            <div class="form-grid">
              <label class="field full"><span data-i18n="owner"></span>
                <select name="owner_id" id="ownerSelect" required></select></label>
              ${roomFormFields(options, CITIES, TYPES)}
            </div>
            <div id="formMsg"></div>
            <button class="btn" type="submit">${icon("plus", 15)}<span data-i18n="addRoom"></span></button>
          </form>
        </details>

        <section class="panel">
          <div class="section-head"><h2 class="portal-h2" data-i18n="allRooms"></h2></div>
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

    <!-- USERS TAB -->
    <div class="tab-pane" data-pane="users">
      <div class="stack">
        <section class="panel" id="createUserCard">
          <h2 class="portal-h2" data-i18n="createUser"></h2>
          <form id="userForm">
            <div class="form-grid">
              <label class="field"><span data-i18n="username"></span>
                <input name="email" type="text" required autocomplete="off" autocapitalize="none" pattern="[A-Za-z0-9._@\\-]+"></label>
              <label class="field"><span data-i18n="password"></span>
                <div class="inline"><input name="password" type="text" required minlength="6" autocomplete="off" value="${randomPassword()}">
                <button class="pill-action" type="button" id="genPw" data-i18n="generate"></button></div></label>
              <label class="field"><span data-i18n="role"></span>
                <select name="role">
                  <option value="owner">${esc(t("role_owner"))}</option>
                  <option value="renter">${esc(t("role_renter"))}</option>
                  <option value="admin">${esc(t("role_admin"))}</option>
                </select></label>
            </div>
            <div id="userMsg"></div>
            <button class="btn" type="submit">${icon("plus", 15)}<span data-i18n="createUser"></span></button>
          </form>
          <div id="credBox"></div>
        </section>

        <section class="panel">
          <div class="section-head"><h2 class="portal-h2" data-i18n="users"></h2></div>
          <div class="toolbar">
            <div class="search-box">
              ${icon("search", 15)}
              <input type="search" id="userSearch" data-i18n-placeholder="searchUsersPh">
            </div>
            <div class="filter-pills" id="userFilters">
              <button type="button" class="pill is-active" data-filter="all">${esc(t("filterAll"))}</button>
              <button type="button" class="pill" data-filter="owner">${esc(t("role_owner"))}</button>
              <button type="button" class="pill" data-filter="renter">${esc(t("role_renter"))}</button>
              <button type="button" class="pill" data-filter="admin">${esc(t("role_admin"))}</button>
            </div>
          </div>
          <div id="users"></div>
        </section>
      </div>
    </div>

    <!-- PAYMENT TAB -->
    <div class="tab-pane" data-pane="payment">
      ${paymentEditorHtml(true)}
    </div>

    <!-- REPORTS TAB -->
    <div class="tab-pane" data-pane="reports">
      <section class="panel">
        <div class="toolbar">
          <h2 class="portal-h2" data-i18n="reports" style="margin:0"></h2>
          <div class="filter-pills" id="reportFilters">
            <button type="button" class="pill is-active" data-filter="all">${esc(t("filterAll"))}</button>
            <button type="button" class="pill" data-filter="open">${esc(t("open"))}</button>
            <button type="button" class="pill" data-filter="resolved">${esc(t("resolved"))}</button>
          </div>
        </div>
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
  const applyUserFilter = (f) => {
    userFilter = f;
    document.querySelectorAll("#userFilters .pill").forEach((p) => p.classList.toggle("is-active", p.dataset.filter === f));
    renderUsers();
  };

  document.getElementById("scGrid").addEventListener("click", (e) => {
    const b = e.target.closest("[data-sc]");
    if (!b) return;
    const id = b.dataset.sc;
    if (id === "all-rooms") { switchTab("rooms", true); applyRoomFilter("all"); }
    else if (id === "occ-rooms") { switchTab("rooms", true); applyRoomFilter("occupied"); }
    else if (id === "vac-rooms") { switchTab("rooms", true); applyRoomFilter("vacant"); }
    else if (id === "owners") { switchTab("users", true); applyUserFilter("owner"); }
    else if (id === "renters") { switchTab("users", true); applyUserFilter("renter"); }
    else if (id === "go-pay") switchTab("payment", true);
    else if (id === "go-rep") switchTab("reports", true);
    else if (id === "new-user") {
      switchTab("users", true);
      setTimeout(() => document.querySelector("#userForm [name=email]")?.focus(), 200);
    }
  });

  let cached = { rooms: [], reports: [], profiles: [] };
  let latestProfMap = {};
  let latestRoomMap = {};
  let paymentFilled = false;
  const paymentEditor = bindPaymentEditor((id) => latestProfMap[id], () => reload());

  const renderRooms = () => {
    const q = roomQuery.toLowerCase();
    const filtered = cached.rooms.filter((r) => {
      if (roomFilter === "occupied" && !r.renter_id) return false;
      if (roomFilter === "vacant" && r.renter_id) return false;
      if (!q) return true;
      const renter = r.renter_id ? toUsername(latestProfMap[r.renter_id]?.email || "") : "";
      const owner = toUsername(latestProfMap[r.owner_id]?.email || "");
      const hay = `${r.title} ${r.address || ""} ${t("city_" + r.city)} ${renter} ${owner}`.toLowerCase();
      return hay.includes(q);
    });
    document.getElementById("rooms").innerHTML =
      cached.rooms.length && !filtered.length
        ? `<div class="empty-state">${icon("search", 20)}<p>${esc(t("noMatch"))}</p></div>`
        : roomItems(filtered, latestProfMap, true, openRoomIds);
  };

  const renderUsers = () => {
    const q = userQuery.toLowerCase();
    const filtered = cached.profiles.filter((p) => {
      if (userFilter !== "all" && p.role !== userFilter) return false;
      if (!q) return true;
      return toUsername(p.email).toLowerCase().includes(q);
    });
    if (!cached.profiles.length) {
      document.getElementById("users").innerHTML = `<div class="empty-state">${icon("users", 22)}<p>${esc(t("noUsers"))}</p></div>`;
      return;
    }
    if (!filtered.length) {
      document.getElementById("users").innerHTML = `<div class="empty-state">${icon("search", 20)}<p>${esc(t("noMatch"))}</p></div>`;
      return;
    }
    document.getElementById("users").innerHTML = filtered.map((p) => {
      const uname = toUsername(p.email);
      const init = (uname[0] || "?").toUpperCase();
      return `
        <div class="user-row" data-id="${esc(p.id)}" data-email="${esc(uname)}">
          <span class="user-ident">
            <span class="avatar-sm avatar-${esc(p.role)}">${esc(init)}</span>
            <span>
              <strong>${esc(uname)}</strong>
              <span class="tag role-${esc(p.role)}" style="margin-left:6px">${esc(t("role_" + p.role))}</span>
              ${p.id === me.id ? `<span class="tag tag-info" style="margin-left:4px">${esc(t("you"))}</span>` : ""}
            </span>
          </span>
          <span class="actions">
            <select name="role" ${p.id === me.id ? "disabled" : ""}>
              ${["owner", "renter", "admin"].map((r) => `<option value="${r}" ${p.role === r ? "selected" : ""}>${esc(t("role_" + r))}</option>`).join("")}
            </select>
            <button class="pill-action" data-act="resetpw">${esc(t("resetPw"))}</button>
            ${p.id === me.id ? "" : `<button class="btn danger sm" data-act="deluser">${icon("trash", 13)}<span>${esc(t("del"))}</span></button>`}
          </span>
        </div>`;
    }).join("");
  };

  const renderReports = () => {
    const filtered = cached.reports.filter((p) => reportFilter === "all" || p.status === reportFilter);
    document.getElementById("reports").innerHTML = reportList(filtered, latestRoomMap, latestProfMap, true);
  };

  document.getElementById("roomSearch").addEventListener("input", (e) => { roomQuery = e.target.value.trim(); renderRooms(); });
  document.getElementById("roomFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (b) applyRoomFilter(b.dataset.filter);
  });
  document.getElementById("userSearch").addEventListener("input", (e) => { userQuery = e.target.value.trim(); renderUsers(); });
  document.getElementById("userFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (b) applyUserFilter(b.dataset.filter);
  });
  document.getElementById("reportFilters").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filter]");
    if (!b) return;
    reportFilter = b.dataset.filter;
    document.querySelectorAll("#reportFilters .pill").forEach((p) => p.classList.toggle("is-active", p === b));
    renderReports();
  });

  const reload = async () => {
    const d = await loadData();
    cached = d;
    latestRoomMap = Object.fromEntries(d.rooms.map((r) => [r.id, r]));
    latestProfMap = Object.fromEntries(d.profiles.map((p) => [p.id, p]));

    const occupiedRooms = d.rooms.filter((r) => r.renter_id);
    const occupied = occupiedRooms.length;
    const vacant = d.rooms.length - occupied;
    const openReports = d.reports.filter((p) => p.status === "open").length;
    const resolvedReports = d.reports.length - openReports;
    const totalRevUsd = occupiedRooms.reduce((sum, r) => sum + calcTotalPayment(r), 0);
    const totalRevKhr = occupiedRooms.reduce((sum, r) => sum + calcTotalKhr(r), 0);

    updateHeroStatus({
      openReports,
      secondChipHtml: `<span class="chip-glass">✅ ${occupied} ${esc(t("occupied"))} · ${d.profiles.length} ${esc(t("users"))}</span>`,
    });

    renderGlance(
      { totalRooms: d.rooms.length, occupied, vacant, openReports, resolvedReports, totalRevUsd, totalRevKhr },
      () => switchTab("reports", true)
    );

    const uc = document.getElementById("usersCount");
    if (uc) uc.textContent = d.profiles.length;
    const rc = document.getElementById("roomsCount");
    if (rc) rc.textContent = d.rooms.length;
    const repBadge = document.getElementById("reportsCount");
    if (repBadge) {
      repBadge.textContent = openReports || d.reports.length;
      repBadge.classList.toggle("is-alert", openReports > 0);
    }

    const owners = d.profiles.filter((p) => p.role === "owner" || p.role === "admin");
    const ownerOpts = owners.map((p) => `<option value="${esc(p.id)}">${esc(toUsername(p.email))}</option>`).join("");
    document.getElementById("ownerSelect").innerHTML = ownerOpts;
    const payOwnerSel = document.getElementById("paymentOwnerSelect");
    if (payOwnerSel) {
      const prev = payOwnerSel.value || me.id;
      payOwnerSel.innerHTML = ownerOpts;
      if (owners.some((o) => o.id === prev)) payOwnerSel.value = prev;
      if (!paymentFilled) {
        paymentEditor.fill(latestProfMap[payOwnerSel.value] || me);
        paymentFilled = true;
      }
    }

    renderUsers();
    renderRooms();
    renderReports();
    switchTab(activeTab);
  };

  // ── create user ──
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

    showToast(t("userCreated"));
    const loginUrl = new URL("login.html", location.href).href;
    const text = `${t("brand")}\n${t("loginUrl")}: ${loginUrl}\n${t("username")}: ${toUsername(email)}\n${t("passwordShort")}: ${password}\n${t("role")} ${t("role_" + role)}`;
    document.getElementById("credBox").innerHTML = `
      <div class="cred-card">
        <div class="cred-head">${icon("check", 16)}<strong>${esc(t("userCreated"))}</strong> <span>${esc(t("sendCredentials"))}</span></div>
        <pre class="cred">${esc(text)}</pre>
        <button class="btn sm" id="copyCred" type="button">${icon("copy", 14)}<span>${esc(t("copy"))}</span></button>
      </div>`;
    document.getElementById("copyCred").onclick = async () => {
      try { await navigator.clipboard.writeText(text); showToast(t("copied")); } catch { /* ignore */ }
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
    else showToast(t("saved"));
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
