import { useEffect, useState, type FormEvent } from 'react';
import { PenNib, Signature } from '@phosphor-icons/react';
import toast from 'react-hot-toast';
import { logAudit } from '../db/auditLog';
import { SignaturePad } from '../components/SignaturePad';

interface AjustesPageProps {
  emisorNombre: string;
  onSaveEmisor: (nombre: string) => void;
  userFirmaDataUrl: string;
  onSaveUserFirma: (firmaDataUrl: string) => Promise<boolean>;
  usuario: string;
}

export function AjustesPage({
  emisorNombre,
  onSaveEmisor,
  userFirmaDataUrl,
  onSaveUserFirma,
  usuario,
}: AjustesPageProps) {
  const [firma, setFirma] = useState(emisorNombre);
  const [userFirma, setUserFirma] = useState(userFirmaDataUrl);
  const [savingUserFirma, setSavingUserFirma] = useState(false);

  useEffect(() => {
    setUserFirma(userFirmaDataUrl);
  }, [userFirmaDataUrl]);

  const handleSaveFirma = async (e: FormEvent) => {
    e.preventDefault();
    const clean = firma.trim();
    if (!clean) return;
    onSaveEmisor(clean);
    await logAudit({
      usuario,
      accion: 'Modificación',
      entidad: 'Ajustes',
      detalle: `Firma PDF: "${emisorNombre}" → "${clean}"`,
    });
    toast.success('Firma guardada para próximos PDFs.');
  };

  const handleSaveUserFirma = async (e: FormEvent) => {
    e.preventDefault();
    setSavingUserFirma(true);
    try {
      const ok = await onSaveUserFirma(userFirma);
      await logAudit({
        usuario,
        accion: 'Modificación',
        entidad: 'Ajustes',
        detalle: userFirma
          ? `Firma manuscrita actualizada para ${usuario}`
          : `Firma manuscrita eliminada para ${usuario}`,
      });
      toast.success(
        ok
          ? 'Tu firma personal se guardó y se aplicará automáticamente en nuevos reports.'
          : 'Firma guardada localmente en el dispositivo.',
      );
    } finally {
      setSavingUserFirma(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 pt-5 pb-28">
      <section className="space-y-4 rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
        <div className="flex items-center gap-2">
          <PenNib size={20} className="text-[var(--primary)]" />
          <div>
            <h2 className="text-base font-bold text-[var(--on-surface)]">
              Mi firma manuscrita ({usuario})
            </h2>
            <p className="text-xs text-[var(--on-surface-variant)]">
              Se adjuntará automáticamente en el lado izquierdo (conductor) de los reports PDF que generes.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveUserFirma} className="space-y-3">
          <SignaturePad value={userFirma} onChange={setUserFirma} />

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingUserFirma}
              className="min-h-[40px] rounded-full bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)] disabled:opacity-50"
            >
              {savingUserFirma ? 'Guardando...' : 'Guardar mi firma'}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4 rounded-2xl border border-[var(--outline-variant)] bg-[var(--surface-container)] p-4">
        <div className="flex items-center gap-2">
          <Signature size={20} className="text-[var(--primary)]" />
          <h2 className="text-base font-bold text-[var(--on-surface)]">
            Firma en PDF (EDP)
          </h2>
        </div>

        <form onSubmit={handleSaveFirma} className="space-y-3">
          <label className="block text-xs font-medium text-[var(--on-surface-variant)]">
            <span>Nombre del emisor que aparece en la firma del PDF</span>
            <input
              type="text"
              value={firma}
              onChange={(e) => setFirma(e.target.value)}
              placeholder="Ej. Administración LTJ"
              className="w-full rounded-xl border border-[var(--outline)] bg-[var(--surface-container-low)] px-3 py-2.5 text-sm text-[var(--on-surface)]"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              className="min-h-[40px] rounded-full bg-[var(--primary)] px-4 py-2 text-xs font-bold text-[var(--on-primary)]"
            >
              Guardar firma
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
