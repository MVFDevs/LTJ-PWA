import { useEffect, useMemo, useState, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle,
  ClockCounterClockwise,
  CurrencyDollar,
  FilePdf,
  Moon,
  Plus,
  Receipt,
  SignOut,
  Sun,
  WarningCircle,
  WifiHigh,
  WifiSlash,
} from '@phosphor-icons/react';
import {
  MOCK_EDP_COBRANZA,
  formatClp,
  type EdpCobranzaItem,
} from '../data/mockCobranza';
import { UntitledModal } from '../components/UntitledModal';
import { db, type AuditLogRecord } from '../db/dexie';
import { formatFechaHoraSegundos, logAudit } from '../db/auditLog';
import { formatDateDdMmYyyy } from '../lib/dateFormat';

interface DashboardCorporatePageProps {
  isTerreno: boolean;
  onToggleTerreno: () => void;
  isOnline: boolean;
  onNewReport: () => void;
  emisorNombre: string;
  usuario: string;
  onLogout?: () => void;
}

type ActiveModal =
  | { type: 'hes'; item: EdpCobranzaItem }
  | { type: 'abono'; item: EdpCobranzaItem }
  | null;

type CarteraFilter = 'todos' | 'urgentes' | 'al_dia' | 'pagados';

const formatPeriodoDisplay = (periodo: string): string => {
  if (!/^\d{4}-\d{2}$/.test(periodo)) return periodo;
  const [y, m] = periodo.split('-').map(Number);
  const raw = new Date(y, m - 1, 1).toLocaleDateString('es-CL', {
    month: 'long',
    year: 'numeric',
  });
  const cleaned = raw.replace(' de ', ' ');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

export function DashboardCorporatePage({
  isTerreno,
  onToggleTerreno,
  isOnline,
  onNewReport,
  emisorNombre,
  usuario,
  onLogout,
}: DashboardCorporatePageProps) {
  const [items, setItems] = useState<EdpCobranzaItem[]>(MOCK_EDP_COBRANZA);
  const [auditLog, setAuditLog] = useState<AuditLogRecord[]>([]);
  const [filter, setFilter] = useState<CarteraFilter>('todos');
  const [search, setSearch] = useState('');
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [hesNumero, setHesNumero] = useState('');
  const [hesFecha, setHesFecha] = useState(() => new Date().toISOString().slice(0, 10));
  const [abonoMonto, setAbonoMonto] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [generatingPdfId, setGeneratingPdfId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void db.edps.toArray().then(async (savedEdps) => {
      if (!active) return;
      if (savedEdps.length === 0) {
        await db.edps.bulkPut(MOCK_EDP_COBRANZA);
        if (active) setItems(MOCK_EDP_COBRANZA);
      } else {
        setItems(savedEdps);
      }
    });
    void db.auditLogs
      .orderBy('createdAt')
      .reverse()
      .limit(10)
      .toArray()
      .then((rows) => {
        if (active) setAuditLog(rows);
      });
    return () => {
      active = false;
    };
  }, []);

  const alertasUrgentes = useMemo(
    () =>
      items.filter(
        (item) =>
          item.montoTotal - item.montoPagado > 0 &&
          item.diasParaVencer <= item.ventanaAvisoDias,
      ),
    [items],
  );

  const visibleItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        const saldo = item.montoTotal - item.montoPagado;
        if (filter === 'urgentes' && !(saldo > 0 && item.diasParaVencer <= item.ventanaAvisoDias)) {
          return false;
        }
        if (filter === 'al_dia' && !(saldo > 0 && item.diasParaVencer > item.ventanaAvisoDias)) {
          return false;
        }
        if (filter === 'pagados' && saldo > 0) return false;
        if (
          q &&
          !item.obra.toLowerCase().includes(q) &&
          !item.constructora.toLowerCase().includes(q) &&
          !formatPeriodoDisplay(item.periodo).toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.diasParaVencer - b.diasParaVencer);
  }, [items, filter, search]);

  const resumen = useMemo(() => {
    let porCobrar = 0;
    let vencido = 0;
    let porVencer = 0;
    let alDia = 0;
    let sinHes = 0;
    let cobrado = 0;
    for (const item of items) {
      const saldo = Math.max(0, item.montoTotal - item.montoPagado);
      porCobrar += saldo;
      cobrado += item.montoPagado;
      if (saldo > 0) {
        if (item.diasParaVencer < 0) vencido += saldo;
        else if (item.diasParaVencer <= item.ventanaAvisoDias) porVencer += saldo;
        else alDia += saldo;
      }
      if (item.estadoHes === 'sin_hes') sinHes += 1;
    }
    return { porCobrar, vencido, porVencer, alDia, sinHes, cobrado };
  }, [items]);

  const appendAudit = (accion: string, entidad: string, detalle: string) => {
    void logAudit({ usuario, accion, entidad, detalle }).then((entry) => {
      setAuditLog((prev) => [entry, ...prev].slice(0, 10));
    });
  };

  const handleSaveHes = (e: FormEvent) => {
    e.preventDefault();
    if (activeModal?.type !== 'hes') return;
    const numero = hesNumero.trim();
    if (!numero || !hesFecha) {
      setFormError('Ingresa el número de HES y la fecha de recepción.');
      return;
    }
    const target = activeModal.item;
    const updated: EdpCobranzaItem = {
      ...target,
      estadoHes: 'hes_registrada',
      numeroHes: numero,
      fechaHes: hesFecha,
    };
    void db.edps.put(updated);
    setItems((prev) => prev.map((it) => (it.id === target.id ? updated : it)));
    appendAudit('Registro HES', 'Cobranza', `${target.obra} · ${numero} (${hesFecha})`);
    toast.success(`HES ${numero} registrada.`);
    setActiveModal(null);
  };

  const handleSaveAbono = (e: FormEvent) => {
    e.preventDefault();
    if (activeModal?.type !== 'abono') return;
    const monto = Number(abonoMonto);
    if (!Number.isInteger(monto) || monto <= 0) {
      setFormError('Ingresa un monto entero positivo en CLP.');
      return;
    }
    const target = activeModal.item;
    const antes = target.montoPagado;
    const despues = antes + monto;
    const nuevoAbono = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fechaHora: formatFechaHoraSegundos(),
      monto,
      usuario,
    };
    const updated: EdpCobranzaItem = {
      ...target,
      montoPagado: despues,
      abonos: [nuevoAbono, ...(target.abonos ?? [])],
    };
    void db.edps.put(updated);
    setItems((prev) => prev.map((it) => (it.id === target.id ? updated : it)));
    appendAudit(
      'Registro Abono',
      'Cobranza',
      `${target.obra}: ${formatClp(antes)} → ${formatClp(despues)}`,
    );
    toast.success(`Abono de ${formatClp(monto)} registrado.`);
    setActiveModal(null);
  };

  const handleOpenPdf = async (item: EdpCobranzaItem) => {
    setGeneratingPdfId(item.id);
    try {
      const [{ pdf }, { EdpDocument }, { loadLogoPngDataUrl }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('../pdf/EdpDocument'),
        import('../pdf/logoPng'),
      ]);
      const logoDataUrl = await loadLogoPngDataUrl();
      const neto = Math.round(item.montoTotal / 1.19);
      const blob = await pdf(
        <EdpDocument
          obra={item.obra}
          constructora={item.constructora}
          periodoLabel={formatPeriodoDisplay(item.periodo)}
          fechaEmision={item.fechaEmision}
          emisorNombre={emisorNombre}
          usuario={usuario}
          logoDataUrl={logoDataUrl}
          items={[
            {
              obraId: item.id,
              obraNombre: item.obra,
              fecha: item.fechaEmision,
              numeroReport: 'Resumen',
              desde: 'Vista previa resumen del período',
              hasta: item.obra,
              valorNeto: neto,
              syncStatus: 'synced',
              createdAt: Date.now(),
            },
          ]}
        />,
      ).toBlob();

      const url = URL.createObjectURL(blob);
      const win = window.open(url, '_blank', 'noopener,noreferrer');
      if (!win) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `EDP-${item.obra.replace(/\s+/g, '-')}.pdf`;
        a.click();
      }
      toast.success(`PDF de ${item.obra} listo.`);
    } catch {
      toast.error('No se pudo generar el PDF.');
    } finally {
      setGeneratingPdfId(null);
    }
  };

  const abonoSaldo =
    activeModal?.type === 'abono'
      ? Math.max(0, activeModal.item.montoTotal - activeModal.item.montoPagado)
      : 0;

  return (
    <div className="pb-28 lg:pb-10">
      {/* Cabecera móvil PWA */}
      <header className="sticky top-0 z-20 border-b border-[var(--outline-variant)] bg-[var(--surface)] lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img src="/lion-mark.svg" alt="Logo LTJ" className="h-8 w-8 shrink-0 object-contain" />
            <div>
              <h1 className="text-base font-bold text-[var(--on-surface)]">Cobranza Corporativa</h1>
              <div className="flex items-center gap-1.5 text-xs text-[var(--on-surface-variant)]">
                {isOnline ? (
                  <WifiHigh size={13} weight="bold" className="text-[var(--success)]" />
                ) : (
                  <WifiSlash size={13} weight="bold" className="text-[var(--warning)]" />
                )}
                <span>{isOnline ? 'En línea' : 'Sin conexión'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTerreno}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--outline)] bg-[var(--surface-container)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)]"
            >
              {isTerreno ? <Moon size={15} weight="bold" /> : <Sun size={15} weight="bold" />}
              <span>{isTerreno ? 'Oscuro' : 'Terreno'}</span>
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                aria-label="Cerrar sesión"
                className="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-full border border-[var(--outline)] text-[var(--danger)]"
              >
                <SignOut size={15} weight="bold" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="w-full space-y-6 px-4 pt-5 lg:px-8 lg:pt-6">
        {/* KPIs Corporativos */}
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
          <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">Cartera por cobrar</p>
            <p className="mt-1 text-xl font-bold text-[var(--on-surface)] tabular-nums lg:text-2xl">
              {formatClp(resumen.porCobrar)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">Mora vencida</p>
            <p className="mt-1 text-xl font-bold text-[var(--danger)] tabular-nums lg:text-2xl">
              {formatClp(resumen.vencido)}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">Pendiente de HES</p>
            <p className="mt-1 text-xl font-bold text-[var(--warning)] tabular-nums lg:text-2xl">
              {resumen.sinHes} {resumen.sinHes === 1 ? 'EDP' : 'EDPs'}
            </p>
          </div>
          <div className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">Total recaudado</p>
            <p className="mt-1 text-xl font-bold text-[var(--success)] tabular-nums lg:text-2xl">
              {formatClp(resumen.cobrado)}
            </p>
          </div>
        </section>

        {/* Barra de cobro total (Vencido / Por vencer / Al día) */}
        <section
          aria-label="Distribución de cartera por cobrar"
          className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-bold text-[var(--on-surface)]">
              Distribución de cartera por cobrar
            </span>
            <span className="text-xs font-bold text-[var(--on-surface)] tabular-nums">
              Total: {formatClp(resumen.porCobrar)}
            </span>
          </div>

          {resumen.porCobrar > 0 && (
            <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-container-high)]">
              <div
                style={{ width: `${(resumen.vencido / resumen.porCobrar) * 100}%` }}
                className="bg-[var(--danger)]"
              />
              <div
                style={{ width: `${(resumen.porVencer / resumen.porCobrar) * 100}%` }}
                className="bg-[var(--warning)]"
              />
              <div
                style={{ width: `${(resumen.alDia / resumen.porCobrar) * 100}%` }}
                className="bg-[var(--success)]"
              />
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-5 text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--danger)]" />
              Vencido <strong className="text-[var(--on-surface)]">{formatClp(resumen.vencido)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--warning)]" />
              Por vencer <strong className="text-[var(--on-surface)]">{formatClp(resumen.porVencer)}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
              <span className="h-2.5 w-2.5 rounded-full bg-[var(--success)]" />
              Al día <strong className="text-[var(--on-surface)]">{formatClp(resumen.alDia)}</strong>
            </span>
          </div>
        </section>

        {/* Barra de control + filtros */}
        <section aria-labelledby="edp-emitidos-heading" className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 id="edp-emitidos-heading" className="text-base font-bold text-[var(--on-surface)]">
              Estados de Pago (EDP) emitidos
            </h2>
            <span className="text-xs text-[var(--on-surface-variant)] tabular-nums">
              {visibleItems.length} de {items.length}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['todos', 'Todos'],
                  ['urgentes', `Urgentes (${alertasUrgentes.length})`],
                  ['al_dia', 'Al día'],
                  ['pagados', 'Pagados'],
                ] as [CarteraFilter, string][]
              ).map(([id, label]) => {
                const active = filter === id;
                const cls =
                  id === 'urgentes'
                    ? active
                      ? 'bg-[var(--danger)] text-white'
                      : 'border border-[var(--danger)]/50 bg-[var(--danger-container)] text-[var(--danger)]'
                    : active
                      ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                      : 'border border-[var(--outline)] bg-[var(--surface-container)] text-[var(--on-surface-variant)]';
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilter(id)}
                    className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${cls}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar obra, constructora o mes..."
              className="w-full px-3 py-1.5 text-xs sm:w-64"
            />
          </div>

          {/* Vista Escritorio: Tabla ejecutiva */}
          <div className="hidden overflow-x-auto rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] lg:block">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[var(--outline-variant)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)]">
                <tr>
                  <th className="px-4 py-3 font-bold">Obra / Período</th>
                  <th className="px-4 py-3 font-bold">Constructora</th>
                  <th className="px-4 py-3 font-bold">Envío EDP</th>
                  <th className="px-4 py-3 font-bold">HES</th>
                  <th className="px-4 py-3 font-bold">Plazo</th>
                  <th className="px-4 py-3 text-right font-bold">Saldo</th>
                  <th className="px-4 py-3 text-right font-bold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--outline-variant)]">
                {visibleItems.map((item) => {
                  const saldo = Math.max(0, item.montoTotal - item.montoPagado);
                  const isPaid = saldo === 0;
                  const isVencido = !isPaid && item.diasParaVencer < 0;
                  return (
                    <tr key={item.id} className="hover:bg-[var(--surface-container-high)]/40">
                      <td className="px-4 py-3">
                        <p className="font-bold text-[var(--on-surface)]">
                          {item.obra} · {formatPeriodoDisplay(item.periodo)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[var(--on-surface-variant)]">
                        {item.constructora}
                      </td>
                      <td className="px-4 py-3 text-[var(--on-surface-variant)] tabular-nums">
                        {formatDateDdMmYyyy(item.fechaEnvio)}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {item.estadoHes === 'hes_registrada' ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--success-container)] px-2 py-0.5 font-medium text-[var(--success)]">
                            {item.numeroHes ?? (item.fechaHes ? formatDateDdMmYyyy(item.fechaHes) : 'Registrada')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[var(--warning-container)] px-2 py-0.5 font-medium text-[var(--warning)]">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {isPaid ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[var(--success)]">
                            <CheckCircle size={14} weight="fill" /> Pagado
                          </span>
                        ) : isVencido ? (
                          <span className="inline-flex items-center gap-1 font-bold text-[var(--danger)]">
                            <WarningCircle size={14} weight="fill" /> -{Math.abs(item.diasParaVencer)} d
                          </span>
                        ) : (
                          <span className="font-medium text-[var(--on-surface-variant)]">
                            En {item.diasParaVencer} d
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-[var(--on-surface)] tabular-nums">
                        {formatClp(isPaid ? item.montoTotal : saldo)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.estadoHes === 'sin_hes' && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormError(null);
                                setHesNumero('');
                                setActiveModal({ type: 'hes', item });
                              }}
                              className="rounded-lg border border-[var(--outline)] px-2.5 py-1.5 font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
                            >
                              HES
                            </button>
                          )}
                          {!isPaid && (
                            <button
                              type="button"
                              onClick={() => {
                                setFormError(null);
                                setAbonoMonto(String(saldo));
                                setActiveModal({ type: 'abono', item });
                              }}
                              className="rounded-lg bg-[var(--primary)] px-2.5 py-1.5 font-bold text-[var(--on-primary)] hover:opacity-90"
                            >
                              Abono
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={generatingPdfId === item.id}
                            onClick={() => void handleOpenPdf(item)}
                            className="rounded-lg border border-[var(--outline)] px-2.5 py-1.5 font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] disabled:opacity-50"
                          >
                            {generatingPdfId === item.id ? '...' : 'PDF'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Vista Móvil PWA: Tarjetas compactas */}
          <ul className="space-y-3 lg:hidden">
            {visibleItems.map((item) => {
              const saldo = Math.max(0, item.montoTotal - item.montoPagado);
              const isPaid = saldo === 0;
              const isVencido = !isPaid && item.diasParaVencer < 0;
              return (
                <li
                  key={item.id}
                  className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[var(--on-surface)]">
                        {item.obra} · {formatPeriodoDisplay(item.periodo)}
                      </p>
                      <p className="text-xs text-[var(--on-surface-variant)]">
                        {item.constructora} · Env. {formatDateDdMmYyyy(item.fechaEnvio)}
                      </p>
                    </div>
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        isPaid
                          ? 'bg-[var(--success-container)] text-[var(--success)]'
                          : isVencido
                            ? 'bg-[var(--danger-container)] text-[var(--danger)]'
                            : 'bg-[var(--warning-container)] text-[var(--warning)]'
                      }`}
                    >
                      {isPaid ? 'Pagado' : isVencido ? `-${Math.abs(item.diasParaVencer)}d` : `En ${item.diasParaVencer}d`}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[var(--outline-variant)] pt-3">
                    <p className="text-lg font-bold text-[var(--on-surface)] tabular-nums">
                      {formatClp(isPaid ? item.montoTotal : saldo)}
                    </p>
                    <div className="flex gap-1.5">
                      {item.estadoHes === 'sin_hes' && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormError(null);
                            setHesNumero('');
                            setActiveModal({ type: 'hes', item });
                          }}
                          className="min-h-[36px] rounded-lg border border-[var(--outline)] px-3 text-xs font-medium text-[var(--on-surface)]"
                        >
                          HES
                        </button>
                      )}
                      {!isPaid && (
                        <button
                          type="button"
                          onClick={() => {
                            setFormError(null);
                            setAbonoMonto(String(saldo));
                            setActiveModal({ type: 'abono', item });
                          }}
                          className="min-h-[36px] rounded-lg bg-[var(--primary)] px-3 text-xs font-bold text-[var(--on-primary)]"
                        >
                          Abono
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={generatingPdfId === item.id}
                        onClick={() => void handleOpenPdf(item)}
                        aria-label={`Ver PDF de ${item.obra}`}
                        className="min-h-[36px] rounded-lg border border-[var(--outline)] px-2.5 text-xs text-[var(--on-surface)]"
                      >
                        <FilePdf size={16} />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {auditLog.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClockCounterClockwise size={18} className="text-[var(--primary)]" />
                <h2 className="text-base font-bold text-[var(--on-surface)]">
                  Auditoría reciente
                </h2>
              </div>
              <span className="text-xs text-[var(--on-surface-variant)] tabular-nums">
                Últimos {auditLog.length} movimientos
              </span>
            </div>

            {/* Tabla Escritorio */}
            <div className="hidden overflow-x-auto rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] lg:block">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[var(--outline-variant)] bg-[var(--surface-container-low)] text-[var(--on-surface-variant)]">
                  <tr>
                    <th className="px-4 py-3 font-bold">Fecha y hora</th>
                    <th className="px-4 py-3 font-bold">Usuario</th>
                    <th className="px-4 py-3 font-bold">Acción</th>
                    <th className="px-4 py-3 font-bold">Módulo</th>
                    <th className="px-4 py-3 font-bold">Qué se modificó</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--outline-variant)]">
                  {auditLog.map((entry) => {
                    const isDeactivate = entry.accion.toLowerCase().includes('desactiv');
                    const isCreate =
                      entry.accion.toLowerCase().includes('creac') ||
                      entry.accion.toLowerCase().includes('emis') ||
                      entry.accion.toLowerCase().includes('reactiv');
                    const badgeCls = isDeactivate
                      ? 'bg-[var(--danger-container)] text-[var(--danger)]'
                      : isCreate
                        ? 'bg-[var(--success-container)] text-[var(--success)]'
                        : 'bg-[var(--warning-container)] text-[var(--warning)]';

                    return (
                      <tr
                        key={entry.id ?? entry.createdAt}
                        className="hover:bg-[var(--surface-container-high)]/40"
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-[var(--on-surface-variant)] tabular-nums">
                          {entry.fechaHora}
                        </td>
                        <td className="px-4 py-3 font-medium text-[var(--on-surface)]">
                          {entry.usuario}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block rounded-md px-2 py-0.5 font-bold ${badgeCls}`}>
                            {entry.accion}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-[var(--on-surface-variant)]">
                          {entry.entidad}
                        </td>
                        <td className="px-4 py-3 text-[var(--on-surface)] tabular-nums">
                          {entry.detalle}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Tarjetas Móvil */}
            <ul className="space-y-2 lg:hidden">
              {auditLog.map((entry) => (
                <li
                  key={entry.id ?? entry.createdAt}
                  className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-3.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--on-surface)]">
                      {entry.accion} · {entry.entidad}
                    </span>
                    <span className="text-[11px] text-[var(--on-surface-variant)] tabular-nums">
                      {entry.fechaHora}
                    </span>
                  </div>
                  <p className="mt-1 text-[var(--on-surface)] tabular-nums">{entry.detalle}</p>
                  <p className="mt-1 text-[11px] text-[var(--on-surface-variant)]">
                    Por: {entry.usuario}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      <UntitledModal
        isOpen={Boolean(activeModal)}
        onClose={() => setActiveModal(null)}
        title={
          activeModal?.type === 'hes'
            ? `Registrar HES · ${activeModal.item.obra}`
            : activeModal
              ? `Registrar Abono · ${activeModal.item.obra}`
              : ''
        }
        subtitle={activeModal ? formatPeriodoDisplay(activeModal.item.periodo) : undefined}
        icon={
          activeModal?.type === 'hes' ? (
            <Receipt size={20} weight="duotone" />
          ) : (
            <CurrencyDollar size={20} weight="duotone" />
          )
        }
      >
        {activeModal && (
          <>
            {formError && (
              <p className="mb-3 rounded-xl bg-[var(--danger-container)] px-3 py-2 text-xs font-medium text-[var(--danger)]">
                {formError}
              </p>
            )}
            {activeModal.type === 'hes' ? (
              <form onSubmit={handleSaveHes} className="space-y-3">
                <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                  <span>N° de HES</span>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={hesNumero}
                    onChange={(e) => setHesNumero(e.target.value)}
                    placeholder="Ej. HES-44890"
                    className="w-full px-3 py-2 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                  <span>Fecha de recepción</span>
                  <input
                    type="date"
                    required
                    value={hesFecha}
                    onChange={(e) => setHesFecha(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums"
                  />
                </label>
                <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)]"
                  >
                    Guardar HES
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleSaveAbono} className="space-y-3">
                <div className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container-low)] p-3 text-xs tabular-nums">
                  <div>
                    <span className="text-[var(--on-surface-variant)]">Total EDP</span>
                    <p className="font-bold text-[var(--on-surface)]">
                      {formatClp(activeModal.item.montoTotal)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--on-surface-variant)]">Pagado</span>
                    <p className="font-bold text-[var(--success)]">
                      {formatClp(activeModal.item.montoPagado)}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--on-surface-variant)]">Saldo</span>
                    <p className="font-bold text-[var(--on-surface)]">
                      {formatClp(abonoSaldo)}
                    </p>
                  </div>
                </div>

                <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                  <span>Monto del abono (CLP)</span>
                  <input
                    type="number"
                    required
                    autoFocus
                    min={1}
                    step={1}
                    value={abonoMonto}
                    onChange={(e) => setAbonoMonto(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums"
                  />
                </label>

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[var(--on-surface-variant)]">
                    Historial de abonos
                  </p>
                  {(activeModal.item.abonos ?? []).length === 0 ? (
                    <p className="rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container-low)] px-3 py-2 text-xs text-[var(--on-surface-variant)]">
                      Sin abonos registrados aún.
                    </p>
                  ) : (
                    <ul className="max-h-36 divide-y divide-[var(--outline-variant)] overflow-y-auto rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container-low)] text-xs">
                      {(activeModal.item.abonos ?? []).map((ab) => (
                        <li key={ab.id} className="flex items-center justify-between gap-2 px-3 py-2">
                          <div>
                            <p className="font-medium text-[var(--on-surface)]">{ab.usuario}</p>
                            <p className="text-[11px] text-[var(--on-surface-variant)] tabular-nums">
                              {ab.fechaHora}
                            </p>
                          </div>
                          <span className="font-bold text-[var(--success)] tabular-nums">
                            {formatClp(ab.monto)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)]"
                  >
                    Guardar Abono
                  </button>
                </div>
              </form>
            )}
          </>
        )}
      </UntitledModal>

      <div className="fixed right-4 bottom-20 z-30 lg:hidden">
        <button
          type="button"
          onClick={onNewReport}
          className="inline-flex min-h-[56px] items-center gap-2 rounded-2xl bg-[var(--primary)] px-5 py-3.5 text-sm font-bold text-[var(--on-primary)] shadow-lg"
        >
          <Plus size={20} weight="bold" />
          <span>Nuevo Report</span>
        </button>
      </div>
    </div>
  );
}
