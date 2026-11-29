import React, { useEffect, useRef, useState } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  Network,
  Zap,
  Briefcase,
  ShieldCheck,
  Code2,
  ListChecks,
  Cloud,
  Wrench,
  Download,
  Printer,
  Upload,
  RotateCcw,
  Menu,
  X,
} from 'lucide-react';
import {
  INITIAL_CUSTOM_STATES,
  INITIAL_HTML_APPS,
  INITIAL_HTML_BUNDLES,
  INITIAL_HTML_CATEGORIES,
  INITIAL_JAE_STATE,
} from './data/jaeEcosystemData';
import { INITIAL_INTERNAL_SUBCATEGORIES } from './data/storeChecklistData';
import {
  AdminSecurityConfig,
  AnalysisDimensionId,
  AppProject,
  CommercialProposal,
  CustomAppState,
  DownloadLogEntry,
  FinOpsConfig,
  HtmlAnalysisReport,
  HtmlAppItem,
  HtmlBundle,
  HtmlCategory,
  JaeSystemState,
  ModuleId,
  PipPlan,
  PipTask,
  ProjectStage,
  ProjectStatus,
  ReservoirCompiledEntry,
  SessionLogEntry,
  StateColorTone,
  StoreChecklistState,
  StorePlatformId,
} from './types/jae';
import {
  buildLeadingAppHtml,
  buildStandaloneAdminSuiteHtml,
  buildStandaloneBundleHtml,
  buildStandaloneHtmlApp,
  computeFastChecksum,
  sanitizeFilename,
  sha256Hex,
} from './utils/htmlStudioUtils';
import {
  analyzeHtmlAppArchitecture,
  applySafeHtmlEnhancement,
  buildPipPlanFromAnalysis,
} from './utils/htmlAnalyzer';
import { MasterDashboard } from './components/MasterDashboard';
import { AppProjector } from './components/AppProjector';
import { AiIntegrationsHub } from './components/AiIntegrationsHub';
import { AutomatizationHub } from './components/AutomatizationHub';
import { CommercialSuite } from './components/CommercialSuite';
import { MatrixActivation } from './components/MatrixActivation';
import { MonacoHtmlStudio } from './components/MonacoHtmlStudio';
import { StateManagerAndLogs } from './components/StateManagerAndLogs';
import { DrivesCloudsHub } from './components/DrivesCloudsHub';
import { PipManagementHub } from './components/PipManagementHub';

const STORAGE_KEY = 'jae_studio_os_state_2026_v1';

interface NavItem {
  id: ModuleId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'master', label: '1. Master Dashboard', shortLabel: 'Master Dashboard', icon: LayoutDashboard },
  { id: 'projector', label: '2. App Projector', shortLabel: 'App Projector', icon: FolderKanban },
  { id: 'integration', label: '3. AI Integrations', shortLabel: 'AI Integrations', icon: Network },
  { id: 'automatization', label: '4. Automatization', shortLabel: 'Automatization', icon: Zap },
  { id: 'commercial', label: '5. Commercial Suite', shortLabel: 'Commercial Suite', icon: Briefcase },
  { id: 'activation', label: '6. Matrix Activation', shortLabel: 'Matrix Activation', icon: ShieldCheck },
  { id: 'studio', label: '7. Mónaco HTML Studio', shortLabel: 'Mónaco HTML Studio', icon: Code2 },
  { id: 'states', label: '8. Estados & Logs', shortLabel: 'Estados & Logs', icon: ListChecks },
  { id: 'drives', label: '9. Drives, Clouds & Masa', shortLabel: 'Drives & Masa', icon: Cloud },
  { id: 'pip', label: '10. Gestión PIP de Apps', shortLabel: 'Gestión PIP', icon: Wrench },
];

function getInitialModuleFromUrl(): ModuleId {
  const slug = window.location.pathname.replace('/', '').toLowerCase() as ModuleId;
  return NAV_ITEMS.some((n) => n.id === slug) ? slug : 'master';
}

function loadPersistedState(): JaeSystemState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...INITIAL_JAE_STATE, currentModule: getInitialModuleFromUrl() };
    }
    const parsed = JSON.parse(raw) as Partial<JaeSystemState>;
    if (!parsed || !Array.isArray(parsed.projects) || !Array.isArray(parsed.automations)) {
      return { ...INITIAL_JAE_STATE, currentModule: getInitialModuleFromUrl() };
    }
    return {
      ...INITIAL_JAE_STATE,
      ...parsed,
      htmlCategories:
        Array.isArray(parsed.htmlCategories) && parsed.htmlCategories.length > 0
          ? parsed.htmlCategories
          : INITIAL_HTML_CATEGORIES,
      internalSubcategories:
        Array.isArray(parsed.internalSubcategories) && parsed.internalSubcategories.length > 0
          ? parsed.internalSubcategories
          : INITIAL_INTERNAL_SUBCATEGORIES,
      customStates:
        Array.isArray(parsed.customStates) && parsed.customStates.length > 0
          ? parsed.customStates
          : INITIAL_CUSTOM_STATES,
      htmlApps: Array.isArray(parsed.htmlApps) ? parsed.htmlApps : INITIAL_HTML_APPS,
      htmlBundles: Array.isArray(parsed.htmlBundles) ? parsed.htmlBundles : INITIAL_HTML_BUNDLES,
      reservoirEntries: Array.isArray(parsed.reservoirEntries)
        ? parsed.reservoirEntries
        : INITIAL_JAE_STATE.reservoirEntries,
      downloadLogs: Array.isArray(parsed.downloadLogs) ? parsed.downloadLogs : [],
      sessionLogs: Array.isArray(parsed.sessionLogs) ? parsed.sessionLogs : [],
      storeChecklists:
        parsed.storeChecklists && typeof parsed.storeChecklists === 'object'
          ? parsed.storeChecklists
          : {},
      adminSecurity:
        parsed.adminSecurity && typeof parsed.adminSecurity === 'object'
          ? { ...INITIAL_JAE_STATE.adminSecurity, ...parsed.adminSecurity }
          : INITIAL_JAE_STATE.adminSecurity,
      analysisReports:
        parsed.analysisReports && typeof parsed.analysisReports === 'object'
          ? { ...INITIAL_JAE_STATE.analysisReports, ...parsed.analysisReports }
          : INITIAL_JAE_STATE.analysisReports,
      pipPlans:
        parsed.pipPlans && typeof parsed.pipPlans === 'object'
          ? { ...INITIAL_JAE_STATE.pipPlans, ...parsed.pipPlans }
          : INITIAL_JAE_STATE.pipPlans,
      currentModule: getInitialModuleFromUrl(),
    };
  } catch {
    return { ...INITIAL_JAE_STATE, currentModule: getInitialModuleFromUrl() };
  }
}

export default function App() {
  const [state, setState] = useState<JaeSystemState>(() => loadPersistedState());
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedPipAppId, setSelectedPipAppId] = useState<string>(
    () => state.htmlApps[0]?.id ?? ''
  );
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isVaultUnlocked, setIsVaultUnlocked] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const handlePopState = () => {
      const mod = getInitialModuleFromUrl();
      setState((prev) => ({ ...prev, currentModule: mod }));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  const navigateTo = (mod: ModuleId) => {
    setState((prev) => ({ ...prev, currentModule: mod }));
    setMobileNavOpen(false);
    try {
      window.history.pushState({}, '', `/${mod}`);
    } catch {
      // Safe fallback in restricted frames
    }
  };

  const formatTimestamp = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  };

  // Export & Import JSON Manifest
  const handleExportManifest = () => {
    const manifest = {
      exportedAt: new Date().toISOString(),
      edition: 'JAE Studio OS — Master Enterprise Edition 2026',
      ...state,
    };
    const blob = new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'JAE_Studio_OS_Manifest.json';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    showToast('Manifiesto JAE_Studio_OS_Manifest.json exportado.');
  };

  const handleImportManifest = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<JaeSystemState>;
        if (!Array.isArray(parsed.projects) || !Array.isArray(parsed.automations)) {
          showToast('El archivo JSON no coincide con el esquema JAE Studio OS.');
          return;
        }
        setState((prev) => ({
          ...prev,
          ...parsed,
          currentModule: prev.currentModule,
        }));
        showToast('Manifiesto JSON importado y aplicado.');
      } catch {
        showToast('Error al leer el archivo JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemoState = () => {
    setState({ ...INITIAL_JAE_STATE, currentModule: state.currentModule });
    setSelectedProjectId(null);
    setIsVaultUnlocked(false);
    showToast('Estado del ecosistema restablecido a la configuración maestra.');
  };

  // Project Handlers
  const handleSelectProjectFromMaster = (project: AppProject) => {
    setSelectedProjectId(project.id);
    navigateTo('projector');
  };

  const handleAddProject = (draft: Omit<AppProject, 'id' | 'updatedAt'>) => {
    const nextNum = state.projects.length + 1;
    const newProject: AppProject = {
      ...draft,
      id: `PRJ-${String(nextNum).padStart(2, '0')}`,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      projects: [newProject, ...prev.projects],
      metrics: {
        ...prev.metrics,
        innovationIdeasCount: prev.metrics.innovationIdeasCount + 1,
      },
    }));
    setSelectedProjectId(newProject.id);
    showToast(`Aplicación "${newProject.name}" agregada al Pipeliner.`);
  };

  const handleMoveProjectStage = (id: string, nextStage: ProjectStage) => {
    const statusMap: Record<ProjectStage, ProjectStatus> = {
      backlog: 'Backlog',
      prototype: 'Testing',
      production: 'Production',
    };
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === id
          ? {
              ...p,
              stage: nextStage,
              status: statusMap[nextStage],
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : p
      ),
    }));
  };

  const handleDeleteProject = (id: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    if (selectedProjectId === id) setSelectedProjectId(null);
    showToast(`Proyecto ${id} removido del repositorio.`);
  };

  // Integration & Notebook Handlers
  const handleSyncNotebook = (id: string) => {
    const stamp = formatTimestamp();
    setState((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((nb) =>
        nb.id === id ? { ...nb, status: 'Sincronizado', lastUpdated: stamp } : nb
      ),
    }));
    showToast(`Cuaderno ${id} sincronizado en Hub U2.`);
  };

  const handleToggleIntegrationStatus = (id: string) => {
    setState((prev) => ({
      ...prev,
      integrations: prev.integrations.map((int) =>
        int.id === id
          ? { ...int, status: int.status === 'Integrado' ? 'Verificación' : 'Integrado' }
          : int
      ),
    }));
  };

  // Automation Handlers
  const handleToggleAutomation = (id: string) => {
    setState((prev) => ({
      ...prev,
      automations: prev.automations.map((aut) =>
        aut.id === id
          ? { ...aut, status: aut.status === 'ACTIVO' ? 'PAUSADO' : 'ACTIVO' }
          : aut
      ),
    }));
  };

  const handleRunAutomation = (id: string) => {
    const stamp = formatTimestamp();
    setState((prev) => ({
      ...prev,
      automations: prev.automations.map((aut) =>
        aut.id === id ? { ...aut, lastRun: stamp } : aut
      ),
    }));
  };

  const handleRunAllActiveAutomations = () => {
    const stamp = formatTimestamp();
    setState((prev) => ({
      ...prev,
      automations: prev.automations.map((aut) =>
        aut.status === 'ACTIVO' ? { ...aut, lastRun: stamp } : aut
      ),
    }));
    showToast('Verificación ejecutada sobre todas las automatizaciones activas.');
  };

  // Commercial & FinOps Handlers
  const handleAddProposal = (draft: Omit<CommercialProposal, 'id' | 'createdAt'>) => {
    const nextNum = state.proposals.length + 1;
    const newProposal: CommercialProposal = {
      ...draft,
      id: `PROP-2026-${String(nextNum).padStart(2, '0')}`,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      proposals: [newProposal, ...prev.proposals],
    }));
    showToast(`Propuesta ${newProposal.id} emitida para ${newProposal.clientName}.`);
  };

  const handleUpdateFinOps = (nextFinOps: FinOpsConfig) => {
    setState((prev) => ({ ...prev, finOps: nextFinOps }));
  };

  // Matrix Activation & QA Handlers
  const handleToggleActivation = (id: number) => {
    setState((prev) => ({
      ...prev,
      activations: prev.activations.map((a) =>
        a.id === id ? { ...a, active: !a.active } : a
      ),
    }));
  };

  const handleRunQaSuite = () => {
    const stamp = formatTimestamp();
    setState((prev) => ({
      ...prev,
      qaGates: prev.qaGates.map((g) => ({ ...g, passed: true, lastChecked: stamp })),
    }));
    showToast('Suite Preflight TC-001 a TC-040 aprobada en los 4 Gates.');
  };

  // Helper: Trigger Standalone HTML Download + Record Download Log
  const triggerHtmlDownloadAndLog = (
    htmlContent: string,
    fileName: string,
    itemName: string,
    itemType: DownloadLogEntry['itemType']
  ) => {
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    const logEntry: DownloadLogEntry = {
      id: `DL-${Date.now()}`,
      timestamp: formatTimestamp(),
      adminEmail: state.user.email,
      itemName,
      itemType,
      fileName,
      sizeBytes: blob.size,
      checksum: computeFastChecksum(htmlContent),
    };

    setState((prev) => ({
      ...prev,
      downloadLogs: [logEntry, ...prev.downloadLogs],
    }));
    showToast(`Descarga standalone registrada en Download Log (${fileName}).`);
  };

  // Monaco HTML Studio Handlers
  const handleImportHtmlFiles = (files: { title: string; htmlCode: string }[]) => {
    const today = new Date().toISOString().slice(0, 10);
    const defaultCat = state.htmlCategories[0]?.id ?? 'cat-google-ai-studio';
    const defaultSt = state.customStates[0]?.id ?? 'st-borrador';

    setState((prev) => {
      const startIndex = prev.htmlApps.length + 1;
      const imported: HtmlAppItem[] = files.map((f, idx) => ({
        id: `HTML-${String(startIndex + idx).padStart(3, '0')}-${Date.now().toString().slice(-3)}`,
        title: f.title,
        description: `Importado al Studio Mónaco JAE Custom (${f.title}.html).`,
        version: '1.0.0',
        htmlCode: f.htmlCode,
        categoryIds: [defaultCat],
        internalSubcategory: 'Core Engine',
        customStateId: defaultSt,
        createdAt: today,
        updatedAt: today,
        checksum: computeFastChecksum(f.htmlCode),
      }));
      const nextReports = { ...prev.analysisReports };
      const nextPips = { ...prev.pipPlans };
      imported.forEach((app) => {
        const rep = analyzeHtmlAppArchitecture(app, 'studio');
        nextReports[app.id] = rep;
        nextPips[app.id] = buildPipPlanFromAnalysis(rep, 'complexity');
      });
      return {
        ...prev,
        htmlApps: [...imported, ...prev.htmlApps],
        analysisReports: nextReports,
        pipPlans: nextPips,
      };
    });
    showToast(`${files.length} archivo(s) HTML importado(s) y analizados.`);
  };

  const handleCreateHtmlApp = (draft: {
    title: string;
    description: string;
    version: string;
    htmlCode: string;
    categoryIds: string[];
    customStateId: string;
  }): string => {
    const today = new Date().toISOString().slice(0, 10);
    const id = `HTML-${String(state.htmlApps.length + 1).padStart(3, '0')}-${Date.now().toString().slice(-3)}`;
    const newApp: HtmlAppItem = {
      id,
      title: draft.title,
      description: draft.description,
      version: draft.version,
      htmlCode: draft.htmlCode,
      categoryIds: draft.categoryIds,
      internalSubcategory: 'Core Engine',
      customStateId: draft.customStateId,
      createdAt: today,
      updatedAt: today,
      checksum: computeFastChecksum(draft.htmlCode),
    };
    const rep = analyzeHtmlAppArchitecture(newApp, 'studio');
    const pip = buildPipPlanFromAnalysis(rep, 'complexity');
    setState((prev) => ({
      ...prev,
      htmlApps: [newApp, ...prev.htmlApps],
      analysisReports: { ...prev.analysisReports, [newApp.id]: rep },
      pipPlans: { ...prev.pipPlans, [newApp.id]: pip },
    }));
    showToast(`App HTML "${newApp.title}" creada y analizada en Studio Mónaco.`);
    return id;
  };

  const handleUpdateHtmlApp = (id: string, patch: Partial<HtmlAppItem>) => {
    const today = new Date().toISOString().slice(0, 10);
    setState((prev) => ({
      ...prev,
      htmlApps: prev.htmlApps.map((app) =>
        app.id === id ? { ...app, ...patch, updatedAt: today } : app
      ),
    }));
  };

  const handleDeleteHtmlApp = (id: string) => {
    setState((prev) => ({
      ...prev,
      htmlApps: prev.htmlApps.filter((a) => a.id !== id),
      htmlBundles: prev.htmlBundles.map((b) => ({
        ...b,
        appIds: b.appIds.filter((aid) => aid !== id),
      })),
    }));
    showToast(`App HTML ${id} eliminada del Studio.`);
  };

  // Categories Generator / Editor
  const handleCreateCategory = (name: string, description: string) => {
    const slug = sanitizeFilename(name).replace(/_/g, '-');
    const newCat: HtmlCategory = {
      id: `cat-${slug}-${Date.now().toString().slice(-3)}`,
      name,
      description: description || `Categoría personalizada ${name}`,
      isDefault: false,
    };
    setState((prev) => ({
      ...prev,
      htmlCategories: [...prev.htmlCategories, newCat],
    }));
    showToast(`Categoría "${name}" creada.`);
  };

  const handleUpdateCategory = (id: string, name: string, description: string) => {
    setState((prev) => ({
      ...prev,
      htmlCategories: prev.htmlCategories.map((c) =>
        c.id === id ? { ...c, name, description } : c
      ),
    }));
    showToast(`Categoría "${name}" actualizada.`);
  };

  const handleDeleteCategory = (id: string) => {
    setState((prev) => ({
      ...prev,
      htmlCategories: prev.htmlCategories.filter((c) => c.id !== id),
      htmlApps: prev.htmlApps.map((a) => ({
        ...a,
        categoryIds: a.categoryIds.filter((cid) => cid !== id),
      })),
      htmlBundles: prev.htmlBundles.map((b) => ({
        ...b,
        categoryIds: b.categoryIds.filter((cid) => cid !== id),
      })),
    }));
    showToast('Categoría personalizada eliminada.');
  };

  // Bundles CRUD
  const handleCreateBundle = (draft: {
    name: string;
    description: string;
    appIds: string[];
    categoryIds: string[];
    customStateId: string;
  }) => {
    const newBundle: HtmlBundle = {
      id: `BND-${String(state.htmlBundles.length + 1).padStart(2, '0')}`,
      name: draft.name,
      description: draft.description,
      appIds: draft.appIds,
      categoryIds: draft.categoryIds,
      customStateId: draft.customStateId,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setState((prev) => ({
      ...prev,
      htmlBundles: [newBundle, ...prev.htmlBundles],
    }));
    showToast(`Bundle "${newBundle.name}" creado con ${newBundle.appIds.length} apps.`);
  };

  const handleUpdateBundle = (id: string, patch: Partial<HtmlBundle>) => {
    setState((prev) => ({
      ...prev,
      htmlBundles: prev.htmlBundles.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const handleDeleteBundle = (id: string) => {
    setState((prev) => ({
      ...prev,
      htmlBundles: prev.htmlBundles.filter((b) => b.id !== id),
    }));
    showToast(`Bundle ${id} eliminado.`);
  };

  // Finalize -> Reservorio General Next-Gen
  const handleFinalizeApp = (appId: string) => {
    const app = state.htmlApps.find((a) => a.id === appId);
    if (!app) return;
    const stamp = formatTimestamp();
    const catNames = app.categoryIds
      .map((cid) => state.htmlCategories.find((c) => c.id === cid)?.name)
      .filter((n): n is string => Boolean(n));
    const nextGenState = state.customStates.find((s) => s.id === 'st-nextgen') ?? state.customStates[0];
    const standalone = buildStandaloneHtmlApp(app, state.user.email, catNames, nextGenState.name);

    const compiled: ReservoirCompiledEntry = {
      id: `RES-${Date.now().toString().slice(-6)}`,
      sourceId: app.id,
      sourceType: 'app',
      title: app.title,
      version: app.version,
      categories: catNames,
      stateName: nextGenState.name,
      htmlSnapshot: standalone,
      compiledAt: stamp,
      checksum: computeFastChecksum(standalone),
      copyright: 'JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.',
    };

    setState((prev) => ({
      ...prev,
      htmlApps: prev.htmlApps.map((a) =>
        a.id === appId ? { ...a, finalizedAt: stamp, customStateId: nextGenState.id } : a
      ),
      reservoirEntries: [compiled, ...prev.reservoirEntries],
    }));
    showToast(`"${app.title}" finalizada y enviada al Reservorio General Next-Gen.`);
  };

  const handleFinalizeBundle = (bundleId: string) => {
    const bundle = state.htmlBundles.find((b) => b.id === bundleId);
    if (!bundle) return;
    const stamp = formatTimestamp();
    const nextGenState = state.customStates.find((s) => s.id === 'st-nextgen') ?? state.customStates[0];
    const catNames = bundle.categoryIds
      .map((cid) => state.htmlCategories.find((c) => c.id === cid)?.name)
      .filter((n): n is string => Boolean(n));
    const compiledHtml = buildStandaloneBundleHtml(
      bundle,
      state.htmlApps,
      state.htmlCategories,
      nextGenState.name,
      state.user.email
    );

    const compiled: ReservoirCompiledEntry = {
      id: `RES-BND-${Date.now().toString().slice(-5)}`,
      sourceId: bundle.id,
      sourceType: 'bundle',
      title: bundle.name,
      version: '1.0.0',
      categories: catNames,
      stateName: nextGenState.name,
      htmlSnapshot: compiledHtml,
      compiledAt: stamp,
      checksum: computeFastChecksum(compiledHtml),
      copyright: 'JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.',
    };

    setState((prev) => ({
      ...prev,
      htmlBundles: prev.htmlBundles.map((b) =>
        b.id === bundleId ? { ...b, finalizedAt: stamp, customStateId: nextGenState.id } : b
      ),
      reservoirEntries: [compiled, ...prev.reservoirEntries],
    }));
    showToast(`Bundle "${bundle.name}" finalizado en el Reservorio General Next-Gen.`);
  };

  const handleFinalizeAllSuite = () => {
    const stamp = formatTimestamp();
    const fullHtml = buildStandaloneAdminSuiteHtml(state);
    const compiled: ReservoirCompiledEntry = {
      id: `RES-SUITE-${Date.now().toString().slice(-5)}`,
      sourceId: 'JAE-NEXT-GEN-FULL',
      sourceType: 'full-suite',
      title: `Compilado General JAE Custom Apps (${state.htmlApps.length} Apps · ${state.htmlBundles.length} Bundles)`,
      version: '2026.1',
      categories: ['Reservorio General', `${state.htmlCategories.length} Categorías`],
      stateName: 'Compilado Next-Gen',
      htmlSnapshot: fullHtml,
      compiledAt: stamp,
      checksum: computeFastChecksum(fullHtml),
      copyright: 'JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.',
    };

    setState((prev) => ({
      ...prev,
      reservoirEntries: [compiled, ...prev.reservoirEntries],
    }));
    showToast('Compilado completo enviado al Reservorio General Next-Gen.');
  };

  // Standalone Downloads (Admin)
  const handleDownloadStandaloneApp = (app: HtmlAppItem) => {
    const catNames = app.categoryIds
      .map((cid) => state.htmlCategories.find((c) => c.id === cid)?.name)
      .filter((n): n is string => Boolean(n));
    const stName =
      state.customStates.find((s) => s.id === app.customStateId)?.name ?? 'Sin estado';
    const html = buildStandaloneHtmlApp(app, state.user.email, catNames, stName);
    triggerHtmlDownloadAndLog(
      html,
      `${sanitizeFilename(app.title)}_standalone.html`,
      app.title,
      'HTML App Standalone'
    );
  };

  const handleDownloadStandaloneBundle = (bundle: HtmlBundle) => {
    const stName =
      state.customStates.find((s) => s.id === bundle.customStateId)?.name ?? 'Sin estado';
    const html = buildStandaloneBundleHtml(
      bundle,
      state.htmlApps,
      state.htmlCategories,
      stName,
      state.user.email
    );
    triggerHtmlDownloadAndLog(
      html,
      `${sanitizeFilename(bundle.name)}_bundle_standalone.html`,
      bundle.name,
      'Bundle HTML Standalone'
    );
  };

  const handleDownloadAdminStandaloneSuite = () => {
    const html = buildStandaloneAdminSuiteHtml(state);
    triggerHtmlDownloadAndLog(
      html,
      'JAE_Custom_Apps_NextGen_Admin_Standalone.html',
      'JAE Custom Apps of Next Generation (Suite Completa Admin)',
      'JAE Studio OS Admin Standalone'
    );
  };

  // Custom States CRUD & Assignment
  const handleCreateCustomState = (
    name: string,
    colorTone: StateColorTone,
    description: string
  ) => {
    const newState: CustomAppState = {
      id: `st-${sanitizeFilename(name)}-${Date.now().toString().slice(-3)}`,
      name,
      colorTone,
      description: description || `Estado personalizado ${name}`,
    };
    setState((prev) => ({
      ...prev,
      customStates: [...prev.customStates, newState],
    }));
    showToast(`Estado "${name}" creado.`);
  };

  const handleUpdateCustomState = (
    id: string,
    name: string,
    colorTone: StateColorTone,
    description: string
  ) => {
    setState((prev) => ({
      ...prev,
      customStates: prev.customStates.map((s) =>
        s.id === id ? { ...s, name, colorTone, description } : s
      ),
    }));
    showToast(`Estado "${name}" actualizado.`);
  };

  const handleDeleteCustomState = (id: string) => {
    setState((prev) => {
      const remaining = prev.customStates.filter((s) => s.id !== id);
      const fallbackId = remaining[0]?.id ?? 'st-borrador';
      return {
        ...prev,
        customStates: remaining,
        htmlApps: prev.htmlApps.map((a) =>
          a.customStateId === id ? { ...a, customStateId: fallbackId } : a
        ),
        projects: prev.projects.map((p) =>
          p.customStateId === id ? { ...p, customStateId: fallbackId } : p
        ),
      };
    });
    showToast('Estado eliminado y aplicaciones reasignadas.');
  };

  const handleAssignProjectCustomState = (projectId: string, stateId: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((p) =>
        p.id === projectId ? { ...p, customStateId: stateId } : p
      ),
    }));
  };

  const handleClearDownloadLogs = () => {
    setState((prev) => ({ ...prev, downloadLogs: [] }));
    showToast('Registro de descargas limpiado.');
  };

  // Multi-Session, Leading Apps, Module Nodes Matrix & Admin Security Vault Handlers
  const handleExecuteSessionLog = (appIds: string[], reason?: string) => {
    if (appIds.length === 0) return;
    const stamp = formatTimestamp();
    setState((prev) => {
      const titles = appIds.map(
        (id) => prev.htmlApps.find((a) => a.id === id)?.title ?? id
      );
      const entry: SessionLogEntry = {
        id: `SES-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 90 + 10)}`,
        timestamp: stamp,
        adminEmail: prev.user.email,
        appIds,
        appTitles: titles,
        action: 'Sesión Ejecutada',
        details: reason || `Ejecución simultánea de ${appIds.length} sesión(es) en Studio Mónaco`,
        checksum: computeFastChecksum(`${stamp}:${appIds.join(',')}`),
      };
      return {
        ...prev,
        sessionLogs: [entry, ...prev.sessionLogs],
      };
    });
    showToast(`Sesión registrada en History Log (${appIds.length} app${appIds.length > 1 ? 's' : ''}).`);
  };

  const handleBatchUpdateOpenSessions = (
    appIds: string[],
    patch: {
      customStateId?: string;
      internalSubcategory?: string;
      version?: string;
      addCategoryId?: string;
      injectCopyrightMeta?: boolean;
    }
  ) => {
    if (appIds.length === 0) return;
    const today = new Date().toISOString().slice(0, 10);
    const stamp = formatTimestamp();
    const idSet = new Set(appIds);

    setState((prev) => {
      const updatedApps = prev.htmlApps.map((app) => {
        if (!idSet.has(app.id)) return app;
        let nextCode = app.htmlCode;
        if (patch.injectCopyrightMeta && !/Created by Jason Dal Bon/i.test(nextCode)) {
          const metaTags = `  <meta name="author" content="Jason Dal Bon (${prev.user.email})" />\n  <meta name="copyright" content="Created by Jason Dal Bon, all rights reserved." />\n`;
          if (/<\/head>/i.test(nextCode)) {
            nextCode = nextCode.replace(/<\/head>/i, `${metaTags}</head>`);
          } else {
            nextCode = `<!-- JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved. -->\n${nextCode}`;
          }
        }
        const nextCategoryIds =
          patch.addCategoryId && !app.categoryIds.includes(patch.addCategoryId)
            ? [...app.categoryIds, patch.addCategoryId]
            : app.categoryIds;

        return {
          ...app,
          customStateId: patch.customStateId || app.customStateId,
          internalSubcategory: patch.internalSubcategory || app.internalSubcategory,
          version: patch.version || app.version,
          categoryIds: nextCategoryIds,
          htmlCode: nextCode,
          checksum: computeFastChecksum(nextCode),
          updatedAt: today,
        };
      });

      const titles = appIds.map(
        (id) => updatedApps.find((a) => a.id === id)?.title ?? id
      );
      const changedSummary = [
        patch.customStateId ? `estado=${patch.customStateId}` : null,
        patch.internalSubcategory ? `subcat=${patch.internalSubcategory}` : null,
        patch.version ? `v=${patch.version}` : null,
        patch.addCategoryId ? `+cat=${patch.addCategoryId}` : null,
        patch.injectCopyrightMeta ? 'meta=JasonDalBon' : null,
      ]
        .filter(Boolean)
        .join(' · ');

      const entry: SessionLogEntry = {
        id: `SES-BATCH-${Date.now().toString().slice(-6)}`,
        timestamp: stamp,
        adminEmail: prev.user.email,
        appIds,
        appTitles: titles,
        action: 'Parámetros Comunes Aplicados',
        details: changedSummary || 'Actualización por lote en sesiones abiertas',
        checksum: computeFastChecksum(`${stamp}:${changedSummary}:${appIds.join(',')}`),
      };

      return {
        ...prev,
        htmlApps: updatedApps,
        sessionLogs: [entry, ...prev.sessionLogs],
      };
    });
    showToast(`Parámetros comunes aplicados a ${appIds.length} sesión(es) abierta(s).`);
  };

  const handleAddSubcategory = (name: string) => {
    const clean = name.trim();
    if (!clean) return;
    setState((prev) => {
      if (prev.internalSubcategories.some((s) => s.toLowerCase() === clean.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        internalSubcategories: [...prev.internalSubcategories, clean],
      };
    });
    showToast(`Subcategoría interna "${clean}" añadida a la Matrix.`);
  };

  const handleGenerateLeadingApp = (
    title: string,
    subtitle: string,
    selectedApps: HtmlAppItem[],
    mode: 'preview' | 'download' | 'finalize'
  ) => {
    if (selectedApps.length === 0) return;
    const stamp = formatTimestamp();
    const html = buildLeadingAppHtml(title, subtitle, selectedApps, state.user.email);
    const appIds = selectedApps.map((a) => a.id);
    const appTitles = selectedApps.map((a) => a.title);

    const logEntry: SessionLogEntry = {
      id: `SES-LEAD-${Date.now().toString().slice(-6)}`,
      timestamp: stamp,
      adminEmail: state.user.email,
      appIds,
      appTitles,
      action: 'Leading App Generada',
      details: `${title} (${mode}) · ${selectedApps.length} apps en Dashboard Desplegable`,
      checksum: computeFastChecksum(html),
    };

    if (mode === 'finalize') {
      const nextGenState =
        state.customStates.find((s) => s.id === 'st-nextgen') ?? state.customStates[0];
      const compiled: ReservoirCompiledEntry = {
        id: `RES-LEAD-${Date.now().toString().slice(-5)}`,
        sourceId: `LEAD-${Date.now().toString().slice(-4)}`,
        sourceType: 'leading-app',
        title,
        version: '1.0.0',
        categories: ['Leading App', `${selectedApps.length} Apps`],
        stateName: nextGenState?.name ?? 'Compilado Next-Gen',
        htmlSnapshot: html,
        compiledAt: stamp,
        checksum: computeFastChecksum(html),
        copyright: 'JAE Custom Apps of Next Generation. Created by Jason Dal Bon, all rights reserved.',
      };
      setState((prev) => ({
        ...prev,
        reservoirEntries: [compiled, ...prev.reservoirEntries],
        sessionLogs: [logEntry, ...prev.sessionLogs],
      }));
      showToast(`Leading App "${title}" compilada en el Reservorio General Next-Gen.`);
      return;
    }

    setState((prev) => ({
      ...prev,
      sessionLogs: [logEntry, ...prev.sessionLogs],
    }));

    if (mode === 'download') {
      triggerHtmlDownloadAndLog(
        html,
        `${sanitizeFilename(title)}_leading.html`,
        title,
        'Leading App Standalone'
      );
    } else {
      showToast(`Leading App "${title}" generada y vista previa activa.`);
    }
  };

  const handleConfigureAdminPin = async (pin: string) => {
    const hash = await sha256Hex(`JAE-SALT-2026:${pin}`);
    const stamp = formatTimestamp();
    setState((prev) => ({
      ...prev,
      adminSecurity: {
        ...prev.adminSecurity,
        pinHash: hash,
        lastVerifiedAt: stamp,
      },
    }));
    setIsVaultUnlocked(true);
    showToast(`PIN maestro SHA-256 configurado para ${state.user.email}.`);
  };

  const handleUnlockVault = async (pin: string): Promise<boolean> => {
    if (!state.adminSecurity.pinHash) return false;
    const candidate = await sha256Hex(`JAE-SALT-2026:${pin}`);
    if (candidate === state.adminSecurity.pinHash) {
      const stamp = formatTimestamp();
      setState((prev) => ({
        ...prev,
        adminSecurity: { ...prev.adminSecurity, lastVerifiedAt: stamp },
      }));
      setIsVaultUnlocked(true);
      showToast(`Bóveda admin desbloqueada (${state.user.email}).`);
      return true;
    }
    return false;
  };

  const handleLockVault = () => {
    setIsVaultUnlocked(false);
    showToast('Bóveda de publicación bloqueada.');
  };

  const handleUpdateSecurityConfig = (patch: Partial<AdminSecurityConfig>) => {
    setState((prev) => ({
      ...prev,
      adminSecurity: { ...prev.adminSecurity, ...patch },
    }));
  };

  const handleUpdateChecklist = (targetId: string, next: StoreChecklistState) => {
    setState((prev) => ({
      ...prev,
      storeChecklists: {
        ...prev.storeChecklists,
        [targetId]: next,
      },
    }));
  };

  const handleConfirmAdminPublish = (
    targetId: string,
    targetTitle: string,
    channels: StorePlatformId[],
    signature: string
  ) => {
    const stamp = formatTimestamp();
    setState((prev) => {
      const entry: SessionLogEntry = {
        id: `SES-PUB-${Date.now().toString().slice(-6)}`,
        timestamp: stamp,
        adminEmail: prev.user.email,
        appIds: [targetId],
        appTitles: [targetTitle],
        action: 'Publicación Confirmada',
        details: `Canales: ${channels.join(', ')} · Firma SHA-256: ${signature}`,
        checksum: signature,
      };
      return {
        ...prev,
        sessionLogs: [entry, ...prev.sessionLogs],
      };
    });
    showToast(`Publicación confirmada para ${state.user.email} (${channels.length} canal/es).`);
  };

  const handleClearSessionLogs = () => {
    setState((prev) => ({ ...prev, sessionLogs: [] }));
    showToast('Historial de sesiones limpiado.');
  };

  // Module 9 & 10: Drives / Clouds / Desktops Bulk Import + Deep Analysis + PIP Management
  const handleBulkImportFromDrives = (
    files: { title: string; htmlCode: string }[],
    origin: HtmlAnalysisReport['sourceOrigin'],
    categoryId: string,
    customStateId: string
  ): string[] => {
    const today = new Date().toISOString().slice(0, 10);
    const stamp = formatTimestamp();
    const baseNonce = Date.now().toString().slice(-4);
    const startIndex = state.htmlApps.length + 1;

    const imported: HtmlAppItem[] = files.map((f, idx) => ({
      id: `HTML-${String(startIndex + idx).padStart(3, '0')}-${baseNonce}${idx}`,
      title: f.title,
      description: `Cargado en masa desde ${origin} (${f.title}.html).`,
      version: '1.0.0',
      htmlCode: f.htmlCode,
      categoryIds: [categoryId],
      internalSubcategory: 'Core Engine',
      customStateId,
      createdAt: today,
      updatedAt: today,
      checksum: computeFastChecksum(f.htmlCode),
    }));

    const newReports: Record<string, HtmlAnalysisReport> = {};
    const newPlans: Record<string, PipPlan> = {};
    imported.forEach((app) => {
      const rep = analyzeHtmlAppArchitecture(app, origin);
      newReports[app.id] = rep;
      newPlans[app.id] = buildPipPlanFromAnalysis(rep, 'complexity');
    });

    const createdIds = imported.map((a) => a.id);
    if (createdIds[0]) setSelectedPipAppId(createdIds[0]);

    setState((prev) => {
      const logEntry: SessionLogEntry = {
        id: `SES-INGEST-${Date.now().toString().slice(-6)}`,
        timestamp: stamp,
        adminEmail: prev.user.email,
        appIds: createdIds,
        appTitles: imported.map((a) => a.title),
        action: 'Sesión Ejecutada',
        details: `Carga masiva (${origin}): ${imported.length} app(s) HTML analizadas`,
        checksum: computeFastChecksum(`${stamp}:${origin}:${createdIds.join(',')}`),
      };
      return {
        ...prev,
        htmlApps: [...imported, ...prev.htmlApps],
        analysisReports: { ...prev.analysisReports, ...newReports },
        pipPlans: { ...prev.pipPlans, ...newPlans },
        sessionLogs: [logEntry, ...prev.sessionLogs],
      };
    });

    showToast(`${imported.length} app(s) cargadas desde ${origin} y analizadas en PIP.`);
    return createdIds;
  };

  const handleReanalyzeApp = (
    appId: string,
    origin?: HtmlAnalysisReport['sourceOrigin']
  ) => {
    setState((prev) => {
      const app = prev.htmlApps.find((a) => a.id === appId);
      if (!app) return prev;
      const existingReport = prev.analysisReports[appId];
      const nextReport = analyzeHtmlAppArchitecture(
        app,
        origin ?? existingReport?.sourceOrigin ?? 'studio'
      );
      const existingPlan = prev.pipPlans[appId];
      const nextPlan = buildPipPlanFromAnalysis(
        nextReport,
        existingPlan?.activeDimension ?? 'complexity',
        existingPlan
      );
      return {
        ...prev,
        analysisReports: { ...prev.analysisReports, [appId]: nextReport },
        pipPlans: { ...prev.pipPlans, [appId]: nextPlan },
      };
    });
    showToast(`Análisis HTML actualizado para ${appId}.`);
  };

  const handleExecutePipDimension = (appId: string, dimensionId: AnalysisDimensionId) => {
    setState((prev) => {
      const app = prev.htmlApps.find((a) => a.id === appId);
      if (!app) return prev;
      const report =
        prev.analysisReports[appId] ?? analyzeHtmlAppArchitecture(app, 'studio');
      const existingPlan =
        prev.pipPlans[appId] ?? buildPipPlanFromAnalysis(report, dimensionId);
      const nextPlan: PipPlan = {
        ...existingPlan,
        activeDimension: dimensionId,
        lastWorkedAt: formatTimestamp(),
      };
      return {
        ...prev,
        analysisReports: { ...prev.analysisReports, [appId]: report },
        pipPlans: { ...prev.pipPlans, [appId]: nextPlan },
      };
    });
    setSelectedPipAppId(appId);
    navigateTo('pip');
    showToast(`Categoría de análisis activada en Gestión PIP.`);
  };

  const handleUpdatePipPlan = (appId: string, nextPlan: PipPlan) => {
    setState((prev) => ({
      ...prev,
      pipPlans: { ...prev.pipPlans, [appId]: nextPlan },
    }));
  };

  const handleApplyAutoEnhancement = (
    appId: string,
    taskId: string,
    action: NonNullable<PipTask['autoActionType']>
  ) => {
    const today = new Date().toISOString().slice(0, 10);
    const stamp = formatTimestamp();
    setState((prev) => {
      const targetApp = prev.htmlApps.find((a) => a.id === appId);
      if (!targetApp) return prev;
      const enhancedCode = applySafeHtmlEnhancement(targetApp, action, prev.user.email);
      const updatedApp: HtmlAppItem = {
        ...targetApp,
        htmlCode: enhancedCode,
        checksum: computeFastChecksum(enhancedCode),
        updatedAt: today,
      };
      const existingReport = prev.analysisReports[appId];
      const nextReport = analyzeHtmlAppArchitecture(
        updatedApp,
        existingReport?.sourceOrigin ?? 'studio'
      );
      const existingPlan = prev.pipPlans[appId];
      const basePlan = buildPipPlanFromAnalysis(
        nextReport,
        existingPlan?.activeDimension ?? 'complexity',
        existingPlan
      );
      const nextPlan: PipPlan = {
        ...basePlan,
        iterationsCount: (existingPlan?.iterationsCount ?? 0) + 1,
        lastWorkedAt: stamp,
        tasks: basePlan.tasks.map((t) =>
          t.id === taskId ? { ...t, status: 'perfeccionado', updatedAt: stamp } : t
        ),
      };
      return {
        ...prev,
        htmlApps: prev.htmlApps.map((a) => (a.id === appId ? updatedApp : a)),
        analysisReports: { ...prev.analysisReports, [appId]: nextReport },
        pipPlans: { ...prev.pipPlans, [appId]: nextPlan },
      };
    });
    showToast('Mejora automática aplicada y app re-analizada en PIP.');
  };

  const handleSavePipHtmlCode = (appId: string, nextHtmlCode: string) => {
    const today = new Date().toISOString().slice(0, 10);
    const stamp = formatTimestamp();
    setState((prev) => {
      const targetApp = prev.htmlApps.find((a) => a.id === appId);
      if (!targetApp) return prev;
      const updatedApp: HtmlAppItem = {
        ...targetApp,
        htmlCode: nextHtmlCode,
        checksum: computeFastChecksum(nextHtmlCode),
        updatedAt: today,
      };
      const existingReport = prev.analysisReports[appId];
      const nextReport = analyzeHtmlAppArchitecture(
        updatedApp,
        existingReport?.sourceOrigin ?? 'studio'
      );
      const existingPlan = prev.pipPlans[appId];
      const nextPlan = {
        ...buildPipPlanFromAnalysis(
          nextReport,
          existingPlan?.activeDimension ?? 'complexity',
          existingPlan
        ),
        iterationsCount: (existingPlan?.iterationsCount ?? 0) + 1,
        lastWorkedAt: stamp,
      };
      return {
        ...prev,
        htmlApps: prev.htmlApps.map((a) => (a.id === appId ? updatedApp : a)),
        analysisReports: { ...prev.analysisReports, [appId]: nextReport },
        pipPlans: { ...prev.pipPlans, [appId]: nextPlan },
      };
    });
    showToast('Código HTML actualizado y re-analizado en PIP.');
  };

  const handleRegisterPipIterationLog = (
    appId: string,
    dimensionLabel: string,
    note: string
  ) => {
    const stamp = formatTimestamp();
    setState((prev) => {
      const app = prev.htmlApps.find((a) => a.id === appId);
      const existingPlan = prev.pipPlans[appId];
      const entry: SessionLogEntry = {
        id: `SES-PIP-${Date.now().toString().slice(-6)}`,
        timestamp: stamp,
        adminEmail: prev.user.email,
        appIds: [appId],
        appTitles: [app?.title ?? appId],
        action: 'Parámetros Comunes Aplicados',
        details: `PIP [${dimensionLabel}]: ${note}`,
        checksum: computeFastChecksum(`${stamp}:${appId}:${note}`),
      };
      return {
        ...prev,
        pipPlans: existingPlan
          ? {
              ...prev.pipPlans,
              [appId]: {
                ...existingPlan,
                iterationsCount: existingPlan.iterationsCount + 1,
                lastWorkedAt: stamp,
              },
            }
          : prev.pipPlans,
        sessionLogs: [entry, ...prev.sessionLogs],
      };
    });
    showToast(`Iteración PIP registrada en History Log para ${appId}.`);
  };

  const activeNav = NAV_ITEMS.find((n) => n.id === state.currentModule) ?? NAV_ITEMS[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#070b14] text-slate-100">
      {/* Top Header Bar (3-zone contract) */}
      <header className="h-14 bg-[#0a0f1d]/95 border-b border-[#1e293b] fixed top-0 left-0 right-0 z-40 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-6 no-print">
        {/* Zone 1: Brand + Breadcrumb */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((o) => !o)}
            aria-label="Abrir navegación"
            className="lg:hidden p-2 -ml-1 text-slate-300 hover:text-white rounded-lg"
          >
            {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="/master"
            onClick={(e) => {
              e.preventDefault();
              navigateTo('master');
            }}
            className="font-display font-bold text-base tracking-tight text-white whitespace-nowrap shrink-0"
          >
            JAE Studio OS
          </a>
          <span className="hidden sm:inline text-slate-600" aria-hidden="true">
            /
          </span>
          <span className="hidden sm:inline text-xs font-medium text-slate-400 truncate">
            {activeNav.shortLabel}
          </span>
        </div>

        {/* Zone 2: Primary Actions */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportManifest}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#1e293b] hover:bg-slate-700 text-slate-100 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar JSON</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Reporte PDF</span>
          </button>
        </div>
      </header>

      {/* Main Shell */}
      <div className="flex pt-14 flex-1">
        {/* Desktop Sidebar + Mobile Drawer */}
        {mobileNavOpen && (
          <div
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 lg:hidden"
            aria-hidden="true"
          />
        )}

        <aside
          className={`w-64 bg-[#0a0f1d] border-r border-[#1e293b] fixed left-0 top-14 bottom-0 z-30 flex flex-col justify-between p-4 transition-transform duration-200 lg:translate-x-0 no-print ${
            mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="space-y-6 overflow-y-auto">
            <div>
              <p className="text-xs font-medium text-slate-400 px-3 mb-2">
                Foundation Modules
              </p>
              <nav aria-label="Navegación principal" className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = state.currentModule === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateTo(item.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors text-left whitespace-nowrap cursor-pointer ${
                        isActive
                          ? 'bg-[#1e293b] text-white'
                          : 'text-slate-400 hover:bg-[#131b2e] hover:text-slate-100'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-cyan-400' : 'text-slate-500'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="border-t border-[#1e293b] pt-4 px-3 space-y-2.5">
              <p className="text-xs font-medium text-slate-400">Sesión & Manifiesto</p>
              <div className="text-xs text-slate-300 space-y-1">
                <p className="font-mono text-slate-200 truncate">{state.user.email}</p>
                <p className="text-slate-400">{state.user.authLevel}</p>
              </div>
              <div className="pt-2 flex flex-col gap-1.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json"
                  onChange={handleImportManifest}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={handleDownloadAdminStandaloneSuite}
                  className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 bg-emerald-500/15 border border-emerald-500/30 hover:bg-emerald-500/25 text-xs text-emerald-300 font-medium rounded-lg transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">HTML Standalone Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#0f172a] border border-[#1e293b] hover:border-slate-600 text-xs text-slate-300 rounded-lg transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5 text-slate-400" />
                  <span>Importar JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetDemoState}
                  className="w-full inline-flex items-center gap-2 px-2.5 py-1.5 bg-[#0f172a] border border-[#1e293b] hover:border-slate-600 text-xs text-slate-400 hover:text-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restablecer Estado</span>
                </button>
              </div>
            </div>
          </div>

          <footer className="border-t border-[#1e293b] pt-4 text-xs text-slate-500 text-center leading-relaxed">
            Created by Jason Dal Bon.
            <br />
            All rights reserved.
          </footer>
        </aside>

        {/* Main Content Workspace */}
        <main className="flex-1 lg:pl-64 min-w-0">
          <div className="max-w-[1360px] mx-auto p-5 sm:p-8 print-container">
            {state.currentModule === 'master' && (
              <MasterDashboard
                state={state}
                onNavigate={navigateTo}
                onSelectProject={handleSelectProjectFromMaster}
              />
            )}

            {state.currentModule === 'projector' && (
              <AppProjector
                projects={state.projects}
                selectedProjectId={selectedProjectId}
                onSelectProjectId={setSelectedProjectId}
                onAddProject={handleAddProject}
                onMoveStage={handleMoveProjectStage}
                onDeleteProject={handleDeleteProject}
              />
            )}

            {state.currentModule === 'integration' && (
              <AiIntegrationsHub
                integrations={state.integrations}
                notebooks={state.notebooks}
                superAppsBase44={state.metrics.superAppsBase44}
                superAppsAiStudio={state.metrics.superAppsAiStudio}
                onSyncNotebook={handleSyncNotebook}
                onToggleIntegrationStatus={handleToggleIntegrationStatus}
              />
            )}

            {state.currentModule === 'automatization' && (
              <AutomatizationHub
                automations={state.automations}
                onToggleAutomation={handleToggleAutomation}
                onRunAutomation={handleRunAutomation}
                onRunAllActive={handleRunAllActiveAutomations}
              />
            )}

            {state.currentModule === 'commercial' && (
              <CommercialSuite
                proposals={state.proposals}
                finOps={state.finOps}
                onAddProposal={handleAddProposal}
                onUpdateFinOps={handleUpdateFinOps}
              />
            )}

            {state.currentModule === 'activation' && (
              <MatrixActivation
                activations={state.activations}
                qaGates={state.qaGates}
                onToggleActivation={handleToggleActivation}
                onRunQaSuite={handleRunQaSuite}
              />
            )}

            {state.currentModule === 'studio' && (
              <MonacoHtmlStudio
                adminEmail={state.user.email}
                apps={state.htmlApps}
                categories={state.htmlCategories}
                bundles={state.htmlBundles}
                internalSubcategories={state.internalSubcategories}
                customStates={state.customStates}
                reservoirEntries={state.reservoirEntries}
                storeChecklists={state.storeChecklists}
                adminSecurity={state.adminSecurity}
                isVaultUnlocked={isVaultUnlocked}
                onImportHtmlFiles={handleImportHtmlFiles}
                onCreateHtmlApp={handleCreateHtmlApp}
                onUpdateHtmlApp={handleUpdateHtmlApp}
                onDeleteHtmlApp={handleDeleteHtmlApp}
                onBatchUpdateOpenSessions={handleBatchUpdateOpenSessions}
                onExecuteSessionLog={handleExecuteSessionLog}
                onAddSubcategory={handleAddSubcategory}
                onGenerateLeadingApp={handleGenerateLeadingApp}
                onCreateCategory={handleCreateCategory}
                onUpdateCategory={handleUpdateCategory}
                onDeleteCategory={handleDeleteCategory}
                onCreateBundle={handleCreateBundle}
                onUpdateBundle={handleUpdateBundle}
                onDeleteBundle={handleDeleteBundle}
                onFinalizeApp={handleFinalizeApp}
                onFinalizeBundle={handleFinalizeBundle}
                onFinalizeAllSuite={handleFinalizeAllSuite}
                onDownloadStandaloneApp={handleDownloadStandaloneApp}
                onDownloadStandaloneBundle={handleDownloadStandaloneBundle}
                onDownloadAdminStandaloneSuite={handleDownloadAdminStandaloneSuite}
                onUnlockVault={handleUnlockVault}
                onLockVault={handleLockVault}
                onConfigureAdminPin={handleConfigureAdminPin}
                onUpdateSecurityConfig={handleUpdateSecurityConfig}
                onUpdateChecklist={handleUpdateChecklist}
                onConfirmAdminPublish={handleConfirmAdminPublish}
              />
            )}

            {state.currentModule === 'states' && (
              <StateManagerAndLogs
                adminEmail={state.user.email}
                customStates={state.customStates}
                htmlApps={state.htmlApps}
                ecosystemProjects={state.projects}
                categories={state.htmlCategories}
                downloadLogs={state.downloadLogs}
                sessionLogs={state.sessionLogs}
                onCreateState={handleCreateCustomState}
                onUpdateState={handleUpdateCustomState}
                onDeleteState={handleDeleteCustomState}
                onAssignHtmlAppState={(appId, stateId) =>
                  handleUpdateHtmlApp(appId, { customStateId: stateId })
                }
                onAssignProjectState={handleAssignProjectCustomState}
                onDownloadStandaloneApp={handleDownloadStandaloneApp}
                onDownloadAdminStandaloneSuite={handleDownloadAdminStandaloneSuite}
                onClearDownloadLogs={handleClearDownloadLogs}
                onClearSessionLogs={handleClearSessionLogs}
              />
            )}

            {state.currentModule === 'drives' && (
              <DrivesCloudsHub
                apps={state.htmlApps}
                categories={state.htmlCategories}
                customStates={state.customStates}
                analysisReports={state.analysisReports}
                onBulkImportHtml={handleBulkImportFromDrives}
                onReanalyzeApp={handleReanalyzeApp}
                onExecutePipDimension={handleExecutePipDimension}
                onOpenInStudio={() => navigateTo('studio')}
              />
            )}

            {state.currentModule === 'pip' && (
              <PipManagementHub
                adminEmail={state.user.email}
                apps={state.htmlApps}
                customStates={state.customStates}
                analysisReports={state.analysisReports}
                pipPlans={state.pipPlans}
                selectedAppId={selectedPipAppId}
                onSelectAppId={setSelectedPipAppId}
                onUpdatePipPlan={handleUpdatePipPlan}
                onApplyAutoEnhancement={handleApplyAutoEnhancement}
                onSavePipHtmlCode={handleSavePipHtmlCode}
                onReanalyzeApp={(id) => handleReanalyzeApp(id)}
                onRegisterPipIterationLog={handleRegisterPipIterationLog}
                onOpenInStudio={() => navigateTo('studio')}
              />
            )}
          </div>
        </main>
      </div>

      {/* Transient Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#0f172a] border border-cyan-500/40 text-slate-100 text-xs font-medium px-4 py-3 rounded-lg shadow-lg no-print"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
