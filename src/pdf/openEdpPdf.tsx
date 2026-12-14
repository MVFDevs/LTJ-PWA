import type { ReportRecord } from '../db/dexie';

export interface GenerateEdpPdfInput {
  obra: string;
  constructora: string;
  periodoLabel: string;
  fechaEmision: string;
  emisorNombre: string;
  usuario: string;
  items: ReportRecord[];
}

export async function generateEdpPdfBlob(input: GenerateEdpPdfInput): Promise<Blob> {
  const [{ pdf }, { EdpDocument }, { loadLogoPngDataUrl }] = await Promise.all([
    import('@react-pdf/renderer'),
    import('./EdpDocument'),
    import('./logoPng'),
  ]);
  const logoDataUrl = await loadLogoPngDataUrl();

  return pdf(
    <EdpDocument
      obra={input.obra}
      constructora={input.constructora}
      periodoLabel={input.periodoLabel}
      fechaEmision={input.fechaEmision}
      emisorNombre={input.emisorNombre}
      usuario={input.usuario}
      logoDataUrl={logoDataUrl}
      items={input.items}
    />,
  ).toBlob();
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function openPdfOrDownload(blob: Blob, fallbackFilename: string): void {
  const url = URL.createObjectURL(blob);
  const win = window.open(url, '_blank', 'noopener,noreferrer');
  if (!win) {
    const a = document.createElement('a');
    a.href = url;
    a.download = fallbackFilename;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
