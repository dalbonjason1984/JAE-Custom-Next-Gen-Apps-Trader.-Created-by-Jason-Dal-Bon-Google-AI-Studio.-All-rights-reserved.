import React, { useMemo, useState } from 'react';
import { RefreshCw, ArrowRight } from 'lucide-react';
import { CoreNotebook, TechIntegration } from '../types/jae';

interface AiIntegrationsHubProps {
  integrations: TechIntegration[];
  notebooks: CoreNotebook[];
  superAppsBase44: number;
  superAppsAiStudio: number;
  onSyncNotebook: (id: string) => void;
  onToggleIntegrationStatus: (id: string) => void;
}

type TaskRouteType = 'multimodal' | 'research' | 'documentation' | 'code' | 'productivity';

const ROUTING_MATRIX: Record<
  TaskRouteType,
  { label: string; provider: string; model: string; reason: string; contract: string }
> = {
  multimodal: {
    label: 'Procesamiento Multimodal & Visión',
    provider: 'Google AI Studio (jaedbc)',
    model: 'Gemini 2.5 / 3.7',
    reason: 'Análisis de PDFs, diagramas de arquitectura, audio MAMS.V y telemetría visual.',
    contract: 'JSON L&U v2.0 · Anidamiento <= 3',
  },
  research: {
    label: 'Investigación & Normativa OACI',
    provider: 'Perplexity Pro',
    model: 'Sonar Deep Research',
    reason: 'Verificación documental de normativas aeroportuarias OACI Doc 9859 y Ley 1540.',
    contract: 'Citas verificadas · Zero-Hallucination Gate',
  },
  documentation: {
    label: 'Documentación Ejecutiva & Auditoría',
    provider: 'Anthropic Claude',
    model: 'Claude 3.5 Sonnet',
    reason: 'Redacción técnica de informes RBAC, manuales operativos y especificaciones.',
    contract: 'Esquema Markdown / PDF Estructurado',
  },
  code: {
    label: 'Generación de Código & DDL',
    provider: 'OpenAI / Google AI Studio',
    model: 'Codex / Gemini Code Bridge',
    reason: 'Esquemas PostgreSQL RLS en Supabase, Cloud Functions FinOps y React SPA.',
    contract: 'Strict TypeScript + Draft 2020-12',
  },
  productivity: {
    label: 'Refactorización & Flujos Enterprise',
    provider: 'Microsoft Copilot 365',
    model: 'AI Copilot SDK',
    reason: 'Integración con Azure Key Vault, OneDrive Sync y generación de suites de test.',
    contract: 'Base44 Custom Bridge · RBAC Validado',
  },
};

export const AiIntegrationsHub: React.FC<AiIntegrationsHubProps> = ({
  integrations,
  notebooks,
  superAppsBase44,
  superAppsAiStudio,
  onSyncNotebook,
  onToggleIntegrationStatus,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TechIntegration['category']>('ALL');
  const [selectedTask, setSelectedTask] = useState<TaskRouteType>('multimodal');

  const filteredIntegrations = useMemo(() => {
    return integrations.filter(
      (i) => categoryFilter === 'ALL' || i.category === categoryFilter
    );
  }, [integrations, categoryFilter]);

  const activeRoute = ROUTING_MATRIX[selectedTask];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-[#1e293b] pb-5">
        <div>
          <p className="text-xs font-mono text-slate-400">03. Orquestación & Conectividad</p>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            AI Integrations & Bridge Hub
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Matriz de 14 integraciones maestras bajo contrato JSON L&U v2.0 y arquitectura Zero Trust.
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono text-slate-300 tabular-nums">
          <span>Base 44: {superAppsBase44} Super APPs</span>
          <span aria-hidden="true">·</span>
          <span>AI Studio: {superAppsAiStudio} Super APPs</span>
        </div>
      </div>

      {/* Multi-Model Router Interactive Panel */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 print-card">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#1e293b]">
          <div>
            <h3 className="text-base font-semibold text-white">
              Enrutador Multi-Modelo (Universal AI Router)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Seleccione el tipo de carga de trabajo para inspeccionar la ruta óptima y el contrato de datos.
            </p>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-[#090d16] border border-[#1e293b] rounded-lg">
            {(Object.keys(ROUTING_MATRIX) as TaskRouteType[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedTask(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  selectedTask === key
                    ? 'bg-cyan-500 text-slate-950 font-semibold'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {key === 'multimodal' && 'Multimodal'}
                {key === 'research' && 'Investigación'}
                {key === 'documentation' && 'Documentación'}
                {key === 'code' && 'Código & DDL'}
                {key === 'productivity' && 'Productividad'}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-4 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div>
            <p className="text-xs font-mono text-slate-400">Carga Seleccionada</p>
            <p className="text-sm font-semibold text-white mt-1">{activeRoute.label}</p>
            <p className="text-xs text-slate-400 mt-1">{activeRoute.reason}</p>
          </div>
          <div className="flex items-center gap-3 md:justify-center">
            <ArrowRight className="w-4 h-4 text-cyan-400 shrink-0 hidden md:block" />
            <div>
              <p className="text-xs font-mono text-cyan-400">Proveedor Asignado</p>
              <p className="text-sm font-bold text-white mt-1">{activeRoute.provider}</p>
              <p className="text-xs font-mono text-slate-300 mt-0.5">{activeRoute.model}</p>
            </div>
          </div>
          <div className="md:text-right">
            <p className="text-xs font-mono text-slate-400">Contrato de Validación</p>
            <p className="text-xs font-mono text-emerald-400 mt-1">{activeRoute.contract}</p>
            <p className="text-xs text-slate-500 mt-1">Rendimiento O(1) · Zero Trust</p>
          </div>
        </div>
      </section>

      {/* 14 Technological Integrations Matrix Table */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
        <div className="p-5 border-b border-[#1e293b] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">
              Matriz de las 14 Integraciones Tecnológicas Maestras
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Unificación bajo estándar JSON L&U v2.0 (haga clic en el estado para alternar verificación)
            </p>
          </div>
          <div className="flex flex-wrap gap-1 p-1 bg-[#090d16] border border-[#1e293b] rounded-lg">
            {(['ALL', 'Cloud & Data', 'IA & Modelos', 'DevOps & Auth', 'Audio & Visual'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    categoryFilter === cat
                      ? 'bg-[#1e293b] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat === 'ALL' ? 'Todas (14)' : cat}
                </button>
              )
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1e293b] bg-[#090d16] text-xs font-mono text-slate-400">
                <th className="py-3 px-4 font-medium">Módulo / Plataforma</th>
                <th className="py-3 px-4 font-medium">Tecnología Base</th>
                <th className="py-3 px-4 font-medium">Categoría</th>
                <th className="py-3 px-4 font-medium">Función Crítica en el Ecosistema</th>
                <th className="py-3 px-4 font-medium text-right">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b] text-xs">
              {filteredIntegrations.map((item) => (
                <tr key={item.id} className="hover:bg-[#162033] transition-colors">
                  <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                    {item.name}
                  </td>
                  <td className="py-3 px-4 font-mono text-cyan-400 whitespace-nowrap">
                    {item.baseTech}
                  </td>
                  <td className="py-3 px-4 text-slate-400 whitespace-nowrap">{item.category}</td>
                  <td className="py-3 px-4 text-slate-300">{item.criticalFunction}</td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onToggleIntegrationStatus(item.id)}
                      className={`font-mono font-medium hover:underline cursor-pointer ${
                        item.status === 'Integrado' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {item.status}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Hub U2: 7 Operational Notebooks */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
        <div className="p-5 border-b border-[#1e293b] flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">
              Hub de Cuadernos y Orquestación Cloud (U2)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              7 cuadernos operativos sincronizados con Supabase, Firestore, GitHub Actions y Google Sites
            </p>
          </div>
        </div>
        <div className="divide-y divide-[#1e293b]">
          {notebooks.map((nb) => (
            <div
              key={nb.id}
              className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#162033] transition-colors"
            >
              <div className="flex items-center gap-4 min-w-0">
                <span className="font-mono text-xs text-cyan-400 tabular-nums shrink-0">
                  Cuaderno {nb.number}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">{nb.title}</p>
                  <p className="text-xs text-slate-400">Destino: {nb.syncTarget}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="text-xs font-mono text-slate-500 tabular-nums">
                  {nb.lastUpdated}
                </span>
                <span
                  className={`text-xs font-mono ${
                    nb.status === 'Sincronizado' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {nb.status}
                </span>
                <button
                  type="button"
                  onClick={() => onSyncNotebook(nb.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#1e293b] hover:bg-slate-700 text-xs text-slate-200 rounded-md transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Sincronizar</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
