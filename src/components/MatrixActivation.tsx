import React, { useState } from 'react';
import { Check, ShieldCheck, PlayCircle } from 'lucide-react';
import { DOCUMENTARY_REPORTS } from '../data/jaeEcosystemData';
import { MatrixActivationItem, QaGateItem } from '../types/jae';

interface MatrixActivationProps {
  activations: MatrixActivationItem[];
  qaGates: QaGateItem[];
  onToggleActivation: (id: number) => void;
  onRunQaSuite: () => void;
}

const RBAC_MATRIX = [
  {
    role: 'Super Admin (dalbonjason)',
    scope: 'Acceso total Level 5 Root, rotación de secret_ref, FinOps Circuit Breaker y deploy firmado.',
    permissions: 'Read · Write · Approve · Deploy',
  },
  {
    role: 'AI Orchestrator (jaedbc / bluejai101)',
    scope: 'Ejecución de bridges multi-IA, actualización de Cuadernos 01-07 y pruebas staging.',
    permissions: 'Read · Write · Sync',
  },
  {
    role: 'Auditor / Viewer',
    scope: 'Lectura de logs append-only, exportación de reportes PDF y verificación de matriz RBAC.',
    permissions: 'Read · Export',
  },
];

export const MatrixActivation: React.FC<MatrixActivationProps> = ({
  activations,
  qaGates,
  onToggleActivation,
  onRunQaSuite,
}) => {
  const [activeTab, setActiveTab] = useState<'activations' | 'qa' | 'reports'>('activations');
  const activeTotal = activations.filter((a) => a.active).length;
  const passedGates = qaGates.filter((g) => g.passed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#1e293b] pb-5">
        <div>
          <p className="text-xs font-mono text-slate-400">06. Gobernanza & QA Center</p>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            Matrix Activation, QA Center & Reportes
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Control de las {activations.length} activaciones del ecosistema, gates TC-001 a TC-040 y biblioteca documental.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0f172a] border border-[#1e293b] rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('activations')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'activations'
                ? 'bg-cyan-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Activaciones ({activeTotal}/12)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('qa')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'qa'
                ? 'bg-cyan-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            QA Center ({passedGates}/4 Gates)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'reports'
                ? 'bg-cyan-500 text-slate-950 font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Reportes ({DOCUMENTARY_REPORTS.length})
          </button>
        </div>
      </div>

      {/* Tab 1: 12 Activations */}
      {activeTab === 'activations' && (
        <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
          <div className="p-5 border-b border-[#1e293b] flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">
                Matriz de 12 Activaciones Totales (JAE Custom)
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Active o pause módulos integrados dentro de la consola maestra offline y PWA
              </p>
            </div>
            <span className="text-xs font-mono text-emerald-400 tabular-nums">
              {activeTotal} activas de {activations.length}
            </span>
          </div>

          <div className="divide-y divide-[#1e293b]">
            {activations.map((item) => (
              <div
                key={item.id}
                className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#162033] transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                    <span className="tabular-nums">#{String(item.id).padStart(2, '0')}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.bundle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{item.securityHash}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-white mt-0.5">{item.name}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">{item.description}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleActivation(item.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      item.active
                        ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25'
                        : 'bg-[#090d16] text-slate-400 border border-[#1e293b] hover:text-white'
                    }`}
                  >
                    {item.active && <Check className="w-3.5 h-3.5" />}
                    <span>{item.active ? 'Activado' : 'En Standby'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Tab 2: QA Center & RBAC */}
      {activeTab === 'qa' && (
        <div className="space-y-6">
          <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
            <div className="p-5 border-b border-[#1e293b] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-white">
                  Preflight & QA Center (TC-001 a TC-040)
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Validación de gates GATE-01 a GATE-04 y certificación Foundation (Platinum)
                </p>
              </div>
              <button
                type="button"
                onClick={onRunQaSuite}
                className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <PlayCircle className="w-4 h-4" />
                <span>Ejecutar Suite Preflight (40 Casos)</span>
              </button>
            </div>

            <div className="divide-y divide-[#1e293b]">
              {qaGates.map((gate) => (
                <div
                  key={gate.id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs font-mono text-cyan-400">
                      <span>{gate.id}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-slate-400">{gate.testsRange}</span>
                    </div>
                    <h4 className="text-sm font-semibold text-white mt-0.5">{gate.name}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{gate.scope}</p>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {gate.lastChecked}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-emerald-400">
                      <ShieldCheck className="w-4 h-4" />
                      <span>{gate.passed ? 'Aprobado' : 'Pendiente'}</span>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
            <div className="p-5 border-b border-[#1e293b]">
              <h3 className="text-base font-semibold text-white">
                Matriz RBAC & Gobernanza RACI (Mínimo Privilegio)
              </h3>
            </div>
            <div className="divide-y divide-[#1e293b]">
              {RBAC_MATRIX.map((row) => (
                <div
                  key={row.role}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <h4 className="text-sm font-semibold text-white">{row.role}</h4>
                    <p className="text-xs text-slate-400 mt-0.5">{row.scope}</p>
                  </div>
                  <span className="text-xs font-mono text-cyan-400 shrink-0">
                    {row.permissions}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Tab 3: 12 Documentary Reports */}
      {activeTab === 'reports' && (
        <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
          <div className="p-5 border-b border-[#1e293b]">
            <h3 className="text-base font-semibold text-white">
              Biblioteca de 12 Reportes Documentales
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Compendio normativo, técnico y multimedia (OACI Doc 9859, Volúmenes 1 al 5, HUD Media Kit)
            </p>
          </div>
          <div className="divide-y divide-[#1e293b]">
            {DOCUMENTARY_REPORTS.map((doc) => (
              <div
                key={doc.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#162033] transition-colors"
              >
                <div className="flex items-center gap-4">
                  <span className="font-mono text-xs text-cyan-400 tabular-nums shrink-0">
                    {doc.id}
                  </span>
                  <div>
                    <h4 className="text-sm font-medium text-white">{doc.title}</h4>
                    <p className="text-xs text-slate-400">{doc.reference}</p>
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-400 shrink-0">{doc.category}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
