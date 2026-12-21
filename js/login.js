import { sb, t, applyI18n, renderNav, esc, toEmail } from "./common.js";

const app = document.getElementById("app");
const msgBox = (el, cls, text) => (el.innerHTML = text ? `<div class="msg ${cls}">${esc(text)}</div>` : "");

try {
  const session = await renderNav();
  if (session) location.replace("dashboard.html");
  else showLogin();
} catch (err) {
  console.error(err);
  app.innerHTML = `<div class="msg err">${esc(err.message || t("error"))}</div>`;
}

// No public sign-up: accounts are created by the admin.
function showLogin() {
  app.innerHTML = `
  <div class="login-wrap">
    <div class="panel narrow login-card">
      <div class="login-hero">
        <div class="brand-icon">🏠</div>
        <h2 data-i18n="login"></h2>
        <p class="muted" style="margin:4px 0 0" data-i18n="brand"></p>
      </div>
      <form id="authForm" class="stack" style="gap:14px">
        <label class="field"><span data-i18n="username"></span>
          <input name="username" type="text" required autocomplete="username" autocapitalize="none"></label>
        <label class="field"><span data-i18n="passwordShort"></span>
          <input name="password" type="password" required autocomplete="current-password"></label>
        <div id="authMsg"></div>
        <button class="btn btn-lg" type="submit" data-i18n="login"></button>
      </form>
      <p class="muted" style="text-align:center;margin:16px 0 0" data-i18n="contactAdmin"></p>
    </div>
  </div>`;
  applyI18n(app);

  document.getElementById("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const msg = document.getElementById("authMsg");
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;
    msg.innerHTML = "";
    const { error } = await sb.auth.signInWithPassword({
      email: toEmail(e.target.username.value),
      password: e.target.password.value,
    });
    if (error) { msgBox(msg, "err", error.message); btn.disabled = false; return; }
    location.replace("dashboard.html");
  };
}
