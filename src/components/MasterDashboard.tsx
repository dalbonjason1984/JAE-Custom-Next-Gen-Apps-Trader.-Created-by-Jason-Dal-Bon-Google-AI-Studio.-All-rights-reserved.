import React, { useMemo, useState } from 'react';
import { MASTER_COMPONENT_GROUPS } from '../data/jaeEcosystemData';
import { AppProject, JaeSystemState, ModuleId, ProjectStatus } from '../types/jae';

interface MasterDashboardProps {
  state: JaeSystemState;
  onNavigate: (mod: ModuleId) => void;
  onSelectProject: (project: AppProject) => void;
}

export const MasterDashboard: React.FC<MasterDashboardProps> = ({
  state,
  onNavigate,
  onSelectProject,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProjectStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroupId, setExpandedGroupId] = useState<string>('ai-bridges');

  const activeActivationsCount = state.activations.filter((a) => a.active).length;
  const activeAutomationsCount = state.automations.filter((a) => a.status === 'ACTIVO').length;
  const totalComponentsCount = MASTER_COMPONENT_GROUPS.reduce((sum, g) => sum + g.count, 0);

  const filteredProjects = useMemo(() => {
    return state.projects.filter((project) => {
      const matchesStatus = statusFilter === 'ALL' || project.status === statusFilter;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        project.name.toLowerCase().includes(q) ||
        project.description.toLowerCase().includes(q) ||
        project.category.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [state.projects, statusFilter, searchQuery]);

  const spendPct = Math.min(
    100,
    Math.round((state.finOps.currentSpendUsd / Math.max(1, state.finOps.monthlyCapUsd)) * 100)
  );

  const getStatusTextClass = (status: ProjectStatus) => {
    switch (status) {
      case 'Production':
        return 'text-emerald-400';
      case 'Testing':
        return 'text-amber-400';
      case 'Active':
        return 'text-cyan-400';
      case 'Backlog':
        return 'text-slate-400';
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title & Quick Context */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#1e293b] pb-5">
        <div>
          <p className="text-xs font-mono text-slate-400">01. Consola Ejecutiva</p>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            Master Dashboard & Estado Operacional
          </h2>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
          <span>Componentes Maestros: {totalComponentsCount}</span>
          <span aria-hidden="true">·</span>
          <span>Super APPs: {state.metrics.superAppsBase44 + state.metrics.superAppsAiStudio}</span>
          <span aria-hidden="true">·</span>
          <span>Automatizaciones: {activeAutomationsCount}/{state.automations.length}</span>
        </div>
      </div>

      {/* 4-Column Executive KPI Strip */}
      <section aria-label="Indicadores principales" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <button
          type="button"
          onClick={() => onNavigate('projector')}
          className="text-left bg-[#0f172a] border border-[#1e293b] hover:border-slate-700 rounded-xl p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 print-card"
        >
          <p className="text-xs font-mono text-slate-400">Proyectos Activos</p>
          <p className="text-3xl font-bold text-white mt-2 tabular-nums font-mono">
            {state.projects.length}
          </p>
          <p className="mt-3 text-xs text-emerald-400">
            {state.projects.filter((p) => p.status === 'Production').length} en producción · Ver Pipeliner
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('projector')}
          className="text-left bg-[#0f172a] border border-[#1e293b] hover:border-slate-700 rounded-xl p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 print-card"
        >
          <p className="text-xs font-mono text-slate-400">Ideas de Innovación</p>
          <p className="text-3xl font-bold text-white mt-2 tabular-nums font-mono">
            {state.metrics.innovationIdeasCount}
          </p>
          <p className="mt-3 text-xs text-slate-400">
            Kanban Pipeline sincronizado
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('integration')}
          className="text-left bg-[#0f172a] border border-[#1e293b] hover:border-slate-700 rounded-xl p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 print-card"
        >
          <p className="text-xs font-mono text-slate-400">AI Chats & Prompts</p>
          <p className="text-3xl font-bold text-white mt-2 tabular-nums font-mono">
            {state.metrics.aiChatsCount}
          </p>
          <p className="mt-3 text-xs text-cyan-400">
            {state.integrations.length} integraciones · Zero Trust activo
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('activation')}
          className="text-left bg-[#0f172a] border border-[#1e293b] hover:border-slate-700 rounded-xl p-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 print-card"
        >
          <p className="text-xs font-mono text-slate-400">Activaciones Matrix</p>
          <p className="text-3xl font-bold text-white mt-2 tabular-nums font-mono">
            {activeActivationsCount}/{state.activations.length}
          </p>
          <p className="mt-3 text-xs text-emerald-400">
            Sincronización total JAE Custom
          </p>
        </button>
      </section>

      {/* Main Split: Application Pipeline (2/3) + Security & FinOps Panel (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Pipeline Table */}
        <section className="lg:col-span-2 bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
          <div className="p-5 border-b border-[#1e293b] flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">
                Pipeline de Aplicaciones y Estado Operacional
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Haga clic en cualquier proyecto para abrirlo en App Projector
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filtrar proyecto..."
                aria-label="Filtrar proyectos"
                className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
              />
              <div className="flex items-center gap-1 p-1 bg-[#090d16] border border-[#1e293b] rounded-lg">
                {(['ALL', 'Production', 'Active', 'Testing', 'Backlog'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      statusFilter === status
                        ? 'bg-[#1e293b] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {status === 'ALL' ? 'Todos' : status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="divide-y divide-[#1e293b]">
            {filteredProjects.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm text-slate-400">
                  No se encontraron aplicaciones con el filtro actual.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="mt-3 px-4 py-2 bg-[#1e293b] hover:bg-slate-700 text-xs font-medium text-white rounded-lg transition-colors"
                >
                  Restablecer filtros
                </button>
              </div>
            ) : (
              filteredProjects.slice(0, 7).map((project) => (
                <div
                  key={project.id}
                  onClick={() => onSelectProject(project)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectProject(project);
                    }
                  }}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 hover:bg-[#162033] transition-colors cursor-pointer focus-visible:outline-none focus-visible:bg-[#162033]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400 font-mono mb-0.5">
                      <span>{project.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.platform}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-white truncate">{project.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">{project.description}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0 sm:text-right">
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {project.ownerAccount}
                    </span>
                    <span className={`text-xs font-mono font-medium ${getStatusTextClass(project.status)}`}>
                      {project.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {filteredProjects.length > 7 && (
            <div className="px-5 py-3 border-t border-[#1e293b] bg-[#090d16] flex items-center justify-between text-xs">
              <span className="text-slate-400 tabular-nums">
                Mostrando 7 de {filteredProjects.length} aplicaciones
              </span>
              <button
                type="button"
                onClick={() => onNavigate('projector')}
                className="text-cyan-400 hover:text-cyan-300 font-medium whitespace-nowrap"
              >
                Ver repositorio completo ({state.projects.length}) →
              </button>
            </div>
          )}
        </section>

        {/* Security & FinOps Governance Column */}
        <aside className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-6 print-card">
          <div>
            <h3 className="text-base font-semibold text-white">Seguridad & Credenciales</h3>
            <p className="text-xs text-slate-400 mt-1">
              Firmas criptográficas y perfiles autorizados bajo protocolo Soberanía Humano-al-Mando.
            </p>
            <dl className="mt-4 space-y-2.5 text-xs font-mono border-t border-[#1e293b] pt-4">
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Titular</dt>
                <dd className="text-slate-100 text-right">{state.user.email}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Autoridad</dt>
                <dd className="text-emerald-400 text-right">{state.user.authLevel}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Token</dt>
                <dd className="text-cyan-400 text-right">{state.user.tokenHash}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-slate-400">Nodos</dt>
                <dd className="text-slate-200 text-right">{state.user.accounts.join(' · ')}</dd>
              </div>
            </dl>
          </div>

          <div className="border-t border-[#1e293b] pt-5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-white">FinOps Circuit Breaker</h4>
              <span
                className={`text-xs font-mono ${
                  state.finOps.circuitBreakerArmed ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {state.finOps.circuitBreakerArmed ? 'Armado' : 'En Pausa'}
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between text-xs font-mono tabular-nums">
              <span className="text-slate-300">
                ${state.finOps.currentSpendUsd.toFixed(2)} USD
              </span>
              <span className="text-slate-500">
                Límite: ${state.finOps.monthlyCapUsd.toFixed(0)} USD ({spendPct}%)
              </span>
            </div>
            <div className="mt-2 h-2 w-full bg-[#090d16] rounded-full overflow-hidden border border-[#1e293b]">
              <div
                className="h-full bg-cyan-500 transition-all"
                style={{ width: `${spendPct}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Auditoría BigQuery SQL Engine & Supabase FinOps DDL activos.
            </p>
          </div>
        </aside>
      </div>

      {/* 34 Master Components Architecture Matrix */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 print-card">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-[#1e293b]">
          <div>
            <h3 className="text-base font-semibold text-white">
              Consolidación de los 34 Componentes Maestros del Ecosistema
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Arquitectura sovereign distribuida en 5 capas operativas
            </p>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-[#090d16] border border-[#1e293b] rounded-lg">
            {MASTER_COMPONENT_GROUPS.map((group) => (
              <button
                key={group.id}
                type="button"
                onClick={() => setExpandedGroupId(group.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  expandedGroupId === group.id
                    ? 'bg-[#1e293b] text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {group.title.split(' ')[0]} ({group.count})
              </button>
            ))}
          </div>
        </div>

        {MASTER_COMPONENT_GROUPS.filter((g) => g.id === expandedGroupId).map((group) => (
          <div key={group.id} className="pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-semibold text-cyan-400">{group.title}</h4>
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                {group.count} módulos integrados
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
              {group.items.map((item, idx) => (
                <div
                  key={item}
                  className="py-2 border-b border-[#1e293b]/70 flex items-center gap-3 text-xs text-slate-200"
                >
                  <span className="font-mono text-slate-500 tabular-nums w-6">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>
    </div>
  );
};
