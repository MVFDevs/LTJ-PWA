import { useEffect, useMemo, useState } from 'react';
import { CheckCircle, CloudArrowUp, FilePdf, WarningCircle } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { db, type ReportRecord } from '../db/dexie';
import { formatClp } from '../data/mockCobranza';
import type { Obra } from '../data/mockObras';
import { logAudit } from '../db/auditLog';
import { UntitledModal } from '../components/UntitledModal';
import { formatDateDdMmYyyy, formatTodayDdMmYyyy } from '../lib/dateFormat';

interface EdpPageProps {
  obras: Obra[];
  emisorNombre: string;
  usuario: string;
}

const formatPeriodoLabel = (ym: string): string => {
  const [y, m] = ym.split('-').map(Number);
  if (!y || !m) return ym;
  const raw = new Date(y, m - 1, 1).toLocaleDateString('es-CL', {
    month: 'long',
    year: 'numeric',
  });
  const cleaned = raw.replace(' de ', ' ');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

export function EdpPage({ obras, emisorNombre, usuario }: EdpPageProps) {
  const [obraId, setObraId] = useState<string>(obras[0]?.id ?? '');
  const [periodo, setPeriodo] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [reports, setReports] = useState<ReportRecord[]>([]);
  const [generating, setGenerating] = useState(false);
  const [confirmReemitOpen, setConfirmReemitOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void db.reports.toArray().then((all) => {
      if (active) setReports(all);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedObra = useMemo(
    () => obras.find((o) => o.id === obraId),
    [obras, obraId],
  );

  const items = useMemo(() => {
    return reports
      .filter(
        (r) =>
          r.activo !== false &&
          r.obraId === obraId &&
          r.fecha.startsWith(periodo),
      )
      .sort((a, b) => {
        const cmp = a.fecha.localeCompare(b.fecha);
        return cmp !== 0 ? cmp : a.numeroReport.localeCompare(b.numeroReport);
      });
  }, [reports, obraId, periodo]);

  const totalNeto = useMemo(
    () => items.reduce((acc, r) => acc + r.valorNeto, 0),
    [items],
  );
  const iva = Math.round(totalNeto * 0.19);
  const total = totalNeto + iva;

  const handleEmitClick = async () => {
    if (!selectedObra || items.length === 0) return;
    const existingEdp = await db.edps.get(`${selectedObra.id}-${periodo}`);
    if (existingEdp) {
      setConfirmReemitOpen(true);
      return;
    }
    await executeGeneratePdf(false);
  };

  const executeGeneratePdf = async (isReemit: boolean) => {
    if (!selectedObra || items.length === 0) return;
    setConfirmReemitOpen(false);
    setGenerating(true);
    try {
      const [{ pdf }, { EdpDocument }, { loadLogoPngDataUrl }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('../pdf/EdpDocument'),
        import('../pdf/logoPng'),
      ]);
      const logoDataUrl = await loadLogoPngDataUrl();

      const periodoLabel = formatPeriodoLabel(periodo);
      const hoy = formatTodayDdMmYyyy();

      const blob = await pdf(
        <EdpDocument
          obra={selectedObra.nombre}
          constructora={selectedObra.constructora}
          periodoLabel={periodoLabel}
          fechaEmision={hoy}
          emisorNombre={emisorNombre}
          usuario={usuario}
          logoDataUrl={logoDataUrl}
          items={items}
        />,
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `EDP-${selectedObra.nombre.replace(/\s+/g, '-')}-${periodo}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
      await db.edps.put({
        id: `${selectedObra.id}-${periodo}`,
        obra: selectedObra.nombre,
        constructora: selectedObra.constructora,
        periodo: periodoLabel,
        fechaEmision: hoy,
        fechaEnvio: hoy,
        diasParaVencer: selectedObra.plazoPagoDias,
        ventanaAvisoDias: selectedObra.ventanaAvisoDias,
        montoTotal: total,
        montoPagado: 0,
        estadoHes: 'sin_hes',
      });
      await logAudit({
        usuario,
        accion: isReemit ? 'Reemisión EDP' : 'Emisión EDP',
        entidad: 'EDP',
        detalle: `${selectedObra.nombre} · ${periodoLabel} · ${items.length} reports · ${formatClp(total)}`,
      });
      toast.success(`PDF generado: ${a.download}`);
    } catch {
      toast.error('No se pudo generar el PDF.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-5 px-4 pt-5 pb-28">
      <section className="space-y-4 rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
        <h2 className="text-base font-bold text-[var(--on-surface)]">
          Emisión de Estado de Pago (EDP)
        </h2>

        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-medium text-[var(--on-surface-variant)]">
            <span>Obra</span>
            <select
              value={obraId}
              onChange={(e) => setObraId(e.target.value)}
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
            <span>Período (Mes)</span>
            <input
              type="month"
              value={periodo}
              onChange={(e) => setPeriodo(e.target.value)}
              className="w-full px-3 py-2 text-sm tabular-nums"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--outline-variant)] pt-3">
          <div className="space-y-0.5 text-xs text-[var(--on-surface-variant)] tabular-nums">
            <p>Reports incluidos: {items.length}</p>
            <p className="text-sm font-bold text-[var(--on-surface)]">
              Total con IVA (19%): {formatClp(total)}
            </p>
          </div>

          <button
            type="button"
            disabled={items.length === 0 || generating}
            onClick={() => void handleEmitClick()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--primary)] px-5 py-2.5 text-xs font-bold text-[var(--on-primary)] disabled:opacity-40"
          >
            <FilePdf size={18} weight="bold" />
            {generating ? 'Generando PDF...' : 'Emitir y descargar PDF'}
          </button>
        </div>
      </section>

      <section aria-labelledby="edp-reports-heading" className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h3 id="edp-reports-heading" className="text-base font-bold text-[var(--on-surface)]">
            Reports asociados al EDP
          </h3>
          <span className="text-xs font-medium text-[var(--on-surface-variant)] tabular-nums">
            {items.length}
          </span>
        </div>

        {items.length === 0 ? (
          <p className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4 text-sm text-[var(--on-surface-variant)]">
            No hay reports registrados para esta obra y período. Registra reports primero en la pestaña Reports.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--outline-variant)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)]">
                <tr>
                  <th className="px-4 py-3 font-bold">Item</th>
                  <th className="px-4 py-3 font-bold">N° Report</th>
                  <th className="px-4 py-3 font-bold">Fecha</th>
                  <th className="px-4 py-3 font-bold">Desde</th>
                  <th className="px-4 py-3 font-bold">Hasta</th>
                  <th className="px-4 py-3 text-right font-bold">Valor Neto</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--outline-variant)]">
                {items.map((r, i) => (
                  <tr key={r.id ?? r.numeroReport} className="hover:bg-[var(--surface-container-high)]/40">
                    <td className="px-4 py-3 text-[var(--on-surface-variant)] tabular-nums">
                      {i + 1}
                    </td>
                    <td className="px-4 py-3 font-bold text-[var(--on-surface)] tabular-nums">
                      #{r.numeroReport}
                    </td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)] tabular-nums">
                      {formatDateDdMmYyyy(r.fecha)}
                    </td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)]">{r.desde}</td>
                    <td className="px-4 py-3 text-[var(--on-surface-variant)]">{r.hasta}</td>
                    <td className="px-4 py-3 text-right font-bold text-[var(--on-surface)] tabular-nums">
                      {formatClp(r.valorNeto)}
                    </td>
                    <td className="px-4 py-3">
                      {r.syncStatus === 'synced' ? (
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <UntitledModal
        isOpen={confirmReemitOpen}
        onClose={() => setConfirmReemitOpen(false)}
        title="EDP ya emitido"
        subtitle={
          selectedObra
            ? `${selectedObra.nombre} · ${formatPeriodoLabel(periodo)}`
            : undefined
        }
        icon={<WarningCircle size={20} weight="duotone" />}
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--on-surface)]">
            Ya existe un Estado de Pago emitido para esta obra y período. ¿Deseas volver a generarlo y actualizar su monto?
          </p>
          <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
            <button
              type="button"
              onClick={() => setConfirmReemitOpen(false)}
              className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void executeGeneratePdf(true)}
              className="min-h-[40px] rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)]"
            >
              Sí, volver a generar
            </button>
          </div>
        </div>
      </UntitledModal>
    </main>
  );
}
