import React, { useMemo, useState } from 'react';
import { Plus, ArrowRight, ArrowLeft, Trash2, X } from 'lucide-react';
import { AppProject, ProjectStage, ProjectStatus } from '../types/jae';

interface AppProjectorProps {
  projects: AppProject[];
  selectedProjectId: string | null;
  onSelectProjectId: (id: string | null) => void;
  onAddProject: (project: Omit<AppProject, 'id' | 'updatedAt'>) => void;
  onMoveStage: (id: string, stage: ProjectStage) => void;
  onDeleteProject: (id: string) => void;
}

const STAGE_META: { key: ProjectStage; title: string; subtitle: string; defaultStatus: ProjectStatus }[] = [
  {
    key: 'backlog',
    title: '01. Backlog & Ideas',
    subtitle: 'Especificación arquitectónica y diseño inicial',
    defaultStatus: 'Backlog',
  },
  {
    key: 'prototype',
    title: '02. Prototypes & MVPs',
    subtitle: 'Staging, pruebas biomecánicas y validación',
    defaultStatus: 'Testing',
  },
  {
    key: 'production',
    title: '03. Production & Deploy',
    subtitle: 'Operación activa y despliegues firmados',
    defaultStatus: 'Production',
  },
];

export const AppProjector: React.FC<AppProjectorProps> = ({
  projects,
  selectedProjectId,
  onSelectProjectId,
  onAddProject,
  onMoveStage,
  onDeleteProject,
}) => {
  const [search, setSearch] = useState('');
  const [accountFilter, setAccountFilter] = useState<'ALL' | 'dalbonjason' | 'jaedbc' | 'bluejai101'>('ALL');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formCategory, setFormCategory] = useState('IA & Bridges');
  const [formPlatform, setFormPlatform] = useState('Google AI Studio');
  const [formStage, setFormStage] = useState<ProjectStage>('backlog');
  const [formAccount, setFormAccount] = useState<'dalbonjason' | 'jaedbc' | 'bluejai101'>('jaedbc');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((p) => {
      const matchAcc = accountFilter === 'ALL' || p.ownerAccount === accountFilter;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchAcc && matchQuery;
    });
  }, [projects, search, accountFilter]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;
    const statusMap: Record<ProjectStage, ProjectStatus> = {
      backlog: 'Backlog',
      prototype: 'Testing',
      production: 'Production',
    };
    onAddProject({
      name: formName.trim(),
      description: formDesc.trim() || 'Módulo integrado al ecosistema JAE Custom.',
      category: formCategory,
      stage: formStage,
      status: statusMap[formStage],
      platform: formPlatform,
      ownerAccount: formAccount,
    });
    setFormName('');
    setFormDesc('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-[#1e293b] pb-5">
        <div>
          <p className="text-xs font-mono text-slate-400">02. Pipeliner & Repositorio</p>
          <h2 className="text-2xl font-bold tracking-tight text-white mt-1">
            JAE Custom App Projector & Pipeliner
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Gestión Kanban sincronizada entre dalbonjason, jaedbc y bluejai101 ({projects.length} proyectos).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Crear Aplicación</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nombre, categoría o descripción..."
          aria-label="Buscar proyectos en el Kanban"
          className="h-9 w-full sm:max-w-xs px-3 bg-[#0f172a] border border-[#1e293b] rounded-lg text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
        />
        <div className="flex items-center gap-1 p-1 bg-[#0f172a] border border-[#1e293b] rounded-lg overflow-x-auto">
          {(['ALL', 'dalbonjason', 'jaedbc', 'bluejai101'] as const).map((acc) => (
            <button
              key={acc}
              type="button"
              onClick={() => setAccountFilter(acc)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                accountFilter === acc
                  ? 'bg-[#1e293b] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {acc === 'ALL' ? 'Todas las cuentas' : acc}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Kanban Board */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
        {STAGE_META.map((col) => {
          const colItems = filtered.filter((p) => p.stage === col.key);
          return (
            <section
              key={col.key}
              className="bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden print-card"
            >
              <div className="px-4 py-3.5 border-b border-[#1e293b] flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-white">{col.title}</h3>
                  <p className="text-xs text-slate-400">{col.subtitle}</p>
                </div>
                <span className="text-xs font-mono text-cyan-400 tabular-nums">
                  {colItems.length}
                </span>
              </div>

              <div className="divide-y divide-[#1e293b]">
                {colItems.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">
                    Sin aplicaciones en esta etapa.
                  </div>
                ) : (
                  colItems.map((item) => {
                    const isSelected = selectedProject?.id === item.id;
                    return (
                      <div
                        key={item.id}
                        className={`p-4 transition-colors ${
                          isSelected ? 'bg-[#162238]' : 'hover:bg-[#131d31]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 font-mono mb-1">
                          <span>
                            {item.id} · {item.category}
                          </span>
                          <span>{item.ownerAccount}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onSelectProjectId(isSelected ? null : item.id)}
                          className="text-left w-full focus-visible:outline-none"
                        >
                          <h4 className="text-sm font-semibold text-white hover:text-cyan-400 transition-colors">
                            {item.name}
                          </h4>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </button>

                        <div className="mt-3 pt-2.5 border-t border-[#1e293b]/70 flex items-center justify-between gap-2">
                          <span className="text-xs text-slate-500 font-mono truncate">
                            {item.platform}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {col.key !== 'backlog' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onMoveStage(
                                    item.id,
                                    col.key === 'production' ? 'prototype' : 'backlog'
                                  )
                                }
                                title="Mover a etapa anterior"
                                aria-label={`Mover ${item.name} a etapa anterior`}
                                className="p-1.5 text-slate-400 hover:text-white hover:bg-[#1e293b] rounded transition-colors"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {col.key !== 'production' && (
                              <button
                                type="button"
                                onClick={() =>
                                  onMoveStage(
                                    item.id,
                                    col.key === 'backlog' ? 'prototype' : 'production'
                                  )
                                }
                                title="Promover a siguiente etapa"
                                aria-label={`Promover ${item.name} a siguiente etapa`}
                                className="p-1.5 text-cyan-400 hover:text-cyan-300 hover:bg-[#1e293b] rounded transition-colors"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteProject(item.id)}
                              title="Eliminar proyecto"
                              aria-label={`Eliminar ${item.name}`}
                              className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-[#1e293b] rounded transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Selected Project Inspection Strip */}
      {selectedProject && (
        <section className="bg-[#0f172a] border border-cyan-500/40 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-mono text-cyan-400">
              Ficha Técnica · {selectedProject.id} · Actualizado {selectedProject.updatedAt}
            </p>
            <h3 className="text-base font-bold text-white">{selectedProject.name}</h3>
            <p className="text-xs text-slate-300 max-w-3xl">{selectedProject.description}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="text-xs font-mono text-slate-400">
              Cuenta: {selectedProject.ownerAccount} · {selectedProject.status}
            </span>
            <button
              type="button"
              onClick={() => onSelectProjectId(null)}
              className="px-3 py-1.5 bg-[#1e293b] hover:bg-slate-700 text-xs text-slate-200 rounded-lg"
            >
              Cerrar ficha
            </button>
          </div>
        </section>
      )}

      {/* Create Application Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-app-title"
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-[#0f172a] border border-[#1e293b] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1e293b] flex items-center justify-between">
              <h3 id="create-app-title" className="text-base font-semibold text-white">
                Registrar Nueva Aplicación JAE
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Cerrar modal"
                className="p-1 text-slate-400 hover:text-white rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label htmlFor="app-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Nombre de la aplicación
                </label>
                <input
                  id="app-name"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Ej. Captain Mercy Radar Sync"
                  className="w-full h-10 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label htmlFor="app-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Descripción arquitectónica
                </label>
                <textarea
                  id="app-desc"
                  rows={3}
                  value={formDesc}
                  onChange={(e) => setFormDesc(e.target.value)}
                  placeholder="Objetivo operacional, integraciones y cumplimiento..."
                  className="w-full p-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="app-category" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Categoría
                  </label>
                  <select
                    id="app-category"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className="w-full h-10 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="IA & Bridges">IA & Bridges</option>
                    <option value="Aeronáutica">Aeronáutica</option>
                    <option value="Biomecánica">Biomecánica</option>
                    <option value="Audio & Sello">Audio & Sello</option>
                    <option value="FinOps">FinOps</option>
                    <option value="Seguridad">Seguridad</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="app-platform" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Motor / Plataforma
                  </label>
                  <input
                    id="app-platform"
                    value={formPlatform}
                    onChange={(e) => setFormPlatform(e.target.value)}
                    className="w-full h-10 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="app-stage" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Etapa inicial
                  </label>
                  <select
                    id="app-stage"
                    value={formStage}
                    onChange={(e) => setFormStage(e.target.value as ProjectStage)}
                    className="w-full h-10 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="backlog">Backlog & Ideas</option>
                    <option value="prototype">Prototypes & MVPs</option>
                    <option value="production">Production & Deploy</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="app-account" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Cuenta responsable
                  </label>
                  <select
                    id="app-account"
                    value={formAccount}
                    onChange={(e) =>
                      setFormAccount(e.target.value as 'dalbonjason' | 'jaedbc' | 'bluejai101')
                    }
                    className="w-full h-10 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-sm text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="jaedbc">jaedbc</option>
                    <option value="dalbonjason">dalbonjason</option>
                    <option value="bluejai101">bluejai101</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-[#1e293b] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-[#1e293b] rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-cyan-500 hover:bg-cyan-400 rounded-lg"
                >
                  Guardar en Pipeliner
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
