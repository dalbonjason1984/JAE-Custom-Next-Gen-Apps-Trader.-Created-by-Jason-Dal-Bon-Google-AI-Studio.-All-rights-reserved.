import React, { useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  Download,
  Edit3,
  Layers,
  FileDown,
} from 'lucide-react';
import {
  AppProject,
  CustomAppState,
  DownloadLogEntry,
  HtmlAppItem,
  HtmlCategory,
  SessionLogEntry,
  StateColorTone,
} from '../types/jae';

interface StateManagerAndLogsProps {
  adminEmail: string;
  customStates: CustomAppState[];
  htmlApps: HtmlAppItem[];
  ecosystemProjects: AppProject[];
  categories: HtmlCategory[];
  downloadLogs: DownloadLogEntry[];
  sessionLogs: SessionLogEntry[];
  onCreateState: (name: string, colorTone: StateColorTone, description: string) => void;
  onUpdateState: (id: string, name: string, colorTone: StateColorTone, description: string) => void;
  onDeleteState: (id: string) => void;
  onAssignHtmlAppState: (appId: string, stateId: string) => void;
  onAssignProjectState: (projectId: string, stateId: string) => void;
  onDownloadStandaloneApp: (app: HtmlAppItem) => void;
  onDownloadAdminStandaloneSuite: () => void;
  onClearDownloadLogs: () => void;
  onClearSessionLogs: () => void;
}

const TONE_CLASS: Record<StateColorTone, string> = {
  cyan: 'text-cyan-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
  rose: 'text-rose-400',
  indigo: 'text-indigo-400',
  slate: 'text-slate-300',
};

const TONE_OPTIONS: { value: StateColorTone; label: string }[] = [
  { value: 'cyan', label: 'Cyan' },
  { value: 'emerald', label: 'Emerald' },
  { value: 'amber', label: 'Amber' },
  { value: 'indigo', label: 'Indigo' },
  { value: 'rose', label: 'Rose' },
  { value: 'slate', label: 'Slate' },
];

export const StateManagerAndLogs: React.FC<StateManagerAndLogsProps> = ({
  adminEmail,
  customStates,
  htmlApps,
  ecosystemProjects,
  categories,
  downloadLogs,
  sessionLogs,
  onCreateState,
  onUpdateState,
  onDeleteState,
  onAssignHtmlAppState,
  onAssignProjectState,
  onDownloadStandaloneApp,
  onDownloadAdminStandaloneSuite,
  onClearDownloadLogs,
  onClearSessionLogs,
}) => {
  const [newStateName, setNewStateName] = useState('');
  const [newStateTone, setNewStateTone] = useState<StateColorTone>('cyan');
  const [newStateDesc, setNewStateDesc] = useState('');
  const [editingStateId, setEditingStateId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editTone, setEditTone] = useState<StateColorTone>('cyan');
  const [editDesc, setEditDesc] = useState('');

  const [viewMode, setViewMode] = useState<'board' | 'table'>('board');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'HTML' | 'ECOSYSTEM'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [logSearch, setLogSearch] = useState('');
  const [activeLogPanel, setActiveLogPanel] = useState<'sessions' | 'downloads'>('sessions');

  const defaultStateId = customStates[0]?.id ?? 'st-borrador';

  const unifiedApps = useMemo(() => {
    const htmlItems = htmlApps.map((app) => ({
      uid: `html:${app.id}`,
      rawId: app.id,
      source: 'HTML' as const,
      title: app.title,
      subtitle: app.categoryIds
        .map((cid) => categories.find((c) => c.id === cid)?.name)
        .filter(Boolean)
        .join(' · ') || 'HTML Studio',
      stateId: app.customStateId || defaultStateId,
      htmlAppRef: app,
    }));

    const projectItems = ecosystemProjects.map((prj) => ({
      uid: `prj:${prj.id}`,
      rawId: prj.id,
      source: 'ECOSYSTEM' as const,
      title: prj.name,
      subtitle: `${prj.category} · ${prj.platform}`,
      stateId: prj.customStateId || defaultStateId,
      htmlAppRef: null as HtmlAppItem | null,
    }));

    const combined = [...htmlItems, ...projectItems];
    const q = searchTerm.trim().toLowerCase();
    return combined.filter((item) => {
      const matchSrc = sourceFilter === 'ALL' || item.source === sourceFilter;
      const matchQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.rawId.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q);
      return matchSrc && matchQ;
    });
  }, [htmlApps, ecosystemProjects, categories, defaultStateId, sourceFilter, searchTerm]);

  const filteredDownloadLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return downloadLogs.filter(
      (log) =>
        !q ||
        log.itemName.toLowerCase().includes(q) ||
        log.fileName.toLowerCase().includes(q) ||
        log.adminEmail.toLowerCase().includes(q) ||
        log.checksum.toLowerCase().includes(q)
    );
  }, [downloadLogs, logSearch]);

  const filteredSessionLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return sessionLogs.filter(
      (log) =>
        !q ||
        log.action.toLowerCase().includes(q) ||
        log.details.toLowerCase().includes(q) ||
        log.appTitles.some((t) => t.toLowerCase().includes(q)) ||
        log.adminEmail.toLowerCase().includes(q)
    );
  }, [sessionLogs, logSearch]);

  const handleAddState = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStateName.trim()) return;
    onCreateState(newStateName.trim(), newStateTone, newStateDesc.trim());
    setNewStateName('');
    setNewStateDesc('');
  };

  const handleAssignUnifiedState = (uid: string, nextStateId: string) => {
    if (uid.startsWith('html:')) {
      onAssignHtmlAppState(uid.replace('html:', ''), nextStateId);
    } else if (uid.startsWith('prj:')) {
      onAssignProjectState(uid.replace('prj:', ''), nextStateId);
    }
  };

  const handleExportLogsJson = () => {
    const data = activeLogPanel === 'sessions' ? sessionLogs : downloadLogs;
    const filename =
      activeLogPanel === 'sessions'
        ? 'JAE_Admin_Session_History_Logs.json'
        : 'JAE_Admin_Download_Logs.json';
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header + Standalone Admin Download */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between border-b border-[#1e293b] pb-5">
        <div>
          <p className="text-xs font-mono text-slate-400">
            08. Asignación de Estados Personalizados & Auditoría de Descargas
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            Panel Global de Estados & Download Log ({adminEmail})
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Crea tus propios estados y gestiona todas las Apps HTML ({htmlApps.length}) y del Ecosistema ({ecosystemProjects.length}).
          </p>
        </div>

        <button
          type="button"
          onClick={onDownloadAdminStandaloneSuite}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download App HTML Completa Standalone (Admin)</span>
        </button>
      </div>

      {/* Custom States Generator & Editor */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-white">
            Generador de Estados Personalizados ({customStates.length})
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Define los estados exactos que necesites para clasificar y operar todas tus aplicaciones.
          </p>
        </div>

        <form onSubmit={handleAddState} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            required
            value={newStateName}
            onChange={(e) => setNewStateName(e.target.value)}
            placeholder="Nombre del estado (Ej. Auditoría Aprobada)"
            aria-label="Nombre del nuevo estado"
            className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
          />
          <select
            value={newStateTone}
            onChange={(e) => setNewStateTone(e.target.value as StateColorTone)}
            aria-label="Color semántico del estado"
            className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
          >
            {TONE_OPTIONS.map((t) => (
              <option key={t.value} value={t.value}>
                Tono: {t.label}
              </option>
            ))}
          </select>
          <input
            value={newStateDesc}
            onChange={(e) => setNewStateDesc(e.target.value)}
            placeholder="Descripción operativa..."
            aria-label="Descripción del estado"
            className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Crear Estado</span>
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
          {customStates.map((st) => {
            const count = unifiedApps.filter((a) => a.stateId === st.id).length;
            const isEditing = editingStateId === st.id;
            return (
              <div
                key={st.id}
                className="p-3 bg-[#090d16] border border-[#1e293b] rounded-lg flex flex-col justify-between gap-2"
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full h-8 px-2 bg-[#0f172a] border border-cyan-500 rounded text-xs text-white"
                    />
                    <div className="flex gap-2">
                      <select
                        value={editTone}
                        onChange={(e) => setEditTone(e.target.value as StateColorTone)}
                        className="h-8 px-2 bg-[#0f172a] border border-[#1e293b] rounded text-xs text-slate-200"
                      >
                        {TONE_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <input
                        value={editDesc}
                        onChange={(e) => setEditDesc(e.target.value)}
                        className="flex-1 h-8 px-2 bg-[#0f172a] border border-[#1e293b] rounded text-xs text-slate-200"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingStateId(null)}
                        className="px-2.5 py-1 text-xs text-slate-400 cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (editName.trim()) {
                            onUpdateState(st.id, editName.trim(), editTone, editDesc.trim());
                          }
                          setEditingStateId(null);
                        }}
                        className="px-2.5 py-1 bg-cyan-500 text-slate-950 text-xs font-semibold rounded cursor-pointer"
                      >
                        Guardar
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-xs font-semibold ${TONE_CLASS[st.colorTone]}`}>
                          {st.name}
                        </p>
                        <p className="text-xs text-slate-400 mt-0.5">{st.description}</p>
                      </div>
                      <span className="text-xs font-mono text-slate-300 tabular-nums shrink-0">
                        {count}
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-[#1e293b]/70">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStateId(st.id);
                          setEditName(st.name);
                          setEditTone(st.colorTone);
                          setEditDesc(st.description);
                        }}
                        aria-label={`Editar estado ${st.name}`}
                        className="p-1 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {customStates.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onDeleteState(st.id)}
                          aria-label={`Eliminar estado ${st.name}`}
                          className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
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

      {/* Unified Apps Management by Custom State */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar todas las apps..."
              aria-label="Filtrar todas las aplicaciones"
              className="h-9 px-3 bg-[#0f172a] border border-[#1e293b] rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <div className="flex items-center gap-1 p-1 bg-[#0f172a] border border-[#1e293b] rounded-lg">
              {(['ALL', 'HTML', 'ECOSYSTEM'] as const).map((src) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setSourceFilter(src)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    sourceFilter === src ? 'bg-[#1e293b] text-white' : 'text-slate-400'
                  }`}
                >
                  {src === 'ALL' ? `Todas (${unifiedApps.length})` : src === 'HTML' ? 'HTML Studio' : 'Ecosistema JAE'}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#0f172a] border border-[#1e293b] rounded-lg self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs rounded-md cursor-pointer ${
                viewMode === 'board' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Tablero por Estados</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1 text-xs rounded-md cursor-pointer ${
                viewMode === 'table' ? 'bg-cyan-500 text-slate-950 font-semibold' : 'text-slate-400'
              }`}
            >
              Vista Tabla
            </button>
          </div>
        </div>

        {viewMode === 'board' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
            {customStates.map((st) => {
              const items = unifiedApps.filter((a) => a.stateId === st.id);
              return (
                <div
                  key={st.id}
                  className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-[#1e293b] flex items-center justify-between">
                    <h4 className={`text-sm font-semibold ${TONE_CLASS[st.colorTone]}`}>
                      {st.name}
                    </h4>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      {items.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#1e293b] max-h-[340px] overflow-y-auto">
                    {items.length === 0 ? (
                      <p className="p-4 text-xs text-slate-500">Sin aplicaciones en este estado.</p>
                    ) : (
                      items.map((item) => (
                        <div key={item.uid} className="p-3.5 space-y-2 hover:bg-[#162033]">
                          <div className="flex items-center justify-between gap-2 text-xs font-mono text-slate-400">
                            <span>
                              {item.rawId} · {item.source}
                            </span>
                            {item.htmlAppRef && (
                              <button
                                type="button"
                                onClick={() => onDownloadStandaloneApp(item.htmlAppRef!)}
                                title="Descargar HTML Standalone"
                                className="text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>HTML</span>
                              </button>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-white">{item.title}</p>
                          <p className="text-xs text-slate-400 truncate">{item.subtitle}</p>
                          <select
                            value={item.stateId}
                            onChange={(e) => handleAssignUnifiedState(item.uid, e.target.value)}
                            aria-label={`Cambiar estado de ${item.title}`}
                            className="w-full h-7 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
                          >
                            {customStates.map((target) => (
                              <option key={target.id} value={target.id}>
                                Mover a: {target.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1e293b] bg-[#090d16] text-xs font-mono text-slate-400">
                    <th className="py-3 px-4 font-medium">ID</th>
                    <th className="py-3 px-4 font-medium">Origen</th>
                    <th className="py-3 px-4 font-medium">Aplicación</th>
                    <th className="py-3 px-4 font-medium">Categorías / Stack</th>
                    <th className="py-3 px-4 font-medium">Estado Asignado</th>
                    <th className="py-3 px-4 font-medium text-right">Standalone</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b] text-xs">
                  {unifiedApps.map((item) => (
                    <tr key={item.uid} className="hover:bg-[#162033]">
                      <td className="py-3 px-4 font-mono text-cyan-400 whitespace-nowrap">
                        {item.rawId}
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {item.source}
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">{item.title}</td>
                      <td className="py-3 px-4 text-slate-400">{item.subtitle}</td>
                      <td className="py-3 px-4">
                        <select
                          value={item.stateId}
                          onChange={(e) => handleAssignUnifiedState(item.uid, e.target.value)}
                          aria-label={`Estado de ${item.title}`}
                          className="h-8 px-2 bg-[#090d16] border border-[#1e293b] rounded text-xs text-slate-200"
                        >
                          {customStates.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {item.htmlAppRef ? (
                          <button
                            type="button"
                            onClick={() => onDownloadStandaloneApp(item.htmlAppRef!)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1e293b] hover:bg-slate-700 text-emerald-400 rounded cursor-pointer"
                          >
                            <Download className="w-3 h-3" />
                            <span>Bajar</span>
                          </button>
                        ) : (
                          <span className="text-slate-500 font-mono">Proyecto Core</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* History Log Panel (Sessions) & Download Log Panel */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden">
        <div className="p-5 border-b border-[#1e293b] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-[#090d16] border border-[#1e293b] rounded-lg">
                <button
                  type="button"
                  onClick={() => setActiveLogPanel('sessions')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer tabular-nums ${
                    activeLogPanel === 'sessions'
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  History Log (Sesiones: {sessionLogs.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveLogPanel('downloads')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer tabular-nums ${
                    activeLogPanel === 'downloads'
                      ? 'bg-cyan-500 text-slate-950 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Download Log ({downloadLogs.length})
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-400">
              {activeLogPanel === 'sessions'
                ? `Resguardo de ejecuciones de sesión, ediciones en común, Leading Apps y confirmaciones de ${adminEmail}.`
                : `Registro de descargas HTML Standalone realizadas por ${adminEmail}.`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={logSearch}
              onChange={(e) => setLogSearch(e.target.value)}
              placeholder="Buscar en log..."
              aria-label="Buscar en registro"
              className="h-8 px-2.5 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-slate-200 placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={handleExportLogsJson}
              disabled={
                activeLogPanel === 'sessions' ? sessionLogs.length === 0 : downloadLogs.length === 0
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1e293b] hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 rounded-lg cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Exportar Log</span>
            </button>
            {((activeLogPanel === 'sessions' && sessionLogs.length > 0) ||
              (activeLogPanel === 'downloads' && downloadLogs.length > 0)) && (
              <button
                type="button"
                onClick={activeLogPanel === 'sessions' ? onClearSessionLogs : onClearDownloadLogs}
                className="px-3 py-1.5 bg-[#090d16] border border-[#1e293b] hover:border-rose-500/40 text-xs text-slate-400 hover:text-rose-400 rounded-lg cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>

        {activeLogPanel === 'sessions' ? (
          filteredSessionLogs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              Aún no hay sesiones ejecutadas registradas. Usa <strong className="text-cyan-400">Ejecutar Sesión</strong> en Studio Mónaco o en Module Nodes Master Matrix.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#1e293b] bg-[#090d16] text-xs font-mono text-slate-400">
                    <th className="py-3 px-4 font-medium">Fecha & Hora</th>
                    <th className="py-3 px-4 font-medium">Admin Access</th>
                    <th className="py-3 px-4 font-medium">Acción</th>
                    <th className="py-3 px-4 font-medium">Apps Involucradas</th>
                    <th className="py-3 px-4 font-medium">Detalle</th>
                    <th className="py-3 px-4 font-medium text-right">Checksum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1e293b] text-xs font-mono">
                  {filteredSessionLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#162033]">
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap tabular-nums">
                        {log.timestamp}
                      </td>
                      <td className="py-3 px-4 text-cyan-400 whitespace-nowrap">
                        {log.adminEmail}
                      </td>
                      <td className="py-3 px-4 text-white whitespace-nowrap">{log.action}</td>
                      <td className="py-3 px-4 font-sans text-slate-200">
                        {log.appTitles.join(' · ')}
                      </td>
                      <td className="py-3 px-4 font-sans text-slate-400">{log.details}</td>
                      <td className="py-3 px-4 text-emerald-400 text-right whitespace-nowrap tabular-nums">
                        {log.checksum}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredDownloadLogs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-400">
            Aún no se registran descargas en esta sesión. Usa el botón{' '}
            <strong className="text-emerald-400">Download App HTML Completa Standalone</strong> para generar y registrar la primera bajada.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1e293b] bg-[#090d16] text-xs font-mono text-slate-400">
                  <th className="py-3 px-4 font-medium">Fecha & Hora</th>
                  <th className="py-3 px-4 font-medium">Admin Access</th>
                  <th className="py-3 px-4 font-medium">Tipo</th>
                  <th className="py-3 px-4 font-medium">Archivo Descargado</th>
                  <th className="py-3 px-4 font-medium">Tamaño</th>
                  <th className="py-3 px-4 font-medium text-right">Checksum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1e293b] text-xs font-mono">
                {filteredDownloadLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#162033]">
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap tabular-nums">
                      {log.timestamp}
                    </td>
                    <td className="py-3 px-4 text-cyan-400 whitespace-nowrap">
                      {log.adminEmail}
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{log.itemType}</td>
                    <td className="py-3 px-4 text-white">
                      <span className="font-sans font-semibold">{log.itemName}</span>
                      <span className="block text-slate-400 text-[11px]">{log.fileName}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-300 whitespace-nowrap tabular-nums">
                      {(log.sizeBytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="py-3 px-4 text-emerald-400 text-right whitespace-nowrap tabular-nums">
                      {log.checksum}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
