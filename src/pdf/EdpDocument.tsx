import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { ReportRecord } from '../db/dexie';
import { formatDateDdMmYyyy } from '../lib/dateFormat';

export interface EdpPdfProps {
  obra: string;
  constructora: string;
  periodoLabel: string;
  fechaEmision: string;
  emisorNombre: string;
  usuario: string;
  logoDataUrl?: string;
  items: ReportRecord[];
}

const formatClp = (amount: number): string =>
  `$${Math.round(amount).toLocaleString('es-CL')}`;

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 9,
    color: '#17211B',
    backgroundColor: '#FFFFFF',
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#B78644',
  },
  logo: {
    width: 68,
    height: 68,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#074015',
  },
  subtitle: {
    fontSize: 10,
    color: '#68776D',
    marginTop: 2,
  },
  brandTag: {
    fontSize: 9,
    fontWeight: 'bold',
    color: '#074015',
  },
  metaGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    marginBottom: 14,
    gap: 12,
  },
  metaCol: {
    flex: 1,
    gap: 4,
  },
  metaLabel: {
    fontSize: 7.2,
    fontWeight: 'bold',
    color: '#68776D',
    textTransform: 'uppercase',
  },
  metaValue: {
    fontSize: 9.5,
    color: '#17211B',
    marginBottom: 4,
  },
  table: {
    borderWidth: 1,
    borderColor: '#DCE5D9',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#385623',
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 8,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: '#DCE5D9',
    fontSize: 8.5,
  },
  tableRowAlt: {
    backgroundColor: '#F5F8F3',
  },
  colItem: { width: '7%' },
  colFecha: { width: '14%' },
  colReport: { width: '14%' },
  colDesde: { width: '24%' },
  colHasta: { width: '24%' },
  colValor: { width: '17%', textAlign: 'right' },
  totalsWrap: {
    marginTop: 14,
    alignItems: 'flex-end',
  },
  totalsBox: {
    width: 210,
    borderWidth: 1,
    borderColor: '#DCE5D9',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 8,
    fontSize: 9,
  },
  totalFinal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 7,
    paddingHorizontal: 8,
    backgroundColor: '#385623',
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 10,
  },
  signature: {
    marginTop: 32,
    alignItems: 'flex-start',
  },
  footer: {
    position: 'absolute',
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 7.5,
    color: '#68776D',
    borderTopWidth: 1,
    borderTopColor: '#DCE5D9',
    paddingTop: 6,
  },
});

export function EdpDocument({
  obra,
  constructora,
  periodoLabel,
  fechaEmision,
  emisorNombre,
  usuario,
  logoDataUrl,
  items,
}: EdpPdfProps) {
  const totalNeto = items.reduce((acc, r) => acc + r.valorNeto, 0);
  const iva = Math.round(totalNeto * 0.19);
  const total = totalNeto + iva;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {logoDataUrl && <Image src={logoDataUrl} style={styles.logo} />}
          <View>
            <Text style={styles.title}>ESTADO DE PAGO</Text>
            <Text style={styles.subtitle}>Período: {periodoLabel}</Text>
            <Text style={styles.subtitle}>Servicio de transportes · Carga 1,8 T</Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaCol}>
            <Text style={styles.metaLabel}>Señores</Text>
            <Text style={styles.metaValue}>{constructora}</Text>
            <Text style={styles.metaLabel}>Obra</Text>
            <Text style={styles.metaValue}>{obra}</Text>
          </View>
          <View style={styles.metaCol}>
            <Text style={styles.metaLabel}>Fecha de emisión</Text>
            <Text style={styles.metaValue}>{formatDateDdMmYyyy(fechaEmision)}</Text>
            <Text style={styles.metaLabel}>Reports del período</Text>
            <Text style={styles.metaValue}>{items.length}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colItem}>Item</Text>
            <Text style={styles.colFecha}>Fecha</Text>
            <Text style={styles.colReport}>N° Report</Text>
            <Text style={styles.colDesde}>Desde</Text>
            <Text style={styles.colHasta}>Hasta</Text>
            <Text style={styles.colValor}>Valor Neto</Text>
          </View>
          {items.map((item, idx) => (
            <View
              key={item.id ?? item.numeroReport}
              style={[styles.tableRow, idx % 2 === 1 ? styles.tableRowAlt : {}]}
            >
              <Text style={styles.colItem}>{idx + 1}</Text>
              <Text style={styles.colFecha}>{formatDateDdMmYyyy(item.fecha)}</Text>
              <Text style={styles.colReport}>{item.numeroReport}</Text>
              <Text style={styles.colDesde}>{item.desde}</Text>
              <Text style={styles.colHasta}>{item.hasta}</Text>
              <Text style={styles.colValor}>{formatClp(item.valorNeto)}</Text>
            </View>
          ))}
        </View>

        <View style={styles.totalsWrap}>
          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text>TOTAL NETO</Text>
              <Text>{formatClp(totalNeto)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text>IVA 19%</Text>
              <Text>{formatClp(iva)}</Text>
            </View>
            <View style={styles.totalFinal}>
              <Text>TOTAL</Text>
              <Text>{formatClp(total)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.signature}>
          <Text style={{ fontSize: 9.5, color: '#68776D' }}>Atentamente,</Text>
          <Text style={{ fontSize: 12, fontWeight: 'bold', color: '#17211B', marginTop: 3 }}>
            {emisorNombre}
          </Text>
          <Text style={{ fontSize: 8.5, color: '#68776D', marginTop: 2 }}>
            León Tribu Judá · Servicio de Transportes
          </Text>
        </View>

        <Text style={styles.footer}>
          Documento generado por LTJ APP · {usuario} · {formatDateDdMmYyyy(fechaEmision)}
        </Text>
      </Page>
    </Document>
  );
}
