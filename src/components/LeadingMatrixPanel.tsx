import React, { useMemo, useState } from 'react';
import {
  Play,
  Download,
  CheckCircle2,
  Plus,
  Eye,
  Layers,
  Grid,
} from 'lucide-react';
import {
  CustomAppState,
  HtmlAppItem,
  HtmlBundle,
  HtmlCategory,
} from '../types/jae';
import { buildLeadingAppHtml } from '../utils/htmlStudioUtils';

interface LeadingMatrixPanelProps {
  adminEmail: string;
  apps: HtmlAppItem[];
  bundles: HtmlBundle[];
  categories: HtmlCategory[];
  internalSubcategories: string[];
  customStates: CustomAppState[];
  onExecuteSession: (appIds: string[], reason?: string) => void;
  onAssignSubcategory: (appId: string, subcategory: string) => void;
  onAddSubcategory: (name: string) => void;
  onGenerateLeadingApp: (
    title: string,
    subtitle: string,
    selectedApps: HtmlAppItem[],
    mode: 'preview' | 'download' | 'finalize'
  ) => void;
}

export const LeadingMatrixPanel: React.FC<LeadingMatrixPanelProps> = ({
  adminEmail,
  apps,
  bundles,
  categories,
  internalSubcategories,
  customStates,
  onExecuteSession,
  onAssignSubcategory,
  onAddSubcategory,
  onGenerateLeadingApp,
}) => {
  const [sourceMode, setSourceMode] = useState<'bundle' | 'category' | 'suite'>('bundle');
  const [selectedBundleId, setSelectedBundleId] = useState<string>(bundles[0]?.id ?? '');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>(categories[0]?.id ?? '');
  const [suiteAppIds, setSuiteAppIds] = useState<string[]>(apps.slice(0, 2).map((a) => a.id));
  const [customTitle, setCustomTitle] = useState('');
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewTitle, setPreviewTitle] = useState<string>('');
  const [newSubcat, setNewSubcat] = useState('');
  const [filterSubcat, setFilterSubcat] = useState<string>('ALL');

  const leadingTarget = useMemo(() => {
    if (sourceMode === 'bundle') {
      const b = bundles.find((x) => x.id === selectedBundleId) ?? bundles[0];
      const matched = b ? apps.filter((a) => b.appIds.includes(a.id)) : [];
      return {
        title: customTitle.trim() || (b ? `${b.name} — Leading App` : 'Bundle Leading App'),
        subtitle: b ? `Bundle ${b.id} · ${b.description}` : 'Bundle sin apps',
        selectedApps: matched,
      };
    }
    if (sourceMode === 'category') {
      const cat = categories.find((c) => c.id === selectedCategoryId) ?? categories[0];
      const matched = cat ? apps.filter((a) => a.categoryIds.includes(cat.id)) : [];
      return {
        title: customTitle.trim() || (cat ? `${cat.name} — Leading App` : 'Categoría Leading App'),
        subtitle: cat ? `Categoría ${cat.name} · ${cat.description}` : 'Categoría',
        selectedApps: matched,
      };
    }
    const matched = apps.filter((a) => suiteAppIds.includes(a.id));
    return {
      title: customTitle.trim() || 'JAE Custom Suite — Leading App',
      subtitle: `Suite personalizada · ${matched.length} aplicaciones HTML seleccionadas`,
      selectedApps: matched,
    };
  }, [sourceMode, selectedBundleId, selectedCategoryId, suiteAppIds, customTitle, bundles, categories, apps]);

  const handleOpenPreview = () => {
    if (leadingTarget.selectedApps.length === 0) return;
    const html = buildLeadingAppHtml(
      leadingTarget.title,
      leadingTarget.subtitle,
      leadingTarget.selectedApps,
      adminEmail
    );
    setPreviewTitle(leadingTarget.title);
    setPreviewHtml(html);
    onGenerateLeadingApp(
      leadingTarget.title,
      leadingTarget.subtitle,
      leadingTarget.selectedApps,
      'preview'
    );
  };

  const handleAddSubcatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubcat.trim()) return;
    onAddSubcategory(newSubcat.trim());
    setNewSubcat('');
  };

  const getStateName = (id: string) =>
    customStates.find((s) => s.id === id)?.name ?? 'Sin estado';

  const visibleSubcategories =
    filterSubcat === 'ALL'
      ? internalSubcategories
      : internalSubcategories.filter((s) => s === filterSubcat);

  return (
    <div className="space-y-8">
      {/* Section 1: Leading App Generator (Unified Top Dropdown Dashboard) */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Generador de Leading App (Unified Dashboard Superior Desplegable)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Genera una aplicación ligera que contiene únicamente las apps HTML seleccionadas por Bundle, Categoría o Suite.
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-[#090d16] border border-[#1e293b] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setSourceMode('bundle')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                sourceMode === 'bundle' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-400'
              }`}
            >
              Por Bundle
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('category')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                sourceMode === 'category' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-400'
              }`}
            >
              Por Categoría
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('suite')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                sourceMode === 'suite' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-400'
              }`}
            >
              Suite Manual
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              {sourceMode === 'bundle' && 'Bundle de origen'}
              {sourceMode === 'category' && 'Categoría de origen'}
              {sourceMode === 'suite' && `Apps incluidas en Suite (${suiteAppIds.length})`}
            </label>

            {sourceMode === 'bundle' && (
              <select
                value={selectedBundleId}
                onChange={(e) => setSelectedBundleId(e.target.value)}
                aria-label="Seleccionar Bundle"
                className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
              >
                {bundles.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.appIds.length} apps)
                  </option>
                ))}
              </select>
            )}

            {sourceMode === 'category' && (
              <select
                value={selectedCategoryId}
                onChange={(e) => setSelectedCategoryId(e.target.value)}
                aria-label="Seleccionar Categoría"
                className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({apps.filter((a) => a.categoryIds.includes(c.id)).length} apps)
                  </option>
                ))}
              </select>
            )}

            {sourceMode === 'suite' && (
              <div className="max-h-32 overflow-y-auto p-2 bg-[#090d16] border border-[#1e293b] rounded-lg space-y-1">
                {apps.map((app) => (
                  <label key={app.id} className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={suiteAppIds.includes(app.id)}
                      onChange={() =>
                        setSuiteAppIds((prev) =>
                          prev.includes(app.id) ? prev.filter((id) => id !== app.id) : [...prev, app.id]
                        )
                      }
                      className="accent-cyan-500"
                    />
                    <span className="truncate">{app.title}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="leading-title" className="block text-xs font-medium text-slate-300 mb-1.5">
              Título personalizado de la Leading App
            </label>
            <input
              id="leading-title"
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder={leadingTarget.title}
              className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white placeholder:text-slate-500"
            />
            <p className="text-xs text-slate-400 mt-1.5">
              Contendrá únicamente: {leadingTarget.selectedApps.map((a) => a.title).join(', ') || '0 apps'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2 lg:pt-6 lg:justify-end">
            <button
              type="button"
              disabled={leadingTarget.selectedApps.length === 0}
              onClick={handleOpenPreview}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1e293b] hover:bg-slate-700 disabled:opacity-40 text-xs text-white rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Eye className="w-3.5 h-3.5 text-cyan-400" />
              <span>Vista Previa</span>
            </button>
            <button
              type="button"
              disabled={leadingTarget.selectedApps.length === 0}
              onClick={() =>
                onExecuteSession(
                  leadingTarget.selectedApps.map((a) => a.id),
                  `Sesión múltiple desde Leading App (${leadingTarget.title})`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1e293b] hover:bg-slate-700 disabled:opacity-40 text-xs text-cyan-400 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Abrir Todas en Studio</span>
            </button>
            <button
              type="button"
              disabled={leadingTarget.selectedApps.length === 0}
              onClick={() =>
                onGenerateLeadingApp(
                  leadingTarget.title,
                  leadingTarget.subtitle,
                  leadingTarget.selectedApps,
                  'download'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-xs text-slate-950 font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Bajar Leading App</span>
            </button>
            <button
              type="button"
              disabled={leadingTarget.selectedApps.length === 0}
              onClick={() =>
                onGenerateLeadingApp(
                  leadingTarget.title,
                  leadingTarget.subtitle,
                  leadingTarget.selectedApps,
                  'finalize'
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-xs text-slate-950 font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Finalize Leading App</span>
            </button>
          </div>
        </div>

        {previewHtml && (
          <div className="border border-cyan-500/40 rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 bg-[#090d16] border-b border-[#1e293b] flex items-center justify-between text-xs">
              <span className="font-semibold text-white">
                Vista Previa Leading App: {previewTitle}
              </span>
              <button
                type="button"
                onClick={() => setPreviewHtml(null)}
                className="px-2.5 py-1 bg-[#1e293b] text-slate-200 rounded cursor-pointer"
              >
                Cerrar
              </button>
            </div>
            <iframe
              title={`Leading App ${previewTitle}`}
              sandbox="allow-scripts"
              srcDoc={previewHtml}
              className="w-full h-[420px] bg-[#070b14]"
            />
          </div>
        )}
      </section>

      {/* Section 2: Module Nodes Master Matrix (Internal Subcategories) */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Grid className="w-4 h-4 text-cyan-400" />
              <span>Module Nodes Master Matrix (Subcategorías Internas)</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Organiza tus nodos internos y ejecuta sesiones en Studio Mónaco (puedes abrir varias apps simultáneamente).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={filterSubcat}
              onChange={(e) => setFilterSubcat(e.target.value)}
              aria-label="Filtrar matriz por subcategoría interna"
              className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
            >
              <option value="ALL">Todas las subcategorías ({internalSubcategories.length})</option>
              {internalSubcategories.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
            <form onSubmit={handleAddSubcatSubmit} className="flex items-center gap-1.5">
              <input
                value={newSubcat}
                onChange={(e) => setNewSubcat(e.target.value)}
                placeholder="Nueva subcategoría..."
                aria-label="Nueva subcategoría interna"
                className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 h-9 px-3 bg-[#1e293b] hover:bg-slate-700 text-xs text-white rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nodo</span>
              </button>
            </form>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
          {visibleSubcategories.map((subcat) => {
            const nodeApps = apps.filter(
              (a) => (a.internalSubcategory || internalSubcategories[0]) === subcat
            );
            return (
              <div
                key={subcat}
                className="bg-[#090d16] border border-[#1e293b] rounded-xl overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-[#1e293b] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="w-3.5 h-3.5 text-cyan-400" />
                    <h4 className="text-xs font-semibold text-white">{subcat}</h4>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {nodeApps.length}
                    </span>
                    {nodeApps.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onExecuteSession(
                            nodeApps.map((a) => a.id),
                            `Ejecución grupal de nodo ${subcat}`
                          )
                        }
                        className="text-xs text-cyan-400 hover:underline cursor-pointer"
                      >
                        Abrir nodo
                      </button>
                    )}
                  </div>
                </div>

                <div className="divide-y divide-[#1e293b]">
                  {nodeApps.length === 0 ? (
                    <p className="p-4 text-xs text-slate-500">Sin apps asignadas a este nodo.</p>
                  ) : (
                    nodeApps.map((app) => (
                      <div key={app.id} className="p-3.5 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-400">
                          <span>
                            {app.id} · v{app.version}
                          </span>
                          <span className="text-emerald-400">{getStateName(app.customStateId)}</span>
                        </div>
                        <p className="text-xs font-semibold text-white">{app.title}</p>
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <select
                            value={app.internalSubcategory || internalSubcategories[0]}
                            onChange={(e) => onAssignSubcategory(app.id, e.target.value)}
                            aria-label={`Mover ${app.title} a subcategoría`}
                            className="h-7 px-2 bg-[#0f172a] border border-[#1e293b] rounded text-xs text-slate-300 flex-1 min-w-0"
                          >
                            {internalSubcategories.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              onExecuteSession([app.id], `Sesión desde Matrix Node (${subcat})`)
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded cursor-pointer shrink-0"
                          >
                            <Play className="w-3 h-3" />
                            <span>Ejecutar Sesión</span>
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
