import React, { useMemo, useRef, useState } from 'react';
import {
  Upload,
  Plus,
  Code2,
  Eye,
  Columns2,
  CheckCircle2,
  Download,
  FolderPlus,
  Package,
  Trash2,
  Search,
  RefreshCw,
  Edit3,
  Layers,
  Play,
  Sliders,
  X,
} from 'lucide-react';
import {
  AdminSecurityConfig,
  CustomAppState,
  HtmlAppItem,
  HtmlBundle,
  HtmlCategory,
  ReservoirCompiledEntry,
  StoreChecklistState,
  StorePlatformId,
} from '../types/jae';
import { computeFastChecksum } from '../utils/htmlStudioUtils';
import { LeadingMatrixPanel } from './LeadingMatrixPanel';
import { FinalizeStoreChecklist } from './FinalizeStoreChecklist';

interface MonacoHtmlStudioProps {
  adminEmail: string;
  apps: HtmlAppItem[];
  categories: HtmlCategory[];
  bundles: HtmlBundle[];
  internalSubcategories: string[];
  customStates: CustomAppState[];
  reservoirEntries: ReservoirCompiledEntry[];
  storeChecklists: Record<string, StoreChecklistState>;
  adminSecurity: AdminSecurityConfig;
  isVaultUnlocked: boolean;
  onImportHtmlFiles: (files: { title: string; htmlCode: string }[]) => void;
  onCreateHtmlApp: (draft: {
    title: string;
    description: string;
    version: string;
    htmlCode: string;
    categoryIds: string[];
    customStateId: string;
  }) => string;
  onUpdateHtmlApp: (id: string, patch: Partial<HtmlAppItem>) => void;
  onDeleteHtmlApp: (id: string) => void;
  onBatchUpdateOpenSessions: (
    appIds: string[],
    patch: {
      customStateId?: string;
      internalSubcategory?: string;
      version?: string;
      addCategoryId?: string;
      injectCopyrightMeta?: boolean;
    }
  ) => void;
  onExecuteSessionLog: (appIds: string[], reason?: string) => void;
  onAddSubcategory: (name: string) => void;
  onGenerateLeadingApp: (
    title: string,
    subtitle: string,
    selectedApps: HtmlAppItem[],
    mode: 'preview' | 'download' | 'finalize'
  ) => void;
  onCreateCategory: (name: string, description: string) => void;
  onUpdateCategory: (id: string, name: string, description: string) => void;
  onDeleteCategory: (id: string) => void;
  onCreateBundle: (draft: {
    name: string;
    description: string;
    appIds: string[];
    categoryIds: string[];
    customStateId: string;
  }) => void;
  onUpdateBundle: (id: string, patch: Partial<HtmlBundle>) => void;
  onDeleteBundle: (id: string) => void;
  onFinalizeApp: (appId: string) => void;
  onFinalizeBundle: (bundleId: string) => void;
  onFinalizeAllSuite: () => void;
  onDownloadStandaloneApp: (app: HtmlAppItem) => void;
  onDownloadStandaloneBundle: (bundle: HtmlBundle) => void;
  onDownloadAdminStandaloneSuite: () => void;
  onUnlockVault: (pin: string) => Promise<boolean>;
  onLockVault: () => void;
  onConfigureAdminPin: (pin: string) => Promise<void>;
  onUpdateSecurityConfig: (patch: Partial<AdminSecurityConfig>) => void;
  onUpdateChecklist: (targetId: string, next: StoreChecklistState) => void;
  onConfirmAdminPublish: (
    targetId: string,
    targetTitle: string,
    channels: StorePlatformId[],
    signature: string
  ) => void;
}

type StudioTab = 'editor' | 'leading-matrix' | 'categories-bundles' | 'reservoir';
type ViewSplit = 'split' | 'code' | 'preview';
type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

export const MonacoHtmlStudio: React.FC<MonacoHtmlStudioProps> = ({
  adminEmail,
  apps,
  categories,
  bundles,
  internalSubcategories,
  customStates,
  reservoirEntries,
  storeChecklists,
  adminSecurity,
  isVaultUnlocked,
  onImportHtmlFiles,
  onCreateHtmlApp,
  onUpdateHtmlApp,
  onDeleteHtmlApp,
  onBatchUpdateOpenSessions,
  onExecuteSessionLog,
  onAddSubcategory,
  onGenerateLeadingApp,
  onCreateCategory,
  onUpdateCategory,
  onDeleteCategory,
  onCreateBundle,
  onUpdateBundle,
  onDeleteBundle,
  onFinalizeApp,
  onFinalizeBundle,
  onFinalizeAllSuite,
  onDownloadStandaloneApp,
  onDownloadStandaloneBundle,
  onDownloadAdminStandaloneSuite,
  onUnlockVault,
  onLockVault,
  onConfigureAdminPin,
  onUpdateSecurityConfig,
  onUpdateChecklist,
  onConfirmAdminPublish,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('editor');
  const [selectedAppId, setSelectedAppId] = useState<string>(apps[0]?.id ?? '');
  const [openSessionIds, setOpenSessionIds] = useState<string[]>(apps[0] ? [apps[0].id] : []);
  const [showBatchCommonPanel, setShowBatchCommonPanel] = useState(false);
  const [batchStateId, setBatchStateId] = useState('');
  const [batchSubcat, setBatchSubcat] = useState('');
  const [batchVersion, setBatchVersion] = useState('');
  const [batchAddCatId, setBatchAddCatId] = useState('');
  const [batchInjectCopyright, setBatchInjectCopyright] = useState(false);
  const [viewSplit, setViewSplit] = useState<ViewSplit>('split');
  const [viewport, setViewport] = useState<PreviewViewport>('desktop');
  const [previewNonce, setPreviewNonce] = useState(0);
  const [filterCategory, setFilterCategory] = useState<string>('ALL');
  const [searchApps, setSearchApps] = useState('');
  const [wordWrap, setWordWrap] = useState(true);
  const [findInCode, setFindInCode] = useState('');
  const [cursorInfo, setCursorInfo] = useState({ line: 1, col: 1 });
  const [showCategoryPicker, setShowCategoryPicker] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Category generator/editor state
  const [newCatName, setNewCatName] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatDesc, setEditCatDesc] = useState('');

  // Bundle creator state
  const [newBundleName, setNewBundleName] = useState('');
  const [newBundleDesc, setNewBundleDesc] = useState('');
  const [newBundleAppIds, setNewBundleAppIds] = useState<string[]>([]);
  const [newBundleCatIds, setNewBundleCatIds] = useState<string[]>([]);

  // Reservoir preview modal
  const [reservoirPreview, setReservoirPreview] = useState<ReservoirCompiledEntry | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const filteredApps = useMemo(() => {
    const q = searchApps.trim().toLowerCase();
    return apps.filter((a) => {
      const matchCat = filterCategory === 'ALL' || a.categoryIds.includes(filterCategory);
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [apps, filterCategory, searchApps]);

  const selectedApp = useMemo(
    () => apps.find((a) => a.id === selectedAppId) ?? filteredApps[0] ?? apps[0] ?? null,
    [apps, filteredApps, selectedAppId]
  );

  const codeLines = useMemo(() => {
    if (!selectedApp) return [1];
    const count = selectedApp.htmlCode.split('\n').length;
    return Array.from({ length: count }, (_, i) => i + 1);
  }, [selectedApp]);

  const findMatchesCount = useMemo(() => {
    if (!selectedApp || !findInCode.trim()) return 0;
    const escaped = findInCode.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const matches = selectedApp.htmlCode.match(new RegExp(escaped, 'gi'));
    return matches ? matches.length : 0;
  }, [selectedApp, findInCode]);

  const handleFilesRead = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const loaded: { title: string; htmlCode: string }[] = [];
    for (const file of Array.from(fileList)) {
      if (!/\.(html?|txt)$/i.test(file.name)) continue;
      const text = await file.text();
      const title = file.name.replace(/\.(html?|txt)$/i, '');
      loaded.push({ title, htmlCode: text });
    }
    if (loaded.length > 0) {
      onImportHtmlFiles(loaded);
    }
  };

  const handleCreateBlankApp = () => {
    const template = `<!doctype html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <title>Nueva JAE Custom App</title>
  <style>
    body { margin: 0; padding: 32px; background: #070b14; color: #f8fafc; font-family: system-ui, sans-serif; }
    .panel { max-width: 640px; margin: 0 auto; background: #0f172a; border: 1px solid #1e293b; border-radius: 12px; padding: 24px; }
    h1 { margin: 0 0 8px; color: #22d3ee; font-size: 20px; }
    p { margin: 0; color: #94a3b8; font-size: 14px; }
  </style>
</head>
<body>
  <div class="panel">
    <h1>JAE Custom App — Next Generation</h1>
    <p>Created by Jason Dal Bon, all rights reserved.</p>
  </div>
</body>
</html>`;
    const newId = onCreateHtmlApp({
      title: `JAE Custom HTML App ${apps.length + 1}`,
      description: 'Nueva aplicación HTML creada en Studio Mónaco JAE Custom.',
      version: '1.0.0',
      htmlCode: template,
      categoryIds: filterCategory !== 'ALL' ? [filterCategory] : ['cat-google-ai-studio'],
      customStateId: customStates[1]?.id ?? customStates[0]?.id ?? 'st-studio',
    });
    setSelectedAppId(newId);
    setActiveTab('editor');
  };

  const updateCursorPosition = (el: HTMLTextAreaElement) => {
    const pos = el.selectionStart;
    const before = el.value.slice(0, pos);
    const lines = before.split('\n');
    setCursorInfo({ line: lines.length, col: lines[lines.length - 1].length + 1 });
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!selectedApp) return;
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const nextCode =
        selectedApp.htmlCode.slice(0, start) + '  ' + selectedApp.htmlCode.slice(end);
      onUpdateHtmlApp(selectedApp.id, {
        htmlCode: nextCode,
        checksum: computeFastChecksum(nextCode),
      });
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const handleToggleAppCategory = (app: HtmlAppItem, catId: string) => {
    const exists = app.categoryIds.includes(catId);
    const nextCats = exists
      ? app.categoryIds.filter((c) => c !== catId)
      : [...app.categoryIds, catId];
    onUpdateHtmlApp(app.id, { categoryIds: nextCats });
  };

  const handleCreateCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    onCreateCategory(newCatName.trim(), newCatDesc.trim());
    setNewCatName('');
    setNewCatDesc('');
  };

  const handleCreateBundleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBundleName.trim() || newBundleAppIds.length === 0) return;
    onCreateBundle({
      name: newBundleName.trim(),
      description: newBundleDesc.trim() || 'Bundle multi-app JAE Custom.',
      appIds: newBundleAppIds,
      categoryIds: newBundleCatIds,
      customStateId: customStates[0]?.id ?? 'st-borrador',
    });
    setNewBundleName('');
    setNewBundleDesc('');
    setNewBundleAppIds([]);
    setNewBundleCatIds([]);
  };

  const getStateName = (id: string) =>
    customStates.find((s) => s.id === id)?.name ?? 'Sin estado';

  const getViewportWidthClass = () => {
    if (viewport === 'mobile') return 'max-w-[390px] mx-auto border-x border-[#1e293b]';
    if (viewport === 'tablet') return 'max-w-[768px] mx-auto border-x border-[#1e293b]';
    return 'w-full';
  };

  return (
    <div className="space-y-6">
      {/* Top Studio Header */}
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between border-b border-[#1e293b] pb-5">
        <div>
          <p className="text-xs font-mono text-slate-400">
            07. Mónaco JAE Custom HTML Studio · Admin: {adminEmail}
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            Studio Mónaco, Categorías, Bundles & Reservorio Next-Gen
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Importación HTML, edición con vista previa aislada, agrupación en {categories.length} categorías y compilación standalone.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-[#0f172a] border border-[#1e293b] rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('editor')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'editor'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Studio & Sesiones ({openSessionIds.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('leading-matrix')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'leading-matrix'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Leading Apps & Matrix
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('categories-bundles')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'categories-bundles'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Categorías ({categories.length}) & Bundles ({bundles.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reservoir')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'reservoir'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Finalize & Store AI ({reservoirEntries.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onDownloadAdminStandaloneSuite}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download App HTML Standalone</span>
          </button>
        </div>
      </div>

      {/* TAB 1: MONACO EDITOR & LIVE VIEWER */}
      {activeTab === 'editor' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Import Dropzone & HTML Apps Explorer */}
          <aside className="xl:col-span-3 bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
            {/* Import Drop Zone */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFilesRead(e.dataTransfer.files);
              }}
              className={`p-4 border-b border-[#1e293b] transition-colors ${
                isDragging ? 'bg-cyan-500/10' : 'bg-[#090d16]'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".html,.htm"
                multiple
                onChange={(e) => {
                  void handleFilesRead(e.target.files);
                  e.target.value = '';
                }}
                className="hidden"
              />
              <p className="text-xs font-semibold text-white">Importar & Cargar Apps HTML</p>
              <p className="text-xs text-slate-400 mt-0.5">
                Arrastra archivos .html aquí o usa los controles de carga.
              </p>
              <div className="mt-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Cargar HTML</span>
                </button>
                <button
                  type="button"
                  onClick={handleCreateBlankApp}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 bg-[#1e293b] hover:bg-slate-700 text-white text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Nueva</span>
                </button>
              </div>
            </div>

            {/* Explorer Filter */}
            <div className="p-3 border-b border-[#1e293b] space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                <input
                  type="search"
                  value={searchApps}
                  onChange={(e) => setSearchApps(e.target.value)}
                  placeholder="Buscar app HTML..."
                  aria-label="Buscar app HTML"
                  className="w-full h-8 pl-8 pr-2.5 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                aria-label="Filtrar por categoría"
                className="w-full h-8 px-2.5 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="ALL">Todas las categorías ({apps.length})</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({apps.filter((a) => a.categoryIds.includes(cat.id)).length})
                  </option>
                ))}
              </select>
            </div>

            {/* Apps List */}
            <div className="max-h-[520px] overflow-y-auto divide-y divide-[#1e293b]">
              {filteredApps.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No hay aplicaciones HTML en esta categoría.
                </div>
              ) : (
                filteredApps.map((app) => {
                  const active = selectedApp?.id === app.id;
                  const isOpen = openSessionIds.includes(app.id);
                  return (
                    <div
                      key={app.id}
                      className={`px-3.5 py-3 transition-colors ${
                        active ? 'bg-[#162238]' : 'hover:bg-[#131b2e]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedAppId(app.id);
                          if (!isOpen) setOpenSessionIds((prev) => [...prev, app.id]);
                        }}
                        className="w-full text-left cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-400">
                          <span>{app.id}</span>
                          <span className="text-cyan-400">v{app.version}</span>
                        </div>
                        <p className="text-xs font-semibold text-white mt-0.5 truncate">{app.title}</p>
                      </button>
                      <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
                        <span className="text-slate-400 truncate">
                          {getStateName(app.customStateId)} · {app.categoryIds.length} cat.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAppId(app.id);
                            if (!isOpen) setOpenSessionIds((prev) => [...prev, app.id]);
                            onExecuteSessionLog([app.id], 'Sesión iniciada desde Explorer Studio Mónaco');
                          }}
                          className="inline-flex items-center gap-1 text-cyan-400 hover:underline shrink-0 cursor-pointer font-medium"
                        >
                          <Play className="w-3 h-3" />
                          <span>{isOpen ? 'En sesión' : 'Ejecutar'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Workspace: Multi-Session Tabs + Batch Common Params + Monaco Editor + Viewer */}
          <div className="xl:col-span-9 space-y-4">
            {/* Multi-Session Tabs & Common Batch Parameters Bar */}
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {openSessionIds
                    .map((id) => apps.find((a) => a.id === id))
                    .filter((a): a is HtmlAppItem => Boolean(a))
                    .map((sessionApp) => {
                      const active = selectedApp?.id === sessionApp.id;
                      return (
                        <div
                          key={sessionApp.id}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs ${
                            active
                              ? 'bg-[#1e293b] border-cyan-500/60 text-white font-semibold'
                              : 'bg-[#090d16] border-[#1e293b] text-slate-300'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedAppId(sessionApp.id)}
                            className="cursor-pointer max-w-[160px] truncate"
                          >
                            {sessionApp.title}
                          </button>
                          {openSessionIds.length > 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = openSessionIds.filter((id) => id !== sessionApp.id);
                                setOpenSessionIds(next);
                                if (selectedApp?.id === sessionApp.id && next[0]) {
                                  setSelectedAppId(next[0]);
                                }
                              }}
                              aria-label={`Cerrar sesión ${sessionApp.title}`}
                              className="text-slate-400 hover:text-white cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowBatchCommonPanel((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090d16] border border-[#1e293b] hover:border-cyan-500/50 text-xs text-cyan-400 rounded-lg cursor-pointer"
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Parámetros en Común ({openSessionIds.length})</span>
                  </button>
                  {selectedApp && (
                    <button
                      type="button"
                      onClick={() =>
                        onExecuteSessionLog(
                          openSessionIds.length > 0 ? openSessionIds : [selectedApp.id],
                          'Ejecución manual registrada desde barra de sesiones Studio Mónaco'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Registrar Ejecución</span>
                    </button>
                  )}
                </div>
              </div>

              {showBatchCommonPanel && (
                <div className="pt-3 border-t border-[#1e293b] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Estado común</label>
                    <select
                      value={batchStateId}
                      onChange={(e) => setBatchStateId(e.target.value)}
                      className="w-full h-8 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-white"
                    >
                      <option value="">Sin cambio</option>
                      {customStates.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Subcategoría Nodo</label>
                    <select
                      value={batchSubcat}
                      onChange={(e) => setBatchSubcat(e.target.value)}
                      className="w-full h-8 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-white"
                    >
                      <option value="">Sin cambio</option>
                      {internalSubcategories.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Agregar Categoría</label>
                    <select
                      value={batchAddCatId}
                      onChange={(e) => setBatchAddCatId(e.target.value)}
                      className="w-full h-8 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-white"
                    >
                      <option value="">Ninguna</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Versión común</label>
                    <input
                      value={batchVersion}
                      onChange={(e) => setBatchVersion(e.target.value)}
                      placeholder="Ej. 4.1.0"
                      className="w-full h-8 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-white"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="inline-flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={batchInjectCopyright}
                        onChange={(e) => setBatchInjectCopyright(e.target.checked)}
                        className="accent-cyan-500"
                      />
                      <span>Meta Jason Dal Bon</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        onBatchUpdateOpenSessions(openSessionIds, {
                          customStateId: batchStateId || undefined,
                          internalSubcategory: batchSubcat || undefined,
                          version: batchVersion.trim() || undefined,
                          addCategoryId: batchAddCatId || undefined,
                          injectCopyrightMeta: batchInjectCopyright,
                        });
                        setShowBatchCommonPanel(false);
                      }}
                      className="h-8 px-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded cursor-pointer"
                    >
                      Aplicar a {openSessionIds.length} sesiones
                    </button>
                  </div>
                </div>
              )}
            </div>

            {!selectedApp ? (
              <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-10 text-center">
                <p className="text-sm text-slate-300">
                  Importa un archivo HTML o crea una nueva aplicación para comenzar.
                </p>
              </div>
            ) : (
              <>
                {/* App Management Header Bar */}
                <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-4 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-2">
                        <label htmlFor="studio-app-title" className="block text-xs text-slate-400 mb-1">
                          Título de la App HTML ({selectedApp.id})
                        </label>
                        <input
                          id="studio-app-title"
                          value={selectedApp.title}
                          onChange={(e) =>
                            onUpdateHtmlApp(selectedApp.id, { title: e.target.value })
                          }
                          className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs font-semibold text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                      <div>
                        <label htmlFor="studio-app-state" className="block text-xs text-slate-400 mb-1">
                          Estado Asignado
                        </label>
                        <select
                          id="studio-app-state"
                          value={selectedApp.customStateId}
                          onChange={(e) =>
                            onUpdateHtmlApp(selectedApp.id, { customStateId: e.target.value })
                          }
                          className="w-full h-9 px-2.5 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                        >
                          {customStates.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0 pt-2 lg:pt-5">
                      <button
                        type="button"
                        onClick={() => setShowCategoryPicker((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1e293b] hover:bg-slate-700 text-xs text-slate-100 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Categorías ({selectedApp.categoryIds.length})</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownloadStandaloneApp(selectedApp)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1e293b] hover:bg-slate-700 text-xs text-emerald-400 font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Bajar HTML</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onFinalizeApp(selectedApp.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Finalize → Reservorio</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDeleteHtmlApp(selectedApp.id)}
                        title="Eliminar app HTML"
                        aria-label="Eliminar app HTML"
                        className="p-2 bg-[#090d16] border border-[#1e293b] hover:border-rose-500/50 text-slate-400 hover:text-rose-400 rounded-lg transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Multi-Category Assignment Panel (Collapsible) */}
                  {showCategoryPicker && (
                    <div className="pt-3 border-t border-[#1e293b] space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-slate-300">
                          Asignación multi-categoría (selecciona una o varias categorías para esta App HTML)
                        </p>
                        <button
                          type="button"
                          onClick={() => setShowCategoryPicker(false)}
                          className="text-xs text-cyan-400 hover:underline cursor-pointer"
                        >
                          Listo
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
                        {categories.map((cat) => {
                          const checked = selectedApp.categoryIds.includes(cat.id);
                          return (
                            <label
                              key={cat.id}
                              className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-cyan-500/15 border-cyan-500/50 text-white'
                                  : 'bg-[#090d16] border-[#1e293b] text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => handleToggleAppCategory(selectedApp, cat.id)}
                                className="accent-cyan-500"
                              />
                              <span className="truncate">{cat.name}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Active Categories Inline Summary + Editor Controls */}
                  <div className="pt-3 border-t border-[#1e293b] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-400 truncate">
                      <span>Categorías: </span>
                      <span className="text-slate-200">
                        {selectedApp.categoryIds
                          .map((id) => categories.find((c) => c.id === id)?.name)
                          .filter(Boolean)
                          .join(' · ') || 'Sin asignar'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1 p-1 bg-[#090d16] border border-[#1e293b] rounded-lg">
                        <button
                          type="button"
                          onClick={() => setViewSplit('code')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                            viewSplit === 'code' ? 'bg-[#1e293b] text-white' : 'text-slate-400'
                          }`}
                        >
                          <Code2 className="w-3.5 h-3.5" />
                          <span>Código</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewSplit('split')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                            viewSplit === 'split' ? 'bg-[#1e293b] text-white' : 'text-slate-400'
                          }`}
                        >
                          <Columns2 className="w-3.5 h-3.5" />
                          <span>Dividido</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewSplit('preview')}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-md transition-colors cursor-pointer ${
                            viewSplit === 'preview' ? 'bg-[#1e293b] text-white' : 'text-slate-400'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Visualizador</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Split Monaco Code Editor & Sandboxed HTML Preview */}
                <div
                  className={`grid gap-4 ${
                    viewSplit === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                  }`}
                >
                  {/* Monaco-style Code Editor */}
                  {viewSplit !== 'preview' && (
                    <section className="bg-[#090d16] border border-[#1e293b] rounded-xl overflow-hidden flex flex-col h-[540px]">
                      <div className="px-3.5 py-2 bg-[#0f172a] border-b border-[#1e293b] flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2 font-mono text-slate-300">
                          <span>index.html</span>
                          <span className="text-slate-600">·</span>
                          <span className="text-slate-400 tabular-nums">
                            {codeLines.length} líneas
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <input
                            type="search"
                            value={findInCode}
                            onChange={(e) => setFindInCode(e.target.value)}
                            placeholder="Buscar en HTML..."
                            aria-label="Buscar en código HTML"
                            className="h-7 w-36 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                          />
                          {findInCode && (
                            <span className="font-mono text-cyan-400 tabular-nums">
                              {findMatchesCount} coinc.
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => setWordWrap((w) => !w)}
                            className={`px-2 py-1 rounded text-xs font-mono border cursor-pointer ${
                              wordWrap
                                ? 'bg-[#1e293b] border-slate-600 text-white'
                                : 'bg-[#090d16] border-[#1e293b] text-slate-400'
                            }`}
                          >
                            Wrap
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 flex min-h-0 overflow-hidden font-mono text-xs">
                        {/* Line Numbers Gutter */}
                        <div
                          aria-hidden="true"
                          className="w-12 py-3 pr-2.5 bg-[#070b14] border-r border-[#1e293b] text-right text-slate-600 select-none overflow-hidden tabular-nums leading-5"
                        >
                          {codeLines.map((ln) => (
                            <div key={ln}>{ln}</div>
                          ))}
                        </div>

                        {/* Editable Code Surface */}
                        <textarea
                          ref={textareaRef}
                          value={selectedApp.htmlCode}
                          onChange={(e) => {
                            const nextCode = e.target.value;
                            onUpdateHtmlApp(selectedApp.id, {
                              htmlCode: nextCode,
                              checksum: computeFastChecksum(nextCode),
                            });
                            updateCursorPosition(e.target);
                          }}
                          onKeyDown={handleEditorKeyDown}
                          onClick={(e) => updateCursorPosition(e.currentTarget)}
                          onKeyUp={(e) => updateCursorPosition(e.currentTarget)}
                          spellCheck={false}
                          aria-label="Editor de código HTML Studio Mónaco"
                          className={`flex-1 h-full p-3 bg-[#090d16] text-slate-100 leading-5 resize-none focus:outline-none ${
                            wordWrap ? 'whitespace-pre-wrap' : 'whitespace-pre overflow-x-auto'
                          }`}
                        />
                      </div>

                      <div className="px-3.5 py-1.5 bg-[#0f172a] border-t border-[#1e293b] flex items-center justify-between text-xs font-mono text-slate-400 tabular-nums">
                        <span>
                          Ln {cursorInfo.line}, Col {cursorInfo.col} · UTF-8 · HTML5
                        </span>
                        <span>{selectedApp.checksum}</span>
                      </div>
                    </section>
                  )}

                  {/* Live Sandboxed HTML Viewer */}
                  {viewSplit !== 'code' && (
                    <section className="bg-[#090d16] border border-[#1e293b] rounded-xl overflow-hidden flex flex-col h-[540px]">
                      <div className="px-3.5 py-2 bg-[#0f172a] border-b border-[#1e293b] flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono text-slate-300">
                          Visualizador Aislado (Sandbox)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <div className="flex items-center gap-1 p-0.5 bg-[#090d16] border border-[#1e293b] rounded">
                            {(['desktop', 'tablet', 'mobile'] as const).map((vp) => (
                              <button
                                key={vp}
                                type="button"
                                onClick={() => setViewport(vp)}
                                className={`px-2 py-0.5 text-xs rounded capitalize cursor-pointer ${
                                  viewport === vp ? 'bg-[#1e293b] text-white' : 'text-slate-400'
                                }`}
                              >
                                {vp}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={() => setPreviewNonce((n) => n + 1)}
                            title="Recargar vista previa"
                            aria-label="Recargar vista previa"
                            className="p-1 text-slate-400 hover:text-white rounded cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex-1 bg-[#05080f] overflow-auto">
                        <iframe
                          key={`${selectedApp.id}-${previewNonce}`}
                          title={`Vista previa ${selectedApp.title}`}
                          sandbox="allow-scripts"
                          srcDoc={selectedApp.htmlCode}
                          className={`h-full bg-[#070b14] ${getViewportWidthClass()}`}
                        />
                      </div>
                    </section>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CATEGORIES GENERATOR/EDITOR & BUNDLES CREATOR */}
      {activeTab === 'categories-bundles' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Category Generator & Editor */}
          <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden">
            <div className="p-5 border-b border-[#1e293b]">
              <h3 className="text-base font-semibold text-white">
                Generador & Editor de Categorías ({categories.length})
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Agrupa las Apps HTML por verticales (MAMS.V, Sportia, BASE 44, BASE 46, Gemini, etc.) o crea nuevas categorías.
              </p>

              <form onSubmit={handleCreateCategorySubmit} className="mt-4 flex flex-col sm:flex-row gap-2">
                <input
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Nombre de categoría..."
                  aria-label="Nombre de nueva categoría"
                  className="flex-1 h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <input
                  value={newCatDesc}
                  onChange={(e) => setNewCatDesc(e.target.value)}
                  placeholder="Descripción breve..."
                  aria-label="Descripción de nueva categoría"
                  className="flex-1 h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 h-9 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>Crear</span>
                </button>
              </form>
            </div>

            <div className="max-h-[520px] overflow-y-auto divide-y divide-[#1e293b]">
              {categories.map((cat) => {
                const count = apps.filter((a) => a.categoryIds.includes(cat.id)).length;
                const isEditing = editingCatId === cat.id;
                return (
                  <div key={cat.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    {isEditing ? (
                      <div className="flex-1 flex flex-col sm:flex-row gap-2">
                        <input
                          value={editCatName}
                          onChange={(e) => setEditCatName(e.target.value)}
                          className="h-8 px-2.5 bg-[#090d16] border border-cyan-500 rounded text-xs text-white"
                        />
                        <input
                          value={editCatDesc}
                          onChange={(e) => setEditCatDesc(e.target.value)}
                          className="flex-1 h-8 px-2.5 bg-[#090d16] border border-[#1e293b] rounded text-xs text-slate-200"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editCatName.trim()) {
                              onUpdateCategory(cat.id, editCatName.trim(), editCatDesc.trim());
                            }
                            setEditingCatId(null);
                          }}
                          className="px-2.5 h-8 bg-cyan-500 text-slate-950 text-xs font-semibold rounded cursor-pointer"
                        >
                          Guardar
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold text-white">{cat.name}</span>
                            <span className="text-xs font-mono text-cyan-400 tabular-nums">
                              {count} apps
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 truncate mt-0.5">{cat.description}</p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditCatName(cat.name);
                              setEditCatDesc(cat.description);
                            }}
                            title="Editar categoría"
                            aria-label={`Editar ${cat.name}`}
                            className="p-1.5 text-slate-400 hover:text-white hover:bg-[#1e293b] rounded cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {!cat.isDefault && (
                            <button
                              type="button"
                              onClick={() => onDeleteCategory(cat.id)}
                              title="Eliminar categoría"
                              aria-label={`Eliminar ${cat.name}`}
                              className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-[#1e293b] rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Bundles Creator & Manager */}
          <section className="space-y-5">
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5">
              <h3 className="text-base font-semibold text-white">Creador de Bundles HTML</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Empaqueta múltiples Apps HTML y categorías en un solo lanzador compilable y descargable.
              </p>

              <form onSubmit={handleCreateBundleSubmit} className="mt-4 space-y-3">
                <input
                  required
                  value={newBundleName}
                  onChange={(e) => setNewBundleName(e.target.value)}
                  placeholder="Nombre del Bundle (Ej. JAE AI Bridges Pack)..."
                  aria-label="Nombre del Bundle"
                  className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />
                <input
                  value={newBundleDesc}
                  onChange={(e) => setNewBundleDesc(e.target.value)}
                  placeholder="Descripción del bundle..."
                  aria-label="Descripción del Bundle"
                  className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                />

                <div>
                  <p className="text-xs font-medium text-slate-300 mb-1.5">
                    Selecciona las Apps HTML incluidas ({newBundleAppIds.length})
                  </p>
                  <div className="max-h-32 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2 bg-[#090d16] border border-[#1e293b] rounded-lg">
                    {apps.map((app) => {
                      const checked = newBundleAppIds.includes(app.id);
                      return (
                        <label
                          key={app.id}
                          className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setNewBundleAppIds((prev) =>
                                prev.includes(app.id)
                                  ? prev.filter((id) => id !== app.id)
                                  : [...prev, app.id]
                              )
                            }
                            className="accent-cyan-500"
                          />
                          <span className="truncate">{app.title}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-slate-300 mb-1.5">
                    Categorías asociadas ({newBundleCatIds.length})
                  </p>
                  <div className="max-h-24 overflow-y-auto flex flex-wrap gap-1.5 p-2 bg-[#090d16] border border-[#1e293b] rounded-lg">
                    {categories.map((cat) => {
                      const selected = newBundleCatIds.includes(cat.id);
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() =>
                            setNewBundleCatIds((prev) =>
                              prev.includes(cat.id)
                                ? prev.filter((id) => id !== cat.id)
                                : [...prev, cat.id]
                            )
                          }
                          className={`px-2 py-0.5 rounded text-xs cursor-pointer transition-colors ${
                            selected
                              ? 'bg-cyan-500 text-slate-950 font-semibold'
                              : 'bg-[#1e293b] text-slate-300'
                          }`}
                        >
                          {cat.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer"
                >
                  <Package className="w-3.5 h-3.5" />
                  <span>Crear Bundle</span>
                </button>
              </form>
            </div>

            {/* Active Bundles List */}
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#1e293b]">
                <h4 className="text-sm font-semibold text-white">
                  Bundles Activos ({bundles.length})
                </h4>
              </div>
              <div className="divide-y divide-[#1e293b]">
                {bundles.map((bundle) => (
                  <div key={bundle.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-mono text-cyan-400">
                          {bundle.id} · {bundle.appIds.length} Apps HTML · {getStateName(bundle.customStateId)}
                        </p>
                        <h5 className="text-sm font-semibold text-white mt-0.5">{bundle.name}</h5>
                        <p className="text-xs text-slate-400 mt-0.5">{bundle.description}</p>
                      </div>
                      <select
                        value={bundle.customStateId}
                        onChange={(e) =>
                          onUpdateBundle(bundle.id, { customStateId: e.target.value })
                        }
                        aria-label={`Estado de ${bundle.name}`}
                        className="h-8 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-slate-200"
                      >
                        {customStates.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1e293b]/70">
                      <span className="text-xs text-slate-400 truncate">
                        {bundle.categoryIds
                          .map((id) => categories.find((c) => c.id === id)?.name)
                          .filter(Boolean)
                          .join(' · ') || 'Multi-categoría'}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onDownloadStandaloneBundle(bundle)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1e293b] hover:bg-slate-700 text-xs text-emerald-400 rounded cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                          <span>Standalone</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onFinalizeBundle(bundle.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-cyan-500 hover:bg-cyan-400 text-xs text-slate-950 font-semibold rounded cursor-pointer"
                        >
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Finalize</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteBundle(bundle.id)}
                          aria-label={`Eliminar bundle ${bundle.name}`}
                          className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: RESERVORIO GENERAL NEXT-GEN */}
      {activeTab === 'reservoir' && (
        <div className="space-y-6">
          <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-mono text-cyan-400">
                Compilado y Reservorio General Completo
              </p>
              <h3 className="text-lg font-bold text-white mt-0.5">
                JAE Custom Apps of Next Generation
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Created by Jason Dal Bon, all rights reserved. · Registro criptográfico de todas las apps y bundles finalizados.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onFinalizeAllSuite}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Finalize Suite Completa → Reservorio</span>
              </button>
              <button
                type="button"
                onClick={onDownloadAdminStandaloneSuite}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Download Standalone ({adminEmail})</span>
              </button>
            </div>
          </section>

          <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1e293b] bg-[#090d16] text-xs font-mono text-slate-400">
                    <th className="py-3 px-4 font-medium">ID Reservorio</th>
                    <th className="py-3 px-4 font-medium">Tipo</th>
                    <th className="py-3 px-4 font-medium">Aplicación / Compilado</th>
                    <th className="py-3 px-4 font-medium">Categorías</th>
                    <th className="py-3 px-4 font-medium">Checksum</th>
                    <th className="py-3 px-4 font-medium">Compilado</th>
                    <th className="py-3 px-4 font-medium text-right">Vista</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b] text-xs">
                  {reservoirEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#162033] transition-colors">
                      <td className="py-3 px-4 font-mono text-cyan-400 whitespace-nowrap tabular-nums">
                        {entry.id}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-300 uppercase whitespace-nowrap">
                        {entry.sourceType}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold text-white">
                          {entry.title} <span className="font-mono text-slate-400">v{entry.version}</span>
                        </p>
                        <p className="text-slate-400 mt-0.5">{entry.copyright}</p>
                      </td>
                      <td className="py-3 px-4 text-slate-300">
                        {entry.categories.join(' · ') || 'General'}
                      </td>
                      <td className="py-3 px-4 font-mono text-emerald-400 whitespace-nowrap tabular-nums">
                        {entry.checksum}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                        {entry.compiledAt}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setReservoirPreview(entry)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1e293b] hover:bg-slate-700 text-slate-200 rounded cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Inspeccionar</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {reservoirPreview && (
            <section className="bg-[#0f172a] border border-cyan-500/40 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-[#1e293b] flex items-center justify-between">
                <div>
                  <span className="text-xs font-mono text-cyan-400">{reservoirPreview.id}</span>
                  <h4 className="text-sm font-semibold text-white">{reservoirPreview.title}</h4>
                </div>
                <button
                  type="button"
                  onClick={() => setReservoirPreview(null)}
                  className="px-3 py-1 bg-[#1e293b] text-xs text-slate-200 rounded-lg cursor-pointer"
                >
                  Cerrar vista
                </button>
              </div>
              <iframe
                title={`Reservorio ${reservoirPreview.title}`}
                sandbox="allow-scripts"
                srcDoc={reservoirPreview.htmlSnapshot}
                className="w-full h-[420px] bg-[#070b14]"
              />
            </section>
          )}

          {/* Gestor AI Store & Commercialization Checklist + Admin Security Vault */}
          <FinalizeStoreChecklist
            adminEmail={adminEmail}
            apps={apps}
            reservoirEntries={reservoirEntries}
            storeChecklists={storeChecklists}
            adminSecurity={adminSecurity}
            isVaultUnlocked={isVaultUnlocked}
            onUnlockVault={onUnlockVault}
            onLockVault={onLockVault}
            onConfigureAdminPin={onConfigureAdminPin}
            onUpdateSecurityConfig={onUpdateSecurityConfig}
            onUpdateChecklist={onUpdateChecklist}
            onConfirmAdminPublish={onConfirmAdminPublish}
          />
        </div>
      )}

      {/* TAB 4: LEADING APPS GENERATOR & MODULE NODES MASTER MATRIX */}
      {activeTab === 'leading-matrix' && (
        <LeadingMatrixPanel
          adminEmail={adminEmail}
          apps={apps}
          bundles={bundles}
          categories={categories}
          internalSubcategories={internalSubcategories}
          customStates={customStates}
          onExecuteSession={(appIds, reason) => {
            setOpenSessionIds((prev) => Array.from(new Set([...prev, ...appIds])));
            if (appIds[0]) setSelectedAppId(appIds[0]);
            setActiveTab('editor');
            onExecuteSessionLog(appIds, reason);
          }}
          onAssignSubcategory={(appId, sub) =>
            onUpdateHtmlApp(appId, { internalSubcategory: sub })
          }
          onAddSubcategory={onAddSubcategory}
          onGenerateLeadingApp={onGenerateLeadingApp}
        />
      )}
    </div>
  );
};
