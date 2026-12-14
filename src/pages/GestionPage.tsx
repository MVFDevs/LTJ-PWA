import { useState, type FormEvent } from 'react';
import {
  Buildings,
  PencilSimple,
  Plus,
  Power,
  ShieldCheck,
  Truck,
  User,
  WarningCircle,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { ObrasPage } from './ObrasPage';
import { UntitledModal } from '../components/UntitledModal';
import type { Obra } from '../data/mockObras';
import {
  createAuthUsuarioInSupabase,
  type CamionItem,
  type ConductorItem,
  type ConstructoraItem,
  type RoleItem,
  type UsuarioItem,
} from '../lib/supabaseData';
import { logAudit } from '../db/auditLog';

interface GestionPageProps {
  usuario: string;
  obras: Obra[];
  onSaveObra: (obra: Obra) => void;
  constructoras: ConstructoraItem[];
  onSaveConstructora: (item: ConstructoraItem) => void;
  conductores: ConductorItem[];
  onSaveConductor: (item: ConductorItem) => void;
  camiones: CamionItem[];
  onSaveCamion: (item: CamionItem) => void;
  usuarios: UsuarioItem[];
  roles: RoleItem[];
  onSaveUsuario: (item: UsuarioItem) => void;
}

type SubTab = 'constructoras' | 'obras' | 'conductores' | 'camiones' | 'usuarios';

export function GestionPage({
  usuario,
  obras,
  onSaveObra,
  constructoras,
  onSaveConstructora,
  conductores,
  onSaveConductor,
  camiones,
  onSaveCamion,
  usuarios,
  roles,
  onSaveUsuario,
}: GestionPageProps) {
  const [subTab, setSubTab] = useState<SubTab>('constructoras');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<
    | { kind: 'constructoras'; item: ConstructoraItem }
    | { kind: 'conductores'; item: ConductorItem }
    | { kind: 'camiones'; item: CamionItem }
    | { kind: 'usuarios'; item: UsuarioItem }
    | null
  >(null);

  const [constructoraForm, setConstructoraForm] = useState({
    nombre: '',
    direccion: '',
    personaContacto: '',
    activo: true,
  });

  const [conductorForm, setConductorForm] = useState({
    nombre: '',
    apellidos: '',
    telefono: '',
    correo: '',
    activo: true,
  });

  const [camionForm, setCamionForm] = useState({
    patente: '',
    marca: '',
    modelo: '',
    tonelaje: '1,8 T',
    activo: true,
  });

  const [usuarioForm, setUsuarioForm] = useState({
    nombre: '',
    apellido: '',
    correo: '',
    rolCodigo: roles[0]?.codigo ?? 'admin',
    password: '',
    activo: true,
  });

  const requestToggleConstructora = (c: ConstructoraItem) => {
    if (c.activo) {
      const hasObras = obras.some((o) => o.constructora === c.nombre);
      if (hasObras) {
        toast.error(
          `No se puede desactivar "${c.nombre}": tiene obras asociadas.`,
        );
        return;
      }
      setConfirmDeactivate({ kind: 'constructoras', item: c });
      return;
    }
    const next = { ...c, activo: true };
    onSaveConstructora(next);
    void logAudit({
      usuario,
      accion: 'Reactivación',
      entidad: 'Constructoras',
      detalle: `${c.nombre}: Inactiva → Activa`,
    });
    toast.success(`Constructora "${c.nombre}" reactivada.`);
  };

  const executeConfirmDeactivate = () => {
    if (!confirmDeactivate) return;
    if (confirmDeactivate.kind === 'constructoras') {
      const c = confirmDeactivate.item;
      onSaveConstructora({ ...c, activo: false });
      void logAudit({
        usuario,
        accion: 'Desactivación',
        entidad: 'Constructoras',
        detalle: `${c.nombre}: Activa → Inactiva`,
      });
      toast.success(`Constructora "${c.nombre}" desactivada.`);
    } else if (confirmDeactivate.kind === 'conductores') {
      const cond = confirmDeactivate.item;
      const fullName = [cond.nombre, cond.apellidos].filter(Boolean).join(' ');
      onSaveConductor({ ...cond, activo: false });
      void logAudit({
        usuario,
        accion: 'Desactivación',
        entidad: 'Conductores',
        detalle: `${fullName}: Activo → Inactivo`,
      });
      toast.success(`Conductor "${fullName}" desactivado.`);
    } else if (confirmDeactivate.kind === 'camiones') {
      const cam = confirmDeactivate.item;
      onSaveCamion({ ...cam, activo: false });
      void logAudit({
        usuario,
        accion: 'Desactivación',
        entidad: 'Camiones',
        detalle: `${cam.patente}: Activo → Inactivo`,
      });
      toast.success(`Camión "${cam.patente}" desactivado.`);
    } else {
      const u = confirmDeactivate.item;
      const fullName = [u.nombre, u.apellido].filter(Boolean).join(' ');
      onSaveUsuario({ ...u, activo: false });
      void logAudit({
        usuario,
        accion: 'Desactivación',
        entidad: 'Usuarios',
        detalle: `${fullName}: Activo → Inactivo`,
      });
      toast.success(`Usuario "${fullName}" desactivado.`);
    }
    setConfirmDeactivate(null);
  };

  const openCreateModal = () => {
    setEditingId(null);
    setConstructoraForm({ nombre: '', direccion: '', personaContacto: '', activo: true });
    setConductorForm({ nombre: '', apellidos: '', telefono: '', correo: '', activo: true });
    setCamionForm({ patente: '', marca: '', modelo: '', tonelaje: '1,8 T', activo: true });
    setUsuarioForm({
      nombre: '',
      apellido: '',
      correo: '',
      rolCodigo: roles[0]?.codigo ?? 'admin',
      password: '',
      activo: true,
    });
    setModalOpen(true);
  };

  const handleSubmitModal = async (e: FormEvent) => {
    e.preventDefault();

    if (subTab === 'constructoras') {
      const nombre = constructoraForm.nombre.trim();
      if (!nombre) return;
      const saved: ConstructoraItem = {
        id: editingId ?? `const-${Date.now()}`,
        nombre,
        direccion: constructoraForm.direccion.trim() || undefined,
        personaContacto: constructoraForm.personaContacto.trim() || undefined,
        activo: constructoraForm.activo,
      };
      onSaveConstructora(saved);
      await logAudit({
        usuario,
        accion: editingId ? 'Modificación' : 'Creación',
        entidad: 'Constructoras',
        detalle: `${nombre}${saved.personaContacto ? ` · Contacto: ${saved.personaContacto}` : ''}`,
      });
      toast.success(
        editingId ? `Constructora "${nombre}" actualizada.` : `Constructora "${nombre}" creada.`,
      );
      setModalOpen(false);
      return;
    }

    if (subTab === 'conductores') {
      const nombre = conductorForm.nombre.trim();
      if (!nombre) return;
      const saved: ConductorItem = {
        id: editingId ?? `cond-${Date.now()}`,
        nombre,
        apellidos: conductorForm.apellidos.trim() || undefined,
        telefono: conductorForm.telefono.trim() || undefined,
        correo: conductorForm.correo.trim() || undefined,
        activo: conductorForm.activo,
      };
      onSaveConductor(saved);
      const fullName = [saved.nombre, saved.apellidos].filter(Boolean).join(' ');
      await logAudit({
        usuario,
        accion: editingId ? 'Modificación' : 'Creación',
        entidad: 'Conductores',
        detalle: `${fullName}${saved.telefono ? ` · ${saved.telefono}` : ''}`,
      });
      toast.success(
        editingId ? `Conductor "${fullName}" actualizado.` : `Conductor "${fullName}" creado.`,
      );
      setModalOpen(false);
      return;
    }

    if (subTab === 'camiones') {
      const patente = camionForm.patente.trim().toUpperCase();
      if (!patente) return;
      const saved: CamionItem = {
        id: editingId ?? `cam-${Date.now()}`,
        patente,
        marca: camionForm.marca.trim() || undefined,
        modelo: camionForm.modelo.trim() || undefined,
        tonelaje: camionForm.tonelaje.trim() || undefined,
        activo: camionForm.activo,
      };
      onSaveCamion(saved);
      await logAudit({
        usuario,
        accion: editingId ? 'Modificación' : 'Creación',
        entidad: 'Camiones',
        detalle: `${patente} (${[saved.marca, saved.modelo, saved.tonelaje].filter(Boolean).join(' ')})`,
      });
      toast.success(
        editingId ? `Camión "${patente}" actualizado.` : `Camión "${patente}" creado.`,
      );
      setModalOpen(false);
      return;
    }

    if (subTab === 'usuarios') {
      const nombre = usuarioForm.nombre.trim();
      const apellido = usuarioForm.apellido.trim();
      const correo = usuarioForm.correo.trim();
      if (!nombre || !apellido) return;
      const fullName = `${nombre} ${apellido}`.trim();

      if (editingId) {
        const saved: UsuarioItem = {
          id: editingId,
          nombre,
          apellido,
          correo,
          rolCodigo: usuarioForm.rolCodigo,
          activo: usuarioForm.activo,
        };
        onSaveUsuario(saved);
        await logAudit({
          usuario,
          accion: 'Modificación',
          entidad: 'Usuarios',
          detalle: `${fullName} · Perfil: ${usuarioForm.rolCodigo}`,
        });
        toast.success(`Usuario "${fullName}" actualizado.`);
        setModalOpen(false);
        return;
      }

      if (!correo || usuarioForm.password.length < 6) {
        toast.error('Ingresa correo válido y contraseña de al menos 6 caracteres.');
        return;
      }

      const { id: authId, error: authErr } = await createAuthUsuarioInSupabase({
        correo,
        password: usuarioForm.password,
        nombre,
        apellido,
        rolCodigo: usuarioForm.rolCodigo,
      });

      if (authErr) {
        toast.error(`Error al crear usuario: ${authErr}`);
        return;
      }

      const saved: UsuarioItem = {
        id: authId ?? crypto.randomUUID(),
        nombre,
        apellido,
        correo,
        rolCodigo: usuarioForm.rolCodigo,
        activo: true,
      };
      onSaveUsuario(saved);
      await logAudit({
        usuario,
        accion: 'Creación',
        entidad: 'Usuarios',
        detalle: `${fullName} · Perfil: ${usuarioForm.rolCodigo}`,
      });
      toast.success(`Usuario "${fullName}" creado.`);
      setModalOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pt-5 pb-28">
      <div className="mb-5 flex flex-wrap gap-2">
        {(
          [
            ['constructoras', 'Constructoras'],
            ['obras', 'Obras'],
            ['conductores', 'Conductores'],
            ['camiones', 'Camiones'],
            ['usuarios', 'Usuarios'],
          ] as [SubTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setSubTab(id);
              setModalOpen(false);
            }}
            className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-bold transition-colors ${
              subTab === id
                ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                : 'border border-[var(--outline)] bg-[var(--surface-container)] text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {subTab === 'obras' ? (
        <div className="-mx-4 -mt-5">
          <ObrasPage
            obras={obras}
            constructoras={constructoras}
            onSaveObra={onSaveObra}
            usuario={usuario}
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--on-surface)]">
                {subTab === 'constructoras'
                  ? 'Mantenedor de Constructoras'
                  : subTab === 'conductores'
                    ? 'Mantenedor de Conductores'
                    : subTab === 'camiones'
                      ? 'Mantenedor de Camiones'
                      : 'Mantenedor de Usuarios'}
              </h2>
              <p className="text-xs text-[var(--on-surface-variant)]">
                {subTab === 'constructoras'
                  ? 'Empresas mandantes, dirección y contacto principal'
                  : subTab === 'conductores'
                    ? 'Conductores con datos de contacto'
                    : subTab === 'camiones'
                      ? 'Flota disponible con patente, marca, modelo y tonelaje'
                      : 'Usuarios habilitados y perfiles de acceso'}
              </p>
            </div>

            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
            >
              <Plus size={16} weight="bold" />
              {subTab === 'constructoras'
                ? 'Nueva constructora'
                : subTab === 'conductores'
                  ? 'Nuevo conductor'
                  : subTab === 'camiones'
                    ? 'Nuevo camión'
                    : 'Nuevo usuario'}
            </button>
          </div>

          <ul className="divide-y divide-[var(--outline-variant)] rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)]">
            {subTab === 'constructoras' &&
              constructoras.map((c) => (
                <li
                  key={c.id}
                  className={`flex flex-wrap items-center justify-between gap-2 p-4 ${
                    c.activo ? '' : 'opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Buildings size={18} className="mt-0.5 text-[var(--primary)]" />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[var(--on-surface)]">{c.nombre}</p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            c.activo
                              ? 'bg-[var(--success-container)] text-[var(--success)]'
                              : 'bg-[var(--danger-container)] text-[var(--danger)]'
                          }`}
                        >
                          {c.activo ? 'Activa' : 'Inactiva'}
                        </span>
                      </div>
                      {(c.direccion || c.personaContacto) && (
                        <p className="text-xs text-[var(--on-surface-variant)]">
                          {[c.direccion, c.personaContacto].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(c.id);
                        setConstructoraForm({
                          nombre: c.nombre,
                          direccion: c.direccion ?? '',
                          personaContacto: c.personaContacto ?? '',
                          activo: c.activo,
                        });
                        setModalOpen(true);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)]"
                    >
                      <PencilSimple size={14} />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => requestToggleConstructora(c)}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium ${
                        c.activo ? 'text-[var(--warning)]' : 'text-[var(--success)]'
                      }`}
                    >
                      <Power size={14} />
                      {c.activo ? 'Desactivar' : 'Reactivar'}
                    </button>
                  </div>
                </li>
              ))}

            {subTab === 'conductores' &&
              conductores.map((cond) => {
                const fullName = [cond.nombre, cond.apellidos].filter(Boolean).join(' ');
                return (
                  <li
                    key={cond.id}
                    className={`flex flex-wrap items-center justify-between gap-2 p-4 ${
                      cond.activo ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <User size={18} className="mt-0.5 text-[var(--primary)]" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[var(--on-surface)]">{fullName}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              cond.activo
                                ? 'bg-[var(--success-container)] text-[var(--success)]'
                                : 'bg-[var(--danger-container)] text-[var(--danger)]'
                            }`}
                          >
                            {cond.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                        {(cond.telefono || cond.correo) && (
                          <p className="text-xs text-[var(--on-surface-variant)]">
                            {[cond.telefono, cond.correo].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cond.id);
                          setConductorForm({
                            nombre: cond.nombre,
                            apellidos: cond.apellidos ?? '',
                            telefono: cond.telefono ?? '',
                            correo: cond.correo ?? '',
                            activo: cond.activo,
                          });
                          setModalOpen(true);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)]"
                      >
                        <PencilSimple size={14} />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (cond.activo) {
                            setConfirmDeactivate({ kind: 'conductores', item: cond });
                            return;
                          }
                          const next = { ...cond, activo: true };
                          onSaveConductor(next);
                          void logAudit({
                            usuario,
                            accion: 'Reactivación',
                            entidad: 'Conductores',
                            detalle: `${fullName}: Inactivo → Activo`,
                          });
                          toast.success(`Conductor "${fullName}" reactivado.`);
                        }}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium ${
                          cond.activo ? 'text-[var(--warning)]' : 'text-[var(--success)]'
                        }`}
                      >
                        <Power size={14} />
                        {cond.activo ? 'Desactivar' : 'Reactivar'}
                      </button>
                    </div>
                  </li>
                );
              })}

            {subTab === 'camiones' &&
              camiones.map((cam) => (
                <li
                  key={cam.id}
                  className={`flex flex-wrap items-center justify-between gap-2 p-4 ${
                    cam.activo ? '' : 'opacity-60'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Truck size={18} className="mt-0.5 text-[var(--primary)]" />
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-[var(--on-surface)] tabular-nums">
                          {cam.patente}
                        </p>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            cam.activo
                              ? 'bg-[var(--success-container)] text-[var(--success)]'
                              : 'bg-[var(--danger-container)] text-[var(--danger)]'
                          }`}
                        >
                          {cam.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--on-surface-variant)]">
                        {[cam.marca, cam.modelo, cam.tonelaje].filter(Boolean).join(' · ') ||
                          'Sin detalles adicionales'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(cam.id);
                        setCamionForm({
                          patente: cam.patente,
                          marca: cam.marca ?? '',
                          modelo: cam.modelo ?? '',
                          tonelaje: cam.tonelaje ?? '',
                          activo: cam.activo,
                        });
                        setModalOpen(true);
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)]"
                    >
                      <PencilSimple size={14} />
                      Editar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (cam.activo) {
                          setConfirmDeactivate({ kind: 'camiones', item: cam });
                          return;
                        }
                        const next = { ...cam, activo: true };
                        onSaveCamion(next);
                        void logAudit({
                          usuario,
                          accion: 'Reactivación',
                          entidad: 'Camiones',
                          detalle: `${cam.patente}: Inactivo → Activo`,
                        });
                        toast.success(`Camión "${cam.patente}" reactivado.`);
                      }}
                      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium ${
                        cam.activo ? 'text-[var(--warning)]' : 'text-[var(--success)]'
                      }`}
                    >
                      <Power size={14} />
                      {cam.activo ? 'Desactivar' : 'Reactivar'}
                    </button>
                  </div>
                </li>
              ))}

            {subTab === 'usuarios' &&
              usuarios.map((u) => {
                const fullName = [u.nombre, u.apellido].filter(Boolean).join(' ');
                const roleLabel =
                  roles.find((r) => r.codigo === u.rolCodigo)?.nombre ?? 'Administrador';
                return (
                  <li
                    key={u.id}
                    className={`flex flex-wrap items-center justify-between gap-2 p-4 ${
                      u.activo ? '' : 'opacity-60'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <ShieldCheck size={18} className="mt-0.5 text-[var(--primary)]" />
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-bold text-[var(--on-surface)]">{fullName}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              u.activo
                                ? 'bg-[var(--success-container)] text-[var(--success)]'
                                : 'bg-[var(--danger-container)] text-[var(--danger)]'
                            }`}
                          >
                            {u.activo ? 'Activo' : 'Inactivo'}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--on-surface-variant)]">
                          Perfil: {roleLabel}
                          {u.correo ? ` · ${u.correo}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(u.id);
                          setUsuarioForm({
                            nombre: u.nombre,
                            apellido: u.apellido,
                            correo: u.correo,
                            rolCodigo: u.rolCodigo,
                            password: '',
                            activo: u.activo,
                          });
                          setModalOpen(true);
                        }}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)]"
                      >
                        <PencilSimple size={14} />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (u.activo) {
                            setConfirmDeactivate({ kind: 'usuarios', item: u });
                            return;
                          }
                          const next = { ...u, activo: true };
                          onSaveUsuario(next);
                          void logAudit({
                            usuario,
                            accion: 'Reactivación',
                            entidad: 'Usuarios',
                            detalle: `${fullName}: Inactivo → Activo`,
                          });
                          toast.success(`Usuario "${fullName}" reactivado.`);
                        }}
                        className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium ${
                          u.activo ? 'text-[var(--warning)]' : 'text-[var(--success)]'
                        }`}
                      >
                        <Power size={14} />
                        {u.activo ? 'Desactivar' : 'Reactivar'}
                      </button>
                    </div>
                  </li>
                );
              })}
          </ul>
        </div>
      )}

      <UntitledModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`${editingId ? 'Editar' : 'Nuevo'} ${
          subTab === 'constructoras'
            ? 'constructora'
            : subTab === 'conductores'
              ? 'conductor'
              : subTab === 'camiones'
                ? 'camión'
                : 'usuario'
        }`}
        icon={
          subTab === 'constructoras' ? (
            <Buildings size={20} weight="duotone" />
          ) : subTab === 'conductores' ? (
            <User size={20} weight="duotone" />
          ) : subTab === 'camiones' ? (
            <Truck size={20} weight="duotone" />
          ) : (
            <ShieldCheck size={20} weight="duotone" />
          )
        }
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmitModal} className="space-y-4">
          {subTab === 'constructoras' && (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Nombre de la constructora</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={constructoraForm.nombre}
                  onChange={(e) =>
                    setConstructoraForm((f) => ({ ...f, nombre: e.target.value }))
                  }
                  placeholder="Ej. Constructora EBCO"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Dirección</span>
                <input
                  type="text"
                  value={constructoraForm.direccion}
                  onChange={(e) =>
                    setConstructoraForm((f) => ({ ...f, direccion: e.target.value }))
                  }
                  placeholder="Ej. Av. Apoquindo 4500, Las Condes"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Persona de contacto</span>
                <input
                  type="text"
                  value={constructoraForm.personaContacto}
                  onChange={(e) =>
                    setConstructoraForm((f) => ({ ...f, personaContacto: e.target.value }))
                  }
                  placeholder="Ej. Claudia Morales"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
            </div>
          )}

          {subTab === 'conductores' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Nombre</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={conductorForm.nombre}
                  onChange={(e) =>
                    setConductorForm((f) => ({ ...f, nombre: e.target.value }))
                  }
                  placeholder="Ej. Carlos"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Apellidos</span>
                <input
                  type="text"
                  value={conductorForm.apellidos}
                  onChange={(e) =>
                    setConductorForm((f) => ({ ...f, apellidos: e.target.value }))
                  }
                  placeholder="Ej. Muñoz Rojas"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Teléfono</span>
                <input
                  type="tel"
                  value={conductorForm.telefono}
                  onChange={(e) =>
                    setConductorForm((f) => ({ ...f, telefono: e.target.value }))
                  }
                  placeholder="Ej. +56 9 9123 4567"
                  className="w-full px-3 py-2 text-sm tabular-nums"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Correo electrónico</span>
                <input
                  type="email"
                  value={conductorForm.correo}
                  onChange={(e) =>
                    setConductorForm((f) => ({ ...f, correo: e.target.value }))
                  }
                  placeholder="carlos@leontribujuda.cl"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
            </div>
          )}

          {subTab === 'camiones' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Patente</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={camionForm.patente}
                  onChange={(e) => setCamionForm((f) => ({ ...f, patente: e.target.value }))}
                  placeholder="ABCD-12"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Marca</span>
                <input
                  type="text"
                  value={camionForm.marca}
                  onChange={(e) => setCamionForm((f) => ({ ...f, marca: e.target.value }))}
                  placeholder="Ej. Hyundai"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Modelo</span>
                <input
                  type="text"
                  value={camionForm.modelo}
                  onChange={(e) => setCamionForm((f) => ({ ...f, modelo: e.target.value }))}
                  placeholder="Ej. HD65"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Tonelaje</span>
                <input
                  type="text"
                  value={camionForm.tonelaje}
                  onChange={(e) => setCamionForm((f) => ({ ...f, tonelaje: e.target.value }))}
                  placeholder="1,8 T"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
            </div>
          )}

          {subTab === 'usuarios' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Nombre</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={usuarioForm.nombre}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, nombre: e.target.value }))}
                  placeholder="Ej. César"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Apellido</span>
                <input
                  type="text"
                  required
                  value={usuarioForm.apellido}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, apellido: e.target.value }))}
                  placeholder="Ej. Palma"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Correo electrónico</span>
                <input
                  type="email"
                  required={!editingId}
                  disabled={Boolean(editingId)}
                  value={usuarioForm.correo}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, correo: e.target.value }))}
                  placeholder="usuario@leontribujuda.cl"
                  className="w-full px-3 py-2 text-sm disabled:opacity-60"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Perfil</span>
                <select
                  value={usuarioForm.rolCodigo}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, rolCodigo: e.target.value }))}
                  className="w-full px-3 py-2 text-sm"
                >
                  {roles.map((r) => (
                    <option key={r.codigo} value={r.codigo}>
                      {r.nombre}
                    </option>
                  ))}
                </select>
              </label>
              {!editingId && (
                <label className="text-xs font-medium text-[var(--on-surface-variant)] sm:col-span-2">
                  <span>Contraseña inicial</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={usuarioForm.password}
                    onChange={(e) => setUsuarioForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3 py-2 text-sm"
                  />
                </label>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
            >
              Guardar
            </button>
          </div>
        </form>
      </UntitledModal>

      <UntitledModal
        isOpen={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        title="Confirmar desactivación"
        subtitle="El registro quedará inactivo y no aparecerá en nuevos formularios"
        icon={<WarningCircle size={20} weight="duotone" />}
      >
        {confirmDeactivate && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--on-surface)]">
              ¿Seguro que deseas desactivar{' '}
              <strong>
                {confirmDeactivate.kind === 'constructoras'
                  ? confirmDeactivate.item.nombre
                  : confirmDeactivate.kind === 'conductores'
                    ? [confirmDeactivate.item.nombre, confirmDeactivate.item.apellidos]
                        .filter(Boolean)
                        .join(' ')
                    : confirmDeactivate.kind === 'usuarios'
                      ? [confirmDeactivate.item.nombre, confirmDeactivate.item.apellido]
                          .filter(Boolean)
                          .join(' ')
                      : confirmDeactivate.item.patente}
              </strong>
              ?
            </p>
            {subTab === 'usuarios' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Nombre</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={usuarioForm.nombre}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, nombre: e.target.value }))}
                  placeholder="Ej. César"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Apellido</span>
                <input
                  type="text"
                  required
                  value={usuarioForm.apellido}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, apellido: e.target.value }))}
                  placeholder="Ej. Palma"
                  className="w-full px-3 py-2 text-sm"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Correo electrónico</span>
                <input
                  type="email"
                  required={!editingId}
                  disabled={Boolean(editingId)}
                  value={usuarioForm.correo}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, correo: e.target.value }))}
                  placeholder="usuario@leontribujuda.cl"
                  className="w-full px-3 py-2 text-sm disabled:opacity-60"
                />
              </label>
              <label className="text-xs font-medium text-[var(--on-surface-variant)]">
                <span>Perfil</span>
                <select
                  value={usuarioForm.rolCodigo}
                  onChange={(e) => setUsuarioForm((f) => ({ ...f, rolCodigo: e.target.value }))}
                  className="w-full px-3 py-2 text-sm"
                >
                  {roles.map((r) => (
                    <option key={r.codigo} value={r.codigo}>
                      {r.nombre}
                    </option>
                  ))}
                </select>
              </label>
              {!editingId && (
                <label className="text-xs font-medium text-[var(--on-surface-variant)] sm:col-span-2">
                  <span>Contraseña inicial</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={usuarioForm.password}
                    onChange={(e) => setUsuarioForm((f) => ({ ...f, password: e.target.value }))}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full px-3 py-2 text-sm"
                  />
                </label>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
              <button
                type="button"
                onClick={() => setConfirmDeactivate(null)}
                className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={executeConfirmDeactivate}
                className="min-h-[40px] rounded-xl bg-[var(--danger)] px-4 py-2 text-xs font-bold text-white"
              >
                Sí, desactivar
              </button>
            </div>
          </div>
        )}
      </UntitledModal>
    </div>
  );
}
