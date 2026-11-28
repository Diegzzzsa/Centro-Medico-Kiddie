/**
 * api.js
 * Capa de comunicación con Apps Script.
 * Todas las llamadas al backend pasan por aquí.
 */

window.API = (() => {

  async function call(params) {
    const url = new URL(CONFIG.APPS_SCRIPT_URL);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));

    const res = await fetch(url.toString(), { redirect: "follow" });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    return data;
  }

  /**
   * Busca una persona por nombre y/o SAP.
   * @returns {{ encontrado, fila, nombre, yaConfirmado, hora }}
   */
  async function buscar(nombre, sap, dispositivo) {
    return call({
      action:      "buscar",
      nombre,
      sap,
      dispositivo,
    });
  }

  /**
   * Confirma la llegada marcando la fila en el Sheet.
   * @returns {{ ok, hora }}
   */
  async function confirmar(fila, dispositivo) {
    return call({
      action:      "confirmar",
      fila,
      dispositivo,
    });
  }

  return { buscar, confirmar };
})();