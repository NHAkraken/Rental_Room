import { SUPABASE_URL, SUPABASE_ANON_KEY } from "./config.js";
import { dict } from "./i18n.js";

export const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const CITIES = ["phnom_penh", "siem_reap", "sihanoukville", "battambang", "kampot", "kampong_cham", "other"];
export const TYPES = ["studio", "single", "shared", "apartment", "house"];

// ── language ──
let lang = "en";
try { lang = localStorage.getItem("lang") || "en"; } catch {}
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
        <span class="logo-mark">🏠</span>
        <span data-i18n="brand"></span>
      </a>
      <nav>
        <span id="navUser"></span>
        <button id="langBtn" class="btn ghost sm" type="button">${lang === "en" ? "ខ្មែរ" : "EN"}</button>
        ${session ? `<button id="logoutBtn" class="btn sm" type="button" data-i18n="logout"></button>` : ""}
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
      <span class="avatar-sm">${esc(initial)}</span>
      <span class="nav-name">${esc(name)}</span>
      <span class="tag role-${esc(profile.role)}">${esc(t("role_" + profile.role))}</span>
    </span>`;
}
