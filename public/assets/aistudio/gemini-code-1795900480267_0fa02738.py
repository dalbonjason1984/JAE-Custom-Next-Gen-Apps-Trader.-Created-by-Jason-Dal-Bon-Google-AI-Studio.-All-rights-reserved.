html_content = """<!DOCTYPE html>
<html lang="es" class="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>JAE Studio OS — Master Enterprise Edition 2026 | Jason Dal Bon</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <script>
    tailwind.config = {
      darkMode: 'class',
      theme: {
        extend: {
          colors: {
            brand: {
              bg: '#070b14',
              card: '#0f172a',
              border: '#1e293b',
              cyan: '#06b6d4',
              emerald: '#10b981',
              amber: '#f59e0b',
              purple: '#8b5cf6'
            }
          }
        }
      }
    }
  </script>
  <style>
    body { background-color: #070b14; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    .glow-cyan { box-shadow: 0 0 20px rgba(6, 182, 212, 0.25); }
    .glow-emerald { box-shadow: 0 0 20px rgba(16, 185, 129, 0.25); }
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: #070b14; }
    ::-webkit-scrollbar-thumb { background: #1e293b; border-radius: 3px; }
    ::-webkit-scrollbar-thumb:hover { background: #06b6d4; }
  </style>
</head>
<body class="min-h-screen flex flex-col antialiased selection:bg-cyan-500 selection:text-black">

  <!-- Top Navigation Header -->
  <header class="h-16 bg-[#0f172a]/90 border-b border-[#1e293b] fixed top-0 left-0 right-0 z-50 backdrop-blur-md flex items-center justify-between px-6">
    <div class="flex items-center space-x-4">
      <div class="flex items-center space-x-2">
        <span class="w-3 h-3 rounded-full bg-cyan-400 animate-pulse"></span>
        <h1 class="font-extrabold text-lg tracking-tight text-white">JAE STUDIO <span class="text-cyan-400 font-mono text-xs px-2 py-0.5 bg-cyan-500/10 border border-cyan-500/30 rounded-full">OS v1.0</span></h1>
      </div>
      <div class="hidden md:flex items-center space-x-2 text-xs text-slate-400 font-mono pl-4 border-l border-[#1e293b]">
        <span>USER: dalbonjason@gmail.com</span>
        <span class="text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 rounded">LEVEL 5 ROOT</span>
      </div>
    </div>
    <div class="flex items-center space-x-3">
      <button onclick="exportSystemState()" class="px-3 py-1.5 bg-[#1e293b] hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition flex items-center space-x-1.5">
        <span>💾</span>
        <span>Exportar JSON</span>
      </button>
      <button onclick="window.print()" class="px-3 py-1.5 bg-cyan-500 hover:bg-cyan-400 text-black text-xs font-bold rounded-lg shadow-lg shadow-cyan-500/20 transition flex items-center space-x-1.5">
        <span>🖨️</span>
        <span>Reporte PDF</span>
      </button>
    </div>
  </header>

  <!-- Main Application Shell -->
  <div class="flex pt-16 flex-1 min-h-[calc(100vh-4rem)]">
    
    <!-- Sidebar Navigation -->
    <aside class="w-64 bg-[#0a0f1d] border-r border-[#1e293b] fixed left-0 top-16 bottom-0 z-40 hidden lg:flex flex-col justify-between p-4">
      <div class="space-y-6">
        <div>
          <p class="text-[10px] font-mono tracking-wider text-slate-500 uppercase px-3 mb-2">Foundation Modules</p>
          <nav class="space-y-1">
            <button onclick="router.navigate('/master')" id="nav-master" class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#1e293b] hover:text-white transition group active-nav">
              <span class="text-base">📊</span>
              <span>1. Master Dashboard</span>
            </button>
            <button onclick="router.navigate('/projector')" id="nav-projector" class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#1e293b] hover:text-white transition group">
              <span class="text-base">🚀</span>
              <span>2. App Projector</span>
            </button>
            <button onclick="router.navigate('/integration')" id="nav-integration" class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#1e293b] hover:text-white transition group">
              <span class="text-base">🔗</span>
              <span>3. AI Integrations</span>
            </button>
            <button onclick="router.navigate('/automatization')" id="nav-automatization" class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#1e293b] hover:text-white transition group">
              <span class="text-base">⚡</span>
              <span>4. Automatization</span>
            </button>
            <button onclick="router.navigate('/commercial')" id="nav-commercial" class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#1e293b] hover:text-white transition group">
              <span class="text-base">💼</span>
              <span>5. Commercial Suite</span>
            </button>
            <button onclick="router.navigate('/activation')" id="nav-activation" class="w-full flex items-center space-x-3 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-[#1e293b] hover:text-white transition group">
              <span class="text-base">🛡️</span>
              <span>6. Matrix Activation</span>
            </button>
          </nav>
        </div>

        <div>
          <p class="text-[10px] font-mono tracking-wider text-slate-500 uppercase px-3 mb-2">AI Bridge & Services</p>
          <div class="bg-[#0f172a] border border-[#1e293b] rounded-xl p-3 space-y-2">
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-400">Gemini 2.5/3.7</span>
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-400">Claude 3.5 Sonnet</span>
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            </div>
            <div class="flex items-center justify-between text-xs">
              <span class="text-slate-400">Supabase RLS</span>
              <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
            </div>
          </div>
        </div>
      </div>

      <div class="border-t border-[#1e293b] pt-4 text-[11px] text-slate-500 font-mono text-center">
        Created by Jason Dal Bon.<br>All rights reserved.
      </div>
    </aside>

    <!-- Content Workspace Container -->
    <main class="flex-1 lg:pl-64 p-6 lg:p-10 max-w-[1600px]">
      <div id="module-container" class="space-y-6">
        <!-- Injected via SPA Router -->
      </div>
    </main>

  </div>

  <script>
    // Global State Store
    const Store = {
      state: {
        currentModule: 'master',
        user: { email: 'dalbonjason@gmail.com', role: 'Super Admin' },
        projectsCount: 18,
        ideasCount: 47,
        activeChats: 202,
        activationsCount: 12
      },
      listeners: [],
      setState(newState) {
        this.state = { ...this.state, ...newState };
        this.listeners.forEach(cb => cb(this.state));
      },
      subscribe(cb) { this.listeners.push(cb); }
    };

    // Module Templates
    const Modules = {
      master: `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-5 shadow-xl">
            <div class="flex justify-between items-start">
              <div>
                <p class="text-xs font-mono text-slate-400 uppercase">Active Projects</p>
                <h3 class="text-3xl font-extrabold text-white mt-1">18</h3>
              </div>
              <span class="p-2.5 bg-cyan-500/10 text-cyan-400 rounded-xl text-lg">🚀</span>
            </div>
            <div class="mt-4 flex items-center text-xs text-emerald-400 font-medium">
              <span>↑ 3 nuevos este mes</span>
            </div>
          </div>
          <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-5 shadow-xl">
            <div class="flex justify-between items-start">
              <div>
                <p class="text-xs font-mono text-slate-400 uppercase">Innovation Ideas</p>
                <h3 class="text-3xl font-extrabold text-white mt-1">47</h3>
              </div>
              <span class="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl text-lg">💡</span>
            </div>
            <div class="mt-4 flex items-center text-xs text-slate-400">
              <span>Kanban Pipeline Sincronizado</span>
            </div>
          </div>
          <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-5 shadow-xl">
            <div class="flex justify-between items-start">
              <div>
                <p class="text-xs font-mono text-slate-400 uppercase">AI Chats & Prompts</p>
                <h3 class="text-3xl font-extrabold text-white mt-1">202</h3>
              </div>
              <span class="p-2.5 bg-purple-500/10 text-purple-400 rounded-xl text-lg">🤖</span>
            </div>
            <div class="mt-4 flex items-center text-xs text-emerald-400 font-medium">
              <span>Zero Trust API Gate Active</span>
            </div>
          </div>
          <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-5 shadow-xl">
            <div class="flex justify-between items-start">
              <div>
                <p class="text-xs font-mono text-slate-400 uppercase">Matrix Activations</p>
                <h3 class="text-3xl font-extrabold text-white mt-1">12</h3>
              </div>
              <span class="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl text-lg">⚡</span>
            </div>
            <div class="mt-4 flex items-center text-xs text-emerald-400 font-medium">
              <span>Sincronización Total JAE</span>
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div class="lg:col-span-2 bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6">
            <h3 class="text-base font-bold text-white mb-4">Pipeline de Aplicaciones y Estado Operacional</h3>
            <div class="space-y-3">
              <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl flex items-center justify-between">
                <div>
                  <h4 class="text-sm font-bold text-cyan-400">Captain Mercy Aero Companion</h4>
                  <p class="text-xs text-slate-400">Módulos de vuelo OACI y software aeronáutico</p>
                </div>
                <span class="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono rounded-lg">Production</span>
              </div>
              <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl flex items-center justify-between">
                <div>
                  <h4 class="text-sm font-bold text-cyan-400">Fit Cloud Pro & Sportia Suite</h4>
                  <p class="text-xs text-slate-400">Auditoría biomecánica y calistenia ultra-endurance</p>
                </div>
                <span class="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-mono rounded-lg">Testing</span>
              </div>
              <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl flex items-center justify-between">
                <div>
                  <h4 class="text-sm font-bold text-cyan-400">MAMS.V Independent Record Label Suite</h4>
                  <p class="text-xs text-slate-400">Estudio La Casita Azul y masterización a -14 LUFS</p>
                </div>
                <span class="px-2.5 py-1 bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono rounded-lg">Active</span>
              </div>
            </div>
          </div>
          
          <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6 flex flex-col justify-between">
            <div>
              <h3 class="text-base font-bold text-white mb-2">Seguridad & Credenciales</h3>
              <p class="text-xs text-slate-400 mb-4">Firmas criptográficas de acceso maestro vinculadas a la sesión activa.</p>
              <div class="bg-[#020617] border border-[#1e293b] p-3 rounded-xl font-mono text-[11px] text-cyan-300 space-y-1">
                <p>ADMIN: dalbonjason@gmail.com</p>
                <p>LEVEL: 5 ROOT APPROVER</p>
                <p>TOKEN: SHA256-JAE-2026-AUTH</p>
              </div>
            </div>
            <div class="mt-6 pt-4 border-t border-[#1e293b]">
              <span class="text-xs text-slate-400">Estado de Sincronización:</span>
              <p class="text-xs font-bold text-emerald-400 mt-0.5">● Conectado a Google AI Studio</p>
            </div>
          </div>
        </div>
      `,
      projector: `
        <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6">
          <div class="flex justify-between items-center mb-6">
            <div>
              <h2 class="text-xl font-bold text-white">JAE Custom App Projector & Pipeliner</h2>
              <p class="text-xs text-slate-400">Repositorio maestro y kanban de innovación</p>
            </div>
            <button onclick="alert('Nuevo proyecto inicializado')" class="px-4 py-2 bg-cyan-500 text-black font-bold text-xs rounded-xl hover:bg-cyan-400 transition">＋ Crear Aplicación</button>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="bg-[#090d16] border border-[#1e293b] p-4 rounded-xl">
              <h4 class="text-xs font-mono text-slate-400 uppercase mb-3">1. Backlog & Ideas</h4>
              <div class="space-y-2">
                <div class="p-3 bg-[#0f172a] border border-[#1e293b] rounded-lg text-xs">
                  <strong class="text-white block mb-1">AI Bridge Universal Router</strong>
                  <span class="text-slate-400">Enrutamiento automático entre Gemini y Claude</span>
                </div>
              </div>
            </div>
            <div class="bg-[#090d16] border border-[#1e293b] p-4 rounded-xl">
              <h4 class="text-xs font-mono text-slate-400 uppercase mb-3">2. Prototypes & MVPs</h4>
              <div class="space-y-2">
                <div class="p-3 bg-[#0f172a] border border-[#1e293b] rounded-lg text-xs">
                  <strong class="text-white block mb-1">Fit Cloud Pro Extension</strong>
                  <span class="text-slate-400">Auditoría biomecánica de flexiones</span>
                </div>
              </div>
            </div>
            <div class="bg-[#090d16] border border-[#1e293b] p-4 rounded-xl">
              <h4 class="text-xs font-mono text-slate-400 uppercase mb-3">3. Production & Deploy</h4>
              <div class="space-y-2">
                <div class="p-3 bg-[#0f172a] border border-[#1e293b] rounded-lg text-xs">
                  <strong class="text-white block mb-1">MAMS.V Audio Portal</strong>
                  <span class="text-slate-400">Streaming y distribución independiente</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      `,
      integration: `
        <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6">
          <h2 class="text-xl font-bold text-white mb-2">AI Integrations & Bridge Hub</h2>
          <p class="text-xs text-slate-400 mb-6">Orquestación multi-modelo bajo arquitectura Zero Trust con Supabase PostgreSQL y Firebase.</p>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl">
              <h3 class="text-sm font-bold text-cyan-400 mb-1">Google AI Studio (Gemini 2.5/3.7)</h3>
              <p class="text-xs text-slate-400">Procesamiento multimodal y generación de código principal.</p>
            </div>
            <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl">
              <h3 class="text-sm font-bold text-cyan-400 mb-1">Supabase Row Level Security (RLS)</h3>
              <p class="text-xs text-slate-400">Protección de datos por usuario y políticas de aislamiento.</p>
            </div>
          </div>
        </div>
      `,
      automatization: `
        <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6">
          <h2 class="text-xl font-bold text-white mb-2">Automatization & Workflows</h2>
          <p class="text-xs text-slate-400 mb-6">Gestión de tareas programadas, agentes autónomos y webhooks.</p>
          <div class="bg-[#090d16] border border-[#1e293b] p-4 rounded-xl font-mono text-xs text-emerald-400">
            [OK] AI Bridge Workflow Scheduler running on Node 01<br>
            [OK] GitHub Actions CI/CD pipeline synchronized<br>
            [OK] Zero-latency cache ready
          </div>
        </div>
      `,
      commercial: `
        <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6">
          <h2 class="text-xl font-bold text-white mb-2">Commercial Suite & Licensing</h2>
          <p class="text-xs text-slate-400 mb-6">Generador de propuestas comerciales, licencias perpetuas y monetización.</p>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl">
              <h4 class="text-sm font-bold text-amber-400">Enterprise SaaS</h4>
              <p class="text-xs text-slate-400 mt-1">Licenciamiento por grupos en la nube</p>
            </div>
            <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl">
              <h4 class="text-sm font-bold text-cyan-400">MAMS.V Publishing</h4>
              <p class="text-xs text-slate-400 mt-1">Derechos de autor y distribución</p>
            </div>
            <div class="p-4 bg-[#090d16] border border-[#1e293b] rounded-xl">
              <h4 class="text-sm font-bold text-emerald-400">Custom Licitations</h4>
              <p class="text-xs text-slate-400 mt-1">Propuestas técnicas y aeronáuticas</p>
            </div>
          </div>
        </div>
      `,
      activation: `
        <div class="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-6">
          <h2 class="text-xl font-bold text-white mb-2">Matrix Activation & Bundle Creator</h2>
          <p class="text-xs text-slate-400 mb-6">Control total de las 12 activaciones del ecosistema JAE Custom.</p>
          <div class="bg-[#090d16] border border-[#1e293b] p-4 rounded-xl font-mono text-xs text-slate-300 space-y-2">
            <p>✓ 1. Captain Mercy Aero Companion</p>
            <p>✓ 2. Sportia Activación Suite & Fit Cloud Pro</p>
            <p>✓ 3. MAMS.V Álbum Integrado Vol. 1</p>
            <p>✓ 4. JAE Custom AI Bridges Motherboard Router</p>
            <p>✓ 5. Super Gema del Conocimiento (Los Ciclos y Más)</p>
          </div>
        </div>
      `
    };

    // SPA Router
    const router = {
      navigate(route) {
        const mod = route.replace('/', '');
        if (Modules[mod]) {
          document.getElementById('module-container').innerHTML = Modules[mod];
          history.pushState({}, '', route);
          
          // Update active navigation styling
          document.querySelectorAll('aside nav button').forEach(b => b.classList.remove('bg-[#1e293b]', 'text-white'));
          const btn = document.getElementById('nav-' + mod);
          if (btn) btn.classList.add('bg-[#1e293b]', 'text-white');
        }
      },
      loadInitial() {
        const path = window.location.pathname.replace('/', '') || 'master';
        this.navigate('/' + (Modules[path] ? path : 'master'));
      }
    };

    function exportSystemState() {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(Store.state, null, 2));
      const anchor = document.createElement('a');
      anchor.setAttribute("href", dataStr);
      anchor.setAttribute("download", "JAE_Studio_OS_Manifest.json");
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    }

    window.onload = () => {
      router.loadInitial();
    };

    window.addEventListener('popstate', () => {
      router.loadInitial();
    });
  </script>
</body>
</html>
"""

# Save to file
filename = "JAE_Studio_OS_Master_Executable_2026.html"
with open(filename, "w", encoding="utf-8") as f:
    f.write(html_content)

print(f"Generated successfully: {filename}")