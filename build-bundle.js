/* Empaqueta index.html + CSS + JS en un único HTML autónomo. */
const fs = require("fs"), path = require("path");
const root = __dirname;
let html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const css = fs.readFileSync(path.join(root, "css/styles.css"), "utf8");
const order = ["generator.js", "svgExport.js", "export.js", "board.js", "app.js"];
const js = order.map((f) => `/* ==== ${f} ==== */\n` + fs.readFileSync(path.join(root, "js", f), "utf8")).join("\n\n");

html = html.replace(/<link rel="stylesheet" href="css\/styles.css"[^>]*>/, `<style>\n${css}\n</style>`);
// elimina las 5 etiquetas <script src=...>
html = html.replace(/\s*<script src="js\/[^"]+"><\/script>/g, "");
html = html.replace("</body>", `  <script>\n${js}\n  </script>\n</body>`);

fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist/campo-digital.html"), html);
console.log("dist/campo-digital.html:", html.length, "bytes");
