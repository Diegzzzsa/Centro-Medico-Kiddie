/**
 * main.js — todo en un solo archivo
 * Config + Device + API + App
 */

// ═══════════════════════════════════════
// CONFIGURACIÓN
// ═══════════════════════════════════════
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbzftTqz_m7cHBMZVPUcYhNUuBe8vaTZuXk-TMsaZR_V45302R2U-N9GoCRGArDSj34c/exec";
const MIN_VERIFY_MS   = 900;

// ═══════════════════════════════════════
// DETECCIÓN DE DISPOSITIVO
// ═══════════════════════════════════════
function detectDevice() {
  const ua = navigator.userAgent;
  let os = "Otro", br = "Otro";

  if      (/iPhone/.test(ua))          os = "iPhone";
  else if (/iPad/.test(ua))            os = "iPad";
  else if (/Android/.test(ua)) {
    const m = ua.match(/Android [^;]+;\s*([^)]+)\)/);
    os = m ? m[1].trim() : "Android";
  }
  else if (/Windows/.test(ua))         os = "Windows";
  else if (/Macintosh/.test(ua))       os = "Mac";

  if      (/CriOS/.test(ua))           br = "Chrome iOS";
  else if (/FxiOS/.test(ua))           br = "Firefox iOS";
  else if (/SamsungBrowser/.test(ua))  br = "Samsung Browser";
  else if (/EdgA?\//.test(ua))         br = "Edge";
  else if (/Chrome\//.test(ua))        br = "Chrome";
  else if (/Safari\//.test(ua))        br = "Safari";
  else if (/Firefox\//.test(ua))       br = "Firefox";

  return `${os} · ${br}`;
}

// ═══════════════════════════════════════
// API — llamadas al Apps Script
// ═══════════════════════════════════════
async function apiFetch(params) {
  const url = new URL(APPS_SCRIPT_URL);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString(), { redirect: "follow" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

function apiBuscar(nombre, sap, dispositivo) {
  return apiFetch({ action: "buscar", nombre, sap, dispositivo });
}

function apiConfirmar(fila, dispositivo) {
  return apiFetch({ action: "confirmar", fila, dispositivo });
}

// ═══════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));

// ═══════════════════════════════════════
// APP — flujo de pasos
// ═══════════════════════════════════════
document.addEventListener("DOMContentLoaded", () => {

  // Inyectar keyframe shake
  const shakeStyle = document.createElement("style");
  shakeStyle.textContent = `
    @keyframes shake {
      0%,100% { transform: translateX(0); }
      20%     { transform: translateX(-6px); }
      40%     { transform: translateX(6px); }
      60%     { transform: translateX(-4px); }
      80%     { transform: translateX(4px); }
    }
  `;
  document.head.appendChild(shakeStyle);

  // ── Estado ──────────────────────────
  const state = { nombre: "", sap: "", currentStep: 0 };
  const device = detectDevice();

  // ── Refs DOM ────────────────────────
  const steps = {
    0: $("step0"), 1: $("step1"),
    2: $("step2"), 3: $("step3"), 4: $("step4"),
  };
  const dots          = document.querySelectorAll(".dot");
  const sidebarSteps  = document.querySelectorAll(".sidebar-step");
  const inputNombre   = $("inputNombre");
  const inputSAP      = $("inputSAP");
  const errNombre     = $("errNombre");
  const errSAP        = $("errSAP");
  const progressDots  = $("progressDots");

  // ── Navegación ──────────────────────
  function goTo(idx, dir = "forward") {
    const current = steps[state.currentStep];
    const next    = steps[idx];
    if (!next) return;

    state.currentStep = idx;

    current.classList.add("hidden");
    current.classList.remove("anim-right", "anim-left", "anim-fade");

    next.classList.remove("hidden", "anim-right", "anim-left", "anim-fade");
    void next.offsetWidth;
    next.classList.add(idx >= 2 ? "anim-fade" : (dir === "forward" ? "anim-right" : "anim-left"));

    // Dots móvil
    progressDots.style.visibility = idx <= 1 ? "visible" : "hidden";
    dots.forEach((d, i) => {
      d.classList.remove("active", "done");
      if      (i < idx)  d.classList.add("done");
      else if (i === idx) d.classList.add("active");
    });

    // Sidebar PC
    sidebarSteps.forEach((el, i) => {
      el.classList.remove("active-step", "done");
      if      (idx >= 3 && i === 2)    el.classList.add("done");
      else if (i === idx && i <= 1)    el.classList.add("active-step");
      else if (i < idx  && i <= 1)    el.classList.add("done");
    });

    if (idx === 0) inputNombre.focus();
    if (idx === 1) inputSAP.focus();
  }

  // ── Validación ──────────────────────
  function showErr(input, errEl, msg) {
    input.classList.add("has-error");
    errEl.querySelector("span").textContent = msg;
    errEl.classList.add("visible");
    input.style.animation = "none";
    void input.offsetWidth;
    input.style.animation = "shake .3s ease";
    if (navigator.vibrate) navigator.vibrate(60);
  }

  function clearErr(input, errEl) {
    input.classList.remove("has-error");
    errEl.classList.remove("visible");
  }

  // ── Paso 1: Nombre ───────────────────
  function onNombreContinue() {
    const val = inputNombre.value.trim();
    if (val.length < 2) { showErr(inputNombre, errNombre, "Ingresa tu nombre completo"); return; }
    clearErr(inputNombre, errNombre);
    state.nombre = val;
    goTo(1, "forward");
  }

  // ── Paso 2: SAP + confirm ────────────
  async function onSAPConfirm() {
    const val = inputSAP.value.trim();
    if (!val) { showErr(inputSAP, errSAP, "Ingresa el código SAP"); return; }
    clearErr(inputSAP, errSAP);
    state.sap = val;

    goTo(2, "forward"); // pantalla verificando

    try {
      const [result] = await Promise.all([
        apiBuscar(state.nombre, state.sap, device),
        wait(MIN_VERIFY_MS),
      ]);

      if (!result.encontrado) { goTo(4, "forward"); return; }

      if (!result.yaConfirmado) {
        await apiConfirmar(result.fila, device);
      }

      $("confirmedName").textContent = result.nombre;
      $("confirmedTime").textContent = new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
      goTo(3, "forward");

    } catch (err) {
      console.error("Error:", err);
      goTo(4, "forward");
    }
  }

  // ── Eventos ──────────────────────────
  $("btnNombre").addEventListener("click", onNombreContinue);
  $("btnSAP")   .addEventListener("click", onSAPConfirm);
  $("btnBack")  .addEventListener("click", () => { clearErr(inputSAP, errSAP); goTo(0, "back"); });
  $("btnRetry") .addEventListener("click", () => {
    inputNombre.value = ""; inputSAP.value = "";
    state.nombre = ""; state.sap = "";
    clearErr(inputNombre, errNombre);
    clearErr(inputSAP, errSAP);
    goTo(0, "back");
  });

  inputNombre.addEventListener("keydown", e => { if (e.key === "Enter") onNombreContinue(); });
  inputSAP   .addEventListener("keydown", e => { if (e.key === "Enter") onSAPConfirm(); });
  inputNombre.addEventListener("input", () => clearErr(inputNombre, errNombre));
  inputSAP   .addEventListener("input", () => clearErr(inputSAP, errSAP));

  // ── Init ─────────────────────────────
  goTo(0);
  inputNombre.focus();
});