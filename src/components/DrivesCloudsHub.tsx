import React, { useMemo, useRef, useState } from 'react';
import {
  Cloud,
  HardDrive,
  Upload,
  FolderOpen,
  Search,
  RefreshCw,
  CheckCircle2,
  Play,
  Code2,
  ArrowRight,
  LogOut,
  Globe,
} from 'lucide-react';
import {
  AnalysisDimensionId,
  CustomAppState,
  HtmlAnalysisReport,
  HtmlAppItem,
  HtmlCategory,
} from '../types/jae';
import {
  downloadDriveHtmlFile,
  DriveHtmlFileItem,
  getDriveAccessToken,
  initDriveAuth,
  listDriveHtmlFiles,
  signInGoogleDrive,
  signOutGoogleDrive,
} from '../services/googleDriveAuth';

interface DrivesCloudsHubProps {
  apps: HtmlAppItem[];
  categories: HtmlCategory[];
  customStates: CustomAppState[];
  analysisReports: Record<string, HtmlAnalysisReport>;
  onBulkImportHtml: (
    files: { title: string; htmlCode: string }[],
    origin: HtmlAnalysisReport['sourceOrigin'],
    categoryId: string,
    customStateId: string
  ) => string[];
  onReanalyzeApp: (appId: string, origin?: HtmlAnalysisReport['sourceOrigin']) => void;
  onExecutePipDimension: (appId: string, dimensionId: AnalysisDimensionId) => void;
  onOpenInStudio: () => void;
}

interface ScannedLocalFile {
  id: string;
  name: string;
  relativePath: string;
  sizeBytes: number;
  htmlCode: string;
}

type SourceTab = 'dropzone' | 'google-drive' | 'desktop' | 'cloud-urls';

async function readFileEntryRecursively(
  entry: FileSystemEntry,
  prefix = ''
): Promise<{ title: string; htmlCode: string; relativePath: string }[]> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    return new Promise((resolve) => {
      fileEntry.file(
        async (file) => {
          if (/\.(html?|xhtml)$/i.test(file.name)) {
            const text = await file.text();
            resolve([
              {
                title: file.name.replace(/\.(html?|xhtml)$/i, ''),
                htmlCode: text,
                relativePath: prefix ? `${prefix}/${file.name}` : file.name,
              },
            ]);
          } else {
            resolve([]);
          }
        },
        () => resolve([])
      );
    });
  }

  if (entry.isDirectory) {
    const dirEntry = entry as FileSystemDirectoryEntry;
    const reader = dirEntry.createReader();
    const allEntries: FileSystemEntry[] = [];
    const readBatch = (): Promise<FileSystemEntry[]> =>
      new Promise((resolve) => {
        reader.readEntries(
          (batch) => resolve(batch),
          () => resolve([])
        );
      });

    let batch = await readBatch();
    while (batch.length > 0) {
      allEntries.push(...batch);
      batch = await readBatch();
    }

    const nested = await Promise.all(
      allEntries.map((child) =>
        readFileEntryRecursively(child, prefix ? `${prefix}/${entry.name}` : entry.name)
      )
    );
    return nested.flat();
  }

  return [];
}

async function scanDirectoryHandle(
  dirHandle: FileSystemDirectoryHandle,
  prefix = ''
): Promise<ScannedLocalFile[]> {
  const results: ScannedLocalFile[] = [];
  for await (const [name, handle] of dirHandle.entries()) {
    if (handle.kind === 'file' && /\.(html?|xhtml)$/i.test(name)) {
      const file = await (handle as FileSystemFileHandle).getFile();
      const htmlCode = await file.text();
      results.push({
        id: `${prefix}/${name}-${file.size}`,
        name,
        relativePath: prefix ? `${prefix}/${name}` : name,
        sizeBytes: file.size,
        htmlCode,
      });
    } else if (handle.kind === 'directory') {
      const sub = await scanDirectoryHandle(
        handle as FileSystemDirectoryHandle,
        prefix ? `${prefix}/${name}` : name
      );
      results.push(...sub);
    }
  }
  return results;
}

export const DrivesCloudsHub: React.FC<DrivesCloudsHubProps> = ({
  apps,
  categories,
  customStates,
  analysisReports,
  onBulkImportHtml,
  onReanalyzeApp,
  onExecutePipDimension,
  onOpenInStudio,
}) => {
  const [sourceTab, setSourceTab] = useState<SourceTab>('dropzone');
  const [targetCategoryId, setTargetCategoryId] = useState<string>(
    categories[0]?.id ?? 'cat-google-ai-studio'
  );
  const [targetStateId, setTargetStateId] = useState<string>(
    customStates[0]?.id ?? 'st-borrador'
  );
  const [isDragging, setIsDragging] = useState(false);
  const [bulkStatusMsg, setBulkStatusMsg] = useState<string | null>(null);
  const [recentAppIds, setRecentAppIds] = useState<string[]>([]);
  const [selectedReportAppId, setSelectedReportAppId] = useState<string>(apps[0]?.id ?? '');

  // Google Drive Auth & Files State
  const [driveUserEmail, setDriveUserEmail] = useState<string | null>(null);
  const [driveToken, setDriveToken] = useState<string | null>(() => getDriveAccessToken());
  const [driveFiles, setDriveFiles] = useState<DriveHtmlFileItem[]>([]);
  const [driveSelectedIds, setDriveSelectedIds] = useState<string[]>([]);
  const [driveSearch, setDriveSearch] = useState('');
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveError, setDriveError] = useState<string | null>(null);

  // Desktop Local Files State
  const [desktopFiles, setDesktopFiles] = useState<ScannedLocalFile[]>([]);
  const [desktopSelectedIds, setDesktopSelectedIds] = useState<string[]>([]);
  const [desktopLoading, setDesktopLoading] = useState(false);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const multiFileInputRef = useRef<HTMLInputElement | null>(null);

  // Cloud URLs Bulk Fetch State
  const [cloudUrlsInput, setCloudUrlsInput] = useState('');
  const [cloudLoading, setCloudLoading] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);

  React.useEffect(() => {
    const unsub = initDriveAuth(
      (user, token) => {
        setDriveUserEmail(user.email);
        setDriveToken(token);
      },
      () => {
        setDriveUserEmail(null);
        setDriveToken(null);
      }
    );
    return () => unsub();
  }, []);

  const inspectedApp = useMemo(() => {
    return apps.find((a) => a.id === selectedReportAppId) ?? apps[0] ?? null;
  }, [apps, selectedReportAppId]);

  const activeReport = inspectedApp ? analysisReports[inspectedApp.id] ?? null : null;

  const commitImportedFiles = (
    files: { title: string; htmlCode: string }[],
    origin: HtmlAnalysisReport['sourceOrigin']
  ) => {
    if (files.length === 0) {
      setBulkStatusMsg('No se encontraron archivos .html o .htm válidos en la selección.');
      return;
    }
    const createdIds = onBulkImportHtml(files, origin, targetCategoryId, targetStateId);
    setRecentAppIds(createdIds);
    if (createdIds[0]) {
      setSelectedReportAppId(createdIds[0]);
    }
    setBulkStatusMsg(
      `${files.length} app(s) HTML importadas y analizadas automáticamente (Complejidad, Potencial, Evolución, Capacidades, Tamaño, Funciones, Utilidad y Proyección).`
    );
  };

  // Drag & Drop (Files + Directories)
  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const items = Array.from(e.dataTransfer.items || []);
    const collected: { title: string; htmlCode: string }[] = [];

    if (items.length > 0 && typeof items[0].webkitGetAsEntry === 'function') {
      const entries = items
        .map((it) => it.webkitGetAsEntry())
        .filter((ent): ent is FileSystemEntry => ent !== null);
      const nested = await Promise.all(entries.map((ent) => readFileEntryRecursively(ent)));
      nested.flat().forEach((item) => {
        collected.push({ title: item.title, htmlCode: item.htmlCode });
      });
    } else {
      const droppedFiles = Array.from(e.dataTransfer.files || []);
      for (const file of droppedFiles) {
        if (/\.(html?|xhtml)$/i.test(file.name)) {
          collected.push({
            title: file.name.replace(/\.(html?|xhtml)$/i, ''),
            htmlCode: await file.text(),
          });
        }
      }
    }

    commitImportedFiles(collected, 'drag-drop');
  };

  const handleMultiFileInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    const collected: { title: string; htmlCode: string }[] = [];
    for (const file of fileList) {
      if (/\.(html?|xhtml)$/i.test(file.name)) {
        collected.push({
          title: file.name.replace(/\.(html?|xhtml)$/i, ''),
          htmlCode: await file.text(),
        });
      }
    }
    commitImportedFiles(collected, 'drag-drop');
    e.target.value = '';
  };

  // Desktop Directory Picker (File System Access API + fallback input)
  const handlePickDesktopDirectory = async () => {
    if ('showDirectoryPicker' in window) {
      try {
        setDesktopLoading(true);
        // @ts-expect-error File System Access API
        const dirHandle: FileSystemDirectoryHandle = await window.showDirectoryPicker();
        const scanned = await scanDirectoryHandle(dirHandle);
        setDesktopFiles(scanned);
        setDesktopSelectedIds(scanned.map((s) => s.id));
        setBulkStatusMsg(
          `Directorio local "${dirHandle.name}" escaneado: ${scanned.length} archivo(s) HTML encontrados.`
        );
      } catch (err) {
        if ((err as Error)?.name !== 'AbortError') {
          folderInputRef.current?.click();
        }
      } finally {
        setDesktopLoading(false);
      }
    } else {
      folderInputRef.current?.click();
    }
  };

  const handleDesktopFolderFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    setDesktopLoading(true);
    const scanned: ScannedLocalFile[] = [];
    for (const file of fileList) {
      if (/\.(html?|xhtml)$/i.test(file.name)) {
        const rel =
          (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
        scanned.push({
          id: `${rel}-${file.size}`,
          name: file.name,
          relativePath: rel,
          sizeBytes: file.size,
          htmlCode: await file.text(),
        });
      }
    }
    setDesktopFiles(scanned);
    setDesktopSelectedIds(scanned.map((s) => s.id));
    setDesktopLoading(false);
    e.target.value = '';
  };

  const handleImportSelectedDesktop = () => {
    const chosen = desktopFiles.filter((f) => desktopSelectedIds.includes(f.id));
    commitImportedFiles(
      chosen.map((f) => ({
        title: f.name.replace(/\.(html?|xhtml)$/i, ''),
        htmlCode: f.htmlCode,
      })),
      'desktop-drive'
    );
  };

  // Google Drive Auth & Query
  const handleGoogleSignIn = async () => {
    setDriveError(null);
    setDriveLoading(true);
    try {
      const { user, accessToken } = await signInGoogleDrive();
      setDriveUserEmail(user.email);
      setDriveToken(accessToken);
      const files = await listDriveHtmlFiles(accessToken, driveSearch);
      setDriveFiles(files);
      setDriveSelectedIds(files.slice(0, 10).map((f) => f.id));
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'No se pudo completar el inicio de sesión con Google.'
      );
    } finally {
      setDriveLoading(false);
    }
  };

  const handleRefreshDriveFiles = async () => {
    if (!driveToken) return;
    setDriveError(null);
    setDriveLoading(true);
    try {
      const files = await listDriveHtmlFiles(driveToken, driveSearch);
      setDriveFiles(files);
    } catch (err) {
      setDriveError(err instanceof Error ? err.message : 'Error listando archivos de Google Drive.');
    } finally {
      setDriveLoading(false);
    }
  };

  const handleImportSelectedDrive = async () => {
    if (!driveToken || driveSelectedIds.length === 0) return;
    setDriveLoading(true);
    setDriveError(null);
    try {
      const targets = driveFiles.filter((f) => driveSelectedIds.includes(f.id));
      const imported: { title: string; htmlCode: string }[] = [];
      for (const file of targets) {
        const htmlCode = await downloadDriveHtmlFile(driveToken, file.id);
        imported.push({
          title: file.name.replace(/\.(html?|xhtml)$/i, ''),
          htmlCode,
        });
      }
      commitImportedFiles(imported, 'google-drive');
    } catch (err) {
      setDriveError(
        err instanceof Error ? err.message : 'Error descargando archivos desde Google Drive.'
      );
    } finally {
      setDriveLoading(false);
    }
  };

  // Cloud URLs Importer
  const handleFetchCloudUrls = async (e: React.FormEvent) => {
    e.preventDefault();
    setCloudError(null);
    const lines = cloudUrlsInput
      .split(/\r?\n/)
      .map((u) => u.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const validUrls: URL[] = [];
    for (const raw of lines) {
      try {
        const parsed = new URL(raw);
        if (parsed.protocol !== 'https:') {
          setCloudError(`Solo se permiten URLs HTTPS seguras (${raw}).`);
          return;
        }
        validUrls.push(parsed);
      } catch {
        setCloudError(`URL inválida: ${raw}`);
        return;
      }
    }

    setCloudLoading(true);
    try {
      const imported: { title: string; htmlCode: string }[] = [];
      for (const u of validUrls) {
        const res = await fetch(u.toString());
        if (!res.ok) {
          throw new Error(`HTTP ${res.status} al leer ${u.hostname}`);
        }
        const text = await res.text();
        const seg = u.pathname.split('/').filter(Boolean).pop() || u.hostname;
        imported.push({
          title: seg.replace(/\.(html?|xhtml)$/i, ''),
          htmlCode: text,
        });
      }
      commitImportedFiles(imported, 'cloud-url');
      setCloudUrlsInput('');
    } catch (err) {
      setCloudError(
        err instanceof Error
          ? `${err.message} (El servidor remoto debe permitir CORS o usa Carga Masiva por Arrastre).`
          : 'No se pudo obtener el HTML desde la nube.'
      );
    } finally {
      setCloudLoading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[#1e293b] pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-cyan-400">
            09. Ingesta Multi-Origen & Diagnóstico Técnico Automático
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Drives, Clouds, Desktops & Carga Masiva HTML
          </h1>
          <p className="text-sm text-slate-400 max-w-3xl">
            Conecta Google Drive, unidades locales de tu Desktop o repositorios Cloud y arrastra
            archivos o carpetas HTML en masa. Cada app se analiza automáticamente y queda lista
            para perfeccionarse por categoría en Gestión PIP.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenInStudio}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#0f172a] border border-[#1e293b] hover:border-slate-600 text-slate-200 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Code2 className="w-4 h-4 text-cyan-400" />
            <span>Abrir Studio Mónaco</span>
          </button>
        </div>
      </div>

      {/* Default Classification Controls + Source Switcher */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-5 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
          <div className="flex flex-wrap items-center gap-1.5 bg-[#090d16] p-1 rounded-lg border border-[#1e293b]">
            <button
              type="button"
              onClick={() => setSourceTab('dropzone')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                sourceTab === 'dropzone'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Arrastre Masivo HTML</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('google-drive')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                sourceTab === 'google-drive'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Cloud className="w-3.5 h-3.5" />
              <span>Google Drive</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('desktop')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                sourceTab === 'desktop'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5" />
              <span>Desktops & Discos Locales</span>
            </button>
            <button
              type="button"
              onClick={() => setSourceTab('cloud-urls')}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                sourceTab === 'cloud-urls'
                  ? 'bg-cyan-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span>Clouds & URLs Raw</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={targetCategoryId}
              onChange={(e) => setTargetCategoryId(e.target.value)}
              aria-label="Categoría inicial de carga"
              className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  Categoría: {c.name}
                </option>
              ))}
            </select>
            <select
              value={targetStateId}
              onChange={(e) => setTargetStateId(e.target.value)}
              aria-label="Estado inicial de carga"
              className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white"
            >
              {customStates.map((s) => (
                <option key={s.id} value={s.id}>
                  Estado: {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Source 1: Drag & Drop Mass Upload */}
        {sourceTab === 'dropzone' && (
          <div className="space-y-4">
            <input
              ref={multiFileInputRef}
              type="file"
              accept=".html,.htm,.xhtml,text/html"
              multiple
              onChange={handleMultiFileInput}
              className="hidden"
            />
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-xl p-10 text-center transition-colors ${
                isDragging
                  ? 'border-cyan-400 bg-cyan-500/10'
                  : 'border-[#1e293b] bg-[#090d16] hover:border-slate-600'
              }`}
            >
              <Upload className="w-9 h-9 text-cyan-400 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-white">
                Arrastra aquí tus archivos HTML o carpetas completas para carga en masa
              </h2>
              <p className="text-xs text-slate-400 mt-1.5 max-w-xl mx-auto">
                Soporta múltiples archivos `.html` / `.htm` simultáneos o directorios completos del
                escritorio. Al soltarlos se ejecutan automáticamente la ingesta y las 8 dimensiones
                de análisis técnico.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => multiFileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Upload className="w-4 h-4" />
                  <span>Seleccionar Múltiples HTML</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSourceTab('desktop');
                    handlePickDesktopDirectory();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#0f172a] border border-[#1e293b] hover:border-slate-600 text-slate-200 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <FolderOpen className="w-4 h-4 text-emerald-400" />
                  <span>Escanear Carpeta del Desktop</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Source 2: Google Drive Real API */}
        {sourceTab === 'google-drive' && (
          <div className="space-y-4">
            {!driveToken ? (
              <div className="bg-[#090d16] border border-[#1e293b] rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-semibold text-white">
                    Conectar Google Drive (Lectura de HTML & Unidades Compartidas)
                  </h2>
                  <p className="text-xs text-slate-400 mt-1 max-w-xl">
                    Inicia sesión con tu cuenta de Google para listar archivos `.html` / `.htm`
                    desde Mi Unidad o Unidades Compartidas e importarlos en masa al análisis de JAE
                    Studio OS.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={driveLoading}
                  className="inline-flex items-center gap-3 px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-900 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
                >
                  <svg className="w-4 h-4" viewBox="0 0 48 48" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{driveLoading ? 'Conectando...' : 'Sign in with Google'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#090d16] border border-[#1e293b] rounded-lg px-4 py-3">
                  <div className="text-xs">
                    <span className="text-emerald-400 font-semibold">Conectado a Google Drive</span>
                    <span className="text-slate-500 mx-2">·</span>
                    <span className="font-mono text-slate-200">{driveUserEmail}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={driveSearch}
                        onChange={(e) => setDriveSearch(e.target.value)}
                        placeholder="Filtrar nombre en Drive..."
                        className="h-8 pl-8 pr-3 bg-[#0f172a] border border-[#1e293b] rounded-lg text-xs text-white"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleRefreshDriveFiles}
                      disabled={driveLoading}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0f172a] border border-[#1e293b] hover:border-slate-600 text-xs text-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${driveLoading ? 'animate-spin' : ''}`} />
                      <span>Listar HTML</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleImportSelectedDrive}
                      disabled={driveLoading || driveSelectedIds.length === 0}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Importar ({driveSelectedIds.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await signOutGoogleDrive();
                        setDriveToken(null);
                        setDriveUserEmail(null);
                        setDriveFiles([]);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs text-slate-400 hover:text-rose-400 cursor-pointer whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Desconectar</span>
                    </button>
                  </div>
                </div>

                {driveFiles.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No se hallaron archivos HTML aún o presiona &quot;Listar HTML&quot; para consultar tu unidad.
                  </p>
                ) : (
                  <div className="max-h-64 overflow-y-auto border border-[#1e293b] rounded-lg divide-y divide-[#1e293b]">
                    {driveFiles.map((file) => {
                      const checked = driveSelectedIds.includes(file.id);
                      return (
                        <label
                          key={file.id}
                          className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-[#131b2e] cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setDriveSelectedIds((prev) =>
                                  checked ? prev.filter((x) => x !== file.id) : [...prev, file.id]
                                )
                              }
                            />
                            <span className="text-white font-medium truncate">{file.name}</span>
                          </div>
                          <div className="flex items-center gap-3 font-mono text-slate-400 tabular-nums shrink-0">
                            <span>
                              {file.size ? `${(Number(file.size) / 1024).toFixed(1)} KB` : 'HTML'}
                            </span>
                            <span>{file.modifiedTime?.slice(0, 10) ?? ''}</span>
                          </div>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {driveError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                {driveError}
              </p>
            )}
          </div>
        )}

        {/* Source 3: Desktops & Local Drives */}
        {sourceTab === 'desktop' && (
          <div className="space-y-4">
            <input
              ref={folderInputRef}
              type="file"
              webkitdirectory=""
              multiple
              onChange={handleDesktopFolderFallback}
              className="hidden"
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#090d16] border border-[#1e293b] rounded-lg p-4">
              <div>
                <h2 className="text-sm font-semibold text-white">
                  Explorador de Desktops & Unidades Locales
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Escanea recursivamente carpetas de tu disco o escritorio buscando aplicaciones HTML
                  para analizarlas en masa.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handlePickDesktopDirectory}
                  disabled={desktopLoading}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <FolderOpen className="w-4 h-4" />
                  <span>{desktopLoading ? 'Escaneando...' : 'Abrir Carpeta / Drive'}</span>
                </button>
                {desktopFiles.length > 0 && (
                  <button
                    type="button"
                    onClick={handleImportSelectedDesktop}
                    disabled={desktopSelectedIds.length === 0}
                    className="inline-flex items-center gap-2 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Importar Seleccionados ({desktopSelectedIds.length})</span>
                  </button>
                )}
              </div>
            </div>

            {desktopFiles.length > 0 && (
              <div className="max-h-64 overflow-y-auto border border-[#1e293b] rounded-lg divide-y divide-[#1e293b]">
                {desktopFiles.map((f) => {
                  const checked = desktopSelectedIds.includes(f.id);
                  return (
                    <label
                      key={f.id}
                      className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs hover:bg-[#131b2e] cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setDesktopSelectedIds((prev) =>
                              checked ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                            )
                          }
                        />
                        <div className="min-w-0">
                          <p className="text-white font-medium truncate">{f.name}</p>
                          <p className="text-[11px] font-mono text-slate-400 truncate">
                            {f.relativePath}
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-slate-400 tabular-nums shrink-0">
                        {(f.sizeBytes / 1024).toFixed(1)} KB
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Source 4: Cloud Raw URLs */}
        {sourceTab === 'cloud-urls' && (
          <form onSubmit={handleFetchCloudUrls} className="space-y-3">
            <p className="text-xs text-slate-400">
              Pega una o varias URLs HTTPS directas a archivos HTML en la nube (GitHub Raw, Cloud
              Storage público, buckets CORS o CDNs personales), una por línea:
            </p>
            <textarea
              value={cloudUrlsInput}
              onChange={(e) => setCloudUrlsInput(e.target.value)}
              rows={4}
              placeholder="https://raw.githubusercontent.com/usuario/repo/main/app.html"
              className="w-full p-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs font-mono text-cyan-200 focus:outline-none focus:border-cyan-500"
            />
            {cloudError && (
              <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
                {cloudError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={cloudLoading || !cloudUrlsInput.trim()}
                className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
              >
                <Cloud className="w-4 h-4" />
                <span>{cloudLoading ? 'Descargando...' : 'Importar desde Cloud URLs'}</span>
              </button>
            </div>
          </form>
        )}

        {bulkStatusMsg && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-2.5 text-xs text-emerald-300 flex items-center justify-between gap-3">
            <span>{bulkStatusMsg}</span>
            {recentAppIds.length > 0 && (
              <span className="font-mono tabular-nums text-emerald-200 shrink-0">
                {recentAppIds.length} procesada(s)
              </span>
            )}
          </div>
        )}
      </section>

      {/* Deep Analysis & Executable PIP Categories */}
      <section className="bg-[#0f172a] border border-[#1e293b] rounded-xl p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#1e293b] pb-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              Análisis Integral de App & Categorías Ejecutables en PIP
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Complejidad interna, potencial, evolución, capacidades, tamaño, funciones, utilidad y
              proyección. Ejecuta cualquier categoría para perfeccionar la app en el módulo PIP.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={inspectedApp?.id ?? ''}
              onChange={(e) => setSelectedReportAppId(e.target.value)}
              aria-label="Seleccionar aplicación analizada"
              className="h-9 px-3 bg-[#090d16] border border-[#1e293b] rounded-lg text-xs text-white max-w-xs"
            >
              {apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.id})
                </option>
              ))}
            </select>
            {inspectedApp && (
              <button
                type="button"
                onClick={() => onReanalyzeApp(inspectedApp.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#090d16] border border-[#1e293b] hover:border-cyan-500 text-xs text-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
                <span>Re-analizar HTML</span>
              </button>
            )}
          </div>
        </div>

        {!inspectedApp || !activeReport ? (
          <div className="py-10 text-center text-xs text-slate-400">
            Carga o selecciona una app HTML para visualizar su análisis técnico completo.
          </div>
        ) : (
          <div className="space-y-6">
            {/* Summary Metrics Row */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="bg-[#090d16] border border-[#1e293b] rounded-lg p-3.5">
                <p className="text-[11px] text-slate-400">Índice General</p>
                <p className="text-xl font-bold font-mono tabular-nums text-cyan-400 mt-1">
                  {activeReport.overallScore}/100
                </p>
              </div>
              <div className="bg-[#090d16] border border-[#1e293b] rounded-lg p-3.5">
                <p className="text-[11px] text-slate-400">Complejidad Interna</p>
                <p className="text-xl font-bold font-mono tabular-nums text-white mt-1">
                  {activeReport.complexityScore}/100
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {activeReport.complexityLabel}
                </p>
              </div>
              <div className="bg-[#090d16] border border-[#1e293b] rounded-lg p-3.5">
                <p className="text-[11px] text-slate-400">Potencial</p>
                <p className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-1">
                  {activeReport.potentialScore}/100
                </p>
              </div>
              <div className="bg-[#090d16] border border-[#1e293b] rounded-lg p-3.5">
                <p className="text-[11px] text-slate-400">Tamaño & DOM</p>
                <p className="text-xl font-bold font-mono tabular-nums text-white mt-1">
                  {(activeReport.sizeBytes / 1024).toFixed(1)} KB
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-400">
                  {activeReport.lineCount} lín · {activeReport.domNodeCount} nodos
                </p>
              </div>
              <div className="bg-[#090d16] border border-[#1e293b] rounded-lg p-3.5">
                <p className="text-[11px] text-slate-400">Funciones & UI</p>
                <p className="text-xl font-bold font-mono tabular-nums text-white mt-1">
                  {activeReport.detectedFunctions.length} fn
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-400">
                  {activeReport.interactiveControlsCount} controles
                </p>
              </div>
              <div className="bg-[#090d16] border border-[#1e293b] rounded-lg p-3.5">
                <p className="text-[11px] text-slate-400">Origen & Fecha</p>
                <p className="text-xs font-mono text-amber-300 mt-1.5">
                  {activeReport.sourceOrigin}
                </p>
                <p className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                  {activeReport.analyzedAt}
                </p>
              </div>
            </div>

            {/* Utility, Capabilities & Detected Functions Narrative */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 border-t border-[#1e293b] pt-5">
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-200">Utilidad & Proyección</h3>
                <p className="text-xs text-slate-300">{activeReport.utilitySummary}</p>
                <p className="text-xs text-cyan-400 font-medium">{activeReport.projectionLabel}</p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-200">Capacidades Detectadas</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {activeReport.capabilities.join(' · ')}
                </p>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xs font-semibold text-slate-200">
                  Funciones / Clases Extraídas
                </h3>
                <p className="text-xs font-mono text-slate-300 leading-relaxed">
                  {activeReport.detectedFunctions.length > 0
                    ? activeReport.detectedFunctions.slice(0, 12).join(' · ')
                    : 'Sin funciones nominales declaradas'}
                </p>
              </div>
            </div>

            {/* 8 Executable Analysis Categories -> Launch in PIP */}
            <div className="border-t border-[#1e293b] pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">
                  Categorías de Análisis Ejecutables en Gestión PIP
                </h3>
                <button
                  type="button"
                  onClick={() => onExecutePipDimension(inspectedApp.id, 'complexity')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-semibold rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Abrir Plan Completo en Gestión PIP</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {activeReport.dimensions.map((dim) => (
                  <div
                    key={dim.id}
                    className="bg-[#090d16] border border-[#1e293b] rounded-xl p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-semibold text-white">{dim.label}</h4>
                          <p className="text-[11px] text-slate-400">{dim.level}</p>
                        </div>
                        <span className="font-mono tabular-nums text-xs font-bold text-cyan-400">
                          {dim.score}/100
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{dim.summary}</p>
                      <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px]">
                        {dim.metrics.map((m) => (
                          <div key={m.label} className="text-slate-400 truncate">
                            <span>{m.label}: </span>
                            <span className="font-mono text-slate-200">{m.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onExecutePipDimension(inspectedApp.id, dim.id)}
                      className="w-full inline-flex items-center justify-between gap-2 px-3 py-2 bg-[#0f172a] border border-[#1e293b] hover:border-cyan-500 text-xs font-medium text-cyan-300 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Ejecutar y Perfeccionar</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
