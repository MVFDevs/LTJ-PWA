import { Document, Image, Page, StyleSheet, Text, View } from '@react-pdf/renderer';
import type { ReportRecord } from '../db/dexie';
import { formatDateDdMmYyyy } from '../lib/dateFormat';

export interface ReportPdfProps {
  record: ReportRecord;
  constructora: string;
  logoDataUrl?: string;
}

const formatClp = (amount: number): string =>
  `$${Math.round(amount).toLocaleString('es-CL')}`;

const TOTAL_TABLE_ROWS = 9;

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
    justifyContent: 'space-between',
    gap: 14,
    paddingBottom: 12,
    borderBottomWidth: 2,
    borderBottomColor: '#B78644',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  logo: {
    width: 68,
    height: 68,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#074015',
  },
  subtitle: {
    fontSize: 9.5,
    color: '#68776D',
    marginTop: 2,
  },
  companyInfo: {
    fontSize: 8.5,
    color: '#68776D',
    marginTop: 1.5,
  },
  numeroBox: {
    alignItems: 'flex-end',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#DCE5D9',
    backgroundColor: '#F5F8F3',
  },
  numeroLabel: {
    fontSize: 7.2,
    fontWeight: 'bold',
    color: '#68776D',
    textTransform: 'uppercase',
  },
  numeroValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#074015',
    marginTop: 1,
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
    gap: 3,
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
    marginBottom: 5,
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
    minHeight: 22,
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: '#DCE5D9',
    fontSize: 8.5,
  },
  tableRowAlt: {
    backgroundColor: '#F5F8F3',
  },
  colItem: { width: '10%', textAlign: 'center' },
  colDesde: { width: '36%' },
  colHasta: { width: '34%' },
  colValor: { width: '20%', textAlign: 'right' },
  bottomSection: {
    flexDirection: 'row',
    marginTop: 14,
    gap: 12,
    alignItems: 'stretch',
  },
  obsBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#DCE5D9',
    padding: 8,
    minHeight: 74,
  },
  obsLabel: {
    fontSize: 7.2,
    fontWeight: 'bold',
    color: '#68776D',
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  obsText: {
    fontSize: 8.5,
    color: '#17211B',
    lineHeight: 1.4,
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
    borderBottomWidth: 1,
    borderBottomColor: '#DCE5D9',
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
  signaturesRow: {
    marginTop: 42,
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 48,
  },
  signatureBlock: {
    flex: 1,
    alignItems: 'center',
  },
  signatureNameHint: {
    fontSize: 8,
    color: '#68776D',
    marginBottom: 3,
  },
  signatureLine: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#DCE5D9',
    paddingTop: 4,
    alignItems: 'center',
  },
  signatureLabel: {
    fontSize: 8.5,
    color: '#68776D',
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

export function ReportDocument({ record, constructora, logoDataUrl }: ReportPdfProps) {
  const fechaFormateada = formatDateDdMmYyyy(record.fecha);
  const neto = record.valorNeto;
  const iva = Math.round(neto * 0.19);
  const total = neto + iva;

  const obsParts: string[] = [];
  if (record.numerosGuia && record.numerosGuia.length > 0) {
    obsParts.push(`Guías: ${record.numerosGuia.join(', ')}`);
  }
  if (record.comentarios?.trim()) {
    obsParts.push(record.comentarios.trim());
  }
  const observacionesText = obsParts.join(' · ');

  const blankRowsCount = TOTAL_TABLE_ROWS - 1;

  return (
    <Document
      title={`Reporte Diario #${record.numeroReport}`}
      author="León Tribu Judá"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            {logoDataUrl ? <Image src={logoDataUrl} style={styles.logo} /> : null}
            <View>
              <Text style={styles.title}>REPORTE DIARIO</Text>
              <Text style={styles.subtitle}>León Tribu Judá · Transporte de Carga</Text>
              <Text style={styles.companyInfo}>
                R.U.T.: 77.926.468-8 · +569 6616 8861 · palmacesa@gmail.com
              </Text>
            </View>
          </View>

          <View style={styles.numeroBox}>
            <Text style={styles.numeroLabel}>N° Report</Text>
            <Text style={styles.numeroValue}>#{record.numeroReport}</Text>
          </View>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaCol}>
            <Text style={styles.metaLabel}>Nombre Empresa</Text>
            <Text style={styles.metaValue}>{constructora || '—'}</Text>
            <Text style={styles.metaLabel}>Obra</Text>
            <Text style={styles.metaValue}>{record.obraNombre}</Text>
          </View>
          <View style={styles.metaCol}>
            <Text style={styles.metaLabel}>Fecha</Text>
            <Text style={styles.metaValue}>{fechaFormateada}</Text>
            <Text style={styles.metaLabel}>Conductor / Camión</Text>
            <Text style={styles.metaValue}>
              {[record.conductorNombre, record.camionPatente].filter(Boolean).join(' · ') || '—'}
            </Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colItem}>Item</Text>
            <Text style={styles.colDesde}>Traslado Desde</Text>
            <Text style={styles.colHasta}>Hasta</Text>
            <Text style={styles.colValor}>Valor Neto</Text>
          </View>

          <View style={styles.tableRow}>
            <Text style={styles.colItem}>1</Text>
            <Text style={styles.colDesde}>{record.desde}</Text>
            <Text style={styles.colHasta}>{record.hasta}</Text>
            <Text style={styles.colValor}>{formatClp(neto)}</Text>
          </View>

          {Array.from({ length: blankRowsCount }).map((_, idx) => (
            <View
              key={idx}
              style={[styles.tableRow, idx % 2 === 0 ? styles.tableRowAlt : {}]}
            >
              <Text style={styles.colItem}> </Text>
              <Text style={styles.colDesde}> </Text>
              <Text style={styles.colHasta}> </Text>
              <Text style={styles.colValor}> </Text>
            </View>
          ))}
        </View>

        <View style={styles.bottomSection}>
          <View style={styles.obsBox}>
            <Text style={styles.obsLabel}>Observaciones</Text>
            <Text style={styles.obsText}>{observacionesText || 'Sin observaciones.'}</Text>
          </View>

          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text>NETO</Text>
              <Text>{formatClp(neto)}</Text>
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

        <View style={styles.signaturesRow}>
          <View style={styles.signatureBlock}>
            <Text style={styles.signatureNameHint}>
              {record.conductorNombre ?? ' '}
            </Text>
            <View style={styles.signatureLine}>
              <Text style={styles.signatureLabel}>Nombre y Firma</Text>
            </View>
          </View>

          <View style={styles.signatureBlock}>
            <Text style={styles.signatureNameHint}> </Text>
            <View style={styles.signatureLine}>
              <Text style={styles.signatureLabel}>Nombre y Firma</Text>
            </View>
          </View>
        </View>

        <Text style={styles.footer}>
          Documento generado por LTJ APP · León Tribu Judá · {fechaFormateada}
        </Text>
      </Page>
    </Document>
  );
}
