/* ============================================================
   Mapas Campo Digital — Exportación (PNG, PDF, JSON)
   Sin dependencias externas. PDF construido a mano (JPEG/DCTDecode).
   ============================================================ */
(function (global) {
  "use strict";

  function svgToImage(svg, w, h) {
    return new Promise((resolve, reject) => {
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = (e) => { URL.revokeObjectURL(url); reject(new Error("No se pudo renderizar el SVG")); };
      img.width = w; img.height = h;
      img.src = url;
    });
  }

  async function renderCanvas(state, theme, scale) {
    const { svg, width, height } = SvgExport.buildSVG(state, theme);
    const img = await svgToImage(svg, width, height);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext("2d");
    // fondo por si el JPEG no soporta alpha
    ctx.fillStyle = theme === "light" ? "#eef1fb" : "#0b1020";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return { canvas, width, height };
  }

  function download(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 200);
  }

  function slug(s) {
    return (s || "mapa").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "mapa";
  }

  /* ---------- PNG ---------- */
  async function toPNG(state, theme) {
    const { canvas } = await renderCanvas(state, theme, 2);
    return new Promise((resolve) => {
      canvas.toBlob((blob) => {
        download(blob, `mapa-${slug(state.nodes[0].data.idea)}.png`);
        resolve();
      }, "image/png");
    });
  }

  /* ---------- PDF (JPEG embebido, DCTDecode) ---------- */
  function dataURLToBytes(dataURL) {
    const base64 = dataURL.split(",")[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes;
  }

  async function toPDF(state, theme) {
    const { canvas, width, height } = await renderCanvas(state, theme, 2);
    const jpegDataUrl = canvas.toDataURL("image/jpeg", 0.92);
    const jpeg = dataURLToBytes(jpegDataUrl);

    // Página en puntos: usamos las dimensiones lógicas del SVG (1px ≈ 1pt)
    const pw = Math.round(width);
    const ph = Math.round(height);
    const iw = canvas.width;
    const ih = canvas.height;

    const enc = (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 0xff; return b; };

    const chunks = [];
    const offsets = [];
    let pos = 0;
    function push(part) {
      const bytes = typeof part === "string" ? enc(part) : part;
      chunks.push(bytes); pos += bytes.length;
    }
    function obj(n, body) {
      offsets[n] = pos;
      push(`${n} 0 obj\n`); push(body); push("\nendobj\n");
    }

    push("%PDF-1.3\n%\xE2\xE3\xCF\xD3\n");

    obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`);

    // Imagen
    offsets[4] = pos;
    push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`);
    push(jpeg);
    push("\nendstream\nendobj\n");

    // Contenido: dibuja la imagen ocupando toda la página
    const content = `q\n${pw} 0 0 ${ph} 0 0 cm\n/Im0 Do\nQ\n`;
    obj(5, `<< /Length ${content.length} >>\nstream\n${content}endstream`);

    // xref
    const xrefPos = pos;
    const count = 6;
    let xref = `xref\n0 ${count}\n0000000000 65535 f \n`;
    for (let i = 1; i < count; i++) {
      xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    }
    push(xref);
    push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

    const blob = new Blob(chunks, { type: "application/pdf" });
    download(blob, `mapa-${slug(state.nodes[0].data.idea)}.pdf`);
  }

  /* ---------- JSON ---------- */
  function toJSON(state) {
    const data = {
      app: "Mapas Campo Digital",
      idea: state.nodes[0].data.idea,
      generated: new Date().toISOString(),
      map: state.nodes.map((n) => ({ type: n.type, x: Math.round(n.x), y: Math.round(n.y), data: n.data })),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    download(blob, `mapa-${slug(state.nodes[0].data.idea)}.json`);
  }

  global.Exporter = { toPNG, toPDF, toJSON };
})(window);
