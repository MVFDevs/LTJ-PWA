import { supabase } from './supabase';
import type { Obra } from '../data/mockObras';
import type { EdpCobranzaItem } from '../data/mockCobranza';
import type { ReportRecord } from '../db/dexie';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ensureUuid = (id?: string): string =>
  id && UUID_RE.test(id) ? id : crypto.randomUUID();

interface ObraRow {
  id: string;
  constructora_id: string;
  nombre: string;
  plazo_pago_dias: number;
  dias_aviso_vencimiento: number;
  email_contacto?: string | null;
  activo: boolean;
  constructoras: { nombre: string } | { nombre: string }[] | null;
}

interface ReportRow {
  id: string;
  obra_id: string;
  conductor_id: string | null;
  camion_id: string | null;
  fecha: string;
  numero: number;
  origen: string;
  destino: string;
  monto_neto_clp: number;
  numeros_guia?: string[] | null;
  comentarios?: string | null;
  anulado: boolean;
  created_at: string;
  obras: { nombre: string } | { nombre: string }[] | null;
  conductores: { nombre: string } | { nombre: string }[] | null;
  camiones: { patente: string } | { patente: string }[] | null;
}

export interface ConstructoraItem {
  id: string;
  nombre: string;
  direccion?: string;
  personaContacto?: string;
  activo: boolean;
}

export interface CamionItem {
  id: string;
  patente: string;
  marca?: string;
  modelo?: string;
  tonelaje?: string;
  activo: boolean;
}

export interface ConductorItem {
  id: string;
  nombre: string;
  apellidos?: string;
  telefono?: string;
  correo?: string;
  activo: boolean;
}

const pickRel = <T extends Record<string, string>>(
  rel: T | T[] | null,
  key: keyof T,
  fallback: string,
): string => {
  if (!rel) return fallback;
  return Array.isArray(rel) ? (rel[0]?.[key] ?? fallback) : (rel[key] ?? fallback);
};

export async function fetchObrasFromSupabase(): Promise<Obra[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('obras')
    .select('id, constructora_id, nombre, plazo_pago_dias, dias_aviso_vencimiento, email_contacto, activo, constructoras(nombre)')
    .order('nombre');

  if (error || !data) return null;

  return (data as ObraRow[]).map((row) => ({
    id: row.id,
    nombre: row.nombre,
    constructora: pickRel(row.constructoras, 'nombre', 'Constructora'),
    emailContacto: row.email_contacto ?? undefined,
    plazoPagoDias: row.plazo_pago_dias,
    ventanaAvisoDias: row.dias_aviso_vencimiento,
    activa: row.activo,
  }));
}

export async function fetchConstructorasFromSupabase(): Promise<ConstructoraItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('constructoras')
    .select('id, nombre, activo')
    .order('nombre');
  if (error || !data) return null;
  return (data as { id: string; nombre: string; activo: boolean }[]).map((row) => ({
    id: row.id,
    nombre: row.nombre,
    activo: row.activo ?? true,
  }));
}

export async function fetchCamionesFromSupabase(): Promise<CamionItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('camiones')
    .select('id, patente, tonelaje, activo')
    .order('patente');
  if (error || !data) return null;
  return (data as { id: string; patente: string; tonelaje: number; activo: boolean }[]).map((row) => ({
    id: row.id,
    patente: row.patente,
    tonelaje: row.tonelaje ? `${String(row.tonelaje).replace('.', ',')} T` : undefined,
    activo: row.activo ?? true,
  }));
}

export async function fetchConductoresFromSupabase(): Promise<ConductorItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('conductores')
    .select('id, nombre, telefono, activo')
    .order('nombre');
  if (error || !data) return null;
  return (data as { id: string; nombre: string; telefono: string | null; activo: boolean }[]).map(
    (row) => ({
      id: row.id,
      nombre: row.nombre,
      telefono: row.telefono ?? undefined,
      activo: row.activo ?? true,
    }),
  );
}

export async function fetchReportsFromSupabase(): Promise<ReportRecord[] | null> {
  if (!supabase) return null;
  const baseSelect =
    'id, obra_id, conductor_id, camion_id, fecha, numero, origen, destino, monto_neto_clp, anulado, created_at, obras(nombre), conductores(nombre), camiones(patente)';
  let { data, error } = await supabase
    .from('reports')
    .select(
      'id, obra_id, conductor_id, camion_id, fecha, numero, origen, destino, monto_neto_clp, numeros_guia, comentarios, anulado, created_at, obras(nombre), conductores(nombre), camiones(patente)',
    )
    .order('created_at', { ascending: false })
    .limit(100);

  if (
    error &&
    (error.message.includes('numeros_guia') || error.message.includes('comentarios'))
  ) {
    const fallback = await supabase
      .from('reports')
      .select(baseSelect)
      .order('created_at', { ascending: false })
      .limit(100);
    data = fallback.data as typeof data;
    error = fallback.error;
  }

  if (error || !data) return null;

  return (data as ReportRow[]).map((row) => ({
    remoteId: row.id,
    obraId: row.obra_id,
    obraNombre: pickRel(row.obras, 'nombre', 'Obra'),
    conductorId: row.conductor_id ?? undefined,
    conductorNombre: row.conductores ? pickRel(row.conductores, 'nombre', '') : undefined,
    camionId: row.camion_id ?? undefined,
    camionPatente: row.camiones ? pickRel(row.camiones, 'patente', '') : undefined,
    fecha: row.fecha,
    numeroReport: String(row.numero),
    desde: row.origen,
    hasta: row.destino,
    valorNeto: row.monto_neto_clp,
    numerosGuia: Array.isArray(row.numeros_guia) ? row.numeros_guia : [],
    comentarios: row.comentarios ?? undefined,
    activo: !row.anulado,
    syncStatus: 'synced',
    createdAt: new Date(row.created_at).getTime(),
  }));
}

export async function upsertConstructoraToSupabase(item: ConstructoraItem): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('constructoras').upsert({
    id: ensureUuid(item.id),
    nombre: item.nombre,
    activo: item.activo,
  });
  return !error;
}

export async function upsertObraToSupabase(
  obra: Obra,
  constructoraId: string,
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('obras').upsert({
    id: ensureUuid(obra.id),
    constructora_id: ensureUuid(constructoraId),
    nombre: obra.nombre,
    email_contacto: obra.emailContacto?.trim() || null,
    plazo_pago_dias: obra.plazoPagoDias,
    dias_aviso_vencimiento: obra.ventanaAvisoDias,
    activo: obra.activa,
  });
  return !error;
}

export async function upsertConductorToSupabase(item: ConductorItem): Promise<boolean> {
  if (!supabase) return false;
  const fullName = [item.nombre, item.apellidos].filter(Boolean).join(' ');
  const { error } = await supabase.from('conductores').upsert({
    id: ensureUuid(item.id),
    nombre: fullName,
    telefono: item.telefono ?? null,
    activo: item.activo,
  });
  return !error;
}

export async function upsertCamionToSupabase(item: CamionItem): Promise<boolean> {
  if (!supabase) return false;
  const parsedTon = Number(
    (item.tonelaje ?? '1.8').replace(',', '.').replace(/[^\d.]/g, ''),
  );
  const { error } = await supabase.from('camiones').upsert({
    id: ensureUuid(item.id),
    patente: item.patente,
    tonelaje: Number.isFinite(parsedTon) && parsedTon > 0 ? parsedTon : 1.8,
    activo: item.activo,
  });
  return !error;
}

export async function syncReportToSupabase(record: ReportRecord): Promise<string | null> {
  if (!supabase) return null;
  const numero = Number(record.numeroReport);
  if (!Number.isInteger(numero)) return null;

  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;

  const id = ensureUuid(record.remoteId);
  const basePayload = {
    id,
    client_id: id,
    numero,
    fecha: record.fecha,
    origen: record.desde,
    destino: record.hasta,
    monto_neto_clp: record.valorNeto,
    obra_id: ensureUuid(record.obraId),
    camion_id: record.camionId && UUID_RE.test(record.camionId) ? record.camionId : null,
    conductor_id:
      record.conductorId && UUID_RE.test(record.conductorId) ? record.conductorId : null,
    anulado: record.activo === false,
    created_by: userData.user.id,
  };

  let { error } = await supabase.from('reports').upsert(
    {
      ...basePayload,
      numeros_guia: record.numerosGuia ?? [],
      comentarios: record.comentarios?.trim() || null,
    },
    { onConflict: 'numero' },
  );

  if (
    error &&
    (error.message.includes('numeros_guia') || error.message.includes('comentarios'))
  ) {
    const fallback = await supabase
      .from('reports')
      .upsert(basePayload, { onConflict: 'numero' });
    error = fallback.error;
  }

  return error ? null : id;
}

export async function upsertEdpToSupabase(input: {
  obraId: string;
  periodoYm: string;
  totalNeto: number;
  ivaClp: number;
  totalClp: number;
}): Promise<string | null> {
  if (!supabase) return null;
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;

  const periodoDate = `${input.periodoYm}-01`;
  const todayIso = new Date().toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from('edp')
    .upsert(
      {
        obra_id: ensureUuid(input.obraId),
        periodo: periodoDate,
        fecha_emision: todayIso,
        fecha_envio: todayIso,
        iva_pct: 19,
        total_neto_clp: input.totalNeto,
        iva_clp: input.ivaClp,
        total_clp: input.totalClp,
        emitido_at: new Date().toISOString(),
        created_by: userData.user.id,
      },
      { onConflict: 'obra_id,periodo' },
    )
    .select('id')
    .single();

  if (error || !data) return null;
  return (data as { id: string }).id;
}

export async function registerHesInSupabase(
  edpId: string,
  hesNumero: string,
  hesFechaIso: string,
): Promise<boolean> {
  if (!supabase || !UUID_RE.test(edpId)) return false;
  const { error } = await supabase
    .from('edp')
    .update({ hes_numero: hesNumero, hes_fecha: hesFechaIso })
    .eq('id', edpId);
  return !error;
}

export async function insertPagoInSupabase(
  edpId: string,
  montoClp: number,
): Promise<boolean> {
  if (!supabase || !UUID_RE.test(edpId)) return false;
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return false;

  const id = crypto.randomUUID();
  const { error } = await supabase.from('edp_pagos').insert({
    id,
    client_id: id,
    edp_id: edpId,
    monto_clp: montoClp,
    fecha_pago: new Date().toISOString().slice(0, 10),
    created_by: userData.user.id,
  });
  return !error;
}

export async function fetchEdpsFromSupabase(): Promise<EdpCobranzaItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('edp')
    .select(
      'id, periodo, fecha_emision, fecha_envio, hes_numero, hes_fecha, total_clp, obras(nombre, plazo_pago_dias, dias_aviso_vencimiento, constructoras(nombre)), edp_pagos(id, monto_clp, fecha_pago, created_at)',
    )
    .order('periodo', { ascending: false });

  if (error || !data) return null;

  type EdpRow = {
    id: string;
    periodo: string;
    fecha_emision: string;
    fecha_envio: string | null;
    hes_numero: string | null;
    hes_fecha: string | null;
    total_clp: number;
    obras:
      | {
          nombre: string;
          plazo_pago_dias: number;
          dias_aviso_vencimiento: number;
          constructoras: { nombre: string } | { nombre: string }[] | null;
        }
      | null;
    edp_pagos: { id: string; monto_clp: number; fecha_pago: string; created_at: string }[];
  };

  const todayMs = new Date().setHours(0, 0, 0, 0);

  return (data as unknown as EdpRow[]).map((row) => {
    const envioIso = row.fecha_envio ?? row.fecha_emision;
    const plazoDias = row.obras?.plazo_pago_dias ?? 30;
    const ventanaDias = row.obras?.dias_aviso_vencimiento ?? 5;
    const envioMs = new Date(`${envioIso}T00:00:00`).getTime();
    const venceMs = envioMs + plazoDias * 86_400_000;
    const diasParaVencer = Math.ceil((venceMs - todayMs) / 86_400_000);
    const pagos = row.edp_pagos ?? [];
    const montoPagado = pagos.reduce((acc, p) => acc + p.monto_clp, 0);

    return {
      id: row.id,
      obra: row.obras?.nombre ?? 'Obra',
      constructora: row.obras?.constructoras
        ? pickRel(row.obras.constructoras, 'nombre', 'Constructora')
        : 'Constructora',
      periodo: row.periodo.slice(0, 7),
      fechaEmision: row.fecha_emision,
      fechaEnvio: envioIso,
      diasParaVencer,
      ventanaAvisoDias: ventanaDias,
      montoTotal: row.total_clp,
      montoPagado,
      abonos: pagos.map((p) => ({
        id: p.id,
        fechaHora: p.fecha_pago,
        monto: p.monto_clp,
        usuario: 'Admin',
      })),
      estadoHes: row.hes_numero ? 'hes_registrada' : 'sin_hes',
      numeroHes: row.hes_numero ?? undefined,
      fechaHes: row.hes_fecha ?? undefined,
    };
  });
}

export interface RoleItem {
  codigo: string;
  nombre: string;
  descripcion?: string;
}

export interface UsuarioItem {
  id: string;
  nombre: string;
  apellido: string;
  correo: string;
  rolCodigo: string;
  activo: boolean;
  firmaDataUrl?: string;
}

export async function fetchRolesFromSupabase(): Promise<RoleItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('roles')
    .select('codigo, nombre, descripcion')
    .order('nombre');
  if (error || !data) return null;
  return data as RoleItem[];
}

export async function fetchUsuariosFromSupabase(): Promise<UsuarioItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, nombre, rol_codigo, activo, firma_data_url')
    .order('nombre');
  if (error || !data) return null;
  return (
    data as {
      id: string;
      nombre: string;
      rol_codigo: string;
      activo: boolean;
      firma_data_url: string | null;
    }[]
  ).map((row) => {
    const parts = row.nombre.trim().split(/\s+/);
    const nombre = parts[0] ?? row.nombre;
    const apellido = parts.slice(1).join(' ');
    return {
      id: row.id,
      nombre,
      apellido,
      correo: '',
      rolCodigo: row.rol_codigo || 'admin',
      activo: row.activo ?? true,
      firmaDataUrl: row.firma_data_url ?? undefined,
    };
  });
}

export async function upsertUsuarioProfileToSupabase(item: UsuarioItem): Promise<boolean> {
  if (!supabase) return false;
  const fullName = [item.nombre, item.apellido].filter(Boolean).join(' ').trim();
  const { error } = await supabase.from('profiles').upsert({
    id: ensureUuid(item.id),
    nombre: fullName,
    rol_codigo: item.rolCodigo || 'admin',
    activo: item.activo,
    firma_data_url: item.firmaDataUrl?.trim() || null,
  });
  return !error;
}

export async function updateUserFirmaInSupabase(
  userId: string,
  firmaDataUrl: string | null,
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('profiles')
    .update({ firma_data_url: firmaDataUrl?.trim() || null })
    .eq('id', ensureUuid(userId));
  return !error;
}

async function extractEdgeFunctionError(error: { message: string }): Promise<string> {
  let detailed = error.message;
  const ctx = (error as { context?: Response }).context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const body = (await ctx.json()) as { error?: string };
      if (body?.error) detailed = body.error;
    } catch {
      // fallback to error.message
    }
  }
  return detailed;
}

export async function createAuthUsuarioInSupabase(input: {
  correo: string;
  password: string;
  nombre: string;
  apellido: string;
  rolCodigo: string;
}): Promise<{ id: string | null; error?: string }> {
  if (!supabase) return { id: null };
  const { data, error } = await supabase.functions.invoke<{ id?: string; error?: string }>(
    'admin-create-user',
    { body: input },
  );
  if (error) {
    return { id: null, error: await extractEdgeFunctionError(error) };
  }
  if (data?.error) {
    return { id: null, error: data.error };
  }
  return { id: data?.id ?? null };
}

export async function sendReportPdfEmail(input: {
  to: string;
  numeroReport: string;
  obraNombre: string;
  fecha: string;
  filename: string;
  pdfBase64: string;
}): Promise<{ ok: boolean; error?: string }> {
  if (!supabase) return { ok: false, error: 'Supabase no configurado.' };
  const { data, error } = await supabase.functions.invoke<{ ok?: boolean; error?: string }>(
    'send-report-email',
    { body: input },
  );
  if (error) {
    return { ok: false, error: await extractEdgeFunctionError(error) };
  }
  if (data?.error) {
    return { ok: false, error: data.error };
  }
  return { ok: Boolean(data?.ok) };
}
