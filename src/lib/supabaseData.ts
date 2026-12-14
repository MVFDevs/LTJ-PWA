import { supabase } from './supabase';
import type { Obra } from '../data/mockObras';
import type { ReportRecord } from '../db/dexie';

interface ObraRow {
  id: string;
  nombre: string;
  plazo_pago_dias: number;
  dias_aviso_vencimiento: number;
  activo: boolean;
  constructoras: { nombre: string } | { nombre: string }[] | null;
}

interface ReportRow {
  id: string;
  obra_id: string;
  fecha: string;
  numero: number;
  origen: string;
  destino: string;
  monto_neto_clp: number;
  created_at: string;
  obras: { nombre: string } | { nombre: string }[] | null;
}

const pickNombre = (
  rel: { nombre: string } | { nombre: string }[] | null,
  fallback = 'Sin nombre',
): string => {
  if (!rel) return fallback;
  return Array.isArray(rel) ? (rel[0]?.nombre ?? fallback) : rel.nombre;
};

export async function fetchObrasFromSupabase(): Promise<Obra[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('obras')
    .select('id, nombre, plazo_pago_dias, dias_aviso_vencimiento, activo, constructoras(nombre)')
    .eq('activo', true)
    .order('nombre');

  if (error || !data) return null;

  return (data as ObraRow[]).map((row) => ({
    id: row.id,
    nombre: row.nombre,
    constructora: pickNombre(row.constructoras, 'Constructora'),
    plazoPagoDias: row.plazo_pago_dias,
    ventanaAvisoDias: row.dias_aviso_vencimiento,
    activa: row.activo,
  }));
}

export async function fetchReportsFromSupabase(): Promise<ReportRecord[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('reports')
    .select('id, obra_id, fecha, numero, origen, destino, monto_neto_clp, created_at, obras(nombre)')
    .eq('anulado', false)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error || !data) return null;

  return (data as ReportRow[]).map((row) => ({
    obraId: row.obra_id,
    obraNombre: pickNombre(row.obras, 'Obra'),
    fecha: row.fecha,
    numeroReport: String(row.numero),
    desde: row.origen,
    hasta: row.destino,
    valorNeto: row.monto_neto_clp,
    syncStatus: 'synced',
    createdAt: new Date(row.created_at).getTime(),
  }));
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
    .select('id, patente')
    .order('patente');
  if (error || !data) return null;
  return (data as { id: string; patente: string }[]).map((row) => ({
    id: row.id,
    patente: row.patente,
    activo: true,
  }));
}

export async function fetchConductoresFromSupabase(): Promise<ConductorItem[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('conductores')
    .select('id, nombre')
    .order('nombre');
  if (error || !data) return null;
  return (data as { id: string; nombre: string }[]).map((row) => ({
    id: row.id,
    nombre: row.nombre,
    activo: true,
  }));
}
