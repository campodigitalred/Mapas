/* ============================================================
   Mapas Campo Digital — Motor de generación de ideas
   Convierte texto libre en un mapa estructurado en español.
   Sin dependencias externas.
   ============================================================ */
(function (global) {
  "use strict";

  /* ---------- utilidades de texto ---------- */
  const STOPWORDS = new Set(
    ("de la el los las un una unos unas y o u a en con por para que como del al se su sus " +
      "es son mi mis tu tus nos me te lo le les este esta estos estas ese esa eso muy mas más " +
      "sin sobre entre desde hasta cuando donde cual cuales quien quienes hacer crear app " +
      "idea proyecto plataforma sistema solucion solución servicio")
      .split(/\s+/)
  );

  function normalize(str) {
    return (str || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function titleCase(str) {
    return (str || "")
      .trim()
      .replace(/\s+/g, " ")
      .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  }

  function keywords(idea) {
    const norm = normalize(idea);
    const words = norm.match(/[a-z0-9áéíóúñ]{3,}/gi) || [];
    const freq = {};
    for (const w of words) {
      if (STOPWORDS.has(w)) continue;
      freq[w] = (freq[w] || 0) + 1;
    }
    return Object.keys(freq)
      .sort((a, b) => freq[b] - freq[a])
      .slice(0, 6);
  }

  /* ---------- detección de dominio ---------- */
  const DOMAINS = [
    {
      id: "software",
      label: "Software / App",
      icon: "💻",
      match: ["app", "aplicacion", "aplicación", "software", "web", "movil", "móvil", "android", "ios", "plataforma", "sistema", "saas", "api", "codigo", "código", "programa"],
    },
    {
      id: "ecommerce",
      label: "Tienda / E-commerce",
      icon: "🛒",
      match: ["tienda", "ecommerce", "vender", "venta", "productos", "catalogo", "catálogo", "online", "dropshipping", "marketplace", "comercio"],
    },
    {
      id: "marketing",
      label: "Marketing / Marca",
      icon: "📣",
      match: ["marketing", "marca", "campaña", "campana", "publicidad", "redes", "instagram", "tiktok", "seo", "branding", "leads", "clientes"],
    },
    {
      id: "contenido",
      label: "Contenido / Medios",
      icon: "🎬",
      match: ["youtube", "canal", "podcast", "video", "vídeo", "blog", "contenido", "streaming", "curso", "newsletter", "audiencia"],
    },
    {
      id: "evento",
      label: "Evento",
      icon: "🎪",
      match: ["evento", "boda", "fiesta", "conferencia", "feria", "concierto", "festival", "celebracion", "celebración", "reunion", "reunión"],
    },
    {
      id: "educacion",
      label: "Educación",
      icon: "🎓",
      match: ["curso", "escuela", "academia", "ensenar", "enseñar", "aprender", "formacion", "formación", "educacion", "educación", "estudiantes", "clases"],
    },
    {
      id: "gastronomia",
      label: "Gastronomía",
      icon: "🍽️",
      match: ["restaurante", "cafe", "café", "comida", "bar", "menu", "menú", "cocina", "food", "catering", "reposteria", "repostería"],
    },
    {
      id: "salud",
      label: "Salud / Bienestar",
      icon: "🧘",
      match: ["salud", "fitness", "gym", "gimnasio", "dieta", "nutricion", "nutrición", "wellness", "bienestar", "entrenamiento", "yoga", "clinica", "clínica"],
    },
    {
      id: "personal",
      label: "Meta personal",
      icon: "🌱",
      match: ["aprender", "habito", "hábito", "meta", "objetivo", "personal", "vida", "productividad", "ahorrar", "viaje", "leer"],
    },
  ];

  function detectDomain(idea) {
    const norm = normalize(idea);
    let best = null;
    let bestScore = 0;
    for (const d of DOMAINS) {
      let score = 0;
      for (const m of d.match) {
        if (norm.includes(normalize(m))) score++;
      }
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    }
    return best || { id: "negocio", label: "Negocio / General", icon: "🚀", match: [] };
  }

  /* ---------- plantillas por dominio ---------- */
  // Cada plantilla recibe { idea, kw } y devuelve arrays.
  const T = {
    _generic(ctx) {
      const foco = ctx.kwLabel;
      return {
        objetivos: [
          `Definir con claridad el propósito de "${ctx.idea}" y a quién beneficia`,
          `Alcanzar un primer resultado tangible relacionado con ${foco} en 30–60 días`,
          `Medir el impacto con indicadores concretos (uso, ingresos o satisfacción)`,
          `Construir una base sólida que permita escalar la idea con el tiempo`,
        ],
        pasos: [
          { fase: "Fase 1 · Descubrir", texto: `Investigar el problema y validar la necesidad real de ${foco}` },
          { fase: "Fase 1 · Descubrir", texto: "Analizar 3–5 alternativas o competidores existentes" },
          { fase: "Fase 2 · Diseñar", texto: "Definir el alcance mínimo viable y bocetar la solución" },
          { fase: "Fase 2 · Diseñar", texto: "Priorizar funciones clave y descartar lo accesorio" },
          { fase: "Fase 3 · Construir", texto: "Desarrollar una versión de prueba (MVP)" },
          { fase: "Fase 4 · Lanzar", texto: "Probar con usuarios reales y recoger feedback" },
          { fase: "Fase 4 · Lanzar", texto: "Iterar, mejorar y comunicar el lanzamiento" },
        ],
        riesgos: [
          { texto: "Falta de validación: construir algo que nadie necesita", nivel: "alto" },
          { texto: "Alcance demasiado amplio que retrasa el lanzamiento", nivel: "alto" },
          { texto: "Presupuesto o tiempo insuficiente", nivel: "medio" },
          { texto: "Dependencia de una sola persona o herramienta clave", nivel: "medio" },
          { texto: "Baja adopción inicial por comunicación débil", nivel: "bajo" },
        ],
        herramientas: [
          { nombre: "Notion / Trello", desc: "Organizar tareas y documentación" },
          { nombre: "Figma", desc: "Diseñar y prototipar la solución" },
          { nombre: "Google Analytics", desc: "Medir uso e impacto" },
          { nombre: "Canva", desc: "Crear materiales visuales y comunicación" },
        ],
        costos: [
          { concepto: "Investigación y validación", estimado: "€0 – €200" },
          { concepto: "Diseño y prototipo", estimado: "€100 – €800" },
          { concepto: "Desarrollo del MVP", estimado: "€300 – €3.000" },
          { concepto: "Marketing y lanzamiento", estimado: "€100 – €1.000" },
        ],
        prioridades: [
          { texto: "Validar la necesidad antes de invertir", nivel: "alto" },
          { texto: "Lanzar una versión mínima cuanto antes", nivel: "alto" },
          { texto: "Definir métricas de éxito", nivel: "medio" },
          { texto: "Automatizar tareas repetitivas", nivel: "bajo" },
        ],
        proximos: [
          "Escribir en una frase el problema que resuelves",
          "Hablar con 5 posibles usuarios esta semana",
          "Crear un boceto o prototipo simple",
          "Fijar una fecha objetivo para el primer lanzamiento",
        ],
      };
    },

    software(ctx) {
      const g = T._generic(ctx);
      g.herramientas = [
        { nombre: "Figma", desc: "Diseño de interfaz y prototipo" },
        { nombre: "React / Next.js", desc: "Frontend de la aplicación" },
        { nombre: "Supabase / Firebase", desc: "Backend, base de datos y auth" },
        { nombre: "GitHub", desc: "Control de versiones y CI/CD" },
        { nombre: "Vercel", desc: "Despliegue y hosting" },
      ];
      g.pasos = [
        { fase: "Fase 1 · Descubrir", texto: `Definir el problema que resuelve "${ctx.idea}" y el usuario objetivo` },
        { fase: "Fase 1 · Descubrir", texto: "Mapear historias de usuario y funciones esenciales" },
        { fase: "Fase 2 · Diseñar", texto: "Diseñar wireframes y flujo de la app en Figma" },
        { fase: "Fase 2 · Diseñar", texto: "Elegir stack técnico y arquitectura" },
        { fase: "Fase 3 · Construir", texto: "Desarrollar el MVP con las funciones core" },
        { fase: "Fase 3 · Construir", texto: "Integrar autenticación, base de datos y pagos si aplica" },
        { fase: "Fase 4 · Lanzar", texto: "Testear, desplegar y publicar la primera versión" },
      ];
      g.riesgos = [
        { texto: "Sobre-ingeniería: construir funciones que nadie usa", nivel: "alto" },
        { texto: "Deuda técnica que frena la evolución", nivel: "medio" },
        { texto: "Problemas de seguridad y protección de datos", nivel: "alto" },
        { texto: "Escalabilidad y costes de infraestructura", nivel: "medio" },
        { texto: "Dependencia de servicios externos de terceros", nivel: "bajo" },
      ];
      g.costos = [
        { concepto: "Diseño UX/UI", estimado: "€200 – €1.500" },
        { concepto: "Desarrollo del MVP", estimado: "€1.000 – €8.000" },
        { concepto: "Infraestructura / hosting (mensual)", estimado: "€0 – €150" },
        { concepto: "Dominio y servicios", estimado: "€20 – €300 / año" },
      ];
      return g;
    },

    ecommerce(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Lanzar la tienda "${ctx.idea}" con un catálogo inicial atractivo`,
        "Conseguir las primeras 10 ventas para validar el modelo",
        "Optimizar la conversión y el ticket medio",
        "Crear una base de clientes que repita compra",
      ];
      g.herramientas = [
        { nombre: "Shopify / WooCommerce", desc: "Plataforma de la tienda" },
        { nombre: "Stripe / PayPal", desc: "Pasarela de pagos" },
        { nombre: "Meta Ads", desc: "Publicidad y captación" },
        { nombre: "Klaviyo / Mailchimp", desc: "Email marketing" },
      ];
      g.costos = [
        { concepto: "Inventario inicial", estimado: "€300 – €3.000" },
        { concepto: "Plataforma e-commerce (mensual)", estimado: "€25 – €80" },
        { concepto: "Publicidad de lanzamiento", estimado: "€200 – €1.500" },
        { concepto: "Fotografía y branding", estimado: "€100 – €800" },
      ];
      g.riesgos = [
        { texto: "Stock inmovilizado que no se vende", nivel: "alto" },
        { texto: "Coste de adquisición mayor que el margen", nivel: "alto" },
        { texto: "Logística y devoluciones complejas", nivel: "medio" },
        { texto: "Alta competencia en precio", nivel: "medio" },
      ];
      return g;
    },

    marketing(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Aumentar la visibilidad de "${ctx.idea}" en el público objetivo`,
        "Generar leads cualificados de forma constante",
        "Construir una comunidad fiel alrededor de la marca",
        "Mejorar la conversión de seguidor a cliente",
      ];
      g.herramientas = [
        { nombre: "Meta Business Suite", desc: "Gestión de redes y anuncios" },
        { nombre: "Canva", desc: "Creatividades y contenido visual" },
        { nombre: "Google Analytics", desc: "Medir tráfico y conversión" },
        { nombre: "Metricool / Later", desc: "Programación de publicaciones" },
      ];
      g.costos = [
        { concepto: "Producción de contenido", estimado: "€100 – €1.000 / mes" },
        { concepto: "Inversión en anuncios", estimado: "€150 – €2.000 / mes" },
        { concepto: "Herramientas de gestión", estimado: "€0 – €80 / mes" },
      ];
      return g;
    },

    contenido(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Definir la propuesta y el nicho de "${ctx.idea}"`,
        "Publicar con constancia y crear una biblioteca de contenido",
        "Hacer crecer una audiencia comprometida",
        "Diversificar ingresos (patrocinios, membresías, productos)",
      ];
      g.herramientas = [
        { nombre: "CapCut / DaVinci", desc: "Edición de vídeo" },
        { nombre: "Canva", desc: "Miniaturas y gráficos" },
        { nombre: "Notion", desc: "Calendario editorial" },
        { nombre: "TubeBuddy / VidIQ", desc: "SEO y analítica de contenido" },
      ];
      g.riesgos = [
        { texto: "Inconstancia en la publicación", nivel: "alto" },
        { texto: "Falta de identidad o nicho claro", nivel: "medio" },
        { texto: "Dependencia del algoritmo de una plataforma", nivel: "medio" },
        { texto: "Agotamiento creativo (burnout)", nivel: "medio" },
      ];
      return g;
    },

    evento(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Definir el propósito, formato y aforo de "${ctx.idea}"`,
        "Cerrar fecha, lugar y presupuesto",
        "Conseguir la asistencia objetivo",
        "Garantizar una experiencia memorable y sin incidencias",
      ];
      g.pasos = [
        { fase: "Fase 1 · Planificar", texto: "Definir objetivo, público y fecha" },
        { fase: "Fase 1 · Planificar", texto: "Cerrar presupuesto y buscar el lugar" },
        { fase: "Fase 2 · Organizar", texto: "Contratar proveedores (catering, sonido, decoración)" },
        { fase: "Fase 2 · Organizar", texto: "Diseñar programa y logística" },
        { fase: "Fase 3 · Promocionar", texto: "Difundir invitaciones y gestionar inscripciones" },
        { fase: "Fase 4 · Ejecutar", texto: "Coordinar el día del evento y equipo" },
        { fase: "Fase 4 · Ejecutar", texto: "Recoger feedback y cerrar cuentas" },
      ];
      g.herramientas = [
        { nombre: "Eventbrite", desc: "Entradas e inscripciones" },
        { nombre: "Trello", desc: "Checklist y logística" },
        { nombre: "Canva", desc: "Invitaciones y señalética" },
        { nombre: "Google Sheets", desc: "Presupuesto y proveedores" },
      ];
      g.costos = [
        { concepto: "Lugar / alquiler", estimado: "€200 – €5.000" },
        { concepto: "Catering", estimado: "€10 – €60 / persona" },
        { concepto: "Decoración y ambientación", estimado: "€100 – €2.000" },
        { concepto: "Promoción", estimado: "€50 – €500" },
      ];
      return g;
    },

    educacion(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Definir qué aprenderá el alumno con "${ctx.idea}"`,
        "Estructurar un temario claro por módulos",
        "Conseguir los primeros alumnos y validar el contenido",
        "Lograr buenas valoraciones y finalización del curso",
      ];
      g.herramientas = [
        { nombre: "Teachable / Hotmart", desc: "Plataforma de cursos" },
        { nombre: "OBS / Loom", desc: "Grabación de clases" },
        { nombre: "Canva", desc: "Materiales y presentaciones" },
        { nombre: "Notion", desc: "Estructura y recursos del curso" },
      ];
      return g;
    },

    gastronomia(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Definir el concepto y la carta de "${ctx.idea}"`,
        "Validar la propuesta con un menú de prueba",
        "Alcanzar el punto de equilibrio mensual",
        "Fidelizar clientes y generar recomendaciones",
      ];
      g.herramientas = [
        { nombre: "TheFork / Cover Manager", desc: "Reservas" },
        { nombre: "Glovo / Uber Eats", desc: "Delivery" },
        { nombre: "TPV (Square/Ágora)", desc: "Cobros y caja" },
        { nombre: "Instagram", desc: "Difusión y comunidad" },
      ];
      g.costos = [
        { concepto: "Local y adecuación", estimado: "€2.000 – €40.000" },
        { concepto: "Equipamiento de cocina", estimado: "€1.000 – €15.000" },
        { concepto: "Materia prima inicial", estimado: "€500 – €3.000" },
        { concepto: "Licencias y permisos", estimado: "€300 – €2.000" },
      ];
      g.riesgos = [
        { texto: "Márgenes ajustados y desperdicio de comida", nivel: "alto" },
        { texto: "Ubicación con poco tránsito", nivel: "alto" },
        { texto: "Rotación de personal", nivel: "medio" },
        { texto: "Normativa sanitaria estricta", nivel: "medio" },
      ];
      return g;
    },

    salud(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Definir el resultado de bienestar que aporta "${ctx.idea}"`,
        "Crear un plan progresivo y sostenible",
        "Conseguir adherencia y hábitos duraderos",
        "Medir el progreso de forma objetiva",
      ];
      g.herramientas = [
        { nombre: "Google Calendar", desc: "Planificar sesiones" },
        { nombre: "MyFitnessPal", desc: "Seguimiento de nutrición" },
        { nombre: "Notion", desc: "Registro de progreso" },
        { nombre: "Instagram", desc: "Comunidad y motivación" },
      ];
      g.riesgos = [
        { texto: "Falta de constancia y abandono", nivel: "alto" },
        { texto: "Objetivos poco realistas", nivel: "medio" },
        { texto: "Lesión o sobreentrenamiento", nivel: "medio" },
        { texto: "Falta de seguimiento profesional", nivel: "bajo" },
      ];
      return g;
    },

    personal(ctx) {
      const g = T._generic(ctx);
      g.objetivos = [
        `Definir con claridad qué significa lograr "${ctx.idea}"`,
        "Dividir la meta en pequeños hitos medibles",
        "Crear un hábito diario o semanal sostenible",
        "Celebrar avances para mantener la motivación",
      ];
      g.herramientas = [
        { nombre: "Notion / Todoist", desc: "Organizar objetivos y tareas" },
        { nombre: "Habitica / Streaks", desc: "Seguimiento de hábitos" },
        { nombre: "Google Calendar", desc: "Bloques de tiempo" },
      ];
      g.costos = [
        { concepto: "Recursos o cursos", estimado: "€0 – €300" },
        { concepto: "Herramientas / apps", estimado: "€0 – €10 / mes" },
        { concepto: "Materiales", estimado: "€0 – €150" },
      ];
      g.riesgos = [
        { texto: "Perder la motivación con el tiempo", nivel: "alto" },
        { texto: "Metas demasiado grandes sin dividir", nivel: "medio" },
        { texto: "Falta de tiempo o priorización", nivel: "medio" },
      ];
      return g;
    },
  };

  /* ---------- definición de categorías (orden + estética) ---------- */
  const CATEGORIES = [
    { key: "objetivos", label: "Objetivos", icon: "🎯", color: "#3b82f6" },
    { key: "pasos", label: "Pasos", icon: "🪜", color: "#8b5cf6" },
    { key: "prioridades", label: "Prioridades", icon: "⭐", color: "#f59e0b" },
    { key: "riesgos", label: "Riesgos", icon: "⚠️", color: "#ef4444" },
    { key: "herramientas", label: "Herramientas", icon: "🛠️", color: "#10b981" },
    { key: "costos", label: "Costos", icon: "💰", color: "#14b8a6" },
    { key: "proximos", label: "Próximos pasos", icon: "🚀", color: "#ec4899" },
  ];

  /* ---------- generación principal ---------- */
  function generate(ideaRaw) {
    const idea = (ideaRaw || "").trim() || "Nueva idea";
    const domain = detectDomain(idea);
    const kw = keywords(idea);
    const kwLabel = kw.length ? kw.slice(0, 2).join(" y ") : "tu proyecto";
    const ctx = { idea: titleCase(idea), ideaRaw: idea, kw, kwLabel };

    const builder = T[domain.id] || T._generic;
    const data = builder(ctx);

    // Normaliza cada categoría a { key, label, icon, color, items:[{text, badge}] }
    const cats = CATEGORIES.map((c) => {
      let items = [];
      switch (c.key) {
        case "objetivos":
          items = (data.objetivos || []).map((t) => ({ text: t }));
          break;
        case "pasos":
          items = (data.pasos || []).map((p) =>
            typeof p === "string" ? { text: p } : { text: p.texto, tag: p.fase }
          );
          break;
        case "riesgos":
          items = (data.riesgos || []).map((r) => ({ text: r.texto, badge: r.nivel }));
          break;
        case "herramientas":
          items = (data.herramientas || []).map((h) => ({ text: h.nombre, sub: h.desc }));
          break;
        case "costos":
          items = (data.costos || []).map((c2) => ({ text: c2.concepto, badge: c2.estimado, badgeType: "money" }));
          break;
        case "prioridades":
          items = (data.prioridades || []).map((p) => ({ text: p.texto, badge: p.nivel }));
          break;
        case "proximos":
          items = (data.proximos || []).map((t) => ({ text: t }));
          break;
      }
      return { ...c, items };
    });

    return {
      idea: ctx.idea,
      domain: { id: domain.id, label: domain.label, icon: domain.icon },
      keywords: kw,
      categories: cats,
      createdAt: new Date().toISOString(),
    };
  }

  global.IdeaEngine = { generate, detectDomain, keywords, CATEGORIES, DOMAINS };
})(window);
