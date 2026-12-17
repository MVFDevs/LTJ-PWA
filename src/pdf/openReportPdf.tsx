import { pdf } from '@react-pdf/renderer';
import { ReportDocument } from './ReportDocument';
import { loadLogoPngDataUrl } from './logoPng';
import type { ReportRecord } from '../db/dexie';

export interface GenerateReportPdfInput {
  record: ReportRecord;
  constructora: string;
}

export async function generateReportPdfBlob(input: GenerateReportPdfInput): Promise<Blob> {
  const logoDataUrl = await loadLogoPngDataUrl();

  return pdf(
    <ReportDocument
      record={input.record}
      constructora={input.constructora}
      logoDataUrl={logoDataUrl}
    />,
  ).toBlob();
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('No se pudo convertir el PDF a base64'));
    reader.readAsDataURL(blob);
  });
}
