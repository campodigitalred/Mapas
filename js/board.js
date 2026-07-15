/* ============================================================
   Mapas Campo Digital — Tablero interactivo
   Nodos arrastrables, paneo, zoom y conexiones SVG en vivo.
   ============================================================ */
(function (global) {
  "use strict";

  const SVGNS = "http://www.w3.org/2000/svg";
  const CENTER_X = 1900, CENTER_Y = 1300;

  const Board = {
    stage: null, board: null, nodesEl: null, linksEl: null,
    state: { nodes: [] },
    zoom: 1, panX: 0, panY: 0,
    _z: 0,

    init() {
      this.stage = document.getElementById("stage");
      this.board = document.getElementById("board");
      this.nodesEl = document.getElementById("nodes");
      this.linksEl = document.getElementById("links");
      this._bindPan();
    },

    /* ---------- construir mapa desde datos ---------- */
    render(map) {
      this.state.nodes = [];
      this.nodesEl.innerHTML = "";
      this.linksEl.innerHTML = "";

      // Nodo central
      this.state.nodes.push({ id: "center", type: "center", x: 0, y: 0, data: map });
      // Categorías
      map.categories.forEach((c) => {
        this.state.nodes.push({ id: "cat-" + c.key, type: "category", x: 0, y: 0, data: c });
      });

      // Crear DOM
      for (const n of this.state.nodes) {
        const el = n.type === "center" ? this._centerEl(n) : this._categoryEl(n);
        n.el = el;
        this.nodesEl.appendChild(el);
      }

      // Medir y posicionar
      requestAnimationFrame(() => {
        this._measure();
        this._layout();
        this._applyAll();
        this.drawLinks();
        this.fit(true);
      });
    },

    _measure() {
      for (const n of this.state.nodes) {
        n.w = n.el.offsetWidth;
        n.h = n.el.offsetHeight;
      }
    },

    _layout() {
      const center = this.state.nodes.find((n) => n.type === "center");
      const cats = this.state.nodes.filter((n) => n.type === "category");
      center.x = CENTER_X - center.w / 2;
      center.y = CENTER_Y - center.h / 2;

      const leftKeys = ["objetivos", "prioridades", "riesgos"];
      const left = [], right = [];
      cats.forEach((c) => (leftKeys.includes(c.data.key) ? left : right).push(c));

      const GAP = 30;
      const colGapX = 380;
      layoutColumn.call(this, left, CENTER_X - colGapX - 288, -1);
      layoutColumn.call(this, right, CENTER_X + colGapX, 1);

      function layoutColumn(col, x, dir) {
        const total = col.reduce((s, n) => s + n.h, 0) + GAP * (col.length - 1);
        let y = CENTER_Y - total / 2;
        for (const n of col) {
          n.x = x;
          n.y = y;
          y += n.h + GAP;
        }
      }
    },

    _applyAll() {
      for (const n of this.state.nodes) this._apply(n);
    },
    _apply(n) {
      n.el.style.left = n.x + "px";
      n.el.style.top = n.y + "px";
    },

    /* ---------- nodo central ---------- */
    _centerEl(n) {
      const m = n.data;
      const el = document.createElement("div");
      el.className = "node node-center";
      const kw = (m.keywords || []).slice(0, 4).map((k) => `<span>#${k}</span>`).join("");
      el.innerHTML =
        `<div class="center-pad" data-drag>
          <div class="center-tag">Idea central</div>
          <h2>${escapeHtml(m.idea)}</h2>
          <span class="center-domain">${m.domain.icon} ${escapeHtml(m.domain.label)}</span>
          ${kw ? `<div class="kw">${kw}</div>` : ""}
        </div>`;
      this._makeDraggable(n, el.querySelector("[data-drag]"));
      return el;
    },

    /* ---------- nodo de categoría ---------- */
    _categoryEl(n) {
      const c = n.data;
      const el = document.createElement("div");
      el.className = "node node-cat";
      el.style.setProperty("--c1", c.color);
      el.style.setProperty("--c2", shade(c.color));

      const head = document.createElement("div");
      head.className = "cat-head";
      head.setAttribute("data-drag", "");
      head.innerHTML =
        `<div class="cat-ico">${c.icon}</div>
         <div class="cat-title" contenteditable="true" spellcheck="false" title="Clic para editar">${escapeHtml(c.label)}</div>
         <div class="cat-count">${c.items.length}</div>
         <button class="cat-toggle" title="Contraer/expandir">–</button>
         <button class="cat-del" title="Eliminar nodo">✕</button>`;

      const body = document.createElement("div");
      body.className = "cat-body";
      c.items.forEach((it) => body.appendChild(this._itemEl(n, it)));
      const addBtn = document.createElement("button");
      addBtn.className = "cat-add";
      addBtn.innerHTML = "＋ Añadir tarjeta";
      addBtn.addEventListener("pointerdown", (e) => e.stopPropagation());
      addBtn.addEventListener("click", (e) => { e.stopPropagation(); this.addItem(n); });
      body.appendChild(addBtn);

      el.appendChild(head);
      el.appendChild(body);

      // título editable → actualiza datos
      const titleEl = head.querySelector(".cat-title");
      titleEl.addEventListener("pointerdown", (e) => e.stopPropagation());
      titleEl.addEventListener("input", () => { c.label = titleEl.textContent.trim(); });
      titleEl.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); titleEl.blur(); } });

      // toggle contraer
      const toggle = head.querySelector(".cat-toggle");
      toggle.addEventListener("pointerdown", (e) => e.stopPropagation());
      toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        el.classList.toggle("collapsed");
        toggle.textContent = el.classList.contains("collapsed") ? "+" : "–";
        requestAnimationFrame(() => { n.h = el.offsetHeight; this.drawLinks(); });
      });

      // eliminar nodo
      const del = head.querySelector(".cat-del");
      del.addEventListener("pointerdown", (e) => e.stopPropagation());
      del.addEventListener("click", (e) => { e.stopPropagation(); this.deleteNode(n); });

      this._makeDraggable(n, head);
      return el;
    },

    _itemEl(n, it) {
      const c = n.data;
      const el = document.createElement("div");
      el.className = "item";
      el.style.setProperty("--c1", c.color);
      el.style.setProperty("--c2", shade(c.color));

      const badge = it.badge
        ? `<span class="badge ${it.badgeType === "money" ? "money" : normBadge(it.badge)}">${escapeHtml(it.badge)}</span>`
        : "";
      el.innerHTML =
        `<span class="item-dot"></span>
         <div class="item-main">
           ${it.tag ? `<span class="item-tag">${escapeHtml(it.tag)}</span>` : ""}
           <div class="item-text" contenteditable="true" spellcheck="false">${escapeHtml(it.text)}</div>
           ${it.sub ? `<div class="item-sub">${escapeHtml(it.sub)}</div>` : ""}
         </div>
         ${badge}
         <button class="item-del" title="Eliminar tarjeta">✕</button>`;

      const textEl = el.querySelector(".item-text");
      textEl.addEventListener("input", () => {
        it.text = textEl.textContent.trim();
        if (this._h(n)) this.drawLinks();
      });
      el.querySelector(".item-del").addEventListener("click", (e) => {
        e.stopPropagation();
        this.deleteItem(n, it, el);
      });
      return el;
    },

    /* ---------- añadir / eliminar nodos e items ---------- */
    _h(n) { const h = n.el.offsetHeight; if (h !== n.h) { n.h = h; return true; } return false; },
    _recount(n) {
      const cnt = n.el.querySelector(".cat-count");
      if (cnt) cnt.textContent = n.data.items.length;
    },

    addItem(n) {
      const it = { text: "Nueva tarjeta" };
      n.data.items.push(it);
      const addBtn = n.el.querySelector(".cat-add");
      const itemEl = this._itemEl(n, it);
      n.el.querySelector(".cat-body").insertBefore(itemEl, addBtn);
      this._recount(n);
      requestAnimationFrame(() => {
        this._h(n); this.drawLinks();
        const t = itemEl.querySelector(".item-text");
        t.focus();
        const r = document.createRange(); r.selectNodeContents(t);
        const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      });
    },

    deleteItem(n, it, el) {
      const i = n.data.items.indexOf(it);
      if (i > -1) n.data.items.splice(i, 1);
      el.remove();
      this._recount(n);
      requestAnimationFrame(() => { this._h(n); this.drawLinks(); });
    },

    deleteNode(n) {
      const i = this.state.nodes.indexOf(n);
      if (i > -1) this.state.nodes.splice(i, 1);
      n.el.style.transition = "opacity .2s, transform .2s";
      n.el.style.opacity = "0";
      n.el.style.transform = "scale(.85)";
      setTimeout(() => { n.el.remove(); this.drawLinks(); }, 200);
    },

    addCategory(opts) {
      opts = opts || {};
      const palette = ["#3b82f6", "#8b5cf6", "#f59e0b", "#ef4444", "#10b981", "#14b8a6", "#ec4899", "#0ea5e9", "#84cc16"];
      const color = opts.color || palette[Math.floor(Math.random() * palette.length)];
      const c = {
        key: "custom-" + Date.now(),
        label: opts.label || "Nuevo nodo",
        icon: opts.icon || "📌",
        color,
        items: opts.items || [{ text: "Escribe aquí tu primera idea…" }],
        custom: true,
      };
      const node = { id: c.key, type: "category", x: 0, y: 0, data: c };
      this.state.nodes.push(node);
      node.el = this._categoryEl(node);
      this.nodesEl.appendChild(node.el);

      requestAnimationFrame(() => {
        node.w = node.el.offsetWidth;
        node.h = node.el.offsetHeight;
        // coloca el nodo en un hueco a la derecha del centro, desplazado
        const center = this.state.nodes.find((x) => x.type === "center");
        const nCustom = this.state.nodes.filter((x) => x.data && x.data.custom).length;
        node.x = (center ? center.x + center.w + 420 : CENTER_X + 500);
        node.y = (center ? center.y : CENTER_Y) + (nCustom - 1) * (node.h + 30) - node.h / 2 + center.h / 2;
        this._apply(node);
        this.drawLinks();
        const t = node.el.querySelector(".cat-title");
        if (t) {
          t.focus();
          const r = document.createRange(); r.selectNodeContents(t);
          const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
        }
      });
      return node;
    },

    /* ---------- arrastre de nodos ---------- */
    _makeDraggable(n, handle) {
      handle.style.touchAction = "none";
      handle.addEventListener("pointerdown", (e) => {
        if (e.target.closest('.cat-toggle, .cat-del, [contenteditable="true"]')) return;
        e.stopPropagation();
        n.el.classList.add("dragging");
        n.el.style.zIndex = ++this._z + 10;
        const startX = e.clientX, startY = e.clientY;
        const ox = n.x, oy = n.y;
        handle.setPointerCapture(e.pointerId);

        const move = (ev) => {
          n.x = ox + (ev.clientX - startX) / this.zoom;
          n.y = oy + (ev.clientY - startY) / this.zoom;
          this._apply(n);
          if (!this._raf) this._raf = requestAnimationFrame(() => { this.drawLinks(); this._raf = null; });
        };
        const up = () => {
          n.el.classList.remove("dragging");
          handle.removeEventListener("pointermove", move);
          handle.removeEventListener("pointerup", up);
        };
        handle.addEventListener("pointermove", move);
        handle.addEventListener("pointerup", up);
      });
    },

    /* ---------- conexiones ---------- */
    drawLinks() {
      const center = this.state.nodes.find((n) => n.type === "center");
      if (!center) return;
      const cx = center.x + center.w / 2;
      const cy = center.y + center.h / 2;
      let out = "";
      for (const n of this.state.nodes) {
        if (n.type !== "category") continue;
        const onLeft = n.x + n.w / 2 < cx;
        const tx = onLeft ? n.x + n.w : n.x;
        const ty = n.y + 26;
        const sx = onLeft ? center.x : center.x + center.w;
        const sy = cy;
        const mx = (sx + tx) / 2;
        out +=
          `<path d="M ${sx} ${sy} C ${mx} ${sy}, ${mx} ${ty}, ${tx} ${ty}" fill="none" stroke="${n.data.color}" stroke-width="2.5" opacity="0.5"/>` +
          `<circle cx="${tx}" cy="${ty}" r="4.5" fill="${n.data.color}"/>` +
          `<circle cx="${sx}" cy="${sy}" r="3" fill="${n.data.color}" opacity="0.6"/>`;
      }
      this.linksEl.innerHTML = out;
    },

    /* ---------- paneo ---------- */
    _bindPan() {
      let panning = false, sx = 0, sy = 0, opx = 0, opy = 0;
      this.stage.addEventListener("pointerdown", (e) => {
        if (e.target.closest(".node, .zoom-controls, .hud, button")) return;
        panning = true; this.stage.classList.add("panning");
        sx = e.clientX; sy = e.clientY; opx = this.panX; opy = this.panY;
        this.stage.setPointerCapture(e.pointerId);
      });
      this.stage.addEventListener("pointermove", (e) => {
        if (!panning) return;
        this.panX = opx + (e.clientX - sx);
        this.panY = opy + (e.clientY - sy);
        this._applyTransform();
      });
      const stop = () => { panning = false; this.stage.classList.remove("panning"); };
      this.stage.addEventListener("pointerup", stop);
      this.stage.addEventListener("pointercancel", stop);

      // rueda para zoom
      this.stage.addEventListener("wheel", (e) => {
        e.preventDefault();
        const rect = this.stage.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 0.89;
        this._zoomAt(mx, my, factor);
      }, { passive: false });
    },

    _applyTransform() {
      this.board.style.transform = `translate(${this.panX}px, ${this.panY}px) scale(${this.zoom})`;
    },

    _zoomAt(mx, my, factor) {
      const newZoom = clamp(this.zoom * factor, 0.25, 2.2);
      const k = newZoom / this.zoom;
      this.panX = mx - (mx - this.panX) * k;
      this.panY = my - (my - this.panY) * k;
      this.zoom = newZoom;
      this._applyTransform();
    },

    zoomBy(factor) {
      const rect = this.stage.getBoundingClientRect();
      this._zoomAt(rect.width / 2, rect.height / 2, factor);
    },

    fit(instant) {
      if (!this.state.nodes.length) return;
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (const n of this.state.nodes) {
        minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
        maxX = Math.max(maxX, n.x + n.w); maxY = Math.max(maxY, n.y + n.h);
      }
      const pad = 80;
      const bw = maxX - minX + pad * 2, bh = maxY - minY + pad * 2;
      const rect = this.stage.getBoundingClientRect();
      const z = clamp(Math.min(rect.width / bw, rect.height / bh), 0.25, 1.4);
      this.zoom = z;
      this.panX = (rect.width - bw * z) / 2 - (minX - pad) * z;
      this.panY = (rect.height - bh * z) / 2 - (minY - pad) * z;
      if (!instant) this.board.style.transition = "transform .5s cubic-bezier(.2,.8,.2,1)";
      this._applyTransform();
      if (!instant) setTimeout(() => (this.board.style.transition = ""), 520);
    },

    getState() { return this.state; },
    getTheme() { return document.documentElement.getAttribute("data-theme") || "dark"; },
  };

  /* helpers */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function normBadge(b) {
    const n = String(b).toLowerCase();
    if (n.includes("alt")) return "alto";
    if (n.includes("med")) return "medio";
    if (n.includes("baj")) return "bajo";
    return "medio";
  }
  function shade(hex) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.round(r * 0.82); g = Math.round(g * 0.82); b = Math.round(b * 0.82);
    return `rgb(${r},${g},${b})`;
  }

  global.Board = Board;
})(window);
