// src/components/PDFTrazabilidad.jsx
import { Document, Page, Text, View, StyleSheet, Image } from '@react-pdf/renderer';
import logo from '../assets/images/logoredimir.png';

const styles = StyleSheet.create({
  page: { padding: 40, fontFamily: 'Helvetica', backgroundColor: '#FFFFFF' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 25,
  },
  leftSection: { flex: 1, flexDirection: 'row' },
  logo: { width: 190, height: 50, marginRight: 12 },
  companyTextSection: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'flex-end',
  },
  contactInfo: { fontSize: 9, marginBottom: 2, color: '#333' },
  address: { fontSize: 9, color: '#666', marginBottom: 2 },
  rightSection: { alignItems: 'flex-end' },
  dateContainer: { marginBottom: 5 },
  dateLabel: { fontSize: 9, color: '#666', marginBottom: 2 },
  dateValue: { fontSize: 10, fontWeight: 'bold' },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 25,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  paragraph: {
    fontSize: 11,
    lineHeight: 1.6,
    marginBottom: 20,
    textAlign: 'center',
  },
  dataSection: { marginBottom: 20 },
  dataRow: { marginBottom: 6, fontSize: 11 },
  label: { fontWeight: 'bold', width: 100, display: 'inline-block' },
  list: { marginLeft: 20, marginBottom: 15, fontSize: 11 },
  listItem: { marginBottom: 4 },
  total: { fontSize: 11, fontWeight: 'bold', marginBottom: 20 },
  photosTitle: { fontSize: 11, fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },
  photosGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginBottom: 20 },
  photo: { width: 140, height: 140, margin: 5, borderRadius: 4 },
  footerCity: { textAlign: 'center', fontSize: 10, marginTop: 40, color: '#666' },
  bold: { fontWeight: 'bold' }
});

// === FUNCIÓN MEJORADA PARA PARSEAR FECHA ===
const parseFecha = (fechaStr) => {
  if (!fechaStr) return new Date();
  
  // Si ya es un objeto Date
  if (fechaStr instanceof Date) return fechaStr;
  
  // Si es una fecha en formato español larga (ej: "14 de noviembre de 2025")
  if (fechaStr.includes('de') && !fechaStr.includes(',')) {
    const meses = {
      'enero': 0, 'febrero': 1, 'marzo': 2, 'abril': 3, 'mayo': 4, 'junio': 5,
      'julio': 6, 'agosto': 7, 'septiembre': 8, 'octubre': 9, 'noviembre': 10, 'diciembre': 11
    };
    
    const partes = fechaStr.split(' de ');
    if (partes.length === 3) {
      const dia = parseInt(partes[0]);
      const mes = meses[partes[1].toLowerCase()];
      const año = parseInt(partes[2]);
      
      if (!isNaN(dia) && mes !== undefined && !isNaN(año)) {
        return new Date(año, mes, dia);
      }
    }
  }
  
  // Si es una fecha en formato ISO (YYYY-MM-DD)
  if (fechaStr.match(/^\d{4}-\d{2}-\d{2}$/)) {
    return new Date(fechaStr);
  }
  
  // Si es una fecha localizada con hora (ej: "14/11/2024, 10:30:15")
  if (fechaStr.includes(',')) {
    const [fechaParte] = fechaStr.split(', ');
    const [dia, mes, año] = fechaParte.split('/').map(Number);
    if (!isNaN(dia) && !isNaN(mes) && !isNaN(año)) {
      return new Date(año, mes - 1, dia);
    }
  }
  
  // Intentar parsear directamente
  const fecha = new Date(fechaStr);
  if (!isNaN(fecha.getTime())) {
    return fecha;
  }
  
  // Si todo falla, retornar fecha actual
  console.warn('No se pudo parsear la fecha:', fechaStr, 'usando fecha actual');
  return new Date();
};

// === FORMATEAR FECHA LARGAS ===
const formatFechaLarga = (fecha) => {
  if (!fecha || isNaN(fecha.getTime())) {
    return 'Fecha no disponible';
  }
  
  return fecha.toLocaleDateString('es-ES', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  }).replace(/^\w/, c => c.toUpperCase());
};

// === DÍA COMPLETO DE TRASLADO ===
const formatDiaCompletoTraslado = (fecha) => {
  if (!fecha || isNaN(fecha.getTime())) {
    return 'Fecha no disponible';
  }
  
  return fecha.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).replace(/^\w/, c => c.toUpperCase());
};

export const PDFTrazabilidad = ({ data }) => {
  console.log('Datos recibidos en PDF:', data);
  
  // Usar fecha de traslado si está disponible, sino usar fecha de generación
  const fechaTraslado = data.fechaTraslado ? parseFecha(data.fechaTraslado) : parseFecha(data.fecha);
  const fechaGeneracion = data.fechaGeneracion ? parseFecha(data.fechaGeneracion) : new Date();  
  
  const diaCompletoTraslado = formatDiaCompletoTraslado(fechaTraslado);
  const fechaGeneracionFormateada = formatFechaLarga(fechaGeneracion);

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* === ENCABEZADO === */}
        <View style={styles.header}>
          <View style={styles.leftSection}>
            <Image style={styles.logo} src={logo} />
            <View style={styles.companyTextSection}>
              <Text style={styles.contactInfo}>(56) 9 4252 5059</Text>
              <Text style={styles.contactInfo}>redimir.cl</Text>
              <Text style={styles.address}>Pasaje Trans DyF 1643, Calama</Text>
              <Text style={styles.address}>contacto@redimir.cl</Text>
            </View>
          </View>
        </View>

        {/* === FECHAS (SOLO GENERACIÓN) === */}
        <View style={styles.rightSection}>
          <View style={styles.dateContainer}>
            
            <Text style={styles.dateValue}>{fechaGeneracionFormateada}</Text>
          </View>
        </View>

        {/* === TÍTULO === */}
        <Text style={styles.title}>
          Certificado de Transporte y Trazabilidad de Residuos
        </Text>

        {/* === PÁRRAFO LEGAL === */}
        <Text style={styles.paragraph}>
          Empresa de gestión de residuos <Text style={styles.bold}>Redimir SpA</Text> con RUT No. <Text style={styles.bold}>76.781.064-4</Text>, certifica que
          realizó el traslado a disposición final de residuos, en norma y bajo la resolución de transporte de residuos no peligrosos N° <Text style={styles.bold}>1618</Text> de la <Text style={styles.bold}>SEREMI DE SALUD DE ANTOFAGASTA</Text>.
        </Text>

        {/* === DÍA COMPLETO DEL RETIRO === */}
        <Text style={styles.paragraph}>
          El día <Text style={styles.bold}>{diaCompletoTraslado}</Text> se han trasladado los residuos no peligrosos desde:
        </Text>

        {/* === DATOS DEL CLIENTE === */}
        <View style={styles.dataSection}>
          <View style={styles.dataRow}>
            <Text style={styles.label}>Institución:</Text>
            <Text>{data.institucion}</Text>
          </View>
          <View style={styles.dataRow}>
            <Text style={styles.label}>Dirección:</Text>
            <Text>{data.direccion}</Text>
          </View>
          <View style={styles.dataRow}>
            <Text style={styles.label}>Retirado por:</Text>
            <Text>{data.nombreRetirador}</Text>
          </View>
        </View>

        {/* === TIPOS DE RESIDUOS === */}
        <View style={styles.dataSection}>
          <Text style={{ fontWeight: 'bold', marginBottom: 6 }}>Tipos de Residuos:</Text>
          <View style={styles.list}>
            {data.residuos.map((r, i) => (
              <Text key={i} style={styles.listItem}>• {r.nombre}: {r.cantidad}</Text>
            ))}
          </View>
        </View>

        {/* === CANTIDAD Y DESTINO === */}
        <View style={styles.dataSection}>
          <View style={styles.dataRow}>
            <Text style={styles.label}>Cantidad total:</Text>
            <Text style={styles.total}>{data.total}</Text>
          </View>
          <View style={styles.dataRow}>
            <Text style={styles.label}>Destino:</Text>
            <Text>{data.destino}</Text>
          </View>
        </View>

        {/* === PÁRRAFO FINAL === */}
        <Text style={styles.paragraph}>
          Los residuos antes nombrados cumplieron con la trazabilidad sustentable, siendo derivados a las plantas de reciclaje antes mencionadas.
        </Text>

        {/* === FOTOS === */}
        {data.fotos && data.fotos.length > 0 && (
          <>
            <Text style={styles.photosTitle}>FOTOS DEL RETIRO</Text>
            <View style={styles.photosGrid}>
              {data.fotos.slice(0, 6).map((foto, i) => (
                <Image key={i} src={foto.url} style={styles.photo} />
              ))}
            </View>
            {data.fotos.length > 6 && (
              <Text style={{ textAlign: 'center', fontSize: 9, color: '#666' }}>
                +{data.fotos.length - 6} fotos adicionales
              </Text>
            )}
          </>
        )}

        {/* === CIUDAD === */}
        <Text style={styles.footerCity}>
          Calama, Región de Antofagasta, Chile.
        </Text>

      </Page>
    </Document>
  );
};