export type EstadoHes = 'sin_hes' | 'hes_registrada';

export interface AbonoEntry {
  id: string;
  fechaHora: string;
  monto: number;
  usuario: string;
}

export interface EdpCobranzaItem {
  id: string;
  obra: string;
  constructora: string;
  periodo: string;
  fechaEmision: string;
  fechaEnvio: string;
  diasParaVencer: number; // negativo = vencido
  ventanaAvisoDias: number;
  montoTotal: number;
  montoPagado: number;
  abonos?: AbonoEntry[];
  estadoHes: EstadoHes;
  numeroHes?: string;
  fechaHes?: string;
}

export const formatClp = (amount: number): string =>
  `$${Math.round(amount).toLocaleString('es-CL')}`;

export const MOCK_EDP_COBRANZA: EdpCobranzaItem[] = [
  {
    id: 'los-militares-2026-11',
    obra: 'Los Militares',
    constructora: 'Constructora EBCO',
    periodo: 'Noviembre 2026',
    fechaEmision: '30/11/2026',
    fechaEnvio: '30/11/2026',
    diasParaVencer: -4,
    ventanaAvisoDias: 5,
    montoTotal: 1090397,
    montoPagado: 0,
    estadoHes: 'sin_hes',
  },
  {
    id: 'parque-arauco-2026-11',
    obra: 'Parque Arauco Norte',
    constructora: 'SalfaCorp',
    periodo: 'Noviembre 2026',
    fechaEmision: '30/11/2026',
    fechaEnvio: '30/11/2026',
    diasParaVencer: 3,
    ventanaAvisoDias: 5,
    montoTotal: 2450000,
    montoPagado: 1200000,
    estadoHes: 'hes_registrada',
    numeroHes: 'HES-44821',
    fechaHes: '04/12/2026',
  },
  {
    id: 'vitacura-2026-11',
    obra: 'Edificio Vitacura',
    constructora: 'Constructora Ingevec',
    periodo: 'Noviembre 2026',
    fechaEmision: '30/11/2026',
    fechaEnvio: '30/11/2026',
    diasParaVencer: 12,
    ventanaAvisoDias: 5,
    montoTotal: 845000,
    montoPagado: 0,
    estadoHes: 'sin_hes',
  },
];
