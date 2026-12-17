import { renderToBuffer } from '@react-pdf/renderer';
import { describe, expect, it } from 'vitest';
import { ReportDocument } from '../ReportDocument';

describe('ReportDocument', () => {
  it('genera un PDF válido con el formato de Reporte Diario', async () => {
    const buffer = await renderToBuffer(
      <ReportDocument
        constructora="Constructora Prueba S.A."
        record={{
          obraId: 'obra-1',
          obraNombre: 'Los Militares',
          conductorNombre: 'Juan Pérez',
          camionPatente: 'ABCD-12',
          fecha: '2026-12-16',
          numeroReport: '951',
          desde: 'Planta Norte',
          hasta: 'Obra Los Militares',
          valorNeto: 250000,
          numerosGuia: ['G-101', 'G-102'],
          comentarios: 'Viaje sin novedades',
          syncStatus: 'synced',
          createdAt: Date.now(),
        }}
      />,
    );

    expect(buffer.byteLength).toBeGreaterThan(1000);
    expect(buffer.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });
});
