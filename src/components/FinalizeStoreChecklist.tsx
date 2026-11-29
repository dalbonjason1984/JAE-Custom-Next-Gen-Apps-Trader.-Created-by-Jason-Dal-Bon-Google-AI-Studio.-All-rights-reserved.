import React, { useMemo, useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Unlock,
  CheckCircle2,
  Sparkles,
  Download,
} from 'lucide-react';
import { STORE_PLATFORM_CHECKLISTS } from '../data/storeChecklistData';
import {
  AdminSecurityConfig,
  HtmlAppItem,
  ReservoirCompiledEntry,
  StoreChecklistState,
  StorePlatformId,
} from '../types/jae';
import {
  auditHtmlCodeForPublishing,
  sha256Hex,
} from '../utils/htmlStudioUtils';

interface FinalizeStoreChecklistProps {
  adminEmail: string;
  apps: HtmlAppItem[];
  reservoirEntries: ReservoirCompiledEntry[];
  storeChecklists: Record<string, StoreChecklistState>;
  adminSecurity: AdminSecurityConfig;
  isVaultUnlocked: boolean;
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

export const FinalizeStoreChecklist: React.FC<FinalizeStoreChecklistProps> = ({
  adminEmail,
  apps,
  reservoirEntries,
  storeChecklists,
  adminSecurity,
  isVaultUnlocked,
  onUnlockVault,
  onLockVault,
  onConfigureAdminPin,
  onUpdateSecurityConfig,
  onUpdateChecklist,
  onConfirmAdminPublish,
}) => {
  const targets = useMemo(() => {
    const appTargets = apps.map((a) => ({
      id: a.id,
      title: `${a.title} (v${a.version})`,
      htmlCode: a.htmlCode,
    }));
    const resTargets = reservoirEntries.map((r) => ({
      id: r.id,
      title: `[Reservorio] ${r.title}`,
      htmlCode: r.htmlSnapshot,
    }));
    return [...appTargets, ...resTargets];
  }, [apps, reservoirEntries]);

  const [selectedTargetId, setSelectedTargetId] = useState<string>(targets[0]?.id ?? '');
  const [selectedPlatform, setSelectedPlatform] = useState<StorePlatformId>('play_store');
  const [pinInput, setPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [aiAuditNote, setAiAuditNote] = useState<string | null>(null);

  const activeTarget = targets.find((t) => t.id === selectedTargetId) ?? targets[0] ?? null;

  const currentChecklist: StoreChecklistState = useMemo(() => {
    if (!activeTarget) {
      return {
        targetId: '',
        packageId: 'com.jaecustom.app',
        priceUsd: 29,
        subscriptionMonthlyUsd: 9,
        privacyPolicyUrl: 'https://jaecustom.com/privacy',
        checkedItems: {},
      };
    }
    return (
      storeChecklists[activeTarget.id] ?? {
        targetId: activeTarget.id,
        packageId: `com.jaecustom.${activeTarget.id.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
        priceUsd: 49,
        subscriptionMonthlyUsd: 12,
        privacyPolicyUrl: 'https://jaecustom.com/privacy',
        checkedItems: {},
      }
    );
  }, [activeTarget, storeChecklists]);

  const htmlAudit = useMemo(() => {
    if (!activeTarget) return null;
    return auditHtmlCodeForPublishing(activeTarget.htmlCode);
  }, [activeTarget]);

  const activeSpec =
    STORE_PLATFORM_CHECKLISTS.find((p) => p.id === selectedPlatform) ??
    STORE_PLATFORM_CHECKLISTS[0];

  const handleToggleItem = (reqId: string) => {
    if (!activeTarget) return;
    onUpdateChecklist(activeTarget.id, {
      ...currentChecklist,
      checkedItems: {
        ...currentChecklist.checkedItems,
        [reqId]: !currentChecklist.checkedItems[reqId],
      },
    });
  };

  const handleRunAiChecklistAudit = () => {
    if (!activeTarget || !htmlAudit) return;
    const nextChecked = { ...currentChecklist.checkedItems };
    if (htmlAudit.hasDoctype && htmlAudit.hasViewport) nextChecked['ss-doctype'] = true;
    if (htmlAudit.hasNoLiteralSecrets) {
      nextChecked['ss-csp'] = true;
      nextChecked['wh-csp'] = true;
    }
    if (htmlAudit.hasCopyright) {
      nextChecked['ss-sha'] = true;
      nextChecked['ds-rights'] = true;
    }
    if (currentChecklist.packageId.includes('.')) {
      nextChecked['ps-pkg'] = true;
      nextChecked['as-bundle'] = true;
    }
    if (currentChecklist.priceUsd > 0) nextChecked['ds-price'] = true;
    if (currentChecklist.subscriptionMonthlyUsd > 0) nextChecked['sub-tier'] = true;

    onUpdateChecklist(activeTarget.id, {
      ...currentChecklist,
      checkedItems: nextChecked,
    });

    setAiAuditNote(
      `Auditoría AI completada (${htmlAudit.passedCount}/${htmlAudit.totalCount} chequeos técnicos HTML aprobados).${
        htmlAudit.warnings.length > 0 ? ` Pendientes: ${htmlAudit.warnings.join(' · ')}` : ''
      }`
    );
  };

  const handleConfigurePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPinInput.trim().length < 4) {
      setAuthError('Define un PIN o clave de al menos 4 caracteres.');
      return;
    }
    setAuthError(null);
    await onConfigureAdminPin(newPinInput.trim());
    setNewPinInput('');
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onUnlockVault(pinInput.trim());
    if (!ok) {
      setAuthError('Clave de confirmación incorrecta para dalbonjason@gmail.com.');
    } else {
      setAuthError(null);
      setPinInput('');
    }
  };

  const handleFinalConfirm = async () => {
    if (!activeTarget || !isVaultUnlocked) return;
    if (adminSecurity.enforceStrictHtmlScan && htmlAudit && !htmlAudit.hasNoLiteralSecrets) {
      setAuthError('Bloqueado por seguridad: se detectó un patrón de clave literal en el HTML.');
      return;
    }

    const readyChannels = STORE_PLATFORM_CHECKLISTS.filter((spec) =>
      spec.requirements.some((req) => currentChecklist.checkedItems[req.id])
    ).map((spec) => spec.id);

    const sig = await sha256Hex(
      `${adminEmail}:${activeTarget.id}:${new Date().toISOString()}:${activeTarget.htmlCode.length}`
    );

    const updated: StoreChecklistState = {
      ...currentChecklist,
      confirmedByAdmin: {
        email: adminEmail,
        timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
        sha256Signature: sig.slice(0, 24),
        channels: readyChannels.length > 0 ? readyChannels : ['session_standalone'],
      },
    };
    onUpdateChecklist(activeTarget.id, updated);
    onConfirmAdminPublish(
      activeTarget.id,
      activeTarget.title,
      updated.confirmedByAdmin!.channels,
      updated.confirmedByAdmin!.sha256Signature
    );
  };

  const handleExportChecklistSpec = () => {
    if (!activeTarget) return;
    const payload = {
      target: activeTarget.title,
      adminAccess: adminEmail,
      htmlAudit,
      checklistState: currentChecklist,
      platforms: STORE_PLATFORM_CHECKLISTS,
      copyright: 'JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.',
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeTarget.id}_Store_Checklist_Manifest.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Gestor AI Store & Commercialization Header */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
          <div>
            <p className="text-xs font-mono text-cyan-400">
              Gestor AI de Publicación, Venta, Suscripción & Tiendas
            </p>
            <h3 className="text-base font-semibold text-white mt-0.5">
              Checklist Multi-Plataforma & Confirmación Exclusiva Admin ({adminEmail})
            </h3>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeTarget?.id ?? ''}
              onChange={(e) => setSelectedTargetId(e.target.value)}
              aria-label="Seleccionar aplicación o compilado a publicar"
              className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white max-w-xs"
            >
              {targets.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleRunAiChecklistAudit}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Auto-Auditar AI</span>
            </button>
            <button
              type="button"
              onClick={handleExportChecklistSpec}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#1e293b] hover:bg-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Exportar Spec</span>
            </button>
          </div>
        </div>

        {aiAuditNote && (
          <div className="p-3 bg-[#090d16] border border-cyan-500/30 rounded-lg text-xs text-cyan-300">
            {aiAuditNote}
          </div>
        )}

        {/* Commercial & Store Metadata Inputs */}
        {activeTarget && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Package / Bundle ID</label>
              <input
                value={currentChecklist.packageId}
                onChange={(e) =>
                  onUpdateChecklist(activeTarget.id, {
                    ...currentChecklist,
                    packageId: e.target.value,
                  })
                }
                className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs font-mono text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Compra Única (USD)</label>
              <input
                type="number"
                min={0}
                value={currentChecklist.priceUsd}
                onChange={(e) =>
                  onUpdateChecklist(activeTarget.id, {
                    ...currentChecklist,
                    priceUsd: Number(e.target.value),
                  })
                }
                className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs font-mono text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Suscripción / Mes (USD)</label>
              <input
                type="number"
                min={0}
                value={currentChecklist.subscriptionMonthlyUsd}
                onChange={(e) =>
                  onUpdateChecklist(activeTarget.id, {
                    ...currentChecklist,
                    subscriptionMonthlyUsd: Number(e.target.value),
                  })
                }
                className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs font-mono text-white tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">URL Política Privacidad</label>
              <input
                value={currentChecklist.privacyPolicyUrl}
                onChange={(e) =>
                  onUpdateChecklist(activeTarget.id, {
                    ...currentChecklist,
                    privacyPolicyUrl: e.target.value,
                  })
                }
                className="w-full h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
              />
            </div>
          </div>
        )}
      </section>

      {/* Platform Selector + Checklist Requirements + Admin Security Vault */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: 7 Channels */}
        <aside className="lg:col-span-4 bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden divide-y divide-[#1e293b]">
          {STORE_PLATFORM_CHECKLISTS.map((spec) => {
            const done = spec.requirements.filter((r) => currentChecklist.checkedItems[r.id]).length;
            const isSelected = spec.id === selectedPlatform;
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => setSelectedPlatform(spec.id)}
                className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                  isSelected ? 'bg-[#162238]' : 'hover:bg-[#131b2e]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white">{spec.name}</span>
                  <span className="text-xs font-mono text-cyan-400 tabular-nums">
                    {done}/{spec.requirements.length}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{spec.category}</p>
              </button>
            );
          })}
        </aside>

        {/* Center/Right: Requirements + Admin Security Confirmation */}
        <div className="lg:col-span-8 space-y-5">
          <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-4">
            <div>
              <h4 className="text-base font-semibold text-white">{activeSpec.name}</h4>
              <p className="text-xs text-slate-400 mt-0.5">{activeSpec.summary}</p>
            </div>

            <div className="divide-y divide-[#1e293b]">
              {activeSpec.requirements.map((req) => {
                const checked = Boolean(currentChecklist.checkedItems[req.id]);
                return (
                  <label
                    key={req.id}
                    className="py-3 flex items-start gap-3 cursor-pointer hover:bg-[#131b2e] px-2 rounded"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleItem(req.id)}
                      className="accent-cyan-500 w-4 h-4 mt-0.5"
                    />
                    <div>
                      <span className="text-xs font-semibold text-white block">{req.label}</span>
                      <span className="text-xs text-slate-400">{req.detail}</span>
                    </div>
                  </label>
                );
              })}
            </div>
          </section>

          {/* Admin Security Vault & Exclusive Final Confirmation */}
          <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1e293b] pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <div>
                  <h4 className="text-sm font-semibold text-white">
                    Bóveda de Seguridad & Confirmación Final ({adminEmail})
                  </h4>
                  <p className="text-xs text-slate-400">
                    Firma criptográfica SHA-256, escaneo de secretos y bloqueo de sesión exclusivo para tu cuenta.
                  </p>
                </div>
              </div>
              <span
                className={`text-xs font-mono font-medium inline-flex items-center gap-1 ${
                  isVaultUnlocked ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {isVaultUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                <span>{isVaultUnlocked ? 'Sesión Desbloqueada' : 'Bloqueado'}</span>
              </span>
            </div>

            {/* Security Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="flex items-center justify-between p-3 bg-[#090d16] border border-[#1e293b] rounded-lg cursor-pointer">
                <span className="text-slate-200">Escaneo estricto Zero-Secrets antes de publicar</span>
                <input
                  type="checkbox"
                  checked={adminSecurity.enforceStrictHtmlScan}
                  onChange={(e) =>
                    onUpdateSecurityConfig({ enforceStrictHtmlScan: e.target.checked })
                  }
                  className="accent-cyan-500"
                />
              </label>
              <label className="flex items-center justify-between p-3 bg-[#090d16] border border-[#1e293b] rounded-lg cursor-pointer">
                <span className="text-slate-200">Exigir confirmación firmada para Release</span>
                <input
                  type="checkbox"
                  checked={adminSecurity.requireConfirmationForPublish}
                  onChange={(e) =>
                    onUpdateSecurityConfig({ requireConfirmationForPublish: e.target.checked })
                  }
                  className="accent-cyan-500"
                />
              </label>
            </div>

            {authError && (
              <p className="text-xs text-rose-400 font-medium">{authError}</p>
            )}

            {/* Admin PIN / Passphrase Setup or Unlock */}
            {!adminSecurity.pinHash ? (
              <form onSubmit={handleConfigurePinSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={newPinInput}
                  onChange={(e) => setNewPinInput(e.target.value)}
                  placeholder="Configura tu clave/PIN maestro (mín. 4 caracteres)..."
                  aria-label="Configurar PIN maestro"
                  className="flex-1 h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 h-9 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Activar Bóveda SHA-256
                </button>
              </form>
            ) : !isVaultUnlocked ? (
              <form onSubmit={handleUnlockSubmit} className="flex flex-col sm:flex-row gap-2">
                <input
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder={`Ingresa clave admin de ${adminEmail}...`}
                  aria-label="Desbloquear bóveda admin"
                  className="flex-1 h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
                />
                <button
                  type="submit"
                  className="px-4 h-9 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  Desbloquear Acción Final
                </button>
              </form>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div className="text-xs text-slate-300">
                  {currentChecklist.confirmedByAdmin ? (
                    <span className="text-emerald-400 font-mono">
                      Confirmado por {currentChecklist.confirmedByAdmin.email} ·{' '}
                      {currentChecklist.confirmedByAdmin.timestamp} · Firma{' '}
                      {currentChecklist.confirmedByAdmin.sha256Signature}
                    </span>
                  ) : (
                    <span>Listo para confirmación final firmada por {adminEmail}.</span>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onLockVault}
                    className="px-3 py-2 bg-[#1e293b] hover:bg-slate-700 text-xs text-slate-200 rounded-lg cursor-pointer"
                  >
                    Bloquear
                  </button>
                  <button
                    type="button"
                    onClick={handleFinalConfirm}
                    disabled={!activeTarget}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirmar Publicación ({adminEmail})</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
