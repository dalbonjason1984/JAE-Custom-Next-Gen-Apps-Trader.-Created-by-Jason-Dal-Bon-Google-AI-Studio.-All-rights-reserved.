import {
  HtmlAppItem,
  HtmlBundle,
  HtmlCategory,
  JaeSystemState,
} from '../types/jae';

export function computeFastChecksum(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).toUpperCase().padStart(12, '0');
  return `JAE-NG-${hex}`;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeJsonForScript(obj: unknown): string {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function sanitizeFilename(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'jae_custom_app';
}

export function buildStandaloneHtmlApp(
  app: HtmlAppItem,
  adminEmail: string,
  categoryNames: string[],
  stateName: string
): string {
  const hasDocWrapper = /<html[\s>]/i.test(app.htmlCode) && /<!doctype/i.test(app.htmlCode);
  const metaHeader = `<!--
  JAE Custom Apps of Next Generation
  App: ${app.title.replace(/-->/g, '')} (${app.id} v${app.version})
  Admin Access: ${adminEmail}
  Estado: ${stateName}
  Categorías: ${categoryNames.join(', ') || 'Sin categoría'}
  Checksum: ${app.checksum}
  Created by Jason Dal Bon, all rights reserved.
-->`;

  if (hasDocWrapper) {
    return `${metaHeader}\n${app.htmlCode}`;
  }

  return `${metaHeader}
<!doctype html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(app.title)} — JAE Custom Apps of Next Generation</title>
  <meta name="author" content="Jason Dal Bon (${escapeHtml(adminEmail)})" />
  <meta name="copyright" content="Created by Jason Dal Bon, all rights reserved." />
</head>
<body style="margin:0;background:#070b14;color:#f8fafc;font-family:system-ui,-apple-system,sans-serif;">
${app.htmlCode}
</body>
</html>`;
}

export function buildStandaloneBundleHtml(
  bundle: HtmlBundle,
  apps: HtmlAppItem[],
  categories: HtmlCategory[],
  stateName: string,
  adminEmail: string
): string {
  const bundleApps = apps.filter((a) => bundle.appIds.includes(a.id));
  const payload = {
    bundleId: bundle.id,
    name: bundle.name,
    description: bundle.description,
    stateName,
    adminEmail,
    categories: categories.filter((c) => bundle.categoryIds.includes(c.id)).map((c) => c.name),
    copyright: 'JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.',
    apps: bundleApps.map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description,
      version: a.version,
      htmlCode: a.htmlCode,
    })),
  };

  return `<!doctype html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(bundle.name)} — Bundle Standalone | JAE Custom</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #070b14; color: #f1f5f9; font-family: system-ui, -apple-system, sans-serif; height: 100vh; display: flex; flex-direction: column; }
    header { padding: 12px 20px; background: #0a0f1d; border-bottom: 1px solid #1e293b; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .brand { font-weight: 700; font-size: 14px; }
    .meta { font-size: 12px; color: #94a3b8; font-family: ui-monospace, monospace; }
    .shell { display: flex; flex: 1; min-height: 0; }
    aside { width: 260px; background: #0a0f1d; border-right: 1px solid #1e293b; padding: 12px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; }
    button.app-btn { text-align: left; width: 100%; padding: 10px 12px; background: #0f172a; border: 1px solid #1e293b; color: #e2e8f0; border-radius: 8px; cursor: pointer; font-size: 12px; }
    button.app-btn.active { border-color: #06b6d4; color: #22d3ee; }
    main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    iframe { flex: 1; width: 100%; border: 0; background: #070b14; }
    footer { padding: 8px 20px; border-top: 1px solid #1e293b; background: #0a0f1d; font-size: 11px; color: #64748b; text-align: center; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="brand">${escapeHtml(bundle.name)}</div>
      <div class="meta">Admin: ${escapeHtml(adminEmail)} · Estado: ${escapeHtml(stateName)}</div>
    </div>
    <div class="meta">${bundleApps.length} Apps HTML</div>
  </header>
  <div class="shell">
    <aside id="nav"></aside>
    <main>
      <iframe id="viewer" sandbox="allow-scripts" title="Vista Standalone"></iframe>
    </main>
  </div>
  <footer>JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.</footer>
  <script id="bundle-data" type="application/json">${escapeJsonForScript(payload)}</script>
  <script>
    const data = JSON.parse(document.getElementById('bundle-data').textContent);
    const nav = document.getElementById('nav');
    const viewer = document.getElementById('viewer');
    function selectApp(idx) {
      const app = data.apps[idx];
      if (!app) return;
      viewer.srcdoc = app.htmlCode;
      Array.from(nav.children).forEach((el, i) => el.classList.toggle('active', i === idx));
    }
    data.apps.forEach((app, idx) => {
      const btn = document.createElement('button');
      btn.className = 'app-btn';
      btn.textContent = app.title + ' (v' + app.version + ')';
      btn.onclick = () => selectApp(idx);
      nav.appendChild(btn);
    });
    if (data.apps.length > 0) selectApp(0);
  </script>
</body>
</html>`;
}

export function buildStandaloneAdminSuiteHtml(state: JaeSystemState): string {
  const payload = {
    generatedAt: new Date().toISOString(),
    adminEmail: state.user.email,
    authLevel: state.user.authLevel,
    copyright: 'JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.',
    categories: state.htmlCategories,
    customStates: state.customStates,
    htmlApps: state.htmlApps,
    htmlBundles: state.htmlBundles,
    reservoirEntries: state.reservoirEntries,
  };

  return `<!doctype html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>JAE Custom Apps of Next Generation — Admin Standalone (${escapeHtml(state.user.email)})</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #070b14; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; height: 100vh; display: flex; flex-direction: column; }
    header { padding: 14px 24px; background: #0a0f1d; border-bottom: 1px solid #1e293b; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
    .title { font-size: 16px; font-weight: 700; }
    .sub { font-size: 12px; color: #94a3b8; font-family: ui-monospace, monospace; margin-top: 2px; }
    .controls { display: flex; gap: 10px; align-items: center; }
    select { background: #0f172a; color: #f1f5f9; border: 1px solid #1e293b; padding: 6px 10px; border-radius: 8px; font-size: 12px; }
    .shell { display: flex; flex: 1; min-height: 0; }
    aside { width: 300px; background: #0a0f1d; border-right: 1px solid #1e293b; padding: 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
    .card { text-align: left; width: 100%; padding: 10px 12px; background: #0f172a; border: 1px solid #1e293b; color: #e2e8f0; border-radius: 8px; cursor: pointer; }
    .card.active { border-color: #06b6d4; }
    .card-title { font-size: 13px; font-weight: 600; }
    .card-meta { font-size: 11px; color: #94a3b8; font-family: ui-monospace, monospace; margin-top: 4px; }
    main { flex: 1; display: flex; flex-direction: column; min-width: 0; }
    iframe { flex: 1; width: 100%; border: 0; background: #070b14; }
    footer { padding: 10px 24px; border-top: 1px solid #1e293b; background: #0a0f1d; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <header>
    <div>
      <div class="title">JAE Custom Apps of Next Generation — Admin Standalone</div>
      <div class="sub">Admin Access: ${escapeHtml(state.user.email)} · ${escapeHtml(state.user.authLevel)} · ${state.htmlApps.length} Apps HTML · ${state.reservoirEntries.length} Finalizadas</div>
    </div>
    <div class="controls">
      <select id="cat-filter" aria-label="Filtrar por categoría"></select>
      <select id="state-filter" aria-label="Filtrar por estado"></select>
    </div>
  </header>
  <div class="shell">
    <aside id="app-list"></aside>
    <main>
      <iframe id="preview" sandbox="allow-scripts" title="JAE Standalone App Viewer"></iframe>
    </main>
  </div>
  <footer>
    <span>Created by Jason Dal Bon, all rights reserved.</span>
    <span id="active-meta"></span>
  </footer>
  <script id="jae-admin-payload" type="application/json">${escapeJsonForScript(payload)}</script>
  <script>
    const payload = JSON.parse(document.getElementById('jae-admin-payload').textContent);
    const catSelect = document.getElementById('cat-filter');
    const stateSelect = document.getElementById('state-filter');
    const listEl = document.getElementById('app-list');
    const preview = document.getElementById('preview');
    const activeMeta = document.getElementById('active-meta');

    catSelect.innerHTML = '<option value="ALL">Todas las categorías</option>' +
      payload.categories.map(c => '<option value="' + c.id + '">' + c.name + '</option>').join('');
    stateSelect.innerHTML = '<option value="ALL">Todos los estados</option>' +
      payload.customStates.map(s => '<option value="' + s.id + '">' + s.name + '</option>').join('');

    let selectedId = payload.htmlApps[0] ? payload.htmlApps[0].id : null;

    function render() {
      const cat = catSelect.value;
      const st = stateSelect.value;
      const items = payload.htmlApps.filter(a =>
        (cat === 'ALL' || a.categoryIds.includes(cat)) &&
        (st === 'ALL' || a.customStateId === st)
      );
      listEl.innerHTML = '';
      items.forEach(app => {
        const stObj = payload.customStates.find(s => s.id === app.customStateId);
        const btn = document.createElement('button');
        btn.className = 'card' + (app.id === selectedId ? ' active' : '');
        const t = document.createElement('div');
        t.className = 'card-title';
        t.textContent = app.title;
        const m = document.createElement('div');
        m.className = 'card-meta';
        m.textContent = app.id + ' · v' + app.version + ' · ' + (stObj ? stObj.name : '');
        btn.appendChild(t);
        btn.appendChild(m);
        btn.onclick = () => { selectedId = app.id; render(); };
        listEl.appendChild(btn);
      });
      const current = items.find(a => a.id === selectedId) || items[0];
      if (current) {
        selectedId = current.id;
        preview.srcdoc = current.htmlCode;
        activeMeta.textContent = current.id + ' · Checksum: ' + current.checksum;
      } else {
        preview.srcdoc = '<body style="background:#070b14;color:#94a3b8;font-family:sans-serif;padding:32px">Sin aplicaciones para el filtro seleccionado.</body>';
        activeMeta.textContent = '';
      }
    }

    catSelect.onchange = render;
    stateSelect.onchange = render;
    render();
  </script>
</body>
</html>`;
}

export async function sha256Hex(input: string): Promise<string> {
  try {
    if (typeof window !== 'undefined' && window.crypto?.subtle) {
      const encoded = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
    }
  } catch {
    // Fallback below
  }
  return computeFastChecksum(input);
}

export interface HtmlPublishingAudit {
  hasDoctype: boolean;
  hasViewport: boolean;
  hasTitle: boolean;
  hasNoLiteralSecrets: boolean;
  hasCopyright: boolean;
  passedCount: number;
  totalCount: number;
  warnings: string[];
}

export function auditHtmlCodeForPublishing(htmlCode: string): HtmlPublishingAudit {
  const hasDoctype = /<!doctype\s+html/i.test(htmlCode);
  const hasViewport = /<meta[^>]+name=["']viewport["']/i.test(htmlCode);
  const hasTitle = /<title>[^<]+<\/title>/i.test(htmlCode);
  const hasSecretLeak = /(AIza[0-9A-Za-z_-]{20,}|sk-[0-9A-Za-z]{20,}|ghp_[0-9A-Za-z]{20,})/.test(
    htmlCode
  );
  const hasNoLiteralSecrets = !hasSecretLeak;
  const hasCopyright = /Jason Dal Bon/i.test(htmlCode);

  const warnings: string[] = [];
  if (!hasDoctype) warnings.push('Falta declaración <!doctype html>');
  if (!hasViewport) warnings.push('Falta meta viewport responsivo');
  if (!hasTitle) warnings.push('Falta etiqueta <title>');
  if (!hasNoLiteralSecrets) warnings.push('Se detectó patrón similar a clave literal en el HTML');
  if (!hasCopyright) warnings.push('Sin atribución explícita "Created by Jason Dal Bon"');

  const checks = [hasDoctype, hasViewport, hasTitle, hasNoLiteralSecrets, hasCopyright];
  return {
    hasDoctype,
    hasViewport,
    hasTitle,
    hasNoLiteralSecrets,
    hasCopyright,
    passedCount: checks.filter(Boolean).length,
    totalCount: checks.length,
    warnings,
  };
}

export function buildLeadingAppHtml(
  title: string,
  subtitle: string,
  selectedApps: HtmlAppItem[],
  adminEmail: string
): string {
  const payload = {
    title,
    subtitle,
    adminEmail,
    generatedAt: new Date().toISOString(),
    apps: selectedApps.map((app) => ({
      id: app.id,
      title: app.title,
      version: app.version,
      subcategory: app.internalSubcategory || 'Core Engine',
      htmlCode: app.htmlCode,
    })),
  };

  return `<!doctype html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)} — Leading App | JAE Custom</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; background: #070b14; color: #f8fafc; font-family: system-ui, -apple-system, sans-serif; height: 100vh; display: flex; flex-direction: column; }
    .topbar { background: #0a0f1d; border-bottom: 1px solid #1e293b; }
    .topbar-head { padding: 10px 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
    .brand { font-size: 14px; font-weight: 700; color: #f8fafc; }
    .meta { font-size: 11px; color: #94a3b8; font-family: ui-monospace, monospace; }
    .actions { display: flex; align-items: center; gap: 10px; }
    select, button { background: #0f172a; color: #f1f5f9; border: 1px solid #1e293b; border-radius: 8px; padding: 6px 10px; font-size: 12px; cursor: pointer; }
    button:hover, select:hover { border-color: #06b6d4; }
    .drawer { padding: 10px 18px 14px; border-top: 1px solid #1e293b; display: flex; flex-wrap: wrap; gap: 8px; background: #090d16; }
    .drawer.collapsed { display: none; }
    .chip-btn { padding: 6px 10px; font-size: 12px; border-radius: 6px; border: 1px solid #1e293b; background: #0f172a; color: #cbd5e1; }
    .chip-btn.active { background: #06b6d4; color: #020617; border-color: #06b6d4; font-weight: 700; }
    main { flex: 1; display: flex; min-height: 0; }
    iframe { flex: 1; width: 100%; border: 0; background: #070b14; }
    footer { padding: 6px 18px; background: #0a0f1d; border-top: 1px solid #1e293b; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-head">
      <div>
        <div class="brand">${escapeHtml(title)}</div>
        <div class="meta">${escapeHtml(subtitle)} · ${selectedApps.length} Apps incluidas · Admin: ${escapeHtml(adminEmail)}</div>
      </div>
      <div class="actions">
        <select id="app-dropdown" aria-label="Seleccionar aplicación"></select>
        <button id="toggle-drawer" type="button">Menú Desplegable ▾</button>
      </div>
    </div>
    <div id="unified-drawer" class="drawer collapsed"></div>
  </header>
  <main>
    <iframe id="leading-frame" sandbox="allow-scripts" title="Leading App Viewport"></iframe>
  </main>
  <footer>
    <span>JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.</span>
    <span id="current-node"></span>
  </footer>
  <script id="leading-payload" type="application/json">${escapeJsonForScript(payload)}</script>
  <script>
    const data = JSON.parse(document.getElementById('leading-payload').textContent);
    const dropdown = document.getElementById('app-dropdown');
    const drawer = document.getElementById('unified-drawer');
    const toggleBtn = document.getElementById('toggle-drawer');
    const frame = document.getElementById('leading-frame');
    const currentNode = document.getElementById('current-node');
    let activeIdx = 0;

    toggleBtn.onclick = () => {
      const isCollapsed = drawer.classList.toggle('collapsed');
      toggleBtn.textContent = isCollapsed ? 'Menú Desplegable ▾' : 'Ocultar Menú ▴';
    };

    function renderSelection(idx) {
      activeIdx = idx;
      const app = data.apps[idx];
      if (!app) return;
      frame.srcdoc = app.htmlCode;
      dropdown.value = String(idx);
      currentNode.textContent = app.id + ' · v' + app.version + ' · ' + app.subcategory;
      Array.from(drawer.children).forEach((el, i) => {
        el.classList.toggle('active', i === idx);
      });
    }

    data.apps.forEach((app, idx) => {
      const opt = document.createElement('option');
      opt.value = String(idx);
      opt.textContent = app.title + ' (v' + app.version + ')';
      dropdown.appendChild(opt);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.textContent = app.title;
      btn.onclick = () => renderSelection(idx);
      drawer.appendChild(btn);
    });

    dropdown.onchange = () => renderSelection(Number(dropdown.value));
    if (data.apps.length > 0) renderSelection(0);
  </script>
</body>
</html>`;
}

