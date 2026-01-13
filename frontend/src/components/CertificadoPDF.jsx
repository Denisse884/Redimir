// src/components/CertificadoPDF.jsx
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';
import logo from '../assets/images/logoredimir.png';

const styles = StyleSheet.create({
  page: { 
    padding: 40, 
    backgroundColor: '#fff',
    fontFamily: 'Helvetica'
  },
  
  header: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'flex-start',
    marginBottom: 30 
  },
  logo: { 
    width: 240, 
    height: 60 
  },
  contactInfo: { 
    fontSize: 9, 
    lineHeight: 1.4,
    textAlign: 'right'
  },
  date: { 
    fontSize: 11, 
    fontWeight: 'bold',
    marginTop: 18
  },

  title: { 
    fontSize: 16, 
    textAlign: 'center', 
    marginVertical: 10, 
    fontWeight: 'bold', 
    color: '#000', 
    textTransform: 'uppercase' 
  },
  subtitle: { 
    fontSize: 11, 
    textAlign: 'left', 
    marginBottom: 20, 
    lineHeight: 1.5 
  },
  table: { 
    marginBottom: 25,
    width: '100%'
  },
  tableHeader: { 
    flexDirection: 'row', 
    borderBottom: '1pt solid #000', 
    paddingBottom: 5, 
    marginBottom: 8 
  },
  tableHeaderText: { 
    fontSize: 11, 
    fontWeight: 'bold',
    textTransform: 'uppercase'
  },
  tableRow: { 
    flexDirection: 'row', 
    marginBottom: 6 
  },
  tableCell: { 
    fontSize: 11 
  },
  tableCellResiduo: {
    flex: 3,
    fontSize: 11
  },
  tableCellCantidad: {
    flex: 1,
    fontSize: 11,
    textAlign: 'right'
  },
  total: { 
    fontSize: 11, 
    fontWeight: 'bold', 
    textAlign: 'right', 
    marginTop: 10,
    marginBottom: 30
  },
  benefitsTitle: { 
    fontSize: 11, 
    fontWeight: 'bold', 
    textAlign: 'center', 
    marginBottom: 15
  },
  benefitsGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'space-between',
    marginBottom: 40 
  },
  benefitBox: {
    width: '30%',
    alignItems: 'center',
    marginBottom: 15
  },
  benefitIcon: {
    width: 40,
    height: 40,
    marginBottom: 8
  },
  benefitValue: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 4,
    color: '#333'
  },
  benefitLabel: {
    fontSize: 9,
    textAlign: 'center',
    lineHeight: 1.3,
    color: '#666'
  },
  signature: { 
    marginTop: 50, 
    alignItems: 'center' 
  },
  signatureLine: { 
    width: 220, 
    borderTop: '1px solid #000', 
    marginBottom: 5 
  },
  bold: { 
    fontWeight: 'bold' 
  },
});

// FUNCIÓN PARA FORMATEAR FECHA EN ESPAÑOL BONITO
const formatearFechaLarga = (fechaString) => {
  let date;
  if (!fechaString) {
    date = new Date();
  } else {
    date = new Date(fechaString);
    // Si la fecha es inválida, usar hoy
    if (isNaN(date)) date = new Date();
  }

  return date.toLocaleDateString('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
  .replace(/^\w/, c => c.toUpperCase())  // Primera letra mayúscula
  .replace('de ', ' de '); // Mayúsculas en "de"
};

const CertificadoPDF = ({ data = {} }) => {
  // Datos por defecto basados en la imagen
  const empresa = data.empresa || 'Transportes Balap';
  const periodo = data.periodo || 'Febrero';
  const fechaGeneracion = data.fechaGeneracion || '2023-02-10';
  
  // Materiales específicos según la imagen
  const materiales = Array.isArray(data.materiales) && data.materiales.length > 0 ? data.materiales : [
    { nombre: 'Pallet:', kg: 0 },
    { nombre: 'Cartón:', kg: 16 },
    { nombre: 'Papel:', kg: 0 },
    { nombre: 'Botellas Plásticas:', kg: 24 },
    { nombre: 'Latas de Aluminio:', kg: 0 },
    { nombre: 'Tetrapak:', kg: 9 }
  ];
  
  const totalKg = data.totalKg || 49;
  
  // Beneficios específicos según la imagen
  const beneficios = data.beneficios || {
    combustible: 48,
    energia: 232,
    co2: 172,
    agua: 5190,
    arboles: 0
  };

  const fechaBonita = formatearFechaLarga(fechaGeneracion);

  return (
    <Document>
      <Page size="A4" style={styles.page}>

        {/* HEADER */}
        <View style={styles.header}>
          {/* Logo a la izquierda */}
          <Image style={styles.logo} src={logo} />

          {/* Información de contacto y fecha a la derecha */}
          <View>
            <View style={styles.contactInfo}>
              <Text>(56) 9 4252 5059</Text>
              <Text>redimir.cl</Text>
              <Text>Passaje Trans DyF 1643, Calama</Text>
              <Text>contacto@redimir.cl</Text>
            </View>
            <Text style={styles.date}>{fechaBonita}</Text>
          </View>
        </View>

        <Text style={styles.title}>Certificado de Eco-Equivalencia</Text>

        <Text style={styles.subtitle}>
          Informe de Gestión de Residuos y Eco-Equivalencia del mes de {periodo} para la empresa {empresa}.
        </Text>

        {/* TABLA DE RESIDUOS */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.tableCellResiduo]}>RESIDUOS</Text>
            <Text style={[styles.tableHeaderText, styles.tableCellCantidad]}>CANTIDAD</Text>
          </View>

          {materiales.map((m, i) => (
            <View key={i} style={styles.tableRow}>
              <Text style={styles.tableCellResiduo}>{m.nombre}</Text>
              <Text style={styles.tableCellCantidad}>{m.kg} kg.</Text>
            </View>
          ))}
        </View>

        <Text style={styles.total}>TOTAL: {totalKg} kg.</Text>

        <Text style={styles.benefitsTitle}>
          De esta forma, generamos los siguientes beneficios ambientales:
        </Text>

        {/* BENEFICIOS AMBIENTALES */}
        <View style={styles.benefitsGrid}>
          <View style={styles.benefitBox}>
            <Text style={{ fontSize: 32, marginBottom: 5 }}>⛽</Text>
            <Text style={styles.benefitValue}>{beneficios.combustible}L</Text>
            <Text style={styles.benefitLabel}>de ahorro en{'\n'}combustibles fósiles</Text>
          </View>
          <View style={styles.benefitBox}>
            <Image style={styles.benefitIcon} src="/energia.png" />
            <Text style={styles.benefitValue}>{beneficios.energia} kW</Text>
            <Text style={styles.benefitLabel}>de ahorro en{'\n'}energía eléctrica</Text>
          </View>
          <View style={styles.benefitBox}>
            <Image style={styles.benefitIcon} src="/co2.png" />
            <Text style={styles.benefitValue}>{beneficios.co2} Kg</Text>
            <Text style={styles.benefitLabel}>de ahorro en{'\n'}emisiones de CO2</Text>
          </View>
          <View style={styles.benefitBox}>
            <Image style={styles.benefitIcon} src="/agua.png" />
            <Text style={styles.benefitValue}>{beneficios.agua} L</Text>
            <Text style={styles.benefitLabel}>de ahorro en agua</Text>
          </View>
          <View style={styles.benefitBox}>
            <Image style={styles.benefitIcon} src="/arbol.png" />
            <Text style={styles.benefitValue}>{beneficios.arboles}</Text>
            <Text style={styles.benefitLabel}>árboles adultos{'\n'}no talados</Text>
          </View>
        </View>

        {/* FIRMA */}
        <View style={styles.signature}>
         
          <Text style={{ fontSize: 12, fontWeight: 'bold' }}>Leslie Plaza Vargas</Text>
          <Text style={{ fontSize: 10 }}>DIRECTORA GENERAL</Text>
          <Text style={{ fontSize: 9, color: '#666' }}>REDIMIR SpA · Gestión de Residuos</Text>
        </View>

      </Page>
    </Document>
  );
};

export default CertificadoPDF;