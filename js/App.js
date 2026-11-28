/**
 * app.js — flujo de pasos, validación, animaciones
 * Usa window.App para evitar conflictos si el script carga doble.
 */

window.App = (() => {

  const state = { nombre: "", sap: "", currentStep: 0 };

  const $ = id => document.getElementById(id);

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
  const btnNombre     = $("btnNombre");
  const btnSAP        = $("btnSAP");
  const btnBack       = $("btnBack");
  const btnRetry      = $("btnRetry");
  const confirmedName = $("confirmedName");
  const confirmedTime = $("confirmedTime");
  const progressDots  = $("progressDots");

  // ── Navegar entre pasos ──────────────────────────
  function goTo(stepIndex, dir = "forward") {
    const current = steps[state.currentStep];
    const next    = steps[stepIndex];
    if (!next) return;

    state.currentStep = stepIndex;

    const animClass = dir === "forward" ? "anim-right" : "anim-left";

    current.classList.add("hidden");
    current.classList.remove("anim-right", "anim-left", "anim-fade");

    next.classList.remove("hidden", "anim-right", "anim-left", "anim-fade");
    void next.offsetWidth; // forzar reflow
    next.classList.add(stepIndex >= 2 ? "anim-fade" : animClass);

    updateDots(stepIndex);
    updateSidebar(stepIndex);

    if (stepIndex === 0) inputNombre.focus();
    if (stepIndex === 1) inputSAP.focus();
  }

  // ── Dots móvil ──────────────────────────────────
  function updateDots(stepIndex) {
    progressDots.style.visibility = stepIndex <= 1 ? "visible" : "hidden";
    dots.forEach((dot, i) => {
      dot.classList.remove("active", "done");
      if (i < stepIndex)        dot.classList.add("done");
      else if (i === stepIndex) dot.classList.add("active");
    });
  }

  // ── Sidebar PC ──────────────────────────────────
  function updateSidebar(stepIndex) {
    sidebarSteps.forEach((el, i) => {
      el.classList.remove("active-step", "done");
      if      (stepIndex >= 3 && i === 2)     el.classList.add("done");
      else if (i === stepIndex && i <= 1)     el.classList.add("active-step");
      else if (i < stepIndex  && i <= 1)     el.classList.add("done");
    });
  }

  // ── Validación ───────────────────────────────────
  function validateNombre() {
    const val = inputNombre.value.trim();
    if (val.length < 2) {
      showFieldError(inputNombre, errNombre, "Ingresa tu nombre completo");
      return false;
    }
    clearFieldError(inputNombre, errNombre);
    return true;
  }

  function validateSAP() {
    const val = inputSAP.value.trim();
    if (!val) {
      showFieldError(inputSAP, errSAP, "Ingresa el código SAP");
      return false;
    }
    clearFieldError(inputSAP, errSAP);
    return true;
  }

  function showFieldError(input, errEl, msg) {
    input.classList.add("has-error");
    errEl.querySelector("span").textContent = msg;
    errEl.classList.add("visible");
    input.style.animation = "none";
    void input.offsetWidth;
    input.style.animation = "shake .3s ease";
    if (navigator.vibrate) navigator.vibrate(60);
  }

  function clearFieldError(input, errEl) {
    input.classList.remove("has-error");
    errEl.classList.remove("visible");
  }

  // ── Flujo ────────────────────────────────────────
  function onNombreContinue() {
    if (!validateNombre()) return;
    state.nombre = inputNombre.value.trim();
    goTo(1, "forward");
  }

  async function onSAPConfirm() {
    if (!validateSAP()) return;
    state.sap = inputSAP.value.trim();

    goTo(2, "forward");

    try {
      const deviceInfo = window.Device ? window.Device.info : "Desconocido";

      const [result] = await Promise.all([
        window.API.buscar(state.nombre, state.sap, deviceInfo),
        wait(window.CONFIG.MIN_VERIFY_MS),
      ]);

      if (!result.encontrado) {
        goTo(4, "forward");
        return;
      }

      if (!result.yaConfirmado) {
        await window.API.confirmar(result.fila, deviceInfo);
      }

      const hora = new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
      confirmedName.textContent = result.nombre;
      confirmedTime.textContent = hora;
      goTo(3, "forward");

    } catch (err) {
      console.error("Error en confirmación:", err);
      goTo(4, "forward");
    }
  }

  function onBack() {
    clearFieldError(inputSAP, errSAP);
    goTo(0, "back");
  }

  function onRetry() {
    inputNombre.value = "";
    inputSAP.value    = "";
    state.nombre      = "";
    state.sap         = "";
    clearFieldError(inputNombre, errNombre);
    clearFieldError(inputSAP, errSAP);
    goTo(0, "back");
  }

  function wait(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  // ── Eventos ──────────────────────────────────────
  function bindEvents() {
    btnNombre.addEventListener("click", onNombreContinue);
    btnSAP.addEventListener("click", onSAPConfirm);
    btnBack.addEventListener("click", onBack);
    btnRetry.addEventListener("click", onRetry);

    inputNombre.addEventListener("keydown", e => { if (e.key === "Enter") onNombreContinue(); });
    inputSAP.addEventListener("keydown",    e => { if (e.key === "Enter") onSAPConfirm(); });

    inputNombre.addEventListener("input", () => clearFieldError(inputNombre, errNombre));
    inputSAP.addEventListener("input",    () => clearFieldError(inputSAP, errSAP));
  }

  // ── Init ─────────────────────────────────────────
  function init() {
    // Keyframe shake
    if (!document.getElementById("kk-shake-style")) {
      const style = document.createElement("style");
      style.id = "kk-shake-style";
      style.textContent = `
        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20%      { transform: translateX(-6px); }
          40%      { transform: translateX(6px); }
          60%      { transform: translateX(-4px); }
          80%      { transform: translateX(4px); }
        }
      `;
      document.head.appendChild(style);
    }

    updateSidebar(0);
    bindEvents();
    inputNombre.focus();
  }

  return { init };
})();

document.addEventListener("DOMContentLoaded", () => {
  // Evita doble init si el script cargó dos veces
  if (window.__kkAppInited) return;
  window.__kkAppInited = true;
  window.App.init();
});