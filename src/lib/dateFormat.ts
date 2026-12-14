export function formatDateDdMmYyyy(value: string): string {
  const clean = value.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    const [y, m, d] = clean.split('-');
    return `${d}-${m}-${y}`;
  }
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(clean)) {
    return clean.replaceAll('/', '-');
  }
  return clean;
}

export function formatTodayDdMmYyyy(date = new Date()): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  return `${d}-${m}-${y}`;
}

export function formatPeriodoLabel(periodo: string): string {
  if (!/^\d{4}-\d{2}$/.test(periodo)) return periodo;
  const [y, m] = periodo.split('-').map(Number);
  if (!y || !m) return periodo;
  const raw = new Date(y, m - 1, 1).toLocaleDateString('es-CL', {
    month: 'long',
    year: 'numeric',
  });
  const cleaned = raw.replace(' de ', ' ');
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
}
