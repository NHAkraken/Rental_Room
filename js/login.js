import { sb, t, applyI18n, renderNav, esc, icon, timeGreeting, formatClockNow, toEmail } from "./common.js";

const app = document.getElementById("app");
const msgBox = (el, cls, text) =>
  (el.innerHTML = text ? `<div class="msg ${cls}">${icon(cls === "err" ? "alert" : "check", 16)}<span>${esc(text)}</span></div>` : "");

try {
  const session = await renderNav();
  if (session) location.replace("dashboard.html");
  else showLogin();
} catch (err) {
  console.error(err);
  app.innerHTML = `<div class="msg err">${esc(err.message || t("error"))}</div>`;
}

function showLogin() {
  const { time, date } = formatClockNow();
  app.innerHTML = `
  <div class="login-wrap">
    <div class="login-shell">
      <div class="login-sky">
        <div class="sky-bokeh" aria-hidden="true">
          <span style="left:12%;top:22%;width:5px;height:5px"></span>
          <span style="left:32%;top:70%;width:6px;height:6px"></span>
          <span style="left:65%;top:24%;width:5px;height:5px"></span>
          <span style="left:84%;top:66%;width:7px;height:7px"></span>
        </div>
        <div class="login-sky-greet">${esc(timeGreeting().replace(",", ""))}! ❤️</div>
        <div class="sky-clock-row" style="justify-content:center;margin-top:6px">
          <span class="sky-time">${esc(time)}</span>
          <span class="sky-date-pill">${esc(date)}</span>
        </div>
      </div>

      <div class="login-body">
        <div class="login-hero">
          <span class="qa-orb orb-purple" style="margin: -42px auto 10px; border: 4px solid #fff">${icon("home", 24)}</span>
          <h1 class="login-title" data-i18n="login"></h1>
          <p class="muted login-sub" data-i18n="loginSubtitle"></p>
        </div>

        <form id="authForm" class="stack" style="gap:15px">
          <label class="field">
            <span data-i18n="username"></span>
            <div class="input-icon-wrap">
              <span class="input-ico">${icon("user", 16)}</span>
              <input name="username" type="text" required autocomplete="username" autocapitalize="none" data-i18n-placeholder="username">
            </div>
          </label>
          <label class="field">
            <span data-i18n="passwordShort"></span>
            <div class="input-icon-wrap">
              <span class="input-ico">${icon("lock", 16)}</span>
              <input name="password" id="pwField" type="password" required autocomplete="current-password" data-i18n-placeholder="passwordShort">
              <button type="button" class="pw-toggle" id="pwToggle" aria-label="${esc(t("showPw"))}">${icon("eye", 16)}</button>
            </div>
          </label>
          <div id="authMsg"></div>
          <button class="btn btn-lg" type="submit" data-i18n="login"></button>
        </form>

        <div class="login-foot">
          ${icon("shield", 14)}
          <span data-i18n="contactAdmin"></span>
        </div>
      </div>
    </div>
  </div>`;
  applyI18n(app);

  const pwField = document.getElementById("pwField");
  const pwToggle = document.getElementById("pwToggle");
  pwToggle.onclick = () => {
    const show = pwField.type === "password";
    pwField.type = show ? "text" : "password";
    pwToggle.innerHTML = icon(show ? "eyeOff" : "eye", 16);
    pwToggle.setAttribute("aria-label", t(show ? "hidePw" : "showPw"));
  };

  document.getElementById("authForm").onsubmit = async (e) => {
    e.preventDefault();
    const msg = document.getElementById("authMsg");
    const btn = e.target.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = t("signingIn");
    msg.innerHTML = "";
    const { error } = await sb.auth.signInWithPassword({
      email: toEmail(e.target.username.value),
      password: e.target.password.value,
    });
    if (error) {
      msgBox(msg, "err", error.message);
      btn.disabled = false;
      btn.textContent = t("login");
      return;
    }
    location.replace("dashboard.html");
  };
}
