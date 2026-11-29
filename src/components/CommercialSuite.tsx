import React, { useMemo, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { COMMERCIAL_TIERS } from '../data/jaeEcosystemData';
import { CommercialProposal, FinOpsConfig } from '../types/jae';

interface CommercialSuiteProps {
  proposals: CommercialProposal[];
  finOps: FinOpsConfig;
  onAddProposal: (proposal: Omit<CommercialProposal, 'id' | 'createdAt'>) => void;
  onUpdateFinOps: (next: FinOpsConfig) => void;
}

export const CommercialSuite: React.FC<CommercialSuiteProps> = ({
  proposals,
  finOps,
  onAddProposal,
  onUpdateFinOps,
}) => {
  const [clientName, setClientName] = useState('');
  const [selectedTierId, setSelectedTierId] = useState<string>(COMMERCIAL_TIERS[0].id);
  const [seats, setSeats] = useState<number>(10);
  const [includeBase44Bridge, setIncludeBase44Bridge] = useState<boolean>(true);
  const [includeMamsPublishing, setIncludeMamsPublishing] = useState<boolean>(false);

  const selectedTier = useMemo(
    () => COMMERCIAL_TIERS.find((t) => t.id === selectedTierId) ?? COMMERCIAL_TIERS[0],
    [selectedTierId]
  );

  const calculatedTotal = useMemo(() => {
    const annualLicense = selectedTier.baseMonthlyUsd * 12;
    const seatCost = seats * 180;
    const bridgeAddon = includeBase44Bridge ? 2400 : 0;
    const mamsAddon = includeMamsPublishing ? 1600 : 0;
    return selectedTier.setupUsd + annualLicense + seatCost + bridgeAddon + mamsAddon;
  }, [selectedTier, seats, includeBase44Bridge, includeMamsPublishing]);

  const handleSaveProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) return;
    onAddProposal({
      clientName: clientName.trim(),
      tierId: selectedTier.id,
      seats,
      includeBase44Bridge,
      includeMamsPublishing,
      totalUsd: calculatedTotal,
    });
    setClientName('');
  };

  const handleDownloadProposal = (prop: CommercialProposal) => {
    const tier = COMMERCIAL_TIERS.find((t) => t.id === prop.tierId);
    const payload = {
      ...prop,
      tierName: tier?.name ?? prop.tierId,
      author: 'Jason Dal Bon (dalbonjason@gmail.com)',
      architecture: 'JAE Custom Ecosystem Master v6.0 · Zero Trust',
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prop.id}_Propuesta_Comercial.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="border-b border-[#1e293b] pb-5">
        <p className="text-xs font-mono text-slate-400">05. Licenciamiento & FinOps</p>
        <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
          Commercial Suite, Base44 & FinOps Control
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Generador de propuestas comerciales, licencias perpetuas y control de presupuesto de nube.
        </p>
      </div>

      {/* 3 Licensing Tiers */}
      <section aria-label="Planes de licenciamiento" className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {COMMERCIAL_TIERS.map((tier) => {
          const isSelected = tier.id === selectedTierId;
          return (
            <div
              key={tier.id}
              className={`bg-[#0f172a] border rounded-xl p-5 flex flex-col justify-between transition-colors print-card ${
                isSelected ? 'border-cyan-500' : 'border-[#1e293b]'
              }`}
            >
              <div>
                <p className="text-xs text-slate-400">{tier.audience}</p>
                <h3 className="text-lg font-bold text-white mt-1">{tier.name}</h3>
                <p className="text-xs text-slate-300 mt-2 leading-relaxed">{tier.description}</p>

                <div className="mt-4 pt-4 border-t border-[#1e293b] flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-2xl font-bold text-white">
                    ${tier.baseMonthlyUsd.toLocaleString('en-US')}
                  </span>
                  <span className="text-xs text-slate-400">USD / mes · Setup ${tier.setupUsd}</span>
                </div>

                <ul className="mt-4 space-y-2 text-xs text-slate-300">
                  {tier.deliverables.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="text-cyan-400 font-mono">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => setSelectedTierId(tier.id)}
                className={`mt-6 w-full py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-500 text-slate-950'
                    : 'bg-[#1e293b] text-slate-200 hover:bg-slate-700'
                }`}
              >
                {isSelected ? 'Plan seleccionado en cotizador' : 'Seleccionar para propuesta'}
              </button>
            </div>
          );
        })}
      </section>

      {/* Interactive Proposal Configurator + FinOps Circuit Breaker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <section className="lg:col-span-2 bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 print-card">
          <h3 className="text-base font-semibold text-white">
            Generador de Propuesta Comercial (Master v6.0)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Configure los parámetros de licenciamiento y emita un manifiesto comercial auditable.
          </p>

          <form onSubmit={handleSaveProposal} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="client-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Cliente o Consorcio
                </label>
                <input
                  id="client-name"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Ej. Dirección Operacional Aeroportuaria"
                  className="w-full h-10 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label htmlFor="seats-count" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Nodos / Asientos RBAC ({seats})
                </label>
                <input
                  id="seats-count"
                  type="range"
                  min={1}
                  max={100}
                  value={seats}
                  onChange={(e) => setSeats(Number(e.target.value))}
                  className="w-full accent-cyan-500 mt-2"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeBase44Bridge}
                  onChange={(e) => setIncludeBase44Bridge(e.target.checked)}
                  className="accent-cyan-500 w-4 h-4"
                />
                <span>Incluir Base44 Master Payload & Custom Bridge (+$2,400 USD)</span>
              </label>

              <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMamsPublishing}
                  onChange={(e) => setIncludeMamsPublishing(e.target.checked)}
                  className="accent-cyan-500 w-4 h-4"
                />
                <span>Incluir MAMS.V Publishing & ISRC (+$1,600 USD)</span>
              </label>
            </div>

            <div className="pt-4 border-t border-[#1e293b] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs text-slate-400">Valor Total Anual Estimado ({selectedTier.name})</p>
                <p className="text-2xl font-bold font-mono text-cyan-400 tabular-nums mt-0.5">
                  ${calculatedTotal.toLocaleString('en-US')} USD
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Emitir Propuesta</span>
              </button>
            </div>
          </form>
        </section>

        {/* FinOps Circuit Breaker Controls */}
        <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-4 print-card">
          <div>
            <h3 className="text-base font-semibold text-white">Control FinOps Circuit Breaker</h3>
            <p className="text-xs text-slate-400 mt-1">
              Límite mensual de consumo de APIs de IA vinculado a Google Cloud Functions y Pub/Sub.
            </p>
          </div>

          <div>
            <label htmlFor="finops-cap" className="block text-xs font-medium text-slate-300 mb-1.5">
              Presupuesto Máximo Mensual (USD)
            </label>
            <input
              id="finops-cap"
              type="number"
              min={500}
              max={50000}
              step={100}
              value={finOps.monthlyCapUsd}
              onChange={(e) =>
                onUpdateFinOps({ ...finOps, monthlyCapUsd: Math.max(500, Number(e.target.value)) })
              }
              className="w-full h-10 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#1e293b]">
            <span className="text-xs text-slate-300">Contención automática Pub/Sub</span>
            <button
              type="button"
              onClick={() =>
                onUpdateFinOps({ ...finOps, circuitBreakerArmed: !finOps.circuitBreakerArmed })
              }
              className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${
                finOps.circuitBreakerArmed
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
            >
              {finOps.circuitBreakerArmed ? 'Armado' : 'En Pausa'}
            </button>
          </div>
        </section>
      </div>

      {/* Saved Proposals Table */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card">
        <div className="p-5 border-b border-[#1e293b]">
          <h3 className="text-base font-semibold text-white">Propuestas Emitidas</h3>
        </div>
        <div className="divide-y divide-[#1e293b]">
          {proposals.map((prop) => {
            const tier = COMMERCIAL_TIERS.find((t) => t.id === prop.tierId);
            return (
              <div
                key={prop.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#162033] transition-colors"
              >
                <div>
                  <p className="text-xs font-mono text-slate-400">
                    {prop.id} · {tier?.name ?? prop.tierId} · {prop.seats} asientos · {prop.createdAt}
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5">{prop.clientName}</p>
                </div>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-sm font-mono font-bold text-cyan-400 tabular-nums">
                    ${prop.totalUsd.toLocaleString('en-US')} USD
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDownloadProposal(prop)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1e293b] hover:bg-slate-700 text-xs text-slate-200 rounded-lg transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
