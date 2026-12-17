import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CheckCircle,
  ClipboardText,
  Clock,
  CloudArrowUp,
  FilePdf,
  PencilSimple,
  Plus,
  Power,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { db, type ReportDraft, type ReportRecord } from '../db/dexie';
import { formatClp } from '../data/mockCobranza';
import type { Obra } from '../data/mockObras';
import {
  sendReportPdfEmail,
  syncReportToSupabase,
  type CamionItem,
  type ConductorItem,
} from '../lib/supabaseData';
import { logAudit } from '../db/auditLog';
import { UntitledModal } from '../components/UntitledModal';
import { SignaturePad } from '../components/SignaturePad';
import { formatDateDdMmYyyy } from '../lib/dateFormat';
import { openPdfOrDownload } from '../pdf/openEdpPdf';
import { blobToBase64, generateReportPdfBlob } from '../pdf/openReportPdf';

interface ReportsPageProps {
  obras: Obra[];
  conductores: ConductorItem[];
  camiones: CamionItem[];
  isOnline: boolean;
  usuario: string;
  userFirmaDataUrl?: string;
  openCreateSignal?: number;
  onConsumeCreateSignal?: () => void;
}

const DRAFT_ID = 'current_report';

const createEmptyDraft = (
  defaultObraId: string,
  defaultConductorId: string,
  defaultCamionId: string,
  defaultFirmaDataUrl = '',
): ReportDraft => ({
  id: DRAFT_ID,
  obraId: defaultObraId,
  conductorId: defaultConductorId,
  camionId: defaultCamionId,
  fecha: new Date().toISOString().slice(0, 10),
  numeroReport: '',
  desde: '',
  hasta: '',
  valorNeto: '',
  numerosGuia: [],
  comentarios: '',
  firmaDataUrl: defaultFirmaDataUrl,
  updatedAt: Date.now(),
});

const parseGuiasInput = (raw: string): string[] =>
  raw
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);

const mergeSavedDraft = (
  base: ReportDraft,
  saved?: Partial<ReportDraft> | null,
): ReportDraft => ({
  ...base,
  ...saved,
  numerosGuia: Array.isArray(saved?.numerosGuia) ? saved.numerosGuia : base.numerosGuia,
  comentarios: typeof saved?.comentarios === 'string' ? saved.comentarios : base.comentarios,
  firmaDataUrl: saved?.firmaDataUrl ? saved.firmaDataUrl : base.firmaDataUrl,
});

export function ReportsPage({
  obras,
  conductores,
  camiones,
  isOnline,
  usuario,
  userFirmaDataUrl = '',
  openCreateSignal = 0,
  onConsumeCreateSignal,
}: ReportsPageProps) {
  const defaultObraId = obras[0]?.id ?? '';
  const defaultConductorId = conductores[0]?.id ?? '';
  const defaultCamionId = camiones[0]?.id ?? '';

  const [modalOpen, setModalOpen] = useState(false);
  const [editingReport, setEditingReport] = useState<ReportRecord | null>(null);
  const [confirmDeactivate, setConfirmDeactivate] = useState<ReportRecord | null>(null);
  const [draft, setDraft] = useState<ReportDraft>(() =>
    createEmptyDraft(defaultObraId, defaultConductorId, defaultCamionId),
  );
  const [guiaInput, setGuiaInput] = useState('');
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [filterObra, setFilterObra] = useState('');
  const [filterFecha, setFilterFecha] = useState('');
  const [filterNumero, setFilterNumero] = useState('');
  const [filterConductor, setFilterConductor] = useState('');
  const [filterCamion, setFilterCamion] = useState('');

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (filterObra && r.obraId !== filterObra) return false;
      if (filterFecha && r.fecha !== filterFecha) return false;
      if (filterNumero && !r.numeroReport.toLowerCase().includes(filterNumero.toLowerCase())) {
        return false;
      }
      if (filterConductor && r.conductorId !== filterConductor) return false;
      if (filterCamion && r.camionId !== filterCamion) return false;
      return true;
    });
  }, [reports, filterObra, filterFecha, filterNumero, filterConductor, filterCamion]);

  useEffect(() => {
    let active = true;
    (async () => {
      const [savedDraft, savedReports] = await Promise.all([
        db.drafts.get(DRAFT_ID),
        db.reports.orderBy('createdAt').reverse().toArray(),
      ]);
      if (!active) return;
      if (savedDraft) {
        setDraft(
          mergeSavedDraft(
            createEmptyDraft(defaultObraId, defaultConductorId, defaultCamionId, userFirmaDataUrl),
            savedDraft,
          ),
        );
        setDraftSavedAt(savedDraft.updatedAt);
      } else if (userFirmaDataUrl) {
        setDraft((prev) => ({
          ...prev,
          firmaDataUrl: prev.firmaDataUrl || userFirmaDataUrl,
        }));
      }
      setReports(savedReports);
    })();
    return () => {
      active = false;
    };
  }, [defaultObraId, defaultConductorId, defaultCamionId]);

  const updateField = <K extends keyof Omit<ReportDraft, 'id' | 'updatedAt'>>(
    field: K,
    value: ReportDraft[K],
  ) => {
    setError(null);
    const next: ReportDraft = {
      ...draft,
      [field]: value,
      updatedAt: Date.now(),
    };
    setDraft(next);
    if (!editingReport) {
      void db.drafts.put(next).then(() => setDraftSavedAt(next.updatedAt));
    }
  };

  const addGuiasFromInput = () => {
    const incoming = parseGuiasInput(guiaInput);
    if (incoming.length === 0) return;
    const merged = Array.from(new Set([...draft.numerosGuia, ...incoming]));
    updateField('numerosGuia', merged);
    setGuiaInput('');
  };

  const removeGuia = (guiaToRemove: string) => {
    updateField(
      'numerosGuia',
      draft.numerosGuia.filter((g) => g !== guiaToRemove),
    );
  };

  const openCreateModal = () => {
    setEditingReport(null);
    setError(null);
    setGuiaInput('');
    setModalOpen(true);
    void db.drafts
      .get(DRAFT_ID)
      .then((savedDraft) => {
        if (savedDraft) {
          setDraft(
            mergeSavedDraft(
              createEmptyDraft(
                defaultObraId,
                defaultConductorId,
                defaultCamionId,
                userFirmaDataUrl,
              ),
              savedDraft,
            ),
          );
          setDraftSavedAt(savedDraft.updatedAt);
        } else {
          setDraft(
            createEmptyDraft(defaultObraId, defaultConductorId, defaultCamionId, userFirmaDataUrl),
          );
          setDraftSavedAt(null);
        }
      })
      .catch(() => {
        setDraft(
          createEmptyDraft(defaultObraId, defaultConductorId, defaultCamionId, userFirmaDataUrl),
        );
        setDraftSavedAt(null);
      });
  };

  useEffect(() => {
    if (openCreateSignal > 0) {
      openCreateModal();
      onConsumeCreateSignal?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateSignal]);

  const openEditModal = (r: ReportRecord) => {
    setEditingReport(r);
    setError(null);
    setGuiaInput('');
    setDraft({
      id: DRAFT_ID,
      obraId: r.obraId,
      conductorId: r.conductorId ?? defaultConductorId,
      camionId: r.camionId ?? defaultCamionId,
      fecha: r.fecha,
      numeroReport: r.numeroReport,
      desde: r.desde,
      hasta: r.hasta,
      valorNeto: String(r.valorNeto),
      numerosGuia: r.numerosGuia ?? [],
      comentarios: r.comentarios ?? '',
      firmaDataUrl: r.firmaDataUrl ?? '',
      updatedAt: Date.now(),
    });
    setModalOpen(true);
  };

  const handleToggleActive = async (r: ReportRecord) => {
    const isActive = r.activo !== false;
    const updated: ReportRecord = { ...r, activo: !isActive };
    const remoteId = isOnline ? await syncReportToSupabase(updated) : null;
    const finalRecord: ReportRecord = {
      ...updated,
      remoteId: remoteId ?? updated.remoteId,
      syncStatus: remoteId ? 'synced' : 'pending',
    };
    await db.reports.put(finalRecord);
    setReports((prev) => prev.map((it) => (it.id === r.id ? finalRecord : it)));
    await logAudit({
      usuario,
      accion: updated.activo ? 'Reactivación' : 'Desactivación',
      entidad: 'Reports',
      detalle: `Report #${r.numeroReport} · ${r.obraNombre}: ${isActive ? 'Activo → Inactivo' : 'Inactivo → Activo'}`,
    });
    toast.success(
      updated.activo
        ? `Report #${r.numeroReport} reactivado.`
        : `Report #${r.numeroReport} desactivado (excluido de EDP).`,
    );
    setConfirmDeactivate(null);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const numero = draft.numeroReport.trim();
    const desde = draft.desde.trim();
    const hasta = draft.hasta.trim();
    const valor = Number(draft.valorNeto);
    const obra = obras.find((o) => o.id === draft.obraId);
    const conductor = conductores.find((c) => c.id === draft.conductorId);
    const camion = camiones.find((c) => c.id === draft.camionId);

    if (!obra) {
      setError('Selecciona una obra válida.');
      return;
    }
    if (!conductor) {
      setError('Selecciona un conductor.');
      return;
    }
    if (!camion) {
      setError('Selecciona un camión.');
      return;
    }
    if (!numero) {
      setError('Ingresa el N° de report del talonario físico.');
      return;
    }
    if (!desde || !hasta) {
      setError('Completa los campos Desde y Hasta.');
      return;
    }
    if (!Number.isInteger(valor) || valor <= 0) {
      setError('El valor neto debe ser un monto entero positivo en CLP.');
      return;
    }

    const existing = await db.reports.where('numeroReport').equals(numero).first();
    if (existing && existing.id !== editingReport?.id) {
      setError(`El N° de report ${numero} ya fue registrado.`);
      return;
    }

    const conductorNombre = [conductor.nombre, conductor.apellidos].filter(Boolean).join(' ');
    const pendingGuias = parseGuiasInput(guiaInput);
    const numerosGuia = Array.from(new Set([...draft.numerosGuia, ...pendingGuias]));
    const comentarios = draft.comentarios.trim();

    if (editingReport) {
      const updated: ReportRecord = {
        ...editingReport,
        obraId: obra.id,
        obraNombre: obra.nombre,
        conductorId: conductor.id,
        conductorNombre,
        camionId: camion.id,
        camionPatente: camion.patente,
        fecha: draft.fecha,
        numeroReport: numero,
        desde,
        hasta,
        valorNeto: valor,
        numerosGuia,
        comentarios: comentarios || undefined,
        firmaDataUrl: draft.firmaDataUrl || undefined,
        syncStatus: 'pending',
      };
      const remoteId = isOnline ? await syncReportToSupabase(updated) : null;
      const finalRecord: ReportRecord = {
        ...updated,
        remoteId: remoteId ?? updated.remoteId,
        syncStatus: remoteId ? 'synced' : 'pending',
      };
      await db.reports.put(finalRecord);
      setReports((prev) => prev.map((it) => (it.id === finalRecord.id ? finalRecord : it)));
      await logAudit({
        usuario,
        accion: 'Modificación',
        entidad: 'Reports',
        detalle: `Report #${numero} · ${obra.nombre} · ${formatClp(editingReport.valorNeto)} → ${formatClp(valor)}`,
      });
      setModalOpen(false);
      setEditingReport(null);
      setGuiaInput('');
      toast.success(`Report #${numero} actualizado.`);
      return;
    }

    const record: ReportRecord = {
      obraId: obra.id,
      obraNombre: obra.nombre,
      conductorId: conductor.id,
      conductorNombre,
      camionId: camion.id,
      camionPatente: camion.patente,
      fecha: draft.fecha,
      numeroReport: numero,
      desde,
      hasta,
      valorNeto: valor,
      numerosGuia,
      comentarios: comentarios || undefined,
      firmaDataUrl: draft.firmaDataUrl || undefined,
      activo: true,
      syncStatus: 'pending',
      createdAt: Date.now(),
    };

    const remoteId = isOnline ? await syncReportToSupabase(record) : null;
    const finalRecord: ReportRecord = {
      ...record,
      remoteId: remoteId ?? undefined,
      syncStatus: remoteId ? 'synced' : 'pending',
    };

    const id = await db.reports.add(finalRecord);
    await db.drafts.delete(DRAFT_ID);
    await logAudit({
      usuario,
      accion: 'Creación',
      entidad: 'Reports',
      detalle: `Report #${numero} · ${obra.nombre} · ${conductorNombre} (${camion.patente}) · ${formatClp(valor)}`,
    });

    setReports((prev) => [{ ...finalRecord, id }, ...prev]);
    setDraft(createEmptyDraft(defaultObraId, defaultConductorId, defaultCamionId, userFirmaDataUrl));
    setGuiaInput('');
    setDraftSavedAt(null);
    setModalOpen(false);
    toast.success(
      remoteId
        ? `Report #${numero} guardado y sincronizado en Supabase.`
        : `Report #${numero} guardado localmente (pendiente de sincronización).`,
    );

    const recipientEmail = obra.emailContacto?.trim() || 'palmacesa@leontribujuda.cl';
    try {
      const pdfBlob = await generateReportPdfBlob({
        record: finalRecord,
        constructora: obra.constructora,
      });
      const filename = `reporte-diario-${numero}.pdf`;
      if (isOnline) {
        const pdfBase64 = await blobToBase64(pdfBlob);
        const emailResult = await sendReportPdfEmail({
          to: recipientEmail,
          numeroReport: numero,
          obraNombre: obra.nombre,
          fecha: formatDateDdMmYyyy(draft.fecha),
          filename,
          pdfBase64,
        });
        if (emailResult.ok) {
          toast.success(`PDF enviado a ${recipientEmail}.`);
        } else {
          toast.error(
            `Report guardado, pero no se pudo enviar el correo: ${emailResult.error ?? 'error desconocido'}`,
          );
        }
      } else {
        openPdfOrDownload(pdfBlob, filename);
      }
    } catch {
      toast.error('No se pudo generar el PDF del report.');
    }
  };

  const handleOpenReportPdf = async (r: ReportRecord) => {
    const obra = obras.find((o) => o.id === r.obraId);
    try {
      const blob = await generateReportPdfBlob({
        record: r,
        constructora: obra?.constructora ?? '',
      });
      openPdfOrDownload(blob, `reporte-diario-${r.numeroReport}.pdf`);
    } catch {
      toast.error('No se pudo generar el PDF del report.');
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 pt-5 pb-28 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-[var(--on-surface)]">
            Reports registrados
          </h2>
          <p className="text-xs text-[var(--on-surface-variant)] tabular-nums">
            Mostrando {filteredReports.length} de {reports.length}
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
        >
          <Plus size={16} weight="bold" />
          Nuevo Report
        </button>
      </div>

      <div className="grid gap-2 rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-3 sm:grid-cols-5">
        <select
          aria-label="Filtrar por obra"
          value={filterObra}
          onChange={(e) => setFilterObra(e.target.value)}
          className="px-2.5 py-2 text-xs"
        >
          <option value="">Todas las obras</option>
          {obras.map((o) => (
            <option key={o.id} value={o.id}>
              {o.nombre}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por conductor"
          value={filterConductor}
          onChange={(e) => setFilterConductor(e.target.value)}
          className="px-2.5 py-2 text-xs"
        >
          <option value="">Todos los conductores</option>
          {conductores.map((c) => (
            <option key={c.id} value={c.id}>
              {[c.nombre, c.apellidos].filter(Boolean).join(' ')}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrar por camión"
          value={filterCamion}
          onChange={(e) => setFilterCamion(e.target.value)}
          className="px-2.5 py-2 text-xs"
        >
          <option value="">Todos los camiones</option>
          {camiones.map((cam) => (
            <option key={cam.id} value={cam.id}>
              {cam.patente}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Filtrar por fecha"
          value={filterFecha}
          onChange={(e) => setFilterFecha(e.target.value)}
          className="px-2.5 py-2 text-xs tabular-nums"
        />

        <input
          type="text"
          aria-label="Filtrar por N° report"
          value={filterNumero}
          onChange={(e) => setFilterNumero(e.target.value)}
          placeholder="N° report..."
          className="px-2.5 py-2 text-xs tabular-nums"
        />
      </div>

      {filteredReports.length === 0 ? (
        <p className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-5 text-sm text-[var(--on-surface-variant)]">
          No hay reports que coincidan con los filtros.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--outline-variant)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)]">
              <tr>
                <th className="px-4 py-3 font-bold">N° Report</th>
                <th className="px-4 py-3 font-bold">Fecha</th>
                <th className="px-4 py-3 font-bold">Obra</th>
                <th className="px-4 py-3 font-bold">Conductor</th>
                <th className="px-4 py-3 font-bold">Camión</th>
                <th className="px-4 py-3 font-bold">Desde</th>
                <th className="px-4 py-3 font-bold">Hasta</th>
                <th className="px-4 py-3 font-bold">Guías</th>
                <th className="px-4 py-3 font-bold">Comentarios</th>
                <th className="px-4 py-3 text-right font-bold">Valor Neto</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 text-right font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--outline-variant)]">
              {filteredReports.map((r) => {
                const isActive = r.activo !== false;
                return (
                  <tr
                    key={r.id ?? r.numeroReport}
                    className={`hover:bg-[var(--surface-container-high)]/40 ${
                      isActive ? '' : 'opacity-60'
                    }`}
                  >
                    <td className="px-4 py-3 font-bold text-[var(--on-surface)] tabular-nums">
                      #{r.numeroReport}
                    </td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)] tabular-nums">
                      {formatDateDdMmYyyy(r.fecha)}
                    </td>
                    <td className="px-4 py-3 font-medium text-[var(--on-surface)]">
                      {r.obraNombre}
                    </td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)]">
                      {r.conductorNombre ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)] tabular-nums">
                      {r.camionPatente ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)]">{r.desde}</td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)]">{r.hasta}</td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)] tabular-nums">
                      {r.numerosGuia && r.numerosGuia.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {r.numerosGuia.map((guia) => (
                            <span
                              key={guia}
                              className="inline-flex items-center rounded-md border border-[var(--outline-variant)] bg-[var(--surface-container-low)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--on-surface)]"
                            >
                              {guia}
                            </span>
                          ))}
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td
                      className="max-w-[180px] truncate px-4 py-3 text-[var(--on-surface-variant)]"
                      title={r.comentarios || undefined}
                    >
                      {r.comentarios || '—'}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-[var(--on-surface)] tabular-nums">
                      {formatClp(r.valorNeto)}
                    </td>
                    <td className="px-4 py-3">
                      {!isActive ? (
                        <span className="inline-flex items-center rounded-full bg-[var(--danger-container)] px-2 py-0.5 text-[11px] font-bold text-[var(--danger)]">
                          Inactivo
                        </span>
                      ) : r.syncStatus === 'synced' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--success)]">
                          <CheckCircle size={12} weight="fill" />
                          Sincronizado
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--warning-container)] px-2 py-0.5 text-[11px] font-medium text-[var(--warning)]">
                          <CloudArrowUp size={12} weight="bold" />
                          Pendiente
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleOpenReportPdf(r)}
                          aria-label={`Ver PDF Report #${r.numeroReport}`}
                          className="rounded-lg border border-[var(--outline)] p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)]"
                        >
                          <FilePdf size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          aria-label={`Editar Report #${r.numeroReport}`}
                          className="rounded-lg border border-[var(--outline)] p-1.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container-high)] hover:text-[var(--on-surface)]"
                        >
                          <PencilSimple size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isActive) {
                              setConfirmDeactivate(r);
                            } else {
                              void handleToggleActive(r);
                            }
                          }}
                          aria-label={
                            isActive
                              ? `Desactivar Report #${r.numeroReport}`
                              : `Reactivar Report #${r.numeroReport}`
                          }
                          className={`rounded-lg border border-[var(--outline)] p-1.5 ${
                            isActive ? 'text-[var(--warning)]' : 'text-[var(--success)]'
                          }`}
                        >
                          <Power size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <UntitledModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingReport(null);
        }}
        title={editingReport ? `Editar Report #${editingReport.numeroReport}` : 'Nuevo Report'}
        subtitle={
          editingReport
            ? 'Modifica los datos del report registrado'
            : draftSavedAt
              ? 'Borrador guardado automáticamente en el dispositivo'
              : 'Ingresa los datos del talonario físico'
        }
        icon={<ClipboardText size={20} weight="duotone" />}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingReport && draftSavedAt && (
            <p className="inline-flex items-center gap-1.5 text-xs text-[var(--on-surface-variant)]">
              <Clock size={14} />
              Borrador recuperado automáticamente
            </p>
          )}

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
              <span>Obra</span>
              <select
                value={draft.obraId}
                onChange={(e) => updateField('obraId', e.target.value)}
                className="w-full px-3 py-2 text-sm"
              >
                {obras.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.nombre}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Fecha</span>
              <input
                type="date"
                value={draft.fecha}
                onChange={(e) => updateField('fecha', e.target.value)}
                className="w-full px-3 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Conductor</span>
              <select
                value={draft.conductorId}
                onChange={(e) => updateField('conductorId', e.target.value)}
                className="w-full px-3 py-2 text-sm"
              >
                {conductores.map((c) => (
                  <option key={c.id} value={c.id}>
                    {[c.nombre, c.apellidos].filter(Boolean).join(' ')}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Camión</span>
              <select
                value={draft.camionId}
                onChange={(e) => updateField('camionId', e.target.value)}
                className="w-full px-3 py-2 text-sm"
              >
                {camiones.map((cam) => (
                  <option key={cam.id} value={cam.id}>
                    {cam.patente}
                    {cam.marca ? ` · ${cam.marca}` : ''}
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>N° de report (talonario)</span>
              <input
                type="text"
                autoFocus
                value={draft.numeroReport}
                onChange={(e) => updateField('numeroReport', e.target.value)}
                placeholder="Ej. 1042"
                className="w-full px-3 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Valor Neto (CLP)</span>
              <input
                type="number"
                min={1}
                step={1}
                value={draft.valorNeto}
                onChange={(e) => updateField('valorNeto', e.target.value)}
                placeholder="Ej. 250000"
                className="w-full px-3 py-2 text-sm tabular-nums"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Desde</span>
              <input
                type="text"
                value={draft.desde}
                onChange={(e) => updateField('desde', e.target.value)}
                placeholder="Origen / Faena"
                className="w-full px-3 py-2 text-sm"
              />
            </label>

            <label className="text-xs font-medium text-[var(--on-surface-variant)]">
              <span>Hasta</span>
              <input
                type="text"
                value={draft.hasta}
                onChange={(e) => updateField('hasta', e.target.value)}
                placeholder="Destino"
                className="w-full px-3 py-2 text-sm"
              />
            </label>

            <div className="space-y-2 sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                <span>N° de guía(s) (opcional)</span>
                <div className="mt-1 flex gap-2">
                  <input
                    type="text"
                    value={guiaInput}
                    onChange={(e) => setGuiaInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addGuiasFromInput();
                      }
                    }}
                    placeholder="Ej. 4501 (puedes agregar varias o dejar vacío)"
                    className="w-full px-3 py-2 text-sm tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={addGuiasFromInput}
                    disabled={!guiaInput.trim()}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--outline)] px-3 py-2 text-xs font-semibold text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] disabled:opacity-40"
                  >
                    <Plus size={14} weight="bold" />
                    Agregar
                  </button>
                </div>
              </label>

              {draft.numerosGuia.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {draft.numerosGuia.map((guia) => (
                    <span
                      key={guia}
                      className="inline-flex items-center gap-1 rounded-full border border-[var(--outline)] bg-[var(--surface-container-low)] px-2.5 py-1 text-xs font-medium text-[var(--on-surface)] tabular-nums"
                    >
                      Guía {guia}
                      <button
                        type="button"
                        onClick={() => removeGuia(guia)}
                        aria-label={`Quitar guía ${guia}`}
                        className="rounded-full p-0.5 text-[var(--on-surface-variant)] hover:bg-[var(--surface-container-high)] hover:text-[var(--danger)]"
                      >
                        <X size={12} weight="bold" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <label className="text-xs font-medium text-[var(--on-surface-variant)] sm:col-span-2">
              <span>Comentarios del viaje (opcional)</span>
              <textarea
                rows={3}
                value={draft.comentarios}
                onChange={(e) => updateField('comentarios', e.target.value)}
                placeholder="Observaciones del viaje, esperas, desvíos, etc."
                className="mt-1 w-full resize-y px-3 py-2 text-sm"
              />
            </label>

            <SignaturePad
              value={draft.firmaDataUrl ?? ''}
              onChange={(val) => updateField('firmaDataUrl', val)}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditingReport(null);
              }}
              className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)]"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-[var(--primary)] px-5 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
            >
              {editingReport ? 'Guardar cambios' : 'Registrar Report'}
            </button>
          </div>
        </form>
      </UntitledModal>

      <UntitledModal
        isOpen={Boolean(confirmDeactivate)}
        onClose={() => setConfirmDeactivate(null)}
        title="Confirmar desactivación"
        subtitle="El report quedará excluido de futuras emisiones de EDP"
        icon={<WarningCircle size={20} weight="duotone" />}
      >
        {confirmDeactivate && (
          <div className="space-y-4">
            <p className="text-sm text-[var(--on-surface)]">
              ¿Seguro que deseas desactivar el <strong>Report #{confirmDeactivate.numeroReport}</strong> ({confirmDeactivate.obraNombre})?
            </p>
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
                onClick={() => void handleToggleActive(confirmDeactivate)}
                className="min-h-[40px] rounded-xl bg-[var(--danger)] px-4 py-2 text-xs font-bold text-white"
              >
                Sí, desactivar
              </button>
            </div>
          </div>
        )}
      </UntitledModal>
    </main>
  );
}
