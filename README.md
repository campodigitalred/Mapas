# 🗺️ Mapas Campo Digital

Convierte cualquier **idea, proyecto o problema** en un **mapa visual interactivo** con nodos, tarjetas y conexiones. Escribe una idea y la app genera automáticamente **objetivos, pasos, riesgos, herramientas, costos, prioridades y próximos pasos** en un tablero moderno tipo "smart board".

**100% sin dependencias externas** — funciona offline abriendo directamente `index.html`.

---

## ✨ Características

- **Generación automática**: detecta el dominio de tu idea (Software, E-commerce, Marketing, Contenido, Evento, Educación, Gastronomía, Salud, Personal o Negocio) y adapta el contenido.
- **Tablero interactivo**: nodos arrastrables, conexiones curvas en vivo, paneo, zoom y auto-ajuste a pantalla.
- **Edición manual**:
  - ➕ **Añadir nodos** desde la barra superior.
  - ➕ **Añadir tarjetas** dentro de cada nodo.
  - ✏️ **Editar** títulos y textos haciendo clic (edición en línea).
  - ✕ **Eliminar** nodos y tarjetas individualmente.
- **Diseño visual**: glassmorphism, gradientes, animaciones y **tema claro/oscuro**.
- **Exportación offline**:
  - 🖼️ **PNG** de alta resolución (SVG → canvas).
  - 📄 **PDF** (generador construido a mano, JPEG/DCTDecode, sin librerías).
  - 🧩 **JSON** con los datos del mapa.

---

## 🚀 Cómo usarla

No requiere instalación ni build. Tienes dos opciones:

1. **Abrir directamente**: descarga el proyecto y abre `index.html` en tu navegador.
2. **Servidor local** (recomendado para evitar restricciones del navegador):
   ```bash
   # con Python
   python3 -m http.server 8000
   # o con Node
   npx serve .
   ```
   Luego abre `http://localhost:8000`.

### Descargar el proyecto
- Clona el repositorio: `git clone <url-del-repo>`
- O descárgalo como ZIP desde el botón verde **Code → Download ZIP** en GitHub.

---

## 🧭 Guía rápida

1. Escribe tu idea en la barra superior y pulsa **✨ Generar mapa** (o usa un ejemplo de los chips).
2. Arrastra los nodos para organizarlos; usa la rueda o los botones para hacer zoom.
3. Haz clic en cualquier título o texto para **editarlo**.
4. Pulsa **➕ Nodo** para añadir un nodo nuevo, o **＋ Añadir tarjeta** dentro de un nodo.
5. Pasa el cursor sobre una tarjeta y pulsa **✕** para eliminarla; usa **✕** en la cabecera para eliminar un nodo.
6. Exporta tu mapa a **PNG**, **PDF** o **JSON** desde el botón **⬇ Exportar**.

---

## 📁 Estructura

```
index.html            · UI y estructura
css/styles.css        · Diseño (temas claro/oscuro)
js/generator.js       · Motor: idea → contenido estructurado
js/svgExport.js       · Reconstruye el mapa como SVG nativo
js/export.js          · Exportación PNG / PDF / JSON
js/board.js           · Tablero: arrastre, paneo, zoom, conexiones, añadir/eliminar
js/app.js             · Orquestación de la interfaz
test/                 · Pruebas headless (motor, SVG y DOM simulado)
```

---

## 🧪 Pruebas

```bash
node test/harness.js        # 39 pruebas: motor generador + constructor SVG
node test/dom-shim-test.js  # 12 pruebas: añadir/eliminar nodos y tarjetas (DOM simulado)
```

---

Hecho con ❤️ — sin frameworks, sin dependencias.
