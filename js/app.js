/* ============================================================
   Mapas Campo Digital — Orquestación de la interfaz
   ============================================================ */
(function () {
  "use strict";

  const $ = (id) => document.getElementById(id);
  let hasMap = false;

  document.addEventListener("DOMContentLoaded", () => {
    Board.init();

    const input = $("ideaInput");
    const empty = $("empty");
    const hud = $("hud");

    /* ---- generar ---- */
    function generate(text) {
      const idea = (text != null ? text : input.value).trim();
      if (!idea) {
        toast("✏️ Escribe una idea para empezar");
        input.focus();
        return;
      }
      input.value = idea;
      const map = IdeaEngine.generate(idea);
      empty.hidden = true;
      Board.render(map);
      hasMap = true;
      hud.hidden = false;
      $("hudText").textContent = `${map.domain.icon} ${map.domain.label} · ${map.categories.length} categorías`;
      toast("✨ Mapa generado");
    }

    $("generateBtn").addEventListener("click", () => generate());
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") generate(); });

    $("emptyCta").addEventListener("click", () => {
      const samples = [
        "App para pasear perros",
        "Tienda online de café artesanal",
        "Canal de YouTube de ciencia",
        "Lanzar un podcast sobre finanzas personales",
      ];
      generate(samples[Math.floor(Math.random() * samples.length)]);
    });

    document.querySelectorAll(".chip").forEach((chip) => {
      chip.addEventListener("click", () => generate(chip.textContent));
    });

    /* ---- tema ---- */
    $("themeBtn").addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme");
      const next = cur === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      $("themeBtn").textContent = next === "light" ? "☀️" : "🌙";
    });

    /* ---- zoom ---- */
    $("zoomIn").addEventListener("click", () => Board.zoomBy(1.18));
    $("zoomOut").addEventListener("click", () => Board.zoomBy(0.85));
    $("zoomReset").addEventListener("click", () => Board.fit());

    /* ---- añadir nodo manual ---- */
    $("addNodeBtn").addEventListener("click", () => {
      if (!hasMap) { toast("⚠️ Primero genera un mapa"); return; }
      Board.addCategory();
      toast("➕ Nodo añadido · edita su título y tarjetas");
    });

    /* ---- menú exportar ---- */
    const menu = $("exportMenu");
    $("exportBtn").addEventListener("click", (e) => {
      e.stopPropagation();
      menu.classList.toggle("open");
    });
    document.addEventListener("click", () => menu.classList.remove("open"));

    menu.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", async () => {
        menu.classList.remove("open");
        if (!hasMap) { toast("⚠️ Primero genera un mapa"); return; }
        const type = btn.getAttribute("data-export");
        try {
          if (type === "json") {
            Exporter.toJSON(Board.getState());
            toast("🧩 JSON descargado");
            return;
          }
          showOverlay(type === "pdf" ? "Generando PDF…" : "Generando imagen…");
          await new Promise((r) => setTimeout(r, 60));
          if (type === "png") { await Exporter.toPNG(Board.getState(), Board.getTheme()); toast("🖼️ Imagen descargada"); }
          if (type === "pdf") { await Exporter.toPDF(Board.getState(), Board.getTheme()); toast("📄 PDF descargado"); }
        } catch (err) {
          console.error(err);
          toast("❌ Error al exportar: " + err.message);
        } finally {
          hideOverlay();
        }
      });
    });

    /* ---- utilidades UI ---- */
    let toastTimer;
    function toast(msg) {
      const t = $("toast");
      t.textContent = msg;
      t.hidden = false;
      requestAnimationFrame(() => t.classList.add("show"));
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => {
        t.classList.remove("show");
        setTimeout(() => (t.hidden = true), 300);
      }, 2400);
    }
    function showOverlay(text) { $("overlayText").textContent = text; $("overlay").hidden = false; }
    function hideOverlay() { $("overlay").hidden = true; }

    window.addEventListener("resize", () => { if (hasMap) Board.fit(true); });
    input.focus();
  });
})();
