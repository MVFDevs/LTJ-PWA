import { db, type AuditLogRecord } from './dexie';
import { supabase } from '../lib/supabase';

export interface LogAuditInput {
  usuario?: string;
  accion: string;
  entidad: string;
  detalle: string;
  antes?: Record<string, unknown> | null;
  despues?: Record<string, unknown> | null;
}

export function formatFechaHoraSegundos(date = new Date()): string {
  const d = String(date.getDate()).padStart(2, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const y = date.getFullYear();
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const ss = String(date.getSeconds()).padStart(2, '0');
  return `${d}-${m}-${y} ${hh}:${mm}:${ss}`;
}

export async function logAudit({
  usuario = 'Admin',
  accion,
  entidad,
  detalle,
  antes = null,
  despues = null,
}: LogAuditInput): Promise<AuditLogRecord> {
  const entry: AuditLogRecord = {
    usuario,
    fechaHora: formatFechaHoraSegundos(),
    accion,
    entidad,
    detalle,
    createdAt: Date.now(),
  };

  const id = await db.auditLogs.add(entry);

  const sb = supabase;
  if (sb) {
    void sb.auth.getUser().then(({ data }) => {
      if (!data.user) return;
      void sb.from('audit_log').insert({
        user_id: data.user.id,
        user_email: data.user.email ?? usuario,
        user_nombre: usuario,
        accion,
        entidad,
        antes,
        despues,
        metadata: { detalle, fechaHora: entry.fechaHora },
      });
    });
  }

  return { ...entry, id };
}
