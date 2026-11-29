import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import {
  AnalysisDimensionId,
  CustomAppState,
  HtmlAnalysisReport,
  HtmlAppItem,
  PipPlan,
  PipTask,
  PipTaskPriority,
  PipTaskStatus,
} from '../types/jae';
import { ANALYSIS_DIMENSION_META } from '../utils/htmlAnalyzer';

interface PipManagementHubProps {
  adminEmail: string;
  apps: HtmlAppItem[];
  customStates: CustomAppState[];
  analysisReports: Record<string, HtmlAnalysisReport>;
  pipPlans: Record<string, PipPlan>;
  selectedAppId: string;
  onSelectAppId: (appId: string) => void;
  onUpdatePipPlan: (appId: string, nextPlan: PipPlan) => void;
  onApplyAutoEnhancement: (
    appId: string,
    taskId: string,
    action: NonNullable<PipTask['autoActionType']>
  ) => void;
  onSavePipHtmlCode: (appId: string, nextHtmlCode: string) => void;
  onReanalyzeApp: (appId: string) => void;
  onRegisterPipIterationLog: (appId: string, dimensionLabel: string, note: string) => void;
  onOpenInStudio: () => void;
}

const STATUS_LABEL: Record<PipTaskStatus, string> = {
  pendiente: 'Pendiente',
  en_progreso: 'En Progreso',
  perfeccionado: 'Perfeccionado',
};

const STATUS_NEXT: Record<PipTaskStatus, PipTaskStatus> = {
  pendiente: 'en_progreso',
  en_progreso: 'perfeccionado',
  perfeccionado: 'pendiente',
};

export const PipManagementHub: React.FC<PipManagementHubProps> = ({
  adminEmail,
  apps,
  customStates,
  analysisReports,
  pipPlans,
  selectedAppId,
  onSelectAppId,
  onUpdatePipPlan,
  onApplyAutoEnhancement,
  onSavePipHtmlCode,
  onReanalyzeApp,
  onRegisterPipIterationLog,
  onOpenInStudio,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskPriority, setNewTaskPriority] = useState<PipTaskPriority>('media');
  const [showLiveEditor, setShowLiveEditor] = useState(false);
  const [draftCode, setDraftCode] = useState('');

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return apps;
    return apps.filter(
      (a) => a.title.toLowerCase().includes(q) || a.id.toLowerCase().includes(q)
    );
  }, [apps, searchQuery]);

  const activeApp = useMemo(() => {
    return apps.find((a) => a.id === selectedAppId) ?? apps[0] ?? null;
  }, [apps, selectedAppId]);

  const activeReport = activeApp ? analysisReports[activeApp.id] ?? null : null;
  const activePlan = activeApp ? pipPlans[activeApp.id] ?? null : null;

  const activeDimensionId: AnalysisDimensionId = activePlan?.activeDimension ?? 'complexity';

  const activeDimReport = useMemo(() => {
    if (!activeReport) return null;
    return (
      activeReport.dimensions.find((d) => d.id === activeDimensionId) ??
      activeReport.dimensions[0] ??
      null
    );
  }, [activeReport, activeDimensionId]);

  const dimensionTasks = useMemo(() => {
    if (!activePlan) return [];
    return activePlan.tasks.filter((t) => t.dimensionId === activeDimensionId);
  }, [activePlan, activeDimensionId]);

  const overallCompletion = useMemo(() => {
    if (!activePlan || activePlan.tasks.length === 0) return { done: 0, total: 0, pct: 0 };
    const done = activePlan.tasks.filter((t) => t.status === 'perfeccionado').length;
    return {
      done,
      total: activePlan.tasks.length,
      pct: Math.round((done / activePlan.tasks.length) * 100),
    };
  }, [activePlan]);

  React.useEffect(() => {
    if (activeApp) {
      setDraftCode(activeApp.htmlCode);
    }
  }, [activeApp?.id, activeApp?.htmlCode]);

  const handleSetDimension = (dimId: AnalysisDimensionId) => {
    if (!activeApp || !activePlan) return;
    onUpdatePipPlan(activeApp.id, {
      ...activePlan,
      activeDimension: dimId,
    });
  };

  const handleCycleTaskStatus = (taskId: string) => {
    if (!activeApp || !activePlan) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    onUpdatePipPlan(activeApp.id, {
      ...activePlan,
      lastWorkedAt: now,
      tasks: activePlan.tasks.map((t) =>
        t.id === taskId ? { ...t, status: STATUS_NEXT[t.status], updatedAt: now } : t
      ),
    });
  };

  const handleAddCustomTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeApp || !activePlan || !newTaskTitle.trim()) return;
    const now = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const newTask: PipTask = {
      id: `PIP-USR-${Date.now().toString().slice(-6)}`,
      dimensionId: activeDimensionId,
      title: newTaskTitle.trim(),
      description: `Tarea personalizada creada por ${adminEmail}`,
      priority: newTaskPriority,
      status: 'pendiente',
      updatedAt: now,
    };
    onUpdatePipPlan(activeApp.id, {
      ...activePlan,
      lastWorkedAt: now,
      tasks: [newTask, ...activePlan.tasks],
    });
    setNewTaskTitle('');
  };

  const handleDeleteTask = (taskId: string) => {
    if (!activeApp || !activePlan) return;
    onUpdatePipPlan(activeApp.id, {
      ...activePlan,
      tasks: activePlan.tasks.filter((t) => t.id !== taskId),
    });
  };

  const getStateName = (id: string) =>
    customStates.find((s) => s.id === id)?.name ?? 'Sin estado';

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1e293b] pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            10. Perfeccionamiento Continuo por Categorías de Análisis
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Gestión PIP de Apps HTML
          </h1>
          <p className="text-sm text-slate-400 max-w-3xl">
            Trabaja y perfecciona cada aplicación HTML según sus 8 dimensiones de análisis
            (Complejidad, Potencial, Evolución, Capacidades, Tamaño, Funciones, Utilidad y
            Proyección) con mejoras ejecutables y re-análisis en vivo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {activeApp && (
            <button
              type="button"
              onClick={() => onReanalyzeApp(activeApp.id)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#0f172a] border border-[#1e293b] hover:border-cyan-500 text-slate-200 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Re-Analizar App</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenInStudio}
            className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Code2 className="w-4 h-4" />
            <span>Ir a Studio Mónaco</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left App List + Right PIP Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left App Portfolio Selector */}
        <aside className="lg:col-span-4 bg-[#0f172a] border border-[#1e293b] rounded-xl p-4 space-y-4">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar app en PIP..."
              className="w-full h-9 pl-9 pr-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="max-h-[540px] overflow-y-auto space-y-2 pr-1">
            {filteredApps.map((app) => {
              const rep = analysisReports[app.id];
              const plan = pipPlans[app.id];
              const done =
                plan?.tasks.filter((t) => t.status === 'perfeccionado').length ?? 0;
              const total = plan?.tasks.length ?? 0;
              const isSelected = activeApp?.id === app.id;

              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => onSelectAppId(app.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#131b2e] border-cyan-500'
                      : 'bg-[#090d16] border-[#1e293b] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-semibold text-white truncate">{app.title}</p>
                    <span className="font-mono tabular-nums text-[11px] font-bold text-cyan-400 shrink-0">
                      {rep ? `${rep.overallScore}/100` : '--'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 truncate">
                    {app.id} · v{app.version} · {getStateName(app.customStateId)}
                  </p>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] font-mono tabular-nums">
                    <span className="text-slate-400">
                      PIP: {done}/{total} perfeccionadas
                    </span>
                    <span className="text-emerald-400">
                      Iter. {plan?.iterationsCount ?? 0}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right PIP Workbench */}
        <div className="lg:col-span-8 space-y-6">
          {!activeApp || !activeReport || !activePlan ? (
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-10 text-center text-xs text-slate-400">
              Selecciona una aplicación HTML para trabajar su Plan de Perfeccionamiento PIP.
            </div>
          ) : (
            <>
              {/* Active App PIP Summary + 8 Executable Category Tabs */}
              <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1e293b] pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-white">{activeApp.title}</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {activeReport.projectionLabel} · Complejidad {activeReport.complexityLabel} ·{' '}
                      <span className="font-mono tabular-nums">
                        {overallCompletion.done}/{overallCompletion.total} tareas ({overallCompletion.pct}%)
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowLiveEditor((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#090d16] border border-[#1e293b] hover:border-cyan-500 text-xs text-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <Wrench className="w-3.5 h-3.5 text-cyan-400" />
                      <span>{showLiveEditor ? 'Ocultar Editor HTML' : 'Editar HTML en Vivo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onRegisterPipIterationLog(
                          activeApp.id,
                          activeDimReport?.label ?? activeDimensionId,
                          `Progreso ${overallCompletion.done}/${overallCompletion.total} · Score ${activeReport.overallScore}/100`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Guardar Iteración en History</span>
                    </button>
                  </div>
                </div>

                {/* 8 Analysis Dimension Tabs */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ANALYSIS_DIMENSION_META.map((meta) => {
                    const dimData = activeReport.dimensions.find((d) => d.id === meta.id);
                    const dimPending = activePlan.tasks.filter(
                      (t) => t.dimensionId === meta.id && t.status !== 'perfeccionado'
                    ).length;
                    const isActive = activeDimensionId === meta.id;

                    return (
                      <button
                        key={meta.id}
                        type="button"
                        onClick={() => handleSetDimension(meta.id)}
                        className={`p-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-cyan-500/15 border-cyan-500 text-white'
                            : 'bg-[#090d16] border-[#1e293b] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-semibold truncate">{meta.label}</span>
                          <span className="font-mono tabular-nums text-[11px] text-cyan-400 shrink-0">
                            {dimData?.score ?? 0}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1 font-mono tabular-nums">
                          {dimPending} pendiente(s)
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Active Category Diagnostic Metrics */}
                {activeDimReport && (
                  <div className="bg-[#090d16] border border-[#1e293b] rounded-xl p-4 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-white">
                          Categoría Activa: {activeDimReport.label}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">{activeDimReport.summary}</p>
                      </div>
                      <span className="font-mono tabular-nums text-sm font-bold text-cyan-400 shrink-0">
                        {activeDimReport.score}/100 · {activeDimReport.level}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      {activeDimReport.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="border border-[#1e293b] rounded-lg px-3 py-2 bg-[#0f172a]"
                        >
                          <p className="text-[11px] text-slate-400">{m.label}</p>
                          <p className="text-xs font-mono font-semibold text-white mt-0.5 truncate">
                            {m.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Release Objective Note */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <label className="text-xs text-slate-400 shrink-0">Objetivo PIP:</label>
                  <input
                    type="text"
                    value={activePlan.targetReleaseNote}
                    onChange={(e) =>
                      onUpdatePipPlan(activeApp.id, {
                        ...activePlan,
                        targetReleaseNote: e.target.value,
                      })
                    }
                    className="flex-1 h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </section>

              {/* Inline Live HTML Editor + Preview (Optional Toggle) */}
              {showLiveEditor && (
                <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold text-white">
                      Refinamiento Directo HTML + Vista Previa Segura
                    </h3>
                    <button
                      type="button"
                      onClick={() => onSavePipHtmlCode(activeApp.id, draftCode)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Aplicar Cambios & Re-Analizar</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    <textarea
                      value={draftCode}
                      onChange={(e) => setDraftCode(e.target.value)}
                      spellCheck={false}
                      className="w-full h-72 p-3 bg-[#070b14] border border-[#1e293b] rounded-lg font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-500"
                    />
                    <div className="border border-[#1e293b] rounded-lg overflow-hidden bg-[#070b14] flex flex-col">
                      <div className="px-3 py-1.5 bg-[#090d16] border-b border-[#1e293b] flex items-center gap-2 text-[11px] text-slate-400">
                        <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Sandbox Preview</span>
                      </div>
                      <iframe
                        sandbox="allow-scripts"
                        srcDoc={draftCode}
                        title={`PIP Preview ${activeApp.title}`}
                        className="w-full flex-1 min-h-[250px] bg-white"
                      />
                    </div>
                  </div>
                </section>
              )}

              {/* PIP Refinement Tasks for Active Dimension */}
              <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="text-sm font-semibold text-white">
                    Acciones de Perfeccionamiento — {activeDimReport?.label}
                  </h3>
                  <span className="text-xs font-mono tabular-nums text-slate-400">
                    {dimensionTasks.length} elemento(s)
                  </span>
                </div>

                {/* Add Custom Task */}
                <form onSubmit={handleAddCustomTask} className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    placeholder={`Añadir nueva tarea de mejora para ${activeDimReport?.label ?? 'esta categoría'}...`}
                    className="flex-1 min-w-[220px] h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white focus:outline-none focus:border-cyan-500"
                  />
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as PipTaskPriority)}
                    aria-label="Prioridad de tarea"
                    className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
                  >
                    <option value="alta">Prioridad Alta</option>
                    <option value="media">Prioridad Media</option>
                    <option value="baja">Prioridad Baja</option>
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-3.5 h-9 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Agregar Tarea</span>
                  </button>
                </form>

                {/* Task List */}
                {dimensionTasks.length === 0 ? (
                  <p className="text-xs text-slate-400 py-6 text-center">
                    No hay tareas abiertas en esta categoría. Agrega una mejora personalizada arriba.
                  </p>
                ) : (
                  <div className="divide-y divide-[#1e293b] border border-[#1e293b] rounded-lg">
                    {dimensionTasks.map((task) => (
                      <div
                        key={task.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#090d16]"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 text-xs">
                            <span
                              className={`font-medium ${
                                task.status === 'perfeccionado'
                                  ? 'text-emerald-400 line-through'
                                  : 'text-white'
                              }`}
                            >
                              {task.title}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400">
                            Prioridad: {task.priority} · {task.description} ·{' '}
                            <span className="font-mono tabular-nums">{task.updatedAt}</span>
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {task.autoActionType && task.status !== 'perfeccionado' && (
                            <button
                              type="button"
                              onClick={() =>
                                onApplyAutoEnhancement(
                                  activeApp.id,
                                  task.id,
                                  task.autoActionType!
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/15 border border-cyan-500/40 hover:bg-cyan-500/25 text-cyan-300 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Auto-Perfeccionar</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleCycleTaskStatus(task.id)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer whitespace-nowrap ${
                              task.status === 'perfeccionado'
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : task.status === 'en_progreso'
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                : 'bg-[#0f172a] border-[#1e293b] text-slate-300 hover:border-slate-600'
                            }`}
                          >
                            {STATUS_LABEL[task.status]}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteTask(task.id)}
                            aria-label={`Eliminar tarea ${task.title}`}
                            className="p-1.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
