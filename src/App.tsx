import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';
import { Toaster } from 'react-hot-toast';
import {
  Buildings,
  ChartLineUp,
  ClipboardText,
  FilePdf,
  GearSix,
  Moon,
  SignOut,
  Sun,
  WifiHigh,
  WifiSlash,
} from '@phosphor-icons/react';
import { DashboardCorporatePage } from './pages/DashboardCorporatePage';
import { GestionPage } from './pages/GestionPage';
import { ReportsPage } from './pages/ReportsPage';
import { EdpPage } from './pages/EdpPage';
import { AjustesPage } from './pages/AjustesPage';
import { LoginPage } from './pages/LoginPage';
import { MOCK_OBRAS, type Obra } from './data/mockObras';
import { supabase } from './lib/supabase';
import { db } from './db/dexie';
import {
  ensureUuid,
  fetchCamionesFromSupabase,
  fetchConductoresFromSupabase,
  fetchConstructorasFromSupabase,
  fetchObrasFromSupabase,
  fetchReportsFromSupabase,
  fetchRolesFromSupabase,
  fetchUsuariosFromSupabase,
  syncReportToSupabase,
  upsertCamionToSupabase,
  upsertConductorToSupabase,
  upsertConstructoraToSupabase,
  upsertObraToSupabase,
  upsertUsuarioProfileToSupabase,
  updateUserFirmaInSupabase,
  type CamionItem,
  type ConductorItem,
  type ConstructoraItem,
  type RoleItem,
  type UsuarioItem,
} from './lib/supabaseData';

const THEME_KEY = 'ltj_theme_mode';
const EMISOR_KEY = 'ltj_emisor_nombre';
type TabId = 'cobranza' | 'reports' | 'edp' | 'obras' | 'ajustes';

const NAV_ITEMS: { id: TabId; label: string; icon: typeof ChartLineUp }[] = [
  { id: 'cobranza', label: 'Cobranza', icon: ChartLineUp },
  { id: 'reports', label: 'Reports', icon: ClipboardText },
  { id: 'edp', label: 'EDP', icon: FilePdf },
  { id: 'obras', label: 'Mantenedores', icon: Buildings },
  { id: 'ajustes', label: 'Ajustes', icon: GearSix },
];

const HEADER_TITLES: Record<TabId, string> = {
  cobranza: 'Resumen de Cobranza',
  reports: 'Registro de Reports',
  edp: 'Emisión de EDP',
  obras: 'Mantenedores',
  ajustes: 'Ajustes del Sistema',
};

export function App() {
  const [activeTab, setActiveTab] = useState<TabId>('cobranza');
  const [openReportSignal, setOpenReportSignal] = useState(0);
  const [obras, setObras] = useState<Obra[]>(MOCK_OBRAS);
  const [constructoras, setConstructoras] = useState<ConstructoraItem[]>([
    { id: 'c1', nombre: 'Constructora EBCO', direccion: 'Av. Apoquindo 4500', personaContacto: 'Claudia Morales', activo: true },
    { id: 'c2', nombre: 'SalfaCorp', direccion: 'Av. Kennedy 5413', personaContacto: 'Rodrigo Díaz', activo: true },
    { id: 'c3', nombre: 'Constructora Ingevec', direccion: 'Av. Vitacura 4380', personaContacto: 'María Soto', activo: true },
  ]);
  const [camiones, setCamiones] = useState<CamionItem[]>([
    { id: 'cam1', patente: 'ABCD-12', marca: 'Hyundai', modelo: 'HD65', tonelaje: '1,8 T', activo: true },
    { id: 'cam2', patente: 'EFGH-34', marca: 'JAC', modelo: 'Urban', tonelaje: '1,8 T', activo: true },
  ]);
  const [conductores, setConductores] = useState<ConductorItem[]>([
    { id: 'cond1', nombre: 'Carlos', apellidos: 'Muñoz', telefono: '+56 9 9123 4567', correo: 'carlos@leontribujuda.cl', activo: true },
    { id: 'cond2', nombre: 'Luis', apellidos: 'Rojas', telefono: '+56 9 8234 5678', correo: 'luis@leontribujuda.cl', activo: true },
  ]);
  const [roles, setRoles] = useState<RoleItem[]>([
    { codigo: 'admin', nombre: 'Administrador' },
  ]);
  const [usuarios, setUsuarios] = useState<UsuarioItem[]>([]);
  const [authUser, setAuthUser] = useState<{
    id?: string;
    email: string;
    nombre?: string;
  } | null>(null);
  const userEmail = authUser?.email ?? null;
  const [installPrompt, setInstallPrompt] = useState<{
    prompt: () => Promise<void>;
    userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
  } | null>(null);

  const [emisorNombre, setEmisorNombre] = useState<string>(() => {
    if (typeof window === 'undefined') return 'Administración LTJ';
    return window.localStorage.getItem(EMISOR_KEY) || 'Administración LTJ';
  });

  const [isTerreno, setIsTerreno] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(THEME_KEY) === 'terreno';
  });

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      if (!u?.email) {
        setAuthUser(null);
        return;
      }
      const metaNombre =
        typeof u.user_metadata?.nombre === 'string' ? u.user_metadata.nombre : undefined;
      setAuthUser({ id: u.id, email: u.email, nombre: metaNombre });
    });
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.all([
      db.obras.toArray(),
      db.constructoras.toArray(),
      db.camiones.toArray(),
      db.conductores.toArray(),
      db.usuarios.toArray(),
    ]).then(([localObras, localConst, localCam, localCond, localUsers]) => {
      if (!active) return;
      if (localObras.length > 0) setObras(localObras);
      if (localConst.length > 0) setConstructoras(localConst);
      if (localCam.length > 0) setCamiones(localCam);
      if (localCond.length > 0) setConductores(localCond);
      if (localUsers.length > 0) setUsuarios(localUsers);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!userEmail) return;
    void Promise.all([
      fetchObrasFromSupabase(),
      fetchConstructorasFromSupabase(),
      fetchCamionesFromSupabase(),
      fetchConductoresFromSupabase(),
      fetchReportsFromSupabase(),
      fetchRolesFromSupabase(),
      fetchUsuariosFromSupabase(),
    ]).then(
      async ([
        remoteObras,
        remoteConst,
        remoteCam,
        remoteCond,
        remoteReports,
        remoteRoles,
        remoteUsers,
      ]) => {
        if (remoteObras && remoteObras.length > 0) {
          await db.obras.clear();
          await db.obras.bulkPut(remoteObras);
          setObras(remoteObras);
        }
        if (remoteConst && remoteConst.length > 0) {
          await db.constructoras.clear();
          await db.constructoras.bulkPut(remoteConst);
          setConstructoras(remoteConst);
        }
        if (remoteCam && remoteCam.length > 0) {
          await db.camiones.clear();
          await db.camiones.bulkPut(remoteCam);
          setCamiones(remoteCam);
        }
        if (remoteCond && remoteCond.length > 0) {
          await db.conductores.clear();
          await db.conductores.bulkPut(remoteCond);
          setConductores(remoteCond);
        }
        if (remoteRoles && remoteRoles.length > 0) {
          setRoles(remoteRoles);
        }
        if (remoteUsers && remoteUsers.length > 0) {
          await db.usuarios.clear();
          await db.usuarios.bulkPut(remoteUsers);
          setUsuarios(remoteUsers);
        }
        if (remoteReports && remoteReports.length > 0) {
          for (const rep of remoteReports) {
            const existing = await db.reports
              .where('numeroReport')
              .equals(rep.numeroReport)
              .first();
            if (existing) {
              await db.reports.put({ ...existing, ...rep, id: existing.id });
            } else {
              await db.reports.add(rep);
            }
          }
        }
      },
    );
  }, [userEmail]);

  useEffect(() => {
    if (!isOnline || !userEmail) return;
    void db.reports
      .where('syncStatus')
      .equals('pending')
      .toArray()
      .then(async (pending) => {
        for (const rep of pending) {
          const remoteId = await syncReportToSupabase(rep);
          if (remoteId) {
            await db.reports.put({ ...rep, remoteId, syncStatus: 'synced' });
          }
        }
      });
  }, [isOnline, userEmail]);

  useEffect(() => {
    const root = document.documentElement;
    if (isTerreno) {
      root.setAttribute('data-theme', 'terreno');
      window.localStorage.setItem(THEME_KEY, 'terreno');
    } else {
      root.removeAttribute('data-theme');
      window.localStorage.setItem(THEME_KEY, 'dark');
    }
  }, [isTerreno]);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    if (!userEmail) return;
    const INACTIVITY_MS = 15 * 60 * 1000;
    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (supabase) void supabase.auth.signOut();
        setAuthUser(null);
        setActiveTab('cobranza');
      }, INACTIVITY_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart'] as const;
    events.forEach((ev) => window.addEventListener(ev, resetTimer));
    resetTimer();
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [userEmail]);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(
        e as unknown as {
          prompt: () => Promise<void>;
          userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
        },
      );
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setInstallPrompt(null);
  };

  const handleSaveObra = (saved: Obra) => {
    const withUuid: Obra = { ...saved, id: ensureUuid(saved.id) };
    void db.obras.put(withUuid);
    const parent = constructoras.find((c) => c.nombre === withUuid.constructora);
    if (parent && isOnline) {
      void upsertObraToSupabase(withUuid, parent.id);
    }
    setObras((prev) => {
      const exists = prev.some((o) => o.id === withUuid.id);
      return exists ? prev.map((o) => (o.id === withUuid.id ? withUuid : o)) : [withUuid, ...prev];
    });
  };

  const handleSaveEmisor = (nombre: string) => {
    setEmisorNombre(nombre);
    window.localStorage.setItem(EMISOR_KEY, nombre);
  };

  const saveEntity = <T extends { id: string }>(
    setter: Dispatch<SetStateAction<T[]>>,
    table: { put: (item: T) => Promise<unknown> },
    item: T,
    remoteSync?: (normalized: T) => Promise<boolean>,
  ) => {
    const normalized: T = { ...item, id: ensureUuid(item.id) };
    void table.put(normalized);
    if (remoteSync && isOnline) {
      void remoteSync(normalized);
    }
    setter((prev) => {
      const exists = prev.some((x) => x.id === normalized.id);
      return exists ? prev.map((x) => (x.id === normalized.id ? normalized : x)) : [normalized, ...prev];
    });
  };

  if (supabase && !userEmail) {
    return (
      <LoginPage
        onLoginSuccess={(u) => {
          setActiveTab('cobranza');
          setAuthUser(u);
        }}
        canInstallPwa={Boolean(installPrompt)}
        onInstallPwa={() => void handleInstallPwa()}
      />
    );
  }

  const matchedProfile = usuarios.find(
    (u) => (authUser?.id && u.id === authUser.id) || (userEmail && u.correo === userEmail),
  );
  const usuarioActivo =
    (matchedProfile
      ? [matchedProfile.nombre, matchedProfile.apellido].filter(Boolean).join(' ')
      : authUser?.nombre) || 'Administrador';
  const userFirmaDataUrl = matchedProfile?.firmaDataUrl ?? '';

  const handleSaveUserFirma = async (firmaDataUrl: string): Promise<boolean> => {
    const clean = firmaDataUrl.trim();
    const targetId = matchedProfile?.id ?? authUser?.id;
    if (!targetId) return false;

    if (matchedProfile) {
      const updated: UsuarioItem = {
        ...matchedProfile,
        firmaDataUrl: clean || undefined,
      };
      setUsuarios((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      await db.usuarios.put(updated);
    }

    if (!isOnline) return false;
    return updateUserFirmaInSupabase(targetId, clean || null);
  };

  const handleLogout = () => {
    if (supabase) void supabase.auth.signOut();
    setAuthUser(null);
    setActiveTab('cobranza');
  };

  return (
    <div className="min-h-screen lg:flex">
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: 'var(--surface-container-high)',
            color: 'var(--on-surface)',
            border: '1px solid var(--outline)',
            fontSize: '12px',
            fontWeight: 600,
          },
        }}
      />

      {/* Sidebar Corporativo (Escritorio) */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-[var(--outline-variant)] lg:bg-[var(--surface-container-low)]">
        <div className="flex items-center gap-3 border-b border-[var(--outline-variant)] px-5 py-4">
          <img
            src="/lion-mark.svg"
            alt="Logo León Tribu de Judá"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div>
            <p className="text-sm font-bold tracking-tight text-[var(--on-surface)]">
              LTJ APP
            </p>
            <p className="text-[11px] text-[var(--on-surface-variant)]">
              León Tribu de Judá
            </p>
          </div>
        </div>

        <nav aria-label="Navegación escritorio" className="flex-1 space-y-1 px-3 py-4">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--primary-container)] font-bold text-[var(--primary)]'
                    : 'text-[var(--on-surface-variant)] hover:bg-[var(--surface-container)] hover:text-[var(--on-surface)]'
                }`}
              >
                <Icon size={18} weight={active ? 'fill' : 'regular'} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="space-y-3 border-t border-[var(--outline-variant)] p-4">
          <div className="flex items-center gap-2 text-xs text-[var(--on-surface-variant)]">
            {isOnline ? (
              <WifiHigh size={15} weight="bold" className="text-[var(--success)]" />
            ) : (
              <WifiSlash size={15} weight="bold" className="text-[var(--warning)]" />
            )}
            <span>{isOnline ? 'En línea' : 'Sin conexión'}</span>
          </div>

          {userEmail && (
            <p className="truncate text-xs font-medium text-[var(--on-surface)]" title={usuarioActivo}>
              {usuarioActivo}
            </p>
          )}

          <button
            type="button"
            onClick={() => setIsTerreno((prev) => !prev)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] bg-[var(--surface-container)] px-3 py-2 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
          >
            {isTerreno ? <Moon size={15} weight="bold" /> : <Sun size={15} weight="bold" />}
            <span>{isTerreno ? 'Oscuro M3' : 'Modo Terreno'}</span>
          </button>

          {userEmail && (
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--outline)] px-3 py-2 text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-container)]"
            >
              <SignOut size={15} weight="bold" />
              <span>Cerrar sesión</span>
            </button>
          )}
        </div>
      </aside>

      {/* Contenido Principal */}
      <div className="flex-1 lg:pl-64">
        {/* Topbar Corporativa (Escritorio) */}
        <header className="hidden lg:sticky lg:top-0 lg:z-20 lg:flex lg:items-center lg:justify-between lg:border-b lg:border-[var(--outline-variant)] lg:bg-[var(--surface)] lg:px-8 lg:py-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--on-surface)]">
              {HEADER_TITLES[activeTab]}
            </h1>
          </div>
        </header>

        {/* Topbar Móvil */}
        {activeTab !== 'cobranza' && (
          <header className="sticky top-0 z-20 border-b border-[var(--outline-variant)] bg-[var(--surface)] lg:hidden">
            <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <img
                  src="/lion-mark.svg"
                  alt="Logo LTJ"
                  className="h-8 w-8 shrink-0 object-contain"
                />
                <h1 className="text-base font-bold tracking-tight text-[var(--on-surface)]">
                  {NAV_ITEMS.find((n) => n.id === activeTab)?.label}
                </h1>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsTerreno((prev) => !prev)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--outline)] bg-[var(--surface-container)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)]"
                >
                  {isTerreno ? 'Oscuro M3' : 'Modo Terreno'}
                </button>
                {userEmail && (
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Cerrar sesión"
                    className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[var(--outline)] text-[var(--danger)] hover:bg-[var(--danger-container)]"
                  >
                    <SignOut size={16} weight="bold" />
                  </button>
                )}
              </div>
            </div>
          </header>
        )}

        <div className="pb-24 lg:pb-10">
          {activeTab === 'cobranza' && (
            <DashboardCorporatePage
              isTerreno={isTerreno}
              onToggleTerreno={() => setIsTerreno((prev) => !prev)}
              isOnline={isOnline}
              onNewReport={() => {
                setActiveTab('reports');
                setOpenReportSignal((n) => n + 1);
              }}
              emisorNombre={emisorNombre}
              usuario={usuarioActivo}
              onLogout={userEmail ? handleLogout : undefined}
            />
          )}
          {activeTab === 'reports' && (
            <ReportsPage
              obras={obras.filter((o) => o.activa)}
              conductores={conductores.filter((c) => c.activo)}
              camiones={camiones.filter((c) => c.activo)}
              isOnline={isOnline}
              usuario={usuarioActivo}
              userFirmaDataUrl={userFirmaDataUrl}
              openCreateSignal={openReportSignal}
              onConsumeCreateSignal={() => setOpenReportSignal(0)}
            />
          )}
          {activeTab === 'edp' && (
            <EdpPage
              obras={obras.filter((o) => o.activa)}
              emisorNombre={emisorNombre}
              usuario={usuarioActivo}
            />
          )}
          {activeTab === 'obras' && (
            <GestionPage
              usuario={usuarioActivo}
              obras={obras}
              onSaveObra={handleSaveObra}
              constructoras={constructoras}
              onSaveConstructora={(item) =>
                saveEntity(setConstructoras, db.constructoras, item, upsertConstructoraToSupabase)
              }
              conductores={conductores}
              onSaveConductor={(item) =>
                saveEntity(setConductores, db.conductores, item, upsertConductorToSupabase)
              }
              camiones={camiones}
              onSaveCamion={(item) =>
                saveEntity(setCamiones, db.camiones, item, upsertCamionToSupabase)
              }
              usuarios={usuarios}
              roles={roles}
              onSaveUsuario={(item) =>
                saveEntity(setUsuarios, db.usuarios, item, upsertUsuarioProfileToSupabase)
              }
            />
          )}
          {activeTab === 'ajustes' && (
            <AjustesPage
              emisorNombre={emisorNombre}
              onSaveEmisor={handleSaveEmisor}
              userFirmaDataUrl={userFirmaDataUrl}
              onSaveUserFirma={handleSaveUserFirma}
              usuario={usuarioActivo}
            />
          )}
        </div>
      </div>

      {/* Navegación Inferior (Solo Móvil PWA) */}
      <nav
        aria-label="Navegación principal"
        className="fixed right-0 bottom-0 left-0 z-20 border-t border-[var(--outline-variant)] bg-[var(--surface-container-low)] lg:hidden"
      >
        <div className="grid grid-cols-5 gap-1 px-1.5 py-1.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-bold transition-colors ${
                  active
                    ? 'bg-[var(--primary-container)] text-[var(--primary)]'
                    : 'text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]'
                }`}
              >
                <Icon size={18} weight={active ? 'fill' : 'regular'} />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export default App;
