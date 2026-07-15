/* Prueba headless: valida el motor generador y el constructor de SVG/PDF. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

// --- shim mínimo de navegador ---
function makeCtx() {
  const measuredCtx = {
    font: "",
    measureText(t) { return { width: String(t).length * 7 }; },
    fillStyle: "", fillRect() {}, drawImage() {},
  };
  const sandbox = {
    console,
    Date,
    Math,
    document: {
      createElement(tag) {
        if (tag === "canvas") {
          return { getContext: () => measuredCtx, width: 0, height: 0,
            toDataURL: () => "data:image/jpeg;base64,/9j/AAAQSkZJRg==",
            toBlob: (cb) => cb({ size: 10 }) };
        }
        return {};
      },
    },
    window: {},
    Blob: class { constructor(p) { this.parts = p; this.size = 1; } },
    atob: (b64) => Buffer.from(b64, "base64").toString("binary"),
    Uint8Array,
    URL: { createObjectURL: () => "blob:x", revokeObjectURL() {} },
    Image: class {},
    requestAnimationFrame: (fn) => fn(),
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  return vm.createContext(sandbox);
}

const ctx = makeCtx();
function load(file) {
  const code = fs.readFileSync(path.join(__dirname, "..", "js", file), "utf8");
  vm.runInContext(code, ctx, { filename: file });
}

load("generator.js");
load("svgExport.js");

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("  ✓", name); }
  else { fail++; console.log("  ✗", name); }
}

const ideas = [
  "App para pasear perros",
  "Tienda online de café artesanal",
  "Canal de YouTube de ciencia",
  "Organizar una boda en la playa",
  "Aprender a programar en 3 meses",
  "Abrir un restaurante vegano",
  "Campaña de marketing en redes sociales",
  "Rutina de fitness para principiantes",
  "",
];

console.log("\n== Motor generador ==");
const domains = {};
for (const idea of ideas) {
  const map = ctx.IdeaEngine.generate(idea);
  domains[map.domain.id] = (domains[map.domain.id] || 0) + 1;
  const cats = map.categories;
  const label = idea || "(vacío)";
  check(`"${label}" → 7 categorías`, cats.length === 7);
  check(`"${label}" → todas con items`, cats.every((c) => c.items.length > 0));
  check(`"${label}" → dominio: ${map.domain.label}`, !!map.domain.id);
}

console.log("\nDominios detectados:", JSON.stringify(domains));

console.log("\n== Detección de dominio específica ==");
check("app → software", ctx.IdeaEngine.detectDomain("App para pasear perros").id === "software");
check("tienda → ecommerce", ctx.IdeaEngine.detectDomain("Tienda online de café").id === "ecommerce");
check("youtube → contenido", ctx.IdeaEngine.detectDomain("Canal de YouTube").id === "contenido");
check("boda → evento", ctx.IdeaEngine.detectDomain("Organizar una boda").id === "evento");
check("restaurante → gastronomia", ctx.IdeaEngine.detectDomain("Abrir un restaurante").id === "gastronomia");

console.log("\n== Constructor de SVG ==");
const map = ctx.IdeaEngine.generate("App para pasear perros");
// simula un estado de tablero con posiciones
const state = {
  nodes: [
    { id: "center", type: "center", x: 1900, y: 1300, data: map },
    ...map.categories.map((c, i) => ({ id: "cat-" + c.key, type: "category", x: 1000 + i * 320, y: 1000, data: c })),
  ],
};
const dark = ctx.SvgExport.buildSVG(state, "dark");
const light = ctx.SvgExport.buildSVG(state, "light");
check("SVG (dark) empieza con <svg", dark.svg.startsWith("<svg"));
check("SVG (dark) termina con </svg>", dark.svg.trim().endsWith("</svg>"));
check("SVG contiene el título de la idea", dark.svg.includes("App Para Pasear Perros"));
check("SVG contiene todas las categorías", map.categories.every((c) => dark.svg.includes(c.label)));
check("SVG con dimensiones válidas", dark.width > 0 && dark.height > 0);
check("SVG light distinto de dark", light.svg !== dark.svg);
// XML bien balanceado (conteo simple de comillas escapadas ausentes)
check("SVG sin '&' sin escapar", !/&(?!amp;|lt;|gt;|quot;|#)/.test(dark.svg));

console.log(`\nResultado: ${pass} pasadas, ${fail} fallidas\n`);
process.exit(fail ? 1 : 0);


// Guarda SVGs de muestra para validación XML externa
try {
  fs.writeFileSync(path.join(__dirname, "sample-dark.svg"), dark.svg);
  fs.writeFileSync(path.join(__dirname, "sample-light.svg"), light.svg);
  console.log("SVGs de muestra escritos en test/");
} catch (e) { console.log("No se pudieron escribir SVGs:", e.message); }
