/* Prueba de integración con un DOM simulado ligero.
   Verifica addCategory / addItem / deleteItem / deleteNode y edición. */
const fs = require("fs"), path = require("path"), vm = require("vm");

/* ---------- DOM simulado ---------- */
let idSeq = 0;
class El {
  constructor(tag) {
    this.tag = tag; this.className = ""; this._id = ++idSeq;
    this.children = []; this.parent = null; this.style = mkStyle();
    this._listeners = {}; this._attrs = {}; this._text = "";
    this.offsetWidth = 288; this.offsetHeight = 180;
  }
  set innerHTML(html) {
    // Crea hijos stub por cada etiqueta de apertura del template
    this.children = [];
    for (const m of html.matchAll(/<(\w+)([^>]*?)\/?>/g)) {
      const attrs = m[2] || "";
      const c = new El(m[1]); c.parent = this;
      const cm = attrs.match(/class="([^"]+)"/); if (cm) c.className = cm[1];
      if (/\bdata-drag\b/.test(attrs)) c._attrs["data-drag"] = "";
      const ce = attrs.match(/contenteditable="([^"]+)"/); if (ce) c._attrs["contenteditable"] = ce[1];
      this.children.push(c);
    }
    this._html = html;
  }
  get innerHTML() { return this._html || ""; }
  set textContent(v) { this._text = v; }
  get textContent() { return this._text; }
  setAttribute(k, v) { this._attrs[k] = v; }
  getAttribute(k) { return this._attrs[k]; }
  appendChild(c) { c.parent = this; this.children.push(c); return c; }
  insertBefore(c, ref) {
    c.parent = this; const i = this.children.indexOf(ref);
    if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
    return c;
  }
  remove() { if (this.parent) { const i = this.parent.children.indexOf(this); if (i > -1) this.parent.children.splice(i, 1); } }
  _all() { const out = []; const walk = (e) => { for (const c of e.children) { out.push(c); walk(c); } }; walk(this); return out; }
  querySelector(sel) { return this._all().find((e) => matches(e, sel)) || null; }
  querySelectorAll(sel) { return this._all().filter((e) => matches(e, sel)); }
  addEventListener(ev, fn) { (this._listeners[ev] = this._listeners[ev] || []).push(fn); }
  removeEventListener() {}
  setPointerCapture() {}
  getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 700 }; }
  focus() { this._focused = true; }
  classList = mkClassList(this);
  fire(ev, e) { (this._listeners[ev] || []).forEach((fn) => fn(e || {})); }
}
function matches(el, sel) {
  // soporta ".a", ".a, .b", '[contenteditable="true"]'
  return sel.split(",").some((s) => {
    s = s.trim();
    if (s.startsWith(".")) return (" " + el.className + " ").includes(" " + s.slice(1) + " ");
    let m = s.match(/^\[([^=\]]+)="([^"]+)"\]$/);
    if (m) return el._attrs[m[1]] === m[2];
    m = s.match(/^\[([^=\]]+)\]$/);
    if (m) return el._attrs[m[1]] !== undefined;
    return false;
  });
}
function mkStyle() { const s = {}; s.setProperty = (k, v) => { s[k] = v; }; return s; }
function mkClassList(el) {
  return {
    add: (c) => { if (!(" " + el.className + " ").includes(" " + c + " ")) el.className = (el.className + " " + c).trim(); },
    remove: (c) => { el.className = (" " + el.className + " ").replace(" " + c + " ", " ").trim(); },
    toggle: (c) => { const has = (" " + el.className + " ").includes(" " + c + " "); if (has) el.className = (" " + el.className + " ").replace(" " + c + " ", " ").trim(); else el.className = (el.className + " " + c).trim(); return !has; },
    contains: (c) => (" " + el.className + " ").includes(" " + c + " "),
  };
}

const registry = {};
const document = {
  createElement: (t) => new El(t),
  getElementById: (id) => (registry[id] = registry[id] || Object.assign(new El("div"), { _regId: id })),
  createRange: () => ({ selectNodeContents() {} }),
  addEventListener() {},
};
const sandbox = {
  console, Date, Math, document, window: {}, setTimeout,
  requestAnimationFrame: (fn) => fn(),
  getSelection: () => ({ removeAllRanges() {}, addRange() {} }),
};
sandbox.window = sandbox;
sandbox.window.getSelection = sandbox.getSelection;
const ctx = vm.createContext(sandbox);
for (const f of ["generator.js", "board.js"])
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8"), ctx, { filename: f });

let pass = 0, fail = 0;
const check = (n, c) => { c ? (pass++, console.log("  ✓", n)) : (fail++, console.log("  ✗", n)); };

const Board = ctx.Board;
Board.init();
const map = ctx.IdeaEngine.generate("App para pasear perros");
Board.render(map);

console.log("\n== Estado inicial ==");
check("8 nodos (1 centro + 7 categorías)", Board.state.nodes.length === 8);

console.log("\n== addCategory ==");
const n0 = Board.state.nodes.length;
const node = Board.addCategory({ label: "Mi nodo", items: [{ text: "a" }] });
check("nodo añadido al estado", Board.state.nodes.length === n0 + 1);
check("nodo marcado como custom", node.data.custom === true);
check("etiqueta correcta", node.data.label === "Mi nodo");
check("tiene elemento DOM", !!node.el);

console.log("\n== addItem ==");
const before = node.data.items.length;
Board.addItem(node);
check("item añadido a los datos", node.data.items.length === before + 1);
check("cat-count actualizado", node.el.querySelector(".cat-count").textContent == node.data.items.length);

console.log("\n== edición de título (input) ==");
const title = node.el.querySelector(".cat-title");
title.textContent = "Renombrado";
title.fire("input");
check("data.label refleja edición", node.data.label === "Renombrado");

console.log("\n== deleteItem ==");
const itemToDel = node.data.items[0];
const itemEl = new El("div"); itemEl.parent = node.el.querySelector(".cat-body");
Board.deleteItem(node, itemToDel, itemEl);
check("item eliminado de los datos", !node.data.items.includes(itemToDel));

console.log("\n== deleteNode ==");
const cnt = Board.state.nodes.length;
Board.deleteNode(node);
check("nodo eliminado del estado", Board.state.nodes.length === cnt - 1);
check("el nodo custom ya no está", !Board.state.nodes.includes(node));

console.log("\n== drawLinks tras cambios ==");
let threw = false;
try { Board.drawLinks(); } catch (e) { threw = true; console.log("   error:", e.message); }
check("drawLinks no lanza error", !threw);

console.log(`\nResultado: ${pass} pasadas, ${fail} fallidas\n`);
process.exit(fail ? 1 : 0);
