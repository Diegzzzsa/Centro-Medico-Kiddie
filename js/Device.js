/**
 * device.js
 * Detecta el dispositivo desde el User-Agent del navegador.
 * Retorna un string como "iPhone · Safari" o "Samsung S23 · Chrome".
 * No pide permisos — el browser lo expone libre.
 */

window.Device = (() => {
  function detect() {
    const ua = navigator.userAgent;
    let os = "Otro";
    let br = "Otro";

    // Sistema operativo / modelo
    if (/iPhone/.test(ua))         os = "iPhone";
    else if (/iPad/.test(ua))      os = "iPad";
    else if (/Android/.test(ua)) {
      const m = ua.match(/Android [^;]+;\s*([^)]+)\)/);
      os = m ? m[1].trim() : "Android";
    }
    else if (/Windows/.test(ua))   os = "Windows";
    else if (/Macintosh/.test(ua)) os = "Mac";

    // Navegador
    if      (/CriOS/.test(ua))          br = "Chrome iOS";
    else if (/FxiOS/.test(ua))          br = "Firefox iOS";
    else if (/SamsungBrowser/.test(ua)) br = "Samsung Browser";
    else if (/EdgA?\//.test(ua))        br = "Edge";
    else if (/OPR\//.test(ua))          br = "Opera";
    else if (/Chrome\//.test(ua))       br = "Chrome";
    else if (/Safari\//.test(ua))       br = "Safari";
    else if (/Firefox\//.test(ua))      br = "Firefox";

    return `${os} · ${br}`;
  }

  return { info: detect() };
})();