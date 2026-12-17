import Dexie, { type Table } from 'dexie';
import type { Obra } from '../data/mockObras';
import type { EdpCobranzaItem } from '../data/mockCobranza';
import type {
  CamionItem,
  ConductorItem,
  ConstructoraItem,
  UsuarioItem,
} from '../lib/supabaseData';

export interface ReportDraft {
  id: string; // 'current_report'
  obraId: string;
  conductorId: string;
  camionId: string;
  fecha: string;
  numeroReport: string;
  desde: string;
  hasta: string;
  valorNeto: string;
  numerosGuia: string[];
  comentarios: string;
  firmaDataUrl?: string;
  updatedAt: number;
}

export interface ReportRecord {
  id?: number;
  remoteId?: string;
  obraId: string;
  obraNombre: string;
  conductorId?: string;
  conductorNombre?: string;
  camionId?: string;
  camionPatente?: string;
  fecha: string;
  numeroReport: string;
  desde: string;
  hasta: string;
  valorNeto: number;
  numerosGuia?: string[];
  comentarios?: string;
  firmaDataUrl?: string;
  conductorFirmaDataUrl?: string;
  activo?: boolean;
  syncStatus: 'pending' | 'synced';
  createdAt: number;
}

export interface AuditLogRecord {
  id?: number;
  usuario: string;
  fechaHora: string; // con fecha, hora y segundos
  accion: string;
  entidad: string;
  detalle: string;
  createdAt: number;
}

class LtjDatabase extends Dexie {
  drafts!: Table<ReportDraft, string>;
  reports!: Table<ReportRecord, number>;
  auditLogs!: Table<AuditLogRecord, number>;
  constructoras!: Table<ConstructoraItem, string>;
  obras!: Table<Obra, string>;
  conductores!: Table<ConductorItem, string>;
  camiones!: Table<CamionItem, string>;
  edps!: Table<EdpCobranzaItem, string>;
  usuarios!: Table<UsuarioItem, string>;

  constructor() {
    super('ltj_pwa_db');
    this.version(7).stores({
      drafts: 'id',
      reports: '++id, &numeroReport, obraId, conductorId, camionId, fecha, syncStatus, createdAt',
      auditLogs: '++id, entidad, accion, createdAt',
      constructoras: 'id, nombre, activo',
      obras: 'id, nombre, constructora, activa',
      conductores: 'id, nombre, activo',
      camiones: 'id, patente, activo',
      edps: 'id, obra, periodo, estadoHes',
      usuarios: 'id, nombre, correo, rolCodigo, activo',
    });
  }
}

export const db = new LtjDatabase();
