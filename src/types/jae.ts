export type ModuleId =
  | 'master'
  | 'projector'
  | 'integration'
  | 'automatization'
  | 'commercial'
  | 'activation'
  | 'studio'
  | 'states'
  | 'drives'
  | 'pip';

export type ProjectStage = 'backlog' | 'prototype' | 'production';
export type ProjectStatus = 'Production' | 'Testing' | 'Active' | 'Backlog';

export interface AppProject {
  id: string;
  name: string;
  description: string;
  category: string;
  stage: ProjectStage;
  status: ProjectStatus;
  platform: string;
  ownerAccount: 'dalbonjason' | 'jaedbc' | 'bluejai101';
  updatedAt: string;
  customStateId?: string;
}

export interface TechIntegration {
  id: string;
  name: string;
  category: 'Cloud & Data' | 'IA & Modelos' | 'DevOps & Auth' | 'Audio & Visual';
  baseTech: string;
  status: 'Integrado' | 'Verificación';
  criticalFunction: string;
  schemaContract: string;
}

export interface CoreNotebook {
  id: string;
  number: string;
  title: string;
  syncTarget: string;
  status: 'Sincronizado' | 'Pendiente';
  lastUpdated: string;
}

export interface MasterComponentGroup {
  id: string;
  title: string;
  count: number;
  items: string[];
}

export interface MasterAutomation {
  id: string;
  module: string;
  protocol: string;
  status: 'ACTIVO' | 'PAUSADO';
  targetLayer: string;
  lastRun: string;
}

export interface CommercialTier {
  id: string;
  name: string;
  audience: string;
  description: string;
  baseMonthlyUsd: number;
  setupUsd: number;
  deliverables: string[];
}

export interface CommercialProposal {
  id: string;
  clientName: string;
  tierId: string;
  seats: number;
  includeBase44Bridge: boolean;
  includeMamsPublishing: boolean;
  totalUsd: number;
  createdAt: string;
}

export interface MatrixActivationItem {
  id: number;
  name: string;
  bundle: string;
  description: string;
  active: boolean;
  securityHash: string;
}

export interface QaGateItem {
  id: string;
  name: string;
  scope: string;
  testsRange: string;
  passed: boolean;
  lastChecked: string;
}

export interface DocumentaryReport {
  id: string;
  title: string;
  category: string;
  reference: string;
}

export interface FinOpsConfig {
  monthlyCapUsd: number;
  currentSpendUsd: number;
  circuitBreakerArmed: boolean;
  alertThresholdPct: number;
}

export interface HtmlCategory {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
}

export type StateColorTone = 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate' | 'indigo';

export interface CustomAppState {
  id: string;
  name: string;
  colorTone: StateColorTone;
  description: string;
}

export interface HtmlAppItem {
  id: string;
  title: string;
  description: string;
  version: string;
  htmlCode: string;
  categoryIds: string[];
  internalSubcategory?: string;
  customStateId: string;
  createdAt: string;
  updatedAt: string;
  finalizedAt?: string;
  checksum: string;
}

export interface HtmlBundle {
  id: string;
  name: string;
  description: string;
  appIds: string[];
  categoryIds: string[];
  customStateId: string;
  createdAt: string;
  finalizedAt?: string;
}

export interface ReservoirCompiledEntry {
  id: string;
  sourceId: string;
  sourceType: 'app' | 'bundle' | 'leading-app' | 'full-suite';
  title: string;
  version: string;
  categories: string[];
  stateName: string;
  htmlSnapshot: string;
  compiledAt: string;
  checksum: string;
  copyright: string;
}

export interface DownloadLogEntry {
  id: string;
  timestamp: string;
  adminEmail: string;
  itemName: string;
  itemType:
    | 'HTML App Standalone'
    | 'Bundle HTML Standalone'
    | 'Leading App Standalone'
    | 'Reservoir Completo Standalone'
    | 'JAE Studio OS Admin Standalone';
  fileName: string;
  sizeBytes: number;
  checksum: string;
}

export interface SessionLogEntry {
  id: string;
  timestamp: string;
  adminEmail: string;
  appIds: string[];
  appTitles: string[];
  action: 'Sesión Ejecutada' | 'Parámetros Comunes Aplicados' | 'Leading App Generada' | 'Publicación Confirmada';
  details: string;
  checksum: string;
}

export type StorePlatformId =
  | 'session_standalone'
  | 'direct_sale'
  | 'subscription'
  | 'play_store'
  | 'app_store'
  | 'palm_store'
  | 'web_hub';

export interface StoreChecklistState {
  targetId: string;
  packageId: string;
  priceUsd: number;
  subscriptionMonthlyUsd: number;
  privacyPolicyUrl: string;
  checkedItems: Record<string, boolean>;
  confirmedByAdmin?: {
    email: string;
    timestamp: string;
    sha256Signature: string;
    channels: StorePlatformId[];
  };
}

export interface AdminSecurityConfig {
  pinHash: string | null;
  enforceStrictHtmlScan: boolean;
  requireConfirmationForPublish: boolean;
  lastVerifiedAt?: string;
}

export type AnalysisDimensionId =
  | 'complexity'
  | 'potential'
  | 'evolution'
  | 'capabilities'
  | 'size'
  | 'functions'
  | 'utility'
  | 'projection';

export interface AnalysisDimensionResult {
  id: AnalysisDimensionId;
  label: string;
  score: number;
  level: string;
  summary: string;
  metrics: { label: string; value: string }[];
  recommendations: string[];
}

export interface HtmlAnalysisReport {
  appId: string;
  analyzedAt: string;
  sourceOrigin: 'drag-drop' | 'google-drive' | 'desktop-drive' | 'cloud-url' | 'studio';
  overallScore: number;
  complexityScore: number;
  complexityLabel: 'Baja' | 'Media' | 'Alta' | 'Arquitectura Avanzada';
  potentialScore: number;
  projectionLabel: string;
  utilitySummary: string;
  sizeBytes: number;
  lineCount: number;
  domNodeCount: number;
  scriptCount: number;
  styleCount: number;
  interactiveControlsCount: number;
  externalDepsCount: number;
  detectedFunctions: string[];
  capabilities: string[];
  evolutionPaths: string[];
  dimensions: AnalysisDimensionResult[];
}

export type PipTaskStatus = 'pendiente' | 'en_progreso' | 'perfeccionado';
export type PipTaskPriority = 'alta' | 'media' | 'baja';

export interface PipTask {
  id: string;
  dimensionId: AnalysisDimensionId;
  title: string;
  description: string;
  priority: PipTaskPriority;
  status: PipTaskStatus;
  autoActionType?: 'inject-doctype' | 'inject-viewport' | 'inject-title' | 'inject-copyright';
  updatedAt: string;
}

export interface PipPlan {
  appId: string;
  activeDimension: AnalysisDimensionId;
  targetReleaseNote: string;
  tasks: PipTask[];
  iterationsCount: number;
  lastWorkedAt: string;
}

export interface JaeSystemState {
  currentModule: ModuleId;
  user: {
    name: string;
    email: string;
    role: string;
    authLevel: string;
    tokenHash: string;
    accounts: string[];
  };
  metrics: {
    innovationIdeasCount: number;
    aiChatsCount: number;
    superAppsBase44: number;
    superAppsAiStudio: number;
  };
  projects: AppProject[];
  integrations: TechIntegration[];
  notebooks: CoreNotebook[];
  automations: MasterAutomation[];
  activations: MatrixActivationItem[];
  qaGates: QaGateItem[];
  proposals: CommercialProposal[];
  finOps: FinOpsConfig;
  htmlCategories: HtmlCategory[];
  internalSubcategories: string[];
  customStates: CustomAppState[];
  htmlApps: HtmlAppItem[];
  htmlBundles: HtmlBundle[];
  reservoirEntries: ReservoirCompiledEntry[];
  downloadLogs: DownloadLogEntry[];
  sessionLogs: SessionLogEntry[];
  storeChecklists: Record<string, StoreChecklistState>;
  adminSecurity: AdminSecurityConfig;
  analysisReports: Record<string, HtmlAnalysisReport>;
  pipPlans: Record<string, PipPlan>;
}

