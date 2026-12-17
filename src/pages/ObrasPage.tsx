import { useState, type FormEvent } from 'react';
import { Buildings, PencilSimple, Plus, Power, WarningCircle } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import type { Obra } from '../data/mockObras';
import type { ConstructoraItem } from '../lib/supabaseData';
import { UntitledModal } from '../components/UntitledModal';
import { db } from '../db/dexie';
import { logAudit } from '../db/auditLog';

interface ObrasPageProps {
  obras: Obra[];
  constructoras: ConstructoraItem[];
  onSaveObra: (obra: Obra) => void;
  usuario: string;
}

interface ObraFormState {
  id?: string;
  nombre: string;
  constructora: string;
  direccion: string;
  personaContacto: string;
  telefonoContacto: string;
  emailContacto: string;
  plazoPagoDias: string;
  ventanaAvisoDias: string;
  activa: boolean;
}

const EMPTY_FORM: ObraFormState = {
  nombre: '',
  constructora: '',
  direccion: '',
  personaContacto: '',
  telefonoContacto: '',
  emailContacto: '',
  plazoPagoDias: '30',
  ventanaAvisoDias: '5',
  activa: true,
};

export function ObrasPage({
  obras,
  constructoras,
  onSaveObra,
  usuario,
}: ObrasPageProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<ObraFormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<Obra | null>(null);

  const activeConstructoras = constructoras.filter((c) => c.activo);

  const openCreate = () => {
    setForm({
      ...EMPTY_FORM,
      constructora: activeConstructoras[0]?.nombre ?? '',
    });
    setError(null);
    setFormOpen(true);
  };

  const openEdit = (obra: Obra) => {
    setForm({
      id: obra.id,
      nombre: obra.nombre,
      constructora: obra.constructora,
      direccion: obra.direccion ?? '',
      personaContacto: obra.personaContacto ?? '',
      telefonoContacto: obra.telefonoContacto ?? '',
      emailContacto: obra.emailContacto ?? '',
      plazoPagoDias: String(obra.plazoPagoDias),
      ventanaAvisoDias: String(obra.ventanaAvisoDias),
      activa: obra.activa,
    });
    setError(null);
    setFormOpen(true);
  };

  const requestToggleActive = async (obra: Obra) => {
    if (obra.activa) {
      const associatedReports = await db.reports.where('obraId').equals(obra.id).count();
      if (associatedReports > 0) {
        toast.error(
          `No se puede deshabilitar "${obra.nombre}": tiene ${associatedReports} report(s) asociado(s).`,
        );
        return;
      }
      setConfirmTarget(obra);
      return;
    }
    await executeToggleActive(obra);
  };

  const executeToggleActive = async (obra: Obra) => {
    const updated: Obra = { ...obra, activa: !obra.activa };
    onSaveObra(updated);
    await logAudit({
      usuario,
      accion: updated.activa ? 'Reactivación' : 'Desactivación',
      entidad: 'Obras',
      detalle: `${obra.nombre}: ${obra.activa ? 'Activa → Inactiva' : 'Inactiva → Activa'}`,
    });
    toast.success(
      updated.activa ? `Obra "${obra.nombre}" reactivada.` : `Obra "${obra.nombre}" deshabilitada.`,
    );
    setConfirmTarget(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const nombre = form.nombre.trim();
    const constructora = form.constructora.trim();
    const emailContacto = form.emailContacto.trim();
    const plazo = Number(form.plazoPagoDias);
    const ventana = Number(form.ventanaAvisoDias);

    if (!nombre || !constructora) {
      setError('Nombre de obra y constructora son obligatorios.');
      return;
    }
    if (emailContacto && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailContacto)) {
      setError('Ingresa un email de contacto válido.');
      return;
    }
    if (!Number.isInteger(plazo) || plazo < 1 || plazo > 120) {
      setError('El plazo de pago debe ser un número entero entre 1 y 120 días.');
      return;
    }
    if (!Number.isInteger(ventana) || ventana < 1 || ventana > 30) {
      setError('La ventana de aviso debe ser un número entero entre 1 y 30 días.');
      return;
    }

    const isEdit = Boolean(form.id);
    const saved: Obra = {
      id: form.id ?? `${nombre.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
      nombre,
      constructora,
      direccion: form.direccion.trim() || undefined,
      personaContacto: form.personaContacto.trim() || undefined,
      telefonoContacto: form.telefonoContacto.trim() || undefined,
      emailContacto: emailContacto || undefined,
      plazoPagoDias: plazo,
      ventanaAvisoDias: ventana,
      activa: form.activa,
    };

    onSaveObra(saved);
    await logAudit({
      usuario,
      accion: isEdit ? 'Modificación' : 'Creación',
      entidad: 'Obras',
      detalle: `${nombre} (${constructora}) · Plazo ${plazo}d · Aviso ${ventana}d`,
    });
    setFormOpen(false);
    setForm(EMPTY_FORM);
    toast.success(isEdit ? `Obra "${nombre}" actualizada.` : `Obra "${nombre}" creada.`);
  };

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-5 pb-28">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--on-surface)]">
            Catálogo de Obras
          </h2>
          <p className="text-xs text-[var(--on-surface-variant)]">
            Obras asociadas a constructoras, contacto y plazos de pago
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
        >
          <Plus size={16} weight="bold" />
          Nueva obra
        </button>
      </div>

      <UntitledModal
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        title={form.id ? 'Editar obra' : 'Nueva obra'}
        subtitle="Asocia la obra a una constructora y registra sus datos de contacto"
        icon={<Buildings size={20} weight="duotone" />}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <p
              role="alert"
              className="rounded-xl bg-[var(--danger-container)] px-3 py-2 text-xs font-medium text-[var(--danger)]"
            >
              {error}
            </p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Nombre de la obra</span>
              <input
                type="text"
                autoFocus
                value={form.nombre}
                onChange={(e) => setForm((f) => ({ ...f, nombre: e.target.value }))}
                placeholder="Ej. Los Militares"
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Constructora</span>
              <select
                value={form.constructora}
                onChange={(e) => setForm((f) => ({ ...f, constructora: e.target.value }))}
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
              >
                <option value="">Selecciona una constructora</option>
                {activeConstructoras.map((c) => (
                  <option key={c.id} value={c.nombre}>
                    {c.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)] sm:col-span-2">
              <span>Dirección de la obra</span>
              <input
                type="text"
                value={form.direccion}
                onChange={(e) => setForm((f) => ({ ...f, direccion: e.target.value }))}
                placeholder="Ej. Av. Los Militares 5880, Las Condes"
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Persona de contacto</span>
              <input
                type="text"
                value={form.personaContacto}
                onChange={(e) => setForm((f) => ({ ...f, personaContacto: e.target.value }))}
                placeholder="Ej. Juan Pérez"
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Teléfono de contacto</span>
              <input
                type="tel"
                value={form.telefonoContacto}
                onChange={(e) => setForm((f) => ({ ...f, telefonoContacto: e.target.value }))}
                placeholder="Ej. +56 9 8123 4567"
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)] tabular-nums"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)] sm:col-span-2">
              <span>Email de contacto</span>
              <input
                type="email"
                value={form.emailContacto}
                onChange={(e) => setForm((f) => ({ ...f, emailContacto: e.target.value }))}
                placeholder="Ej. contacto@constructora.cl"
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Plazo de pago (días)</span>
              <input
                type="number"
                min={1}
                max={120}
                value={form.plazoPagoDias}
                onChange={(e) => setForm((f) => ({ ...f, plazoPagoDias: e.target.value }))}
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)] tabular-nums"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Ventana de aviso (días antes)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={form.ventanaAvisoDias}
                onChange={(e) => setForm((f) => ({ ...f, ventanaAvisoDias: e.target.value }))}
                className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)] tabular-nums"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
            >
              Guardar obra
            </button>
          </div>
        </form>
      </UntitledModal>

      <ul className="divide-y divide-[var(--outline-variant)] rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)]">
        {obras.map((obra) => (
          <li
            key={obra.id}
            className={`flex flex-wrap items-center justify-between gap-3 p-4 ${
              obra.activa ? '' : 'opacity-60'
            }`}
          >
            <div className="flex items-start gap-3">
              <Buildings
                size={20}
                weight="duotone"
                className="mt-0.5 shrink-0 text-[var(--primary)]"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-[var(--on-surface)]">
                    {obra.nombre}
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      obra.activa
                        ? 'bg-[var(--success-container)] text-[var(--success)]'
                        : 'bg-[var(--danger-container)] text-[var(--danger)]'
                    }`}
                  >
                    {obra.activa ? 'Activa' : 'Inactiva'}
                  </span>
                </div>
                <p className="text-xs text-[var(--on-surface-variant)]">
                  {obra.constructora} · Plazo {obra.plazoPagoDias} d · Aviso{' '}
                  {obra.ventanaAvisoDias} d antes
                </p>
                {(obra.direccion ||
                  obra.personaContacto ||
                  obra.telefonoContacto ||
                  obra.emailContacto) && (
                  <p className="mt-0.5 text-xs text-[var(--on-surface-variant)]">
                    {[
                      obra.direccion,
                      obra.personaContacto,
                      obra.telefonoContacto,
                      obra.emailContacto,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openEdit(obra)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
              >
                <PencilSimple size={15} />
                Editar
              </button>
              <button
                type="button"
                onClick={() => void requestToggleActive(obra)}
                aria-label={obra.activa ? `Deshabilitar ${obra.nombre}` : `Reactivar ${obra.nombre}`}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-1.5 text-xs font-medium ${
                  obra.activa
                    ? 'text-[var(--warning)] hover:bg-[var(--warning-container)]'
                    : 'text-[var(--success)] hover:bg-[var(--success-container)]'
                }`}
              >
                <Power size={15} />
                {obra.activa ? 'Deshabilitar' : 'Reactivar'}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <UntitledModal
        isOpen={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        title="Confirmar deshabilitación"
        subtitle="Esta acción ocultará la obra de los nuevos formularios"
        icon={<WarningCircle size={20} weight="duotone" />}
      >
        {confirmTarget && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--on-surface)]">
              ¿Seguro que deseas deshabilitar la obra <strong>{confirmTarget.nombre}</strong>?
            </p>
            <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)]"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void executeToggleActive(confirmTarget)}
                className="min-h-[40px] rounded-xl bg-[var(--danger)] px-4 py-2 text-xs font-bold text-white"
              >
                Sí, deshabilitar
              </button>
            </div>
          </div>
        )}
      </UntitledModal>
    </main>
  );
}
