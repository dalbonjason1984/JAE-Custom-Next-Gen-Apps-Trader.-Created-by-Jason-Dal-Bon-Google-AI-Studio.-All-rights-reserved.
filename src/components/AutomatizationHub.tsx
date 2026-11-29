import React, { useMemo, useState } from 'react';
import { Play, Pause, RotateCw } from 'lucide-react';
import { MasterAutomation } from '../types/jae';

interface AutomatizationHubProps {
  automations: MasterAutomation[];
  onToggleAutomation: (id: string) => void;
  onRunAutomation: (id: string) => void;
  onRunAllActive: () => void;
}

export const AutomatizationHub: React.FC<AutomatizationHubProps> = ({
  automations,
  onToggleAutomation,
  onRunAutomation,
  onRunAllActive,
}) => {
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'ACTIVO' | 'PAUSADO'>('ALL');
  const [search, setSearch] = useState('');
  const [runLog, setRunLog] = useState<string[]>([
    'AI Bridge Workflow Scheduler sincronizado en Node 01',
    'GitHub Actions CI/CD pipeline verificado (JSON Draft 2020-12)',
    'iTrader Multi-Cloud Asset Gateway listo (latencia < 12ms)',
  ]);

  const activeCount = automations.filter((a) => a.status === 'ACTIVO').length;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return automations.filter((aut) => {
      const matchStatus = filterStatus === 'ALL' || aut.status === filterStatus;
      const matchQ =
        !q ||
        aut.id.toLowerCase().includes(q) ||
        aut.module.toLowerCase().includes(q) ||
        aut.protocol.toLowerCase().includes(q) ||
        aut.targetLayer.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });
  }, [automations, filterStatus, search]);

  const handleRunOne = (aut: MasterAutomation) => {
    onRunAutomation(aut.id);
    const stamp = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setRunLog((prev) => [
      `[${stamp}] ${aut.id} (${aut.module}) ejecutado · Capa: ${aut.targetLayer} · OK`,
      ...prev.slice(0, 5),
    ]);
  };

  const handleRunAll = () => {
    onRunAllActive();
    const stamp = new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setRunLog((prev) => [
      `[${stamp}] Verificación integral completada sobre ${activeCount} automatizaciones activas`,
      ...prev.slice(0, 5),
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#1e293b] pb-5">
        <div>
          <p className="text-xs font-mono text-slate-400">04. Flujos & Agentes Autónomos</p>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            Automatization & Workflows (13 Maestras)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Matriz operativa AUT-01 a AUT-13 bajo protocolos Zero Trust y compuertas de verificación.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRunAll}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>Verificar Activas ({activeCount})</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por ID (AUT-01), módulo o protocolo..."
          aria-label="Buscar automatizaciones"
          className="h-9 w-full sm:max-w-xs px-3 bg-[#0f172a] border border-[#1e293b] rounded-lg text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <div className="flex items-center gap-1 p-1 bg-[#0f172a] border border-[#1e293b] rounded-lg">
          {(['ALL', 'ACTIVO', 'PAUSADO'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilterStatus(st)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterStatus === st
                  ? 'bg-[#1e293b] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {st === 'ALL' ? `Todas (${automations.length})` : st}
            </button>
          ))}
        </div>
      </div>

      {/* Automations Table */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1e293b] bg-[#090d16] text-xs font-mono text-slate-400">
                <th className="py-3 px-4 font-medium">ID</th>
                <th className="py-3 px-4 font-medium">Módulo / Core Engine</th>
                <th className="py-3 px-4 font-medium">Descripción Operativa & Protocolo</th>
                <th className="py-3 px-4 font-medium">Última Ejecución</th>
                <th className="py-3 px-4 font-medium">Estado</th>
                <th className="py-3 px-4 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1e293b] text-xs">
              {filtered.map((aut) => (
                <tr key={aut.id} className="hover:bg-[#162033] transition-colors">
                  <td className="py-3.5 px-4 font-mono font-semibold text-cyan-400 whitespace-nowrap tabular-nums">
                    {aut.id}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-white">{aut.module}</p>
                    <p className="text-slate-400 mt-0.5">{aut.targetLayer}</p>
                  </td>
                  <td className="py-3.5 px-4 text-slate-300 max-w-md">{aut.protocol}</td>
                  <td className="py-3.5 px-4 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                    {aut.lastRun}
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`font-mono font-medium ${
                        aut.status === 'ACTIVO' ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {aut.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleRunOne(aut)}
                        title="Ejecutar verificación"
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1e293b] hover:bg-slate-700 text-slate-200 rounded-md transition-colors cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Ejecutar</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleAutomation(aut.id)}
                        title={aut.status === 'ACTIVO' ? 'Pausar flujo' : 'Activar flujo'}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#090d16] border border-[#1e293b] hover:border-slate-600 text-slate-300 rounded-md transition-colors cursor-pointer"
                      >
                        <Pause className="w-3 h-3" />
                        <span>{aut.status === 'ACTIVO' ? 'Pausar' : 'Activar'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Execution History Log */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 print-card">
        <h3 className="text-sm font-semibold text-white mb-3">
          Bitácora de Verificaciones Recientes
        </h3>
        <ul className="space-y-1.5 font-mono text-xs text-slate-300 tabular-nums">
          {runLog.map((entry, idx) => (
            <li key={`${entry}-${idx}`} className="py-1 border-b border-[#1e293b]/60 last:border-b-0">
              {entry}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
