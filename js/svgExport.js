/* ============================================================
   Mapas Campo Digital — Constructor de SVG para exportación
   Reconstruye el mapa como SVG nativo (texto, rects, gradientes)
   para obtener exportaciones nítidas y 100% offline.
   ============================================================ */
(function (global) {
  "use strict";

  const FONT = '600 13.5px "Inter", Arial, sans-serif';
  const measurer = document.createElement("canvas").getContext("2d");

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function wrap(text, maxWidth, font) {
    measurer.font = font;
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (measurer.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  const PALETTE = {
    dark: { bg: "#0b1020", card: "#141b33", border: "rgba(255,255,255,0.12)", text: "#eaf0ff", dim: "#97a3c4", chipBg: "rgba(127,130,170,0.14)" },
    light: { bg: "#eef1fb", card: "#ffffff", border: "rgba(20,30,70,0.12)", text: "#10162e", dim: "#5a6488", chipBg: "rgba(20,30,70,0.06)" },
  };

  const BADGE_COLORS = {
    alto: ["rgba(239,68,68,0.2)", "#ef4444", "#b91c1c"],
    medio: ["rgba(245,158,11,0.2)", "#f59e0b", "#b45309"],
    bajo: ["rgba(16,185,129,0.2)", "#10b981", "#047857"],
    money: ["rgba(20,184,166,0.2)", "#14b8a6", "#0f766e"],
  };

  // Devuelve { height } y dibuja items dentro; usado dos veces (medir + dibujar)
  function layoutCategory(cat, x, y, draw) {
    const W = 288;
    const headerH = 52;
    const pad = 12;
    let cy = y + headerH + pad;
    const out = [];

    for (const it of cat.items) {
      const itemX = x + pad;
      const itemW = W - pad * 2;
      const innerPad = 11;
      const textW = itemW - innerPad * 2 - 16; // dot + gap
      let itH = innerPad * 2;
      const parts = [];

      if (it.tag) {
        parts.push({ type: "tag", text: it.tag });
        itH += 20;
      }
      const lines = wrap(it.text, textW, FONT);
      parts.push({ type: "lines", lines });
      itH += lines.length * 18;
      if (it.sub) {
        const subLines = wrap(it.sub, textW, '400 12px "Inter", Arial, sans-serif');
        parts.push({ type: "sub", lines: subLines });
        itH += subLines.length * 16 + 2;
      }
      if (it.badge) {
        parts.push({ type: "badge", text: it.badge, badgeType: it.badgeType || it.badge });
      }

      out.push({ x: itemX, y: cy, w: itemW, h: itH, parts, item: it });
      cy += itH + 8;
    }

    const totalH = cy - y - 8 + pad;
    if (draw) return { height: totalH, items: out };
    return { height: totalH };
  }

  function buildSVG(state, theme) {
    const pal = PALETTE[theme === "light" ? "light" : "dark"];
    const nodes = state.nodes;
    const center = nodes.find((n) => n.type === "center");
    const cats = nodes.filter((n) => n.type === "category");

    // Pre-calcula alturas de categorías
    const catLayout = {};
    for (const c of cats) {
      catLayout[c.id] = layoutCategory(c.data, c.x, c.y, true);
    }
    const centerH = 190;

    // Bounding box
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    function bump(x, y, w, h) {
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x + w); maxY = Math.max(maxY, y + h);
    }
    bump(center.x, center.y, 300, centerH);
    for (const c of cats) bump(c.x, c.y, 288, catLayout[c.id].height);

    const PAD = 90;
    minX -= PAD; minY -= PAD - 30; maxX += PAD; maxY += PAD;
    const W = maxX - minX;
    const H = maxY - minY;

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${minX} ${minY} ${W} ${H}" font-family="Inter, Arial, sans-serif">`);

    // Defs: gradientes
    parts.push("<defs>");
    parts.push(`<linearGradient id="gCenter" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6d5efc"/><stop offset="1" stop-color="#a855f7"/></linearGradient>`);
    for (const c of cats) {
      const [c1, c2] = shade(c.data.color);
      parts.push(`<linearGradient id="g${c.id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`);
    }
    parts.push(`<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="rgba(0,0,0,0.35)"/></filter>`);
    parts.push("</defs>");

    // Fondo
    parts.push(`<rect x="${minX}" y="${minY}" width="${W}" height="${H}" fill="${pal.bg}"/>`);
    // patrón sutil de puntos
    parts.push(`<g opacity="0.5">`);
    for (let gx = minX; gx < maxX; gx += 34) {
      parts.push(`<line x1="${gx}" y1="${minY}" x2="${gx}" y2="${maxY}" stroke="${pal.border}" stroke-width="0.5"/>`);
    }
    parts.push(`</g>`);

    // Conexiones center -> categorías
    const cCx = center.x + 150, cCy = center.y + centerH / 2;
    for (const c of cats) {
      const tCx = c.x + 144, tCy = c.y + 26;
      const mx = (cCx + tCx) / 2;
      parts.push(`<path d="M ${cCx} ${cCy} C ${mx} ${cCy}, ${mx} ${tCy}, ${tCx} ${tCy}" fill="none" stroke="${c.data.color}" stroke-width="2.5" opacity="0.55"/>`);
      parts.push(`<circle cx="${tCx}" cy="${tCy}" r="4" fill="${c.data.color}"/>`);
    }

    // Nodo central
    parts.push(`<g filter="url(#soft)">`);
    parts.push(roundRect(center.x, center.y, 300, centerH, 18, "url(#gCenter)"));
    parts.push(`<text x="${center.x + 22}" y="${center.y + 34}" fill="rgba(255,255,255,0.85)" font-size="11" font-weight="700" letter-spacing="2">IDEA CENTRAL</text>`);
    const titleLines = wrap(center.data.idea, 256, '800 21px Inter, Arial');
    titleLines.slice(0, 3).forEach((ln, i) => {
      parts.push(`<text x="${center.x + 22}" y="${center.y + 64 + i * 26}" fill="#fff" font-size="21" font-weight="800">${esc(ln)}</text>`);
    });
    const domY = center.y + 64 + Math.min(titleLines.length, 3) * 26 + 6;
    parts.push(roundRect(center.x + 22, domY, textWidth(`${center.data.domain.icon} ${center.data.domain.label}`, 12.5) + 24, 26, 13, "rgba(255,255,255,0.18)"));
    parts.push(`<text x="${center.x + 34}" y="${domY + 17}" fill="#fff" font-size="12.5" font-weight="600">${esc(center.data.domain.icon + "  " + center.data.domain.label)}</text>`);
    parts.push(`</g>`);

    // Nodos de categoría
    for (const c of cats) {
      const lay = layoutCategory(c.data, c.x, c.y, true);
      const h = lay.height;
      parts.push(`<g filter="url(#soft)">`);
      parts.push(roundRect(c.x, c.y, 288, h, 18, pal.card));
      parts.push(`<rect x="${c.x}" y="${c.y}" width="288" height="1" fill="${pal.border}"/>`);
      // header
      parts.push(clipHeader(c.x, c.y, 288, 52, 18, `url(#g${c.id})`));
      parts.push(roundRect(c.x + 12, c.y + 9, 34, 34, 10, "rgba(255,255,255,0.22)"));
      parts.push(`<text x="${c.x + 29}" y="${c.y + 32}" text-anchor="middle" font-size="18">${esc(c.data.icon)}</text>`);
      parts.push(`<text x="${c.x + 56}" y="${c.y + 32}" fill="#fff" font-size="15" font-weight="700">${esc(c.data.label)}</text>`);
      // count
      const cntW = 30;
      parts.push(roundRect(c.x + 288 - cntW - 14, c.y + 16, cntW, 20, 10, "rgba(0,0,0,0.22)"));
      parts.push(`<text x="${c.x + 288 - cntW / 2 - 14}" y="${c.y + 30}" text-anchor="middle" fill="#fff" font-size="12" font-weight="700">${c.data.items.length}</text>`);

      // items
      for (const it of lay.items) {
        parts.push(roundRect(it.x, it.y, it.w, it.h, 11, pal.chipBg));
        parts.push(`<rect x="${it.x}" y="${it.y}" width="${it.w}" height="${it.h}" rx="11" fill="none" stroke="${pal.border}" stroke-width="1"/>`);
        // dot
        parts.push(`<circle cx="${it.x + 15}" cy="${it.y + 17}" r="4" fill="${c.data.color}"/>`);
        let ty = it.y + 11;
        const tx = it.x + 27;
        for (const p of it.parts) {
          if (p.type === "tag") {
            const tw = textWidth(p.text, 10.5) + 14;
            parts.push(roundRect(tx, ty + 2, tw, 16, 5, pal.chipBg));
            parts.push(`<text x="${tx + 7}" y="${ty + 14}" fill="${pal.dim}" font-size="10.5" font-weight="700">${esc(p.text)}</text>`);
            ty += 20;
          } else if (p.type === "lines") {
            p.lines.forEach((ln) => {
              ty += 15;
              parts.push(`<text x="${tx}" y="${ty}" fill="${pal.text}" font-size="13.5" font-weight="600">${esc(ln)}</text>`);
            });
          } else if (p.type === "sub") {
            ty += 2;
            p.lines.forEach((ln) => {
              ty += 15;
              parts.push(`<text x="${tx}" y="${ty}" fill="${pal.dim}" font-size="12">${esc(ln)}</text>`);
            });
          } else if (p.type === "badge") {
            const bc = BADGE_COLORS[p.badgeType] || BADGE_COLORS.money;
            const label = p.text;
            const bw = textWidth(label, 10.5) + 16;
            parts.push(roundRect(it.x + it.w - bw - 10, it.y + 9, bw, 18, 9, bc[0]));
            parts.push(`<text x="${it.x + it.w - bw / 2 - 10}" y="${it.y + 21}" text-anchor="middle" fill="${bc[2]}" font-size="10.5" font-weight="800">${esc(label)}</text>`);
          }
        }
      }
      parts.push(`</g>`);
    }

    // Marca de agua / título
    parts.push(`<text x="${minX + 26}" y="${maxY - 26}" fill="${pal.dim}" font-size="13" font-weight="700">🗺️  Mapas Campo Digital</text>`);
    parts.push(`<text x="${maxX - 26}" y="${maxY - 26}" text-anchor="end" fill="${pal.dim}" font-size="11">${new Date().toLocaleDateString("es-ES")}</text>`);

    parts.push("</svg>");
    return { svg: parts.join(""), width: W, height: H };
  }

  /* helpers */
  function textWidth(text, size) {
    measurer.font = `700 ${size}px Inter, Arial`;
    return measurer.measureText(String(text)).width;
  }
  function roundRect(x, y, w, h, r, fill) {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${fill}"/>`;
  }
  function clipHeader(x, y, w, h, r, fill) {
    // header con esquinas superiores redondeadas
    return `<path d="M ${x} ${y + r} A ${r} ${r} 0 0 1 ${x + r} ${y} L ${x + w - r} ${y} A ${r} ${r} 0 0 1 ${x + w} ${y + r} L ${x + w} ${y + h} L ${x} ${y + h} Z" fill="${fill}"/>`;
  }
  function shade(hex) {
    // devuelve [color, versión ligeramente más oscura] para gradiente
    return [hex, darken(hex, 0.15)];
  }
  function darken(hex, amt) {
    const h = hex.replace("#", "");
    const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    r = Math.max(0, Math.round(r * (1 - amt)));
    g = Math.max(0, Math.round(g * (1 - amt)));
    b = Math.max(0, Math.round(b * (1 - amt)));
    return `rgb(${r},${g},${b})`;
  }

  global.SvgExport = { buildSVG };
})(window);
