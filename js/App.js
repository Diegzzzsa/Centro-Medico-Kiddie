/**
 * app.js
 * Lógica principal: flujo de pasos, validación, animaciones y estado.
 */

const App = (() => {

  // ── Estado ──────────────────────────────────────
  const state = {
    nombre:      "",
    sap:         "",
    currentStep: 0,
    direction:   "forward",   // "forward" | "back"
  };

  // ── Refs DOM ─────────────────────────────────────
  const $ = id => document.getElementById(id);

  const steps = {
    0: $("step0"),
    1: $("step1"),
    2: $("step2"),
    3: $("step3"),
    4: $("step4"),
  };

  const dots          = document.querySelectorAll(".dot");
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

  // ── Navegación entre pasos ────────────────────────
  function goTo(stepIndex, dir = "forward") {
    const current = steps[state.currentStep];
    const next    = steps[stepIndex];
    if (!next) return;

    state.direction  = dir;
    state.currentStep = stepIndex;

    // Clase de animación según dirección
    const animClass = dir === "forward" ? "anim-right" : "anim-left";

    // Oculta el actual
    current.classList.add("hidden");
    current.classList.remove("anim-right", "anim-left", "anim-fade");

    // Muestra el siguiente con animación
    next.classList.remove("hidden", "anim-right", "anim-left", "anim-fade");
    // Forzar reflow para que la animación arranque
    void next.offsetWidth;
    next.classList.add(stepIndex >= 2 ? "anim-fade" : animClass);

    // Actualiza dots (solo para pasos 0 y 1)
    updateDots(stepIndex);

    // Focus automático
    if (stepIndex === 0) inputNombre.focus();
    if (stepIndex === 1) inputSAP.focus();
  }

  function updateDots(stepIndex) {
    // Oculta dots en pasos de resultado
    progressDots.style.visibility = stepIndex <= 1 ? "visible" : "hidden";

    dots.forEach((dot, i) => {
      dot.classList.remove("active", "done");
      if (i < stepIndex)       dot.classList.add("done");
      else if (i === stepIndex) dot.classList.add("active");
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

    // Vibración sutil en móvil
    if (navigator.vibrate) navigator.vibrate(60);

    // Shake animation inline
    input.style.animation = "none";
    void input.offsetWidth;
    input.style.animation = "shake .3s ease";
  }

  function clearFieldError(input, errEl) {
    input.classList.remove("has-error");
    errEl.classList.remove("visible");
  }

  // ── Flujo principal ──────────────────────────────
  function onNombreContinue() {
    if (!validateNombre()) return;
    state.nombre = inputNombre.value.trim();
    goTo(1, "forward");
  }

  async function onSAPConfirm() {
    if (!validateSAP()) return;
    state.sap = inputSAP.value.trim();

    goTo(2, "forward"); // pantalla de verificando

    // Espera mínima para evitar flash
    const [result] = await Promise.all([
      API.buscar(state.nombre, state.sap, Device.info),
      wait(CONFIG.MIN_VERIFY_MS),
    ]);

    if (!result.encontrado) {
      goTo(4, "forward");
      return;
    }

    // Si ya confirmó antes, igual mostramos éxito
    if (!result.yaConfirmado) {
      await API.confirmar(result.fila, Device.info);
    }

    // Pantalla de éxito
    const hora = new Date().toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" });
    confirmedName.textContent = result.nombre;
    confirmedTime.textContent = hora;
    goTo(3, "forward");
  }

  function onBack() {
    clearFieldError(inputSAP, errSAP);
    goTo(0, "back");
  }

  function onRetry() {
    // Resetea todo
    inputNombre.value = "";
    inputSAP.value    = "";
    state.nombre      = "";
    state.sap         = "";
    clearFieldError(inputNombre, errNombre);
    clearFieldError(inputSAP, errSAP);
    goTo(0, "back");
  }

  // ── Helpers ──────────────────────────────────────
  function wait(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

  // ── Eventos ──────────────────────────────────────
  function bindEvents() {
    btnNombre.addEventListener("click", onNombreContinue);
    btnSAP.addEventListener("click", onSAPConfirm);
    btnBack.addEventListener("click", onBack);
    btnRetry.addEventListener("click", onRetry);

    inputNombre.addEventListener("keydown", e => {
      if (e.key === "Enter") onNombreContinue();
    });

    inputSAP.addEventListener("keydown", e => {
      if (e.key === "Enter") onSAPConfirm();
    });

    // Limpiar error al escribir
    inputNombre.addEventListener("input", () => clearFieldError(inputNombre, errNombre));
    inputSAP.addEventListener("input",    () => clearFieldError(inputSAP, errSAP));
  }

  // ── Init ─────────────────────────────────────────
  function init() {
    // Agrega keyframe de shake al document
    const style = document.createElement("style");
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

    bindEvents();
    inputNombre.focus();
  }

  return { init };
})();

// Arranca cuando el DOM está listo
document.addEventListener("DOMContentLoaded", App.init);