export interface Obra {
  id: string;
  nombre: string;
  constructora: string;
  direccion?: string;
  personaContacto?: string;
  telefonoContacto?: string;
  emailContacto?: string;
  plazoPagoDias: number;
  ventanaAvisoDias: number;
  activa: boolean;
}

export const MOCK_OBRAS: Obra[] = [
  {
    id: 'los-militares',
    nombre: 'Los Militares',
    constructora: 'Constructora EBCO',
    direccion: 'Av. Los Militares 5880, Las Condes',
    personaContacto: 'Juan Pérez',
    telefonoContacto: '+56 9 8123 4567',
    plazoPagoDias: 30,
    ventanaAvisoDias: 5,
    activa: true,
  },
  {
    id: 'parque-arauco-norte',
    nombre: 'Parque Arauco Norte',
    constructora: 'SalfaCorp',
    direccion: 'Av. Kennedy 5413, Las Condes',
    personaContacto: 'Rodrigo Díaz',
    telefonoContacto: '+56 9 7654 3210',
    plazoPagoDias: 45,
    ventanaAvisoDias: 5,
    activa: true,
  },
  {
    id: 'edificio-vitacura',
    nombre: 'Edificio Vitacura',
    constructora: 'Constructora Ingevec',
    direccion: 'Av. Vitacura 4380, Vitacura',
    personaContacto: 'María Soto',
    telefonoContacto: '+56 9 6543 2109',
    plazoPagoDias: 30,
    ventanaAvisoDias: 5,
    activa: true,
  },
];
