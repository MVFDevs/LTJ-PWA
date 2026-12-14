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
import { logAudit } from '../db/auditLog';

interface DashboardPageProps {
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

type CarteraFilter = 'urgentes' | 'al_dia' | 'pagados' | 'todos';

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

export function DashboardPage({
  isTerreno,
  onToggleTerreno,
  isOnline,
  onNewReport,
  emisorNombre,
  usuario,
  onLogout,
}: DashboardPageProps) {
  const [items, setItems] = useState<EdpCobranzaItem[]>(MOCK_EDP_COBRANZA);
  const [auditLog, setAuditLog] = useState<AuditLogRecord[]>([]);
  const [filter, setFilter] = useState<CarteraFilter>('todos');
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
      .limit(20)
      .toArray()
      .then((rows) => {
        if (active) setAuditLog(rows);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveModal(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  const alertasUrgentes = useMemo(
    () =>
      items
        .filter(
          (item) =>
            item.montoTotal - item.montoPagado > 0 &&
            item.diasParaVencer <= item.ventanaAvisoDias,
        )
        .sort((a, b) => a.diasParaVencer - b.diasParaVencer),
    [items],
  );

  const visibleItems = useMemo(() => {
    const list = items.filter((item) => {
      const saldo = item.montoTotal - item.montoPagado;
      if (filter === 'urgentes') return saldo > 0 && item.diasParaVencer <= item.ventanaAvisoDias;
      if (filter === 'al_dia') return saldo > 0 && item.diasParaVencer > item.ventanaAvisoDias;
      if (filter === 'pagados') return saldo <= 0;
      return true;
    });
    return [...list].sort((a, b) => a.diasParaVencer - b.diasParaVencer);
  }, [items, filter]);

  const sinHesNoUrgentes = useMemo(
    () =>
      items.filter(
        (item) =>
          item.estadoHes === 'sin_hes' &&
          !(item.montoTotal - item.montoPagado > 0 && item.diasParaVencer <= item.ventanaAvisoDias),
      ),
    [items],
  );

  const totalSinHes = useMemo(
    () => items.filter((item) => item.estadoHes === 'sin_hes').length,
    [items],
  );

  const resumenCobranza = useMemo(() => {
    let vencido = 0;
    let porVencer = 0;
    let alDia = 0;
    for (const item of items) {
      const saldo = Math.max(0, item.montoTotal - item.montoPagado);
      if (saldo === 0) continue;
      if (item.diasParaVencer < 0) vencido += saldo;
      else if (item.diasParaVencer <= item.ventanaAvisoDias) porVencer += saldo;
      else alDia += saldo;
    }
    const total = vencido + porVencer + alDia;
    return { vencido, porVencer, alDia, total };
  }, [items]);

  const appendAudit = (accion: string, entidad: string, detalle: string) => {
    void logAudit({ usuario, accion, entidad, detalle }).then((entry) => {
      setAuditLog((prev) => [entry, ...prev].slice(0, 20));
    });
  };

  const openHesModal = (item: EdpCobranzaItem) => {
    setFormError(null);
    setHesNumero('');
    setHesFecha(new Date().toISOString().slice(0, 10));
    setActiveModal({ type: 'hes', item });
  };

  const openAbonoModal = (item: EdpCobranzaItem) => {
    setFormError(null);
    const saldo = Math.max(0, item.montoTotal - item.montoPagado);
    setAbonoMonto(String(saldo));
    setActiveModal({ type: 'abono', item });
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
    const updatedItem: EdpCobranzaItem = {
      ...target,
      estadoHes: 'hes_registrada',
      numeroHes: numero,
      fechaHes: hesFecha,
    };
    void db.edps.put(updatedItem);
    setItems((prev) => prev.map((it) => (it.id === target.id ? updatedItem : it)));
    appendAudit(
      'Registro HES',
      'Cobranza',
      `${target.obra} · ${target.periodo}: sin HES → ${numero} (${hesFecha})`,
    );
    toast.success(`HES ${numero} registrada en ${target.obra}.`);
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
    const updatedItem: EdpCobranzaItem = { ...target, montoPagado: despues };
    void db.edps.put(updatedItem);

    setItems((prev) =>
      prev.map((it) => (it.id === target.id ? updatedItem : it)),
    );
    appendAudit(
      'Registro Abono',
      'Cobranza',
      `${target.obra} · ${target.periodo}: pagado ${formatClp(antes)} → ${formatClp(despues)}`,
    );
    toast.success(`Abono de ${formatClp(monto)} registrado en ${target.obra}.`);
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
          periodoLabel={item.periodo}
          fechaEmision={item.fechaEmision}
          emisorNombre={emisorNombre}
          usuario="Admin"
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
        a.download = `EDP-${item.obra.replace(/\s+/g, '-')}-${item.periodo.replace(/\s+/g, '-')}.pdf`;
        a.click();
      }
      toast.success(`PDF de ${item.obra} (${item.periodo}) listo.`);
    } catch {
      toast.error(`No se pudo generar el PDF de ${item.obra}. Intenta nuevamente.`);
    } finally {
      setGeneratingPdfId(null);
    }
  };

  const abonoModalSaldo =
    activeModal?.type === 'abono'
      ? Math.max(0, activeModal.item.montoTotal - activeModal.item.montoPagado)
      : 0;
  const abonoParsed = Number(abonoMonto);
  const isOverpayment =
    activeModal?.type === 'abono' &&
    Number.isFinite(abonoParsed) &&
    abonoParsed > abonoModalSaldo;

  return (
    <div className="pb-28 lg:pb-10">
      <header className="sticky top-0 z-20 border-b border-[var(--outline-variant)] bg-[var(--surface)] lg:hidden">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <img
              src="/lion-mark.svg"
              alt="Logo LTJ"
              className="h-8 w-8 shrink-0 object-contain"
            />
            <div>
              <h1 className="text-base font-bold tracking-tight text-[var(--on-surface)]">
                LTJ APP · Cobranza
              </h1>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--on-surface-variant)]">
                {isOnline ? (
                  <WifiHigh size={14} weight="bold" className="text-[var(--success)]" />
                ) : (
                  <WifiSlash size={14} weight="bold" className="text-[var(--warning)]" />
                )}
                <span>{isOnline ? 'En línea' : 'Sin conexión'}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleTerreno}
              aria-label={isTerreno ? 'Cambiar a modo oscuro M3' : 'Activar Modo Terreno'}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--outline)] bg-[var(--surface-container)] px-3 py-1.5 text-xs font-medium text-[var(--on-surface)]"
            >
              {isTerreno ? <Moon size={16} weight="bold" /> : <Sun size={16} weight="bold" />}
              <span>{isTerreno ? 'Oscuro' : 'Terreno'}</span>
            </button>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                aria-label="Cerrar sesión"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[var(--outline)] text-[var(--danger)] hover:bg-[var(--danger-container)]"
              >
                <SignOut size={16} weight="bold" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="w-full space-y-6 px-4 pt-5 lg:px-8 lg:pt-6">

        {/* Resumen 4 KPIs (Escritorio) */}
        <section
          aria-label="Indicadores clave"
          className="hidden lg:grid lg:grid-cols-4 lg:gap-4"
        >
          <div className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">
              Por cobrar total
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--on-surface)] tabular-nums">
              {formatClp(resumenCobranza.total)}
            </p>
            <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
              {items.filter((i) => i.montoTotal - i.montoPagado > 0).length} obras con saldo
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">
              Vencido (Mora)
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--danger)] tabular-nums">
              {formatClp(resumenCobranza.vencido)}
            </p>
            <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
              {alertasUrgentes.find((a) => a.diasParaVencer < 0)
                ? `${alertasUrgentes.find((a) => a.diasParaVencer < 0)!.obra} +${Math.abs(alertasUrgentes.find((a) => a.diasParaVencer < 0)!.diasParaVencer)} días`
                : 'Sin mora'}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">
              Pendiente de HES
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--warning)] tabular-nums">
              {totalSinHes} {totalSinHes === 1 ? 'obra' : 'obras'}
            </p>
            <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
              Esperando confirmación cliente
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
            <p className="text-xs font-medium text-[var(--on-surface-variant)]">
              Al día (dentro de plazo)
            </p>
            <p className="mt-1.5 text-2xl font-bold text-[var(--success)] tabular-nums">
              {formatClp(resumenCobranza.alDia)}
            </p>
            <p className="mt-1 text-xs text-[var(--on-surface-variant)]">
              Fuera de ventana de aviso
            </p>
          </div>
        </section>

        {/* Resumen compacto (Móvil) */}
        <section
          aria-label="Resumen por cobrar"
          className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4 lg:hidden"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="text-xs font-medium text-[var(--on-surface-variant)]">
              Por cobrar total
            </span>
            <span className="text-xs font-medium text-[var(--on-surface-variant)] tabular-nums">
              {items.filter((i) => i.montoTotal - i.montoPagado > 0).length} obras con saldo
            </span>
          </div>

          <p className="mt-1 text-3xl font-bold tracking-tight text-[var(--on-surface)] tabular-nums">
            {formatClp(resumenCobranza.total)}
          </p>

          {resumenCobranza.total > 0 && (
            <div className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-[var(--surface-container-high)]">
              <div
                style={{ width: `${(resumenCobranza.vencido / resumenCobranza.total) * 100}%` }}
                className="bg-[var(--danger)]"
              />
              <div
                style={{ width: `${(resumenCobranza.porVencer / resumenCobranza.total) * 100}%` }}
                className="bg-[var(--warning)]"
              />
              <div
                style={{ width: `${(resumenCobranza.alDia / resumenCobranza.total) * 100}%` }}
                className="bg-[var(--success)]"
              />
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-4 text-xs tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
              <span className="h-2 w-2 rounded-full bg-[var(--danger)]" />
              Vencido {formatClp(resumenCobranza.vencido)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
              <span className="h-2 w-2 rounded-full bg-[var(--warning)]" />
              Por vencer {formatClp(resumenCobranza.porVencer)}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[var(--on-surface-variant)]">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
              Al día {formatClp(resumenCobranza.alDia)}
            </span>
          </div>
        </section>

        <div className="space-y-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6 lg:space-y-0">
          <section aria-labelledby="alertas-heading" className="space-y-3 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2
                id="alertas-heading"
                className="text-base font-bold text-[var(--on-surface)]"
              >
                Cartera de Estados de Pago
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['todos', 'Todos'],
                    ['urgentes', `Urgentes (${alertasUrgentes.length})`],
                    ['al_dia', 'Al día'],
                    ['pagados', 'Pagados'],
                  ] as [CarteraFilter, string][]
                ).map(([id, label]) => {
                  const isActive = filter === id;
                  const style =
                    id === 'urgentes'
                      ? isActive
                        ? 'bg-[var(--danger)] text-white'
                        : 'border border-[var(--danger)]/50 bg-[var(--danger-container)] text-[var(--danger)] hover:opacity-90'
                      : isActive
                        ? 'bg-[var(--primary)] text-[var(--on-primary)]'
                        : 'border border-[var(--outline)] bg-[var(--surface-container)] text-[var(--on-surface-variant)] hover:text-[var(--on-surface)]';
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFilter(id)}
                      className={`min-h-[36px] rounded-full px-3 py-1 text-xs font-bold transition-colors ${style}`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {visibleItems.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-5">
                <CheckCircle size={24} weight="fill" className="shrink-0 text-[var(--success)]" />
                <div>
                  <p className="text-sm font-medium text-[var(--on-surface)]">
                    Sin EDPs en esta vista
                  </p>
                  <p className="text-xs text-[var(--on-surface-variant)]">
                    Cambia el filtro para revisar otros períodos o estados.
                  </p>
                </div>
              </div>
            ) : (
              <ul className="space-y-3">
                {visibleItems.map((item) => {
                  const saldo = Math.max(0, item.montoTotal - item.montoPagado);
                  const isPaid = saldo === 0;
                  const isVencido = !isPaid && item.diasParaVencer < 0;
                  const isUrgente = !isPaid && item.diasParaVencer <= item.ventanaAvisoDias;
                  const badgeBg = isPaid
                    ? 'bg-[var(--success-container)] text-[var(--success)]'
                    : isVencido
                      ? 'bg-[var(--danger-container)] text-[var(--danger)]'
                      : isUrgente
                        ? 'bg-[var(--warning-container)] text-[var(--warning)]'
                        : 'bg-[var(--success-container)] text-[var(--success)]';

                  return (
                    <li
                      key={item.id}
                      className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="text-base font-bold text-[var(--on-surface)]">
                            {item.obra} · {formatPeriodoDisplay(item.periodo)}
                          </p>
                          <p className="text-xs text-[var(--on-surface-variant)]">
                            {item.constructora} · Emitido {item.fechaEmision}
                            {item.numeroHes ? ` · ${item.numeroHes}` : ''}
                          </p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold tabular-nums ${badgeBg}`}
                        >
                          {isPaid ? (
                            <CheckCircle size={14} weight="fill" />
                          ) : (
                            <WarningCircle size={14} weight="fill" />
                          )}
                          {isPaid
                            ? 'Pagado'
                            : isVencido
                              ? `Vencido hace ${Math.abs(item.diasParaVencer)} d`
                              : `Vence en ${item.diasParaVencer} d`}
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl border border-[var(--outline-variant)] bg-[var(--surface-container-low)] p-2.5 text-xs">
                        <div className="space-y-0.5">
                          <span className="flex items-center gap-1 text-xs font-medium text-[var(--success)]">
                            <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                            EDP enviado
                          </span>
                          <p className="font-bold text-[var(--on-surface)] tabular-nums">
                            {item.fechaEnvio}
                          </p>
                        </div>

                        <div className="space-y-0.5">
                          <span
                            className={`flex items-center gap-1 text-xs font-medium ${
                              item.estadoHes === 'hes_registrada'
                                ? 'text-[var(--success)]'
                                : 'text-[var(--warning)]'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                item.estadoHes === 'hes_registrada'
                                  ? 'bg-[var(--success)]'
                                  : 'bg-[var(--warning)]'
                              }`}
                            />
                            HES
                          </span>
                          <p className="font-bold text-[var(--on-surface)] tabular-nums">
                            {item.estadoHes === 'hes_registrada'
                              ? item.fechaHes ?? item.numeroHes ?? 'Registrada'
                              : 'Pendiente'}
                          </p>
                        </div>

                        <div className="space-y-0.5">
                          <span
                            className={`flex items-center gap-1 text-xs font-medium ${
                              isPaid
                                ? 'text-[var(--success)]'
                                : isVencido
                                  ? 'text-[var(--danger)]'
                                  : 'text-[var(--warning)]'
                            }`}
                          >
                            <span
                              className={`h-2 w-2 rounded-full ${
                                isPaid
                                  ? 'bg-[var(--success)]'
                                  : isVencido
                                    ? 'bg-[var(--danger)]'
                                    : 'bg-[var(--warning)]'
                              }`}
                            />
                            Plazo
                          </span>
                          <p className="font-bold text-[var(--on-surface)] tabular-nums">
                            {isPaid
                              ? 'Saldado'
                              : isVencido
                                ? `${Math.abs(item.diasParaVencer)} d vencido`
                                : `En ${item.diasParaVencer} d`}
                          </p>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-[var(--outline-variant)] pt-3">
                        <div>
                          <span className="text-xs text-[var(--on-surface-variant)]">
                            {isPaid ? 'Total pagado' : 'Saldo pendiente'}
                          </span>
                          <p className="text-xl font-bold text-[var(--on-surface)] tabular-nums">
                            {formatClp(isPaid ? item.montoTotal : saldo)}
                          </p>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {item.estadoHes === 'sin_hes' && (
                            <button
                              type="button"
                              onClick={() => openHesModal(item)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--outline)] bg-[var(--surface-container-high)] px-3.5 py-2 text-xs font-medium text-[var(--on-surface)] hover:opacity-90"
                            >
                              <Receipt size={16} />
                              Registrar HES
                            </button>
                          )}
                          {!isPaid && (
                            <button
                              type="button"
                              onClick={() => openAbonoModal(item)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[var(--primary)] px-3.5 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
                            >
                              <CurrencyDollar size={16} weight="bold" />
                              Registrar Abono
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={generatingPdfId === item.id}
                            onClick={() => void handleOpenPdf(item)}
                            aria-label={`Ver PDF de ${item.obra} ${item.periodo}`}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3 py-2 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)] disabled:opacity-50"
                          >
                            <FilePdf size={16} />
                            {generatingPdfId === item.id ? 'Generando...' : 'PDF'}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <div className="space-y-6 lg:col-span-4">
            <section aria-labelledby="sin-hes-heading" className="space-y-3">
              <div className="flex items-baseline justify-between">
                <h2
                  id="sin-hes-heading"
                  className="text-base font-bold text-[var(--on-surface)]"
                >
                  Otros EDPs sin HES
                </h2>
                <span className="text-xs font-medium text-[var(--on-surface-variant)] tabular-nums">
                  {sinHesNoUrgentes.length}
                </span>
              </div>

              {sinHesNoUrgentes.length === 0 ? (
                <p className="rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4 text-sm text-[var(--on-surface-variant)]">
                  No hay otros EDPs pendientes de HES fuera de las alertas urgentes.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--outline-variant)] rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)]">
                  {sinHesNoUrgentes.map((item) => (
                    <li
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[var(--on-surface)]">
                          {item.obra} · {formatPeriodoDisplay(item.periodo)}
                        </p>
                        <p className="text-xs text-[var(--on-surface-variant)] tabular-nums">
                          Total: {formatClp(item.montoTotal)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openHesModal(item)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--outline)] px-3.5 py-2 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
                      >
                        <Receipt size={15} />
                        Registrar HES
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {auditLog.length > 0 && (
              <section aria-labelledby="audit-heading" className="space-y-3">
                <div className="flex items-center gap-2">
                  <ClockCounterClockwise size={18} className="text-[var(--on-surface-variant)]" />
                  <h2
                    id="audit-heading"
                    className="text-base font-bold text-[var(--on-surface)]"
                  >
                    Auditoría reciente
                  </h2>
                </div>
                <ul className="divide-y divide-[var(--outline-variant)] rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)]">
                  {auditLog.map((entry) => (
                    <li key={entry.id ?? entry.createdAt} className="p-3 text-xs">
                      <span className="font-bold text-[var(--on-surface)]">
                        {entry.accion} ({entry.entidad})
                      </span>{' '}
                      <span className="text-[var(--on-surface-variant)] tabular-nums">
                        · {entry.usuario} · {entry.fechaHora}
                      </span>
                      <p className="mt-0.5 text-[var(--on-surface-variant)] tabular-nums">
                        {entry.detalle}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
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
        subtitle={activeModal ? `Período: ${activeModal.item.periodo}` : undefined}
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
              <p
                role="alert"
                className="mb-3 rounded-xl bg-[var(--danger-container)] px-3 py-2 text-xs font-medium text-[var(--danger)]"
              >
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
                    className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
                  />
                </label>
                <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
                  <span>Fecha de recepción</span>
                  <input
                    type="date"
                    required
                    value={hesFecha}
                    onChange={(e) => setHesFecha(e.target.value)}
                    className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)] tabular-nums"
                  />
                </label>
                <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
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
                      {formatClp(abonoModalSaldo)}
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
                    className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)] tabular-nums"
                  />
                </label>

                {Number.isFinite(abonoParsed) && abonoParsed > 0 && (
                  <p className="text-xs text-[var(--on-surface-variant)] tabular-nums">
                    Monto a registrar: <strong className="text-[var(--on-surface)]">{formatClp(abonoParsed)}</strong>
                  </p>
                )}

                {isOverpayment && (
                  <p className="rounded-xl bg-[var(--warning-container)] px-3 py-2 text-xs font-medium text-[var(--warning)]">
                    Aviso: este monto supera el saldo pendiente (sobrepago permitido).
                  </p>
                )}

                <div className="flex justify-end gap-2 border-t border-[var(--outline-variant)] pt-4">
                  <button
                    type="button"
                    onClick={() => setActiveModal(null)}
                    className="min-h-[40px] rounded-xl border border-[var(--outline)] px-4 py-2 text-xs font-medium text-[var(--on-surface)] hover:bg-[var(--surface-container-high)]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="min-h-[40px] rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] hover:opacity-90"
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
          className="inline-flex min-h-[56px] items-center gap-2.5 rounded-2xl bg-[var(--primary)] px-5 py-3.5 text-sm font-bold text-[var(--on-primary)] shadow-lg transition-transform active:scale-95"
        >
          <Plus size={20} weight="bold" />
          <span>Nuevo Report</span>
        </button>
      </div>
    </div>
  );
}
