import { describe, expect, it } from 'vitest';
import { formatDateDdMmYyyy, formatPeriodoLabel } from '../dateFormat';

describe('dateFormat', () => {
  it('convierte fechas ISO YYYY-MM-DD a dd-mm-yyyy', () => {
    expect(formatDateDdMmYyyy('2026-12-14')).toBe('14-12-2026');
  });

  it('convierte fechas con barras DD/MM/YYYY a dd-mm-yyyy', () => {
    expect(formatDateDdMmYyyy('30/11/2026')).toBe('30-11-2026');
  });

  it('formatea YYYY-MM a mes capitalizado y año', () => {
    expect(formatPeriodoLabel('2026-12')).toBe('Diciembre 2026');
  });
});
