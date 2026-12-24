import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { dict } from "./i18n.js";

export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const CITIES = ["phnom_penh", "siem_reap", "sihanoukville", "battambang", "kampot", "kampong_cham", "other"];
export const TYPES = ["studio", "single", "shared", "apartment", "house"];

// ── language ──
let lang = "en";
try { lang = localStorage.getItem("lang") || "en"; } catch {}
export const getLang = () => lang;
export const t = (k) => (dict[lang] && dict[lang][k]) || dict.en[k] || k;

export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll("[data-i18n-placeholder]").forEach((el) => (el.placeholder = t(el.dataset.i18nPlaceholder)));
}

function setLang(l) {
  try { localStorage.setItem("lang", l); } catch {}
  location.reload();
}

// ── crisp inline SVG icons ──
const ICON_PATHS = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4.5v-6h3v6H18a1 1 0 0 0 1-1V9.5"/>',
  door: '<path d="M5 21h14"/><path d="M7 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><circle cx="14" cy="12" r="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 19c-6.5 0-10-7-10-7a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 5c6.5 0 10 7 10 7a18.5 18.5 0 0 1-2.16 3.19"/><line x1="2" y1="2" x2="22" y2="22"/>',
  pin: '<path d="M20 10c0 5.5-8 12-8 12S4 15.5 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  bolt: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  drop: '<path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/><path d="M6 12h.01M18 12h.01"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 19h2v2h-2zM19 14h2v2h-2z"/>',
  alert: '<path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  chevron: '<polyline points="6 9 12 15 18 9"/>',
  bell: '<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  sparkle: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/>',
};

export const icon = (name, size = 16) =>
  `<svg class="ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] || ""}</svg>`;

// ── greeting & live clock helpers ──
export function timeGreeting() {
  const h = new Date().getHours();
  if (h < 12) return t("goodMorning");
  if (h < 18) return t("goodAfternoon");
  return t("goodEvening");
}

export function formatClockNow() {
  const now = new Date();
  const loc = lang === "km" ? "km-KH" : "en-GB";
  const time = now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  const date = now.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return { time, date };
}

// ── toast notification ──
export function showToast(text, type = "okk") {
  if (!text) return;
  let host = document.getElementById("toastHost");
  if (!host) {
    host = document.createElement("div");
    host.id = "toastHost";
    host.className = "toast-host";
    document.body.appendChild(host);
  }
  const item = document.createElement("div");
  item.className = `toast toast-${type}`;
  item.innerHTML = `${icon(type === "err" ? "alert" : "check", 16)}<span>${esc(text)}</span>`;
  host.appendChild(item);
  requestAnimationFrame(() => item.classList.add("is-visible"));
  setTimeout(() => {
    item.classList.remove("is-visible");
    setTimeout(() => item.remove(), 220);
  }, 2600);
}

// ── helpers ──
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export const options = (arr, prefix) =>
  arr.map((v) => `<option value="${v}">${esc(t(prefix + v))}</option>`).join("");

export const money = (n) => "$" + Number(n || 0).toLocaleString("en-US", { maximumFractionDigits: 2 });
export const riel = (n) => Math.round(Number(n || 0)).toLocaleString("en-US") + " ៛";

// username -> internal email (Supabase Auth needs an email). Real emails still work.
export const USER_DOMAIN = "room.local";
export const toEmail = (u) => { u = String(u).trim().toLowerCase(); return !u ? "" : (u.includes("@") ? u : u + "@" + USER_DOMAIN); };
export const toUsername = (e) => String(e || "").replace(new RegExp("@" + USER_DOMAIN + "$"), "");

export const todayIso = () => {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

export const fmtShortDate = (s) => {
  if (!s) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s));
  const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(s);
  if (Number.isNaN(d.getTime())) return String(s);
  return d.toLocaleDateString(lang === "km" ? "km-KH" : "en-US", { year: "numeric", month: "short", day: "numeric" });
};

export const PROFILE_COLS = "id,email,role,payment_bank,payment_account_name,payment_account_number,payment_qr_text,payment_qr_image";

export async function getProfile(user) {
  const { data, error } = await sb.from("profiles").select(PROFILE_COLS).eq("id", user.id).maybeSingle();
  if (error) throw error;
  if (!data) console.warn("No profile row for auth user", user.id, user.email);
  return data;
}

// ── header / nav ── returns the current session (or null)
export async function renderNav() {
  const { data } = await sb.auth.getSession();
  const session = data.session;
  document.getElementById("nav").innerHTML = `
    <div class="container nav-inner">
      <a class="logo" href="dashboard.html">
        <span class="logo-mark">${icon("home", 18)}</span>
        <span class="logo-text" data-i18n="brand"></span>
      </a>
      <nav>
        <span id="navUser"></span>
        <button id="langBtn" class="pill-action" type="button">${icon("globe", 14)}<span>${lang === "en" ? "ខ្មែរ" : "EN"}</span></button>
        ${session ? `<button id="logoutBtn" class="pill-action" type="button">${icon("logout", 14)}<span data-i18n="logout"></span></button>` : ""}
      </nav>
    </div>`;
  document.getElementById("langBtn").onclick = () => setLang(lang === "en" ? "km" : "en");
  const lo = document.getElementById("logoutBtn");
  if (lo) lo.onclick = async () => { await sb.auth.signOut(); location.href = "login.html"; };
  const foot = document.getElementById("foot");
  if (foot) foot.innerHTML = `<div class="container" data-i18n="footer"></div>`;
  applyI18n();
  return session;
}

export function setNavUser(profile) {
  const el = document.getElementById("navUser");
  if (!el || !profile) return;
  const name = toUsername(profile.email);
  const initial = (name[0] || "?").toUpperCase();
  el.innerHTML = `
    <span class="nav-user">
      <span class="avatar-sm avatar-${esc(profile.role)}">${esc(initial)}</span>
      <span class="nav-name">${esc(name)}</span>
      <span class="tag role-${esc(profile.role)}">${esc(t("role_" + profile.role))}</span>
    </span>`;
}
