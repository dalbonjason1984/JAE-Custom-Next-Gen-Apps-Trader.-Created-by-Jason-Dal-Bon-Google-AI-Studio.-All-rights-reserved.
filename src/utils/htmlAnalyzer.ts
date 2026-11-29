import {
  AnalysisDimensionId,
  AnalysisDimensionResult,
  HtmlAnalysisReport,
  HtmlAppItem,
  PipPlan,
  PipTask,
} from '../types/jae';

export const ANALYSIS_DIMENSION_META: {
  id: AnalysisDimensionId;
  label: string;
  shortDesc: string;
}[] = [
  {
    id: 'complexity',
    label: 'Complejidad Interna',
    shortDesc: 'Profundidad DOM, bloques JS, flujo asíncrono y acoplamiento estructural.',
  },
  {
    id: 'potential',
    label: 'Potencial & Mercado',
    shortDesc: 'Preparación comercial, diferenciación técnica y valor de despliegue.',
  },
  {
    id: 'evolution',
    label: 'Evolución Técnica',
    shortDesc: 'Rutas concretas de mejora, modularización y deuda técnica detectada.',
  },
  {
    id: 'capabilities',
    label: 'Capacidades & APIs',
    shortDesc: 'Motores web activos (Canvas, WebGL, Audio, Storage, Fetch, SVG).',
  },
  {
    id: 'size',
    label: 'Tamaño & Optimización',
    shortDesc: 'Peso en bytes, líneas de código, scripts inline y dependencias CDN.',
  },
  {
    id: 'functions',
    label: 'Funciones & Lógica',
    shortDesc: 'Inventario de funciones JavaScript, clases y controles interactivos.',
  },
  {
    id: 'utility',
    label: 'Utilidad & UX',
    shortDesc: 'Accesibilidad, viewport responsivo, claridad semántica y propósito.',
  },
  {
    id: 'projection',
    label: 'Proyección & Escalabilidad',
    shortDesc: 'Horizonte de expansión hacia PWA, Leading App, Store o SaaS.',
  },
];

function computeMaxDomDepth(node: Element | null, currentDepth = 1): number {
  if (!node || !node.children || node.children.length === 0) return currentDepth;
  let max = currentDepth;
  for (let i = 0; i < node.children.length; i++) {
    const d = computeMaxDomDepth(node.children[i], currentDepth + 1);
    if (d > max) max = d;
  }
  return max;
}

function extractFunctionsFromScript(scriptContent: string): string[] {
  const found = new Set<string>();
  const patterns = [
    /\bfunction\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\(/g,
    /\b(?:const|let|var)\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\s*=\s*(?:async\s*)?\([^)]*\)\s*=>/g,
    /\bclass\s+([a-zA-Z_$][a-zA-Z0-9_$]*)\b/g,
  ];
  for (const regex of patterns) {
    let match: RegExpExecArray | null = regex.exec(scriptContent);
    while (match !== null) {
      if (match[1]) found.add(match[1]);
      if (found.size >= 40) break;
      match = regex.exec(scriptContent);
    }
  }
  return Array.from(found);
}

function clampScore(value: number): number {
  return Math.max(12, Math.min(100, Math.round(value)));
}

function formatDateNow(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
}

export function analyzeHtmlAppArchitecture(
  app: HtmlAppItem,
  sourceOrigin: HtmlAnalysisReport['sourceOrigin'] = 'studio'
): HtmlAnalysisReport {
  const html = app.htmlCode || '';
  const sizeBytes = new Blob([html]).size;
  const lineCount = html.split(/\r\n|\r|\n/).length;

  let domNodeCount = 0;
  let maxDepth = 1;
  let scriptCount = 0;
  let styleCount = 0;
  let interactiveControlsCount = 0;
  let externalDepsCount = 0;
  let scriptBodies = '';
  let hasTitle = /<title>[^<]+<\/title>/i.test(html);
  let hasViewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const hasDoctype = /<!doctype\s+html/i.test(html);
  const hasCopyright = /Jason Dal Bon/i.test(html);

  if (typeof DOMParser !== 'undefined') {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    domNodeCount = doc.querySelectorAll('*').length;
    maxDepth = doc.body ? computeMaxDomDepth(doc.body) : 1;
    const scripts = Array.from(doc.querySelectorAll('script'));
    scriptCount = scripts.length;
    scriptBodies = scripts.map((s) => s.textContent || '').join('\n');
    styleCount = doc.querySelectorAll('style').length;
    interactiveControlsCount = doc.querySelectorAll(
      'button, input, select, textarea, a[href], [role="button"], canvas'
    ).length;
    externalDepsCount = doc.querySelectorAll(
      'script[src], link[rel="stylesheet"][href]'
    ).length;
    hasTitle = hasTitle || Boolean(doc.querySelector('title')?.textContent?.trim());
    hasViewport = hasViewport || Boolean(doc.querySelector('meta[name="viewport"]'));
  } else {
    domNodeCount = (html.match(/<[a-zA-Z]/g) || []).length;
    scriptCount = (html.match(/<script[\s>]/gi) || []).length;
    styleCount = (html.match(/<style[\s>]/gi) || []).length;
    interactiveControlsCount = (html.match(/<(button|input|select|textarea|canvas)\b/gi) || []).length;
    externalDepsCount = (html.match(/https?:\/\/[^"'\s>]+/gi) || []).length;
    scriptBodies = html;
  }

  const detectedFunctions = extractFunctionsFromScript(scriptBodies);

  // Capabilities detection
  const capabilities: string[] = [];
  if (/<canvas|getContext\(['"]2d/i.test(html)) capabilities.push('Canvas 2D / Gráficos');
  if (/webgl|three\.js|THREE\./i.test(html)) capabilities.push('WebGL / Render 3D');
  if (/AudioContext|webkitAudioContext|<audio/i.test(html)) capabilities.push('Web Audio / Síntesis');
  if (/localStorage|sessionStorage|indexedDB/i.test(html)) capabilities.push('Persistencia Local');
  if (/\bfetch\(|XMLHttpRequest|WebSocket/i.test(html)) capabilities.push('Red / APIs Asíncronas');
  if (/<svg[\s>]/i.test(html)) capabilities.push('Vectorización SVG');
  if (/aria-|role=/i.test(html)) capabilities.push('Semántica ARIA');
  if (hasViewport && /@media|grid|flex/i.test(html)) capabilities.push('Layout Responsivo');
  if (/requestAnimationFrame|setInterval/i.test(html)) capabilities.push('Bucle Tiempo Real');
  if (capabilities.length === 0) capabilities.push('Documento HTML Base');

  // Scores calculation (deterministic from AST/code properties)
  const complexityRaw =
    18 +
    Math.min(28, domNodeCount * 0.45) +
    Math.min(18, maxDepth * 2.2) +
    Math.min(20, detectedFunctions.length * 3.5) +
    Math.min(16, capabilities.length * 3);
  const complexityScore = clampScore(complexityRaw);
  const complexityLabel: HtmlAnalysisReport['complexityLabel'] =
    complexityScore >= 78
      ? 'Arquitectura Avanzada'
      : complexityScore >= 56
      ? 'Alta'
      : complexityScore >= 34
      ? 'Media'
      : 'Baja';

  const utilityScore = clampScore(
    32 +
      (hasTitle ? 12 : 0) +
      (hasViewport ? 14 : 0) +
      Math.min(24, interactiveControlsCount * 4) +
      (capabilities.includes('Semántica ARIA') ? 10 : 0) +
      (capabilities.includes('Layout Responsivo') ? 8 : 0)
  );

  const potentialScore = clampScore(
    28 +
      capabilities.length * 6.5 +
      Math.min(22, detectedFunctions.length * 3) +
      (hasDoctype && hasViewport ? 12 : 0) +
      (hasCopyright ? 8 : 0) +
      (interactiveControlsCount >= 2 ? 10 : 0)
  );

  const sizeEfficiencyScore = clampScore(
    sizeBytes < 600
      ? 45
      : sizeBytes <= 120_000
      ? 92 - externalDepsCount * 4
      : Math.max(40, 88 - Math.floor(sizeBytes / 40_000) * 6)
  );

  const functionsScore = clampScore(
    20 + Math.min(45, detectedFunctions.length * 7) + Math.min(35, interactiveControlsCount * 5)
  );

  const capabilitiesScore = clampScore(22 + capabilities.length * 10);

  // Evolution paths based on concrete technical findings
  const evolutionPaths: string[] = [];
  if (!hasDoctype) evolutionPaths.push('Incorporar declaración estándar <!doctype html>');
  if (!hasViewport) evolutionPaths.push('Agregar meta viewport para soporte móvil y tiendas');
  if (!hasTitle) evolutionPaths.push('Definir etiqueta <title> descriptiva para SEO y Studio');
  if (!hasCopyright) evolutionPaths.push('Inyectar atribución oficial "Created by Jason Dal Bon"');
  if (!capabilities.includes('Persistencia Local')) {
    evolutionPaths.push('Añadir guardado de estado con localStorage o sincronización Cloud');
  }
  if (!capabilities.includes('Semántica ARIA')) {
    evolutionPaths.push('Reforzar accesibilidad WCAG con atributos aria-label y foco visible');
  }
  if (externalDepsCount > 0) {
    evolutionPaths.push('Consolidar dependencias externas para ejecución 100% standalone offline');
  }
  if (detectedFunctions.length < 3) {
    evolutionPaths.push('Estructurar la lógica en funciones modulares y controladores de eventos');
  }
  if (evolutionPaths.length === 0) {
    evolutionPaths.push('Empaquetar en Leading App / PWA con firma SHA-256 para distribución comercial');
  }

  const evolutionScore = clampScore(95 - evolutionPaths.length * 7);
  const projectionScore = clampScore(
    (potentialScore * 0.4 + utilityScore * 0.3 + complexityScore * 0.3)
  );

  // Semantic utility inference
  const combinedText = `${app.title} ${app.description} ${html.slice(0, 1500)}`.toLowerCase();
  let utilitySummary = 'Herramienta web interactiva modular lista para Studio Mónaco.';
  if (/aero|vuelo|oaci|flight|telemetry|radar/.test(combinedText)) {
    utilitySummary = 'Consola operacional aeronáutica / telemetría de alta precisión.';
  } else if (/audio|lufs|sound|synth|mams|music|studio/.test(combinedText)) {
    utilitySummary = 'Estación de procesamiento multimedia, audio y masterización.';
  } else if (/sport|biomec|run|fit|calisten/.test(combinedText)) {
    utilitySummary = 'Monitor analítico deportivo y métrica biomecánica.';
  } else if (/game|canvas|score|play|arcade/.test(combinedText)) {
    utilitySummary = 'Aplicación lúdica interactiva con render en tiempo real.';
  } else if (/trade|fin|chart|dashboard|crm|erp|admin/.test(combinedText)) {
    utilitySummary = 'Panel ejecutivo de análisis, finanzas o gestión operativa.';
  }

  const projectionLabel =
    projectionScore >= 78
      ? 'Listo para Escala Comercial / Tiendas'
      : projectionScore >= 58
      ? 'Candidato a Bundle & PWA Pro'
      : 'Prototipo en Evolución PIP';

  const dimensions: AnalysisDimensionResult[] = [
    {
      id: 'complexity',
      label: 'Complejidad Interna',
      score: complexityScore,
      level: complexityLabel,
      summary: `${domNodeCount} nodos DOM con profundidad máx. ${maxDepth} y ${scriptCount} bloque(s) script.`,
      metrics: [
        { label: 'Nodos DOM', value: String(domNodeCount) },
        { label: 'Profundidad DOM', value: `${maxDepth} niveles` },
        { label: 'Bloques Script', value: String(scriptCount) },
        { label: 'Bloques Style', value: String(styleCount) },
      ],
      recommendations: evolutionPaths.slice(0, 3),
    },
    {
      id: 'potential',
      label: 'Potencial & Mercado',
      score: potentialScore,
      level: potentialScore >= 75 ? 'Alto Potencial' : 'Potencial Medio',
      summary: `Capacidades activas (${capabilities.length}) y nivel de interactividad para despliegue.`,
      metrics: [
        { label: 'Índice Potencial', value: `${potentialScore}/100` },
        { label: 'Controles UI', value: String(interactiveControlsCount) },
        { label: 'Autoría JAE', value: hasCopyright ? 'Verificada' : 'Pendiente' },
        { label: 'Preparación', value: hasDoctype && hasViewport ? 'Estándar' : 'Parcial' },
      ],
      recommendations: [
        !hasCopyright ? 'Inyectar meta autoría Created by Jason Dal Bon' : 'Validar checklist de tienda',
        interactiveControlsCount < 3
          ? 'Ampliar controles interactivos y flujo de usuario'
          : 'Integrar en Leading App o Bundle comercial',
      ],
    },
    {
      id: 'evolution',
      label: 'Evolución Técnica',
      score: evolutionScore,
      level: `${evolutionPaths.length} mejoras detectadas`,
      summary: `${evolutionPaths.length} rutas priorizadas para elevar madurez técnica.`,
      metrics: [
        { label: 'Madurez Actual', value: `${evolutionScore}/100` },
        { label: 'Brechas Abiertas', value: String(evolutionPaths.length) },
        { label: 'Doctype HTML5', value: hasDoctype ? 'Sí' : 'Falta' },
        { label: 'Viewport Móvil', value: hasViewport ? 'Sí' : 'Falta' },
      ],
      recommendations: evolutionPaths,
    },
    {
      id: 'capabilities',
      label: 'Capacidades & APIs',
      score: capabilitiesScore,
      level: `${capabilities.length} capacidades`,
      summary: `Motores detectados: ${capabilities.join(', ')}.`,
      metrics: [
        { label: 'APIs / Motores', value: String(capabilities.length) },
        { label: 'Principal', value: capabilities[0] || 'HTML Base' },
        { label: 'Persistencia', value: capabilities.includes('Persistencia Local') ? 'Activa' : 'Sin Storage' },
        { label: 'Red / Fetch', value: capabilities.includes('Red / APIs Asíncronas') ? 'Sí' : 'Offline' },
      ],
      recommendations: [
        !capabilities.includes('Persistencia Local')
          ? 'Habilitar persistencia local para sesiones de usuario'
          : 'Sincronizar estado con Studio Mónaco o Drive',
        !capabilities.includes('Layout Responsivo')
          ? 'Adoptar CSS Grid/Flex y media queries adaptativas'
          : 'Verificar vista móvil y tablet en Studio Mónaco',
      ],
    },
    {
      id: 'size',
      label: 'Tamaño & Optimización',
      score: sizeEfficiencyScore,
      level: sizeBytes > 100_000 ? 'Pesado' : 'Compacto Standalone',
      summary: `${(sizeBytes / 1024).toFixed(1)} KB distribuidos en ${lineCount} líneas de código.`,
      metrics: [
        { label: 'Peso Total', value: `${(sizeBytes / 1024).toFixed(1)} KB` },
        { label: 'Líneas', value: String(lineCount) },
        { label: 'Deps. Externas', value: String(externalDepsCount) },
        { label: 'Eficiencia', value: `${sizeEfficiencyScore}/100` },
      ],
      recommendations: [
        externalDepsCount > 0
          ? `Reducir ${externalDepsCount} dependencia(s) externa(s) para modo 100% offline`
          : 'Empaquetado standalone óptimo sin dependencias externas',
        lineCount > 250
          ? 'Separar secciones CSS/JS lógicas para facilitar mantenimiento'
          : 'Tamaño ideal para carga instantánea en Leading App',
      ],
    },
    {
      id: 'functions',
      label: 'Funciones & Lógica',
      score: functionsScore,
      level: `${detectedFunctions.length} funciones JS`,
      summary:
        detectedFunctions.length > 0
          ? `Detectadas: ${detectedFunctions.slice(0, 6).join(', ')}${detectedFunctions.length > 6 ? '...' : ''}.`
          : 'Sin funciones JavaScript nominales declaradas.',
      metrics: [
        { label: 'Funciones / Clases', value: String(detectedFunctions.length) },
        { label: 'Controles UI', value: String(interactiveControlsCount) },
        { label: 'Scripts', value: String(scriptCount) },
        { label: 'Densidad Lógica', value: `${functionsScore}/100` },
      ],
      recommendations: [
        detectedFunctions.length < 3
          ? 'Encapsular eventos y cálculos en funciones nombradas reutilizables'
          : 'Agregar manejo defensivo de errores try/catch en funciones clave',
      ],
    },
    {
      id: 'utility',
      label: 'Utilidad & UX',
      score: utilityScore,
      level: utilityScore >= 70 ? 'Alta Utilidad' : 'En Refinamiento',
      summary: utilitySummary,
      metrics: [
        { label: 'Índice UX', value: `${utilityScore}/100` },
        { label: 'Título <title>', value: hasTitle ? 'Definido' : 'Falta' },
        { label: 'Accesibilidad ARIA', value: capabilities.includes('Semántica ARIA') ? 'Presente' : 'Básica' },
        { label: 'Responsividad', value: hasViewport ? 'Configurada' : 'Pendiente' },
      ],
      recommendations: [
        !hasTitle ? 'Definir <title> claro para navegación y tiendas' : 'Optimizar contraste y jerarquía visual',
        !capabilities.includes('Semántica ARIA')
          ? 'Añadir etiquetas aria-label a botones y controles'
          : 'Validar flujo de teclado y lectores de pantalla',
      ],
    },
    {
      id: 'projection',
      label: 'Proyección & Escalabilidad',
      score: projectionScore,
      level: projectionLabel,
      summary: `Proyección: ${projectionLabel} (índice global ${projectionScore}/100).`,
      metrics: [
        { label: 'Score Proyección', value: `${projectionScore}/100` },
        { label: 'Destino Sugerido', value: projectionScore >= 75 ? 'Play/App/Web' : 'PIP + Bundle' },
        { label: 'Standalone Ready', value: externalDepsCount === 0 && hasDoctype ? 'Sí' : 'Parcial' },
        { label: 'Escalabilidad', value: complexityScore >= 50 ? 'Modular' : 'Inicial' },
      ],
      recommendations: [
        'Completar tareas críticas en Gestión PIP antes de enviar a Finalize',
        'Integrar en una Leading App de su categoría o Bundle temático',
      ],
    },
  ];

  const overallScore = clampScore(
    dimensions.reduce((acc, d) => acc + d.score, 0) / dimensions.length
  );

  return {
    appId: app.id,
    analyzedAt: formatDateNow(),
    sourceOrigin,
    overallScore,
    complexityScore,
    complexityLabel,
    potentialScore,
    projectionLabel,
    utilitySummary,
    sizeBytes,
    lineCount,
    domNodeCount,
    scriptCount,
    styleCount,
    interactiveControlsCount,
    externalDepsCount,
    detectedFunctions,
    capabilities,
    evolutionPaths,
    dimensions,
  };
}

export function buildPipPlanFromAnalysis(
  report: HtmlAnalysisReport,
  activeDimension: AnalysisDimensionId = 'complexity',
  existingPlan?: PipPlan
): PipPlan {
  const now = formatDateNow();
  const tasks: PipTask[] = [];
  let seq = 1;

  for (const dim of report.dimensions) {
    for (const rec of dim.recommendations) {
      let autoActionType: PipTask['autoActionType'];
      const lower = rec.toLowerCase();
      if (lower.includes('doctype')) autoActionType = 'inject-doctype';
      else if (lower.includes('viewport')) autoActionType = 'inject-viewport';
      else if (lower.includes('<title>')) autoActionType = 'inject-title';
      else if (lower.includes('jason dal bon')) autoActionType = 'inject-copyright';

      // Preserve existing status if same title existed
      const prev = existingPlan?.tasks.find((t) => t.title === rec && t.dimensionId === dim.id);

      tasks.push({
        id: prev?.id || `PIP-${report.appId}-${dim.id}-${seq++}`,
        dimensionId: dim.id,
        title: rec,
        description: `Categoría ${dim.label} · Score actual: ${dim.score}/100 (${dim.level})`,
        priority: dim.score < 55 ? 'alta' : dim.score < 78 ? 'media' : 'baja',
        status: prev?.status ?? 'pendiente',
        autoActionType,
        updatedAt: prev?.updatedAt ?? now,
      });
    }
  }

  // Keep any user custom tasks that aren't in auto-generated titles
  const customTasks = (existingPlan?.tasks ?? []).filter(
    (t) => !tasks.some((auto) => auto.title === t.title && auto.dimensionId === t.dimensionId)
  );

  return {
    appId: report.appId,
    activeDimension,
    targetReleaseNote:
      existingPlan?.targetReleaseNote ||
      `Plan de perfeccionamiento PIP para ${report.projectionLabel}`,
    tasks: [...tasks, ...customTasks],
    iterationsCount: existingPlan?.iterationsCount ?? 0,
    lastWorkedAt: now,
  };
}

export function applySafeHtmlEnhancement(
  app: HtmlAppItem,
  action: NonNullable<PipTask['autoActionType']>,
  adminEmail: string
): string {
  let code = app.htmlCode;

  if (action === 'inject-doctype' && !/<!doctype\s+html/i.test(code)) {
    if (/<html[\s>]/i.test(code)) {
      code = `<!doctype html>\n${code}`;
    } else {
      code = `<!doctype html>\n<html lang="es">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>${app.title}</title>\n</head>\n<body>\n${code}\n</body>\n</html>`;
    }
  }

  if (action === 'inject-viewport' && !/<meta[^>]+name=["']viewport["']/i.test(code)) {
    const tag = `  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n`;
    if (/<\/head>/i.test(code)) {
      code = code.replace(/<\/head>/i, `${tag}</head>`);
    } else if (/<html[^>]*>/i.test(code)) {
      code = code.replace(/<html[^>]*>/i, (m) => `${m}\n<head>\n${tag}</head>`);
    } else {
      code = `<meta name="viewport" content="width=device-width, initial-scale=1.0" />\n${code}`;
    }
  }

  if (action === 'inject-title' && !/<title>[^<]+<\/title>/i.test(code)) {
    const tag = `  <title>${app.title} — JAE Custom</title>\n`;
    if (/<\/head>/i.test(code)) {
      code = code.replace(/<\/head>/i, `${tag}</head>`);
    } else {
      code = `<title>${app.title} — JAE Custom</title>\n${code}`;
    }
  }

  if (action === 'inject-copyright' && !/Jason Dal Bon/i.test(code)) {
    const tags = `  <meta name="author" content="Jason Dal Bon (${adminEmail})" />\n  <meta name="copyright" content="Created by Jason Dal Bon, all rights reserved." />\n`;
    if (/<\/head>/i.test(code)) {
      code = code.replace(/<\/head>/i, `${tags}</head>`);
    } else {
      code = `<!-- JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved. -->\n${code}`;
    }
  }

  return code;
}
