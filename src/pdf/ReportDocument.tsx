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

const TOTAL_TABLE_ROWS = 11;

const styles = StyleSheet.create({
  page: {
    paddingTop: 34,
    paddingBottom: 34,
    paddingHorizontal: 38,
    fontSize: 9.5,
    color: '#17211B',
    backgroundColor: '#FFFFFF',
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: '#B78644',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  logo: {
    width: 64,
    height: 64,
  },
  companyBlock: {
    gap: 1.5,
  },
  companyName: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#074015',
  },
  companySub: {
    fontSize: 9.5,
    fontStyle: 'italic',
    color: '#68776D',
  },
  companyInfo: {
    fontSize: 9,
    color: '#68776D',
  },
  numeroWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    paddingTop: 10,
    paddingRight: 16,
  },
  numeroLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#68776D',
  },
  numeroValue: {
    fontSize: 15,
    fontWeight: 'bold',
    color: '#385623',
  },
  titleWrap: {
    marginTop: 14,
    marginBottom: 14,
    alignItems: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#074015',
    textDecoration: 'underline',
  },
  metaSection: {
    gap: 10,
    marginBottom: 14,
  },
  fechaRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
    gap: 4,
  },
  fechaLabel: {
    fontSize: 10,
    color: '#68776D',
    fontWeight: 'bold',
  },
  fechaPart: {
    borderBottomWidth: 0.8,
    borderBottomColor: '#385623',
    minWidth: 28,
    textAlign: 'center',
    fontSize: 9.5,
    color: '#17211B',
    paddingBottom: 1,
  },
  fechaYearPart: {
    borderBottomWidth: 0.8,
    borderBottomColor: '#385623',
    minWidth: 42,
    textAlign: 'center',
    fontSize: 9.5,
    color: '#17211B',
    paddingBottom: 1,
  },
  metaLineRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 6,
  },
  metaLineLabel: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#68776D',
  },
  metaLineValue: {
    flex: 1,
    borderBottomWidth: 0.8,
    borderBottomColor: '#385623',
    fontSize: 10,
    paddingBottom: 1.5,
    color: '#17211B',
  },
  table: {
    borderWidth: 1,
    borderColor: '#385623',
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: '#385623',
    color: '#FFFFFF',
  },
  thCell: {
    paddingVertical: 7,
    paddingHorizontal: 6,
    fontSize: 9,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    minHeight: 22,
    borderTopWidth: 0.8,
    borderTopColor: '#DCE5D9',
  },
  tableRowAlt: {
    backgroundColor: '#F5F8F3',
  },
  tdCell: {
    paddingVertical: 4,
    paddingHorizontal: 6,
    fontSize: 9,
    color: '#17211B',
    justifyContent: 'center',
  },
  colItem: {
    width: '10%',
    borderRightWidth: 0.8,
    borderRightColor: '#DCE5D9',
    textAlign: 'center',
  },
  colDesde: {
    width: '36%',
    borderRightWidth: 0.8,
    borderRightColor: '#DCE5D9',
  },
  colHasta: {
    width: '32%',
    borderRightWidth: 0.8,
    borderRightColor: '#DCE5D9',
  },
  colValor: {
    width: '22%',
    textAlign: 'right',
  },
  bottomBox: {
    flexDirection: 'row',
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#385623',
  },
  obsBox: {
    width: '60%',
    borderRightWidth: 1,
    borderRightColor: '#385623',
    padding: 8,
    minHeight: 66,
    justifyContent: 'space-between',
  },
  obsLabel: {
    fontSize: 8.5,
    fontWeight: 'bold',
    color: '#68776D',
    marginBottom: 2,
  },
  obsText: {
    fontSize: 8.5,
    color: '#17211B',
    lineHeight: 1.4,
  },
  obsRule: {
    borderBottomWidth: 0.6,
    borderBottomColor: '#DCE5D9',
    height: 12,
  },
  totalsBox: {
    width: '40%',
  },
  totalRow: {
    flexDirection: 'row',
    minHeight: 22,
    borderBottomWidth: 0.8,
    borderBottomColor: '#DCE5D9',
  },
  totalLabelCell: {
    width: '42%',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRightWidth: 0.8,
    borderRightColor: '#DCE5D9',
    fontSize: 9,
    fontWeight: 'bold',
    color: '#68776D',
    textAlign: 'right',
    justifyContent: 'center',
  },
  totalValueCell: {
    width: '58%',
    paddingVertical: 4,
    paddingHorizontal: 8,
    fontSize: 9,
    fontWeight: 'bold',
    color: '#17211B',
    textAlign: 'right',
    justifyContent: 'center',
  },
  totalFinalRow: {
    flexDirection: 'row',
    minHeight: 24,
    backgroundColor: '#385623',
    color: '#FFFFFF',
  },
  totalFinalLabelCell: {
    width: '42%',
    paddingVertical: 5,
    paddingHorizontal: 8,
    borderRightWidth: 0.8,
    borderRightColor: '#4D7034',
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'right',
    justifyContent: 'center',
  },
  totalFinalValueCell: {
    width: '58%',
    paddingVertical: 5,
    paddingHorizontal: 8,
    fontSize: 9.5,
    fontWeight: 'bold',
    color: '#FFFFFF',
    textAlign: 'right',
    justifyContent: 'center',
  },
  signaturesRow: {
    marginTop: 'auto',
    paddingTop: 36,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    gap: 48,
  },
  signatureBlock: {
    flex: 1,
    alignItems: 'center',
  },
  signatureNameHint: {
    fontSize: 8,
    color: '#68776D',
    marginBottom: 2,
  },
  signatureImageWrap: {
    height: 36,
    justifyContent: 'flex-end',
    alignItems: 'center',
    marginBottom: 2,
  },
  signatureImage: {
    width: 130,
    height: 34,
    objectFit: 'contain',
  },
  signatureLine: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#B78644',
    paddingTop: 4,
    alignItems: 'center',
  },
  signatureLabel: {
    fontSize: 9,
    color: '#68776D',
  },
});

export function ReportDocument({ record, constructora, logoDataUrl }: ReportPdfProps) {
  const fechaFormateada = formatDateDdMmYyyy(record.fecha);
  const [dd = '', mm = '', yyyy = ''] = fechaFormateada.split('-');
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
            <View style={styles.companyBlock}>
              <Text style={styles.companyName}>LEÓN TRIBU JUDA</Text>
              <Text style={styles.companySub}>Transporte de Carga</Text>
              <Text style={styles.companyInfo}>R.U.T.: 77.926.468-8</Text>
              <Text style={styles.companyInfo}>+569 6616 8861</Text>
              <Text style={styles.companyInfo}>palmacesa@gmail.com</Text>
            </View>
          </View>

          <View style={styles.numeroWrap}>
            <Text style={styles.numeroLabel}>N° </Text>
            <Text style={styles.numeroValue}>{record.numeroReport}</Text>
          </View>
        </View>

        <View style={styles.titleWrap}>
          <Text style={styles.title}>REPORTE DIARIO:</Text>
        </View>

        <View style={styles.metaSection}>
          <View style={styles.fechaRow}>
            <Text style={styles.fechaLabel}>Fecha: </Text>
            <Text style={styles.fechaPart}>{dd}</Text>
            <Text style={styles.fechaLabel}>/</Text>
            <Text style={styles.fechaPart}>{mm}</Text>
            <Text style={styles.fechaLabel}>/</Text>
            <Text style={styles.fechaYearPart}>{yyyy}</Text>
          </View>

          <View style={styles.metaLineRow}>
            <Text style={styles.metaLineLabel}>Nombre Empresa:</Text>
            <Text style={styles.metaLineValue}>{constructora || ' '}</Text>
          </View>

          <View style={styles.metaLineRow}>
            <Text style={styles.metaLineLabel}>Obra:</Text>
            <Text style={styles.metaLineValue}>{record.obraNombre}</Text>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.thCell, styles.colItem]}>ITEM</Text>
            <Text style={[styles.thCell, styles.colDesde]}>TRASLADO DESDE</Text>
            <Text style={[styles.thCell, styles.colHasta]}>HASTA</Text>
            <Text style={[styles.thCell, styles.colValor, { textAlign: 'center' }]}>
              VALOR NETO
            </Text>
          </View>

          <View style={styles.tableRow}>
            <Text style={[styles.tdCell, styles.colItem]}>1</Text>
            <Text style={[styles.tdCell, styles.colDesde]}>{record.desde}</Text>
            <Text style={[styles.tdCell, styles.colHasta]}>{record.hasta}</Text>
            <Text style={[styles.tdCell, styles.colValor]}>{formatClp(neto)}</Text>
          </View>

          {Array.from({ length: blankRowsCount }).map((_, idx) => (
            <View
              key={idx}
              style={[styles.tableRow, idx % 2 === 0 ? styles.tableRowAlt : {}]}
            >
              <Text style={[styles.tdCell, styles.colItem]}> </Text>
              <Text style={[styles.tdCell, styles.colDesde]}> </Text>
              <Text style={[styles.tdCell, styles.colHasta]}> </Text>
              <Text style={[styles.tdCell, styles.colValor]}> </Text>
            </View>
          ))}
        </View>

        <View style={styles.bottomBox}>
          <View style={styles.obsBox}>
            <View>
              <Text style={styles.obsLabel}>Observaciones:</Text>
              {observacionesText ? (
                <Text style={styles.obsText}>{observacionesText}</Text>
              ) : (
                <>
                  <View style={styles.obsRule} />
                  <View style={styles.obsRule} />
                </>
              )}
            </View>
          </View>

          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabelCell}>NETO</Text>
              <Text style={styles.totalValueCell}>{formatClp(neto)}</Text>
            </View>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabelCell}>IVA</Text>
              <Text style={styles.totalValueCell}>{formatClp(iva)}</Text>
            </View>
            <View style={styles.totalFinalRow}>
              <Text style={styles.totalFinalLabelCell}>TOTAL</Text>
              <Text style={styles.totalFinalValueCell}>{formatClp(total)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.signaturesRow}>
          <View style={styles.signatureBlock}>
            <View style={styles.signatureImageWrap}>
              {record.conductorFirmaDataUrl ? (
                <Image src={record.conductorFirmaDataUrl} style={styles.signatureImage} />
              ) : (
                <Text style={styles.signatureNameHint}>
                  {record.conductorNombre
                    ? `${record.conductorNombre}${record.camionPatente ? ` (${record.camionPatente})` : ''}`
                    : ' '}
                </Text>
              )}
            </View>
            <View style={styles.signatureLine}>
              <Text style={styles.signatureLabel}>
                {record.conductorFirmaDataUrl && record.conductorNombre
                  ? `Nombre y Firma · ${record.conductorNombre}`
                  : 'Nombre y Firma'}
              </Text>
            </View>
          </View>

          <View style={styles.signatureBlock}>
            <View style={styles.signatureImageWrap}>
              {record.firmaDataUrl ? (
                <Image src={record.firmaDataUrl} style={styles.signatureImage} />
              ) : (
                <Text style={styles.signatureNameHint}> </Text>
              )}
            </View>
            <View style={styles.signatureLine}>
              <Text style={styles.signatureLabel}>Nombre y Firma</Text>
            </View>
          </View>
        </View>
      </Page>
    </Document>
  );
}
