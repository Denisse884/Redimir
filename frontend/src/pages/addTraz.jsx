// src/pages/addTraz.jsx
import { useState, useEffect, useRef } from 'react';
import { FiCheckCircle, FiAlertCircle, FiUpload, FiTrash2, FiArrowLeft, FiCamera, FiX, FiRefreshCw } from 'react-icons/fi';
import { generarPDFTrazabilidad } from '../utils/generarPDFTrazabilidad';
import PDFViewerTrazabilidad from '../components/PDFViewerTrazabilidad';
import Navbar from '../components/Navbar';

// ---------- TIPOS DE RESIDUOS ----------
const TIPOS_RESIDUOS = [
  { key: 'carton', label: 'Cartón', unidad: 'kg' },
  { key: 'latas_aluminio', label: 'Latas de Aluminio', unidad: 'kg' },
  { key: 'latas_conserva', label: 'Latas de Conserva', unidad: 'kg' },
  { key: 'plastico', label: 'Plásticos', unidad: 'kg' },
  { key: 'vidrio', label: 'Vidrio', unidad: 'kg' },
  { key: 'papel', label: 'Papel', unidad: 'kg' }
];

// Constantes para cálculos
const PESO_POR_PALET = 20; // kg
const PESO_POR_CARRETE = 20; // kg

// Nombres de meses en español
const MESES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

// Nombres de días en español
const DIAS_ES = [
  'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'
];

// Función para crear fecha sin problemas de zona horaria
const crearFechaSinZonaHoraria = (fechaString) => {
  // fechaString viene en formato "YYYY-MM-DD"
  const partes = fechaString.split('-');
  if (partes.length !== 3) {
    return new Date(fechaString);
  }
  
  // Crear fecha en UTC para evitar problemas de zona horaria
  const año = parseInt(partes[0], 10);
  const mes = parseInt(partes[1], 10) - 1; // Los meses en JS son 0-indexed
  const dia = parseInt(partes[2], 10);
  
  return new Date(Date.UTC(año, mes, dia));
};

// Función para obtener semana del mes (1-5) usando fecha correcta
const obtenerSemanaDelMes = (fechaString) => {
  const fecha = crearFechaSinZonaHoraria(fechaString);
  
  // Obtener día del mes (1-31)
  const diaDelMes = fecha.getUTCDate();
  
  // Obtener primer día del mes
  const primerDiaMes = new Date(Date.UTC(fecha.getUTCFullYear(), fecha.getUTCMonth(), 1));
  const diaDeLaSemanaPrimerDia = primerDiaMes.getUTCDay(); // 0 = domingo
  
  // Ajustar para que la semana empiece en lunes (1 = lunes)
  const ajusteDia = diaDeLaSemanaPrimerDia === 0 ? 6 : diaDeLaSemanaPrimerDia - 1;
  
  // Calcular semana del mes
  const semana = Math.ceil((diaDelMes + ajusteDia) / 7);
  
  // Asegurar que esté entre 1 y 5
  return Math.max(1, Math.min(5, semana));
};

// Función para obtener día de la semana (0-6, donde 0 es domingo)
const obtenerDiaSemana = (fechaString) => {
  const fecha = crearFechaSinZonaHoraria(fechaString);
  return fecha.getUTCDay(); // 0 = domingo, 1 = lunes, ..., 6 = sábado
};

// Función para formatear fecha en español
const formatearFecha = (fechaString) => {
  const fecha = crearFechaSinZonaHoraria(fechaString);
  const dia = fecha.getUTCDate();
  const mes = MESES_ES[fecha.getUTCMonth()];
  const año = fecha.getUTCFullYear();
  
  return `${dia} de ${mes} de ${año}`;
};

// Función para obtener nombre del día
const obtenerNombreDia = (fechaString) => {
  const diaNumero = obtenerDiaSemana(fechaString);
  return DIAS_ES[diaNumero];
};

export default function AddTraz({ setIsAuthenticated }) {
  const [empresas, setEmpresas] = useState([]);
  const [loadingEmpresas, setLoadingEmpresas] = useState(true);
  const [form, setForm] = useState({
    institucion: '',
    direccion: '',
    destino: '',
    nombreRetirador: '',
    fechaTraslado: '',
    residuos: Object.fromEntries(TIPOS_RESIDUOS.map(r => [r.key, ''])),
    cantidad_palets: '',
    cantidad_carretes: '',
    tetrapack: ''
  });
  const url = 'http://localhost:8000';
  const [fotos, setFotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showPdf, setShowPdf] = useState(false);
  const [pdfData, setPdfData] = useState(null);
  const [showPreview, setShowPreview] = useState(false);
  
  // Estados para la cámara
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [facingMode, setFacingMode] = useState('environment');
  const [cameraError, setCameraError] = useState('');
  const [cameraLoading, setCameraLoading] = useState(false);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);

  // Cargar empresas al montar el componente
  useEffect(() => {
    const cargarEmpresas = async () => {
      try {
        setLoadingEmpresas(true);
        const response = await fetch(`${url}/empresa/`);

        if (!response.ok) {
          throw new Error(`Error ${response.status} al cargar empresas`);
        }

        const empresasData = await response.json();
        setEmpresas(empresasData);
      } catch (error) {
        console.error('Error cargando empresas:', error);
        setError('Error al cargar la lista de empresas');
      } finally {
        setLoadingEmpresas(false);
      }
    };

    cargarEmpresas();
  }, []);

  // Limpieza de stream de cámara cuando se desmonta
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      if (pdfData?.blobUrl) {
        URL.revokeObjectURL(pdfData.blobUrl);
      }
    };
  }, [cameraStream, pdfData]);

  // Función para iniciar la cámara
  const iniciarCamara = async () => {
    try {
      setCameraError('');
      setCameraLoading(true);
      
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }

      const constraints = {
        video: {
          facingMode: facingMode,
          width: { ideal: 1920 },
          height: { ideal: 1080 }
        },
        audio: false
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      
      setCameraStream(stream);
      setShowCamera(true);
      
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(e => console.error('Error al reproducir video:', e));
        }
      }, 100);
      
    } catch (error) {
      console.error('Error al acceder a la cámara:', error);
      setCameraError('No se pudo acceder a la cámara. Asegúrate de dar los permisos necesarios.');
      setShowCamera(false);
    } finally {
      setCameraLoading(false);
    }
  };

  useEffect(() => {
    if (showCamera && !cameraStream) {
      iniciarCamara();
    }
  }, [showCamera]);

  // Tomar foto desde la cámara
  const tomarFoto = () => {
    if (!videoRef.current || !canvasRef.current) {
      console.error('Video o canvas no disponibles');
      return;
    }

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      
      if (!video.videoWidth || !video.videoHeight) {
        throw new Error('El video no está listo para capturar');
      }

      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      canvas.toBlob((blob) => {
        if (blob) {
          const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
          const fileName = `foto-camara-${timestamp}.jpg`;
          const file = new File([blob], fileName, { type: 'image/jpeg' });
          
          const nuevaFoto = {
            file,
            preview: URL.createObjectURL(blob),
            nombre: fileName,
            fecha: new Date().toLocaleString('es-ES')
          };
          
          setFotos(prev => [...prev, nuevaFoto]);
          
          setSuccess(`Foto tomada: ${fileName}`);
          setTimeout(() => setSuccess(''), 3000);
          
          const modal = document.querySelector('.camera-modal');
          if (modal) {
            modal.style.backgroundColor = 'rgba(255, 255, 255, 0.9)';
            setTimeout(() => {
              modal.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
            }, 100);
          }
        } else {
          throw new Error('Error al crear la imagen');
        }
      }, 'image/jpeg', 0.85);
      
    } catch (error) {
      console.error('Error al tomar foto:', error);
      setCameraError('Error al capturar la foto. Intenta de nuevo.');
    }
  };

  // Cambiar entre cámaras frontal/trasera
  const cambiarCamara = async () => {
    try {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        setCameraStream(null);
      }
      
      setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
      
      await iniciarCamara();
      
    } catch (error) {
      console.error('Error al cambiar cámara:', error);
      setCameraError('No se pudo cambiar de cámara');
    }
  };

  // Detener cámara
  const detenerCamara = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
    setCameraError('');
  };

  // ---------- CALCULAR PESOS AUTOMÁTICAMENTE ----------
  const calcularPesoPalets = () => {
    const cantidad = parseInt(form.cantidad_palets) || 0;
    return cantidad * PESO_POR_PALET;
  };

  const calcularPesoCarretes = () => {
    const cantidad = parseInt(form.cantidad_carretes) || 0;
    return cantidad * PESO_POR_CARRETE;
  };

  // ---------- TOTAL KG ----------
  const totalKg = () => {
    const totalResiduos = Object.values(form.residuos)
      .reduce((sum, val) => sum + (parseFloat(val) || 0), 0);

    const totalPalets = calcularPesoPalets();
    const totalCarretes = calcularPesoCarretes();
    const totalTetrapack = parseFloat(form.tetrapack) || 0;

    return (totalResiduos + totalPalets + totalCarretes + totalTetrapack).toFixed(2);
  };

  // ---------- VALIDACIÓN ----------
  const validar = () => {
    if (!form.institucion.trim()) throw new Error('Institución obligatoria');
    if (!form.direccion.trim()) throw new Error('Dirección obligatoria');
    if (!form.destino.trim()) throw new Error('Destino obligatorio');
    if (!form.nombreRetirador.trim()) throw new Error('Nombre del retirador obligatorio');
    if (!form.fechaTraslado.trim()) throw new Error('Fecha de traslado obligatoria');

    const tieneResiduos = Object.values(form.residuos).some(kg => {
      const valor = parseFloat(kg);
      return !isNaN(valor) && valor > 0;
    });

    const tienePalets = parseInt(form.cantidad_palets) > 0;
    const tieneCarretes = parseInt(form.cantidad_carretes) > 0;
    const tieneTetrapack = parseFloat(form.tetrapack) > 0;

    if (!tieneResiduos && !tienePalets && !tieneCarretes && !tieneTetrapack) {
      throw new Error('Ingrese al menos un residuo, palet, carrete o tetrapack con cantidad mayor a 0');
    }
  };

  // ---------- MOSTRAR VISTA PREVIA ----------
  const mostrarVistaPrevia = () => {
    try {
      setError('');
      validar(); // Validar antes de mostrar la vista previa
      setShowPreview(true);
    } catch (e) {
      setError(e.message);
    }
  };

  // ---------- SUBIDA DE FOTOS ----------
  const handleFotosChange = (e) => {
    const archivos = Array.from(e.target.files);
    const nuevasFotos = archivos.map(file => ({
      file,
      preview: URL.createObjectURL(file),
      nombre: file.name,
      fecha: new Date().toLocaleString('es-ES')
    }));
    setFotos(prev => [...prev, ...nuevasFotos]);
    setSuccess(`${archivos.length} foto(s) añadida(s) desde archivos`);
    setTimeout(() => setSuccess(''), 3000);
  };

  const eliminarFoto = (index) => {
    setFotos(prev => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
    setSuccess('Foto eliminada');
    setTimeout(() => setSuccess(''), 2000);
  };

  // ---------- GUARDAR EN API Y GENERAR PDF ----------
  const guardarYGenerar = async () => {
    try {
      setError('');
      setSuccess('');
      validar();
      setLoading(true);

      // Obtener información de fecha SIN problemas de zona horaria
      const fechaTraslado = crearFechaSinZonaHoraria(form.fechaTraslado);
      const mes = MESES_ES[fechaTraslado.getUTCMonth()];
      const año = fechaTraslado.getUTCFullYear();
      const semana = obtenerSemanaDelMes(form.fechaTraslado);
      const diaDelMes = fechaTraslado.getUTCDate(); 
      const nombreDia = obtenerNombreDia(form.fechaTraslado);

      // Validar que la semana esté entre 1 y 5
      if (semana < 1 || semana > 5) {
        throw new Error(`La semana del mes debe estar entre 1 y 5. Calculada: ${semana}`);
      }

      // Debug: Mostrar información de fecha calculada
      console.log('Fecha entrada:', form.fechaTraslado);
      console.log('Fecha procesada (UTC):', fechaTraslado.toISOString());
      console.log('Mes calculado:', mes);
      console.log('Año calculado:', año);
      console.log('Semana del mes:', semana);
      console.log('Día de la semana (número):', diaDelMes);
      console.log('Día de la semana (nombre):', nombreDia);
      console.log('Día del mes:', fechaTraslado.getUTCDate());

      // Calcular pesos
      const pesoPalets = calcularPesoPalets();
      const pesoCarretes = calcularPesoCarretes();

      // 1. GUARDAR EN LA API DE RECICLADOS
      const datosParaAPI = {
        empresa: form.institucion,
        mes: mes,
        año: año,
        semana: semana,
        dia: diaDelMes,
        plastico: parseFloat(form.residuos.plastico) || 0,
        vidrio: parseFloat(form.residuos.vidrio) || 0,
        carton: parseFloat(form.residuos.carton) || 0,
        papel: parseFloat(form.residuos.papel) || 0,
        aluminio: parseFloat(form.residuos.latas_aluminio) || 0,
        conservas: parseFloat(form.residuos.latas_conserva) || 0,
        tetrapack: parseFloat(form.tetrapack) || 0,
        pallets: parseInt(form.cantidad_palets) || 0
      };

      console.log('Enviando datos a /reciclados/:', datosParaAPI);

      const recicladosResponse = await fetch(`${url}/reciclados/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(datosParaAPI)
      });

      if (!recicladosResponse.ok) {
        const errorText = await recicladosResponse.text();
        console.error('Error respuesta API (texto):', errorText);
        
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { detail: errorText || `Error ${recicladosResponse.status}` };
        }
        
        console.error('Error respuesta API (JSON):', errorData);
        
        let errorMessage = 'Error al guardar reciclado';
        if (errorData.detail) {
          if (Array.isArray(errorData.detail)) {
            errorMessage = errorData.detail.map(err => err.msg).join(', ');
          } else {
            errorMessage = errorData.detail;
          }
        }
        
        throw new Error(errorMessage);
      }

      const recicladoGuardado = await recicladosResponse.json();
      console.log('Reciclado guardado:', recicladoGuardado);

      // 2. PREPARAR DATOS PARA EL PDF
      const fechaFormateada = formatearFecha(form.fechaTraslado);
      const fechaGeneracion = new Date().toLocaleString('es-ES');

      const residuosConKg = Object.entries(form.residuos)
        .filter(([, kg]) => {
          const valor = parseFloat(kg);
          return !isNaN(valor) && valor > 0;
        })
        .map(([key, kg]) => {
          const tipo = TIPOS_RESIDUOS.find(t => t.key === key);
          return { nombre: tipo.label, cantidad: `${parseFloat(kg).toFixed(2)} kg` };
        });

      // Agregar tetrapack si tiene valor
      if (parseFloat(form.tetrapack) > 0) {
        residuosConKg.push({
          nombre: 'Tetrapack',
          cantidad: `${parseFloat(form.tetrapack).toFixed(2)} kg`
        });
      }

      // Agregar palets si tienen valores
      if (parseInt(form.cantidad_palets) > 0) {
        residuosConKg.push({
          nombre: 'Palets',
          cantidad: `${form.cantidad_palets} unidades - ${pesoPalets.toFixed(2)} kg`
        });
      }

      // Agregar carretes si tienen valores
      if (parseInt(form.cantidad_carretes) > 0) {
        residuosConKg.push({
          nombre: 'Carretes',
          cantidad: `${form.cantidad_carretes} unidades - ${pesoCarretes.toFixed(2)} kg`
        });
      }

      const datosPDF = {
        fechaGeneracion,
        fechaTraslado: fechaFormateada,
        institucion: form.institucion,
        direccion: form.direccion,
        destino: form.destino,
        nombreRetirador: form.nombreRetirador,
        residuos: residuosConKg,
        total: `${totalKg()} kg`,
        fotos: fotos.map(f => ({ url: f.preview, nombre: f.nombre })),
        idReciclado: recicladoGuardado.id,
        mes: recicladoGuardado.mes,
        año: recicladoGuardado.año,
        semana: recicladoGuardado.semana,
        dia: nombreDia, // Usar el nombre del día calculado
        totalAPI: recicladoGuardado.total
      };

      // 3. GENERAR EL PDF con fotos
      const blob = await generarPDFTrazabilidad(datosPDF);
      const fileName = `certificado-reciclado-${form.institucion.replace(/\s+/g, '-')}-${form.fechaTraslado}.pdf`;

      // 4. Subir el PDF con fotos al backend
      try {
        const formData = new FormData();
        formData.append('file', blob, fileName);

        const pdfResponse = await fetch(
          `${url}/pdf/subir/?cliente=${encodeURIComponent(form.institucion)}&tipo=Reciclado&reciclado_id=${recicladoGuardado.id}`,
          {
            method: 'POST',
            headers: {
              'Accept': 'application/json',
            },
            body: formData
          }
        );

        if (pdfResponse.ok) {
          const pdfResult = await pdfResponse.json();
          console.log('PDF subido con éxito:', pdfResult);
        }
      } catch (pdfError) {
        console.warn('No se pudo subir el PDF:', pdfError);
      }

      // 5. Mostrar mensaje de éxito (NO mostrar visor PDF)
      setSuccess(`✓ Registro y certificado guardados correctamente

Empresa: ${form.institucion}
Fecha: ${formatearFecha(form.fechaTraslado)}
Total: ${totalKg()} kg
Fotos: ${fotos.length} foto(s) incluida(s) en el certificado

Puedes descargar el certificado desde el panel de registros.`);

      // Limpiar formulario después de 3 segundos
      setTimeout(() => {
        limpiar();
      }, 3000);

    } catch (e) {
      console.error('Error completo:', e);
      setError(e.message || 'Error al guardar reciclado o generar certificado');
    } finally {
      setLoading(false);
    }
  };

  // ---------- LIMPIAR ----------
  const limpiar = () => {
    setForm({
      institucion: '',
      direccion: '',
      destino: '',
      nombreRetirador: '',
      fechaTraslado: '',
      residuos: Object.fromEntries(TIPOS_RESIDUOS.map(r => [r.key, ''])),
      cantidad_palets: '',
      cantidad_carretes: '',
      tetrapack: ''
    });
    setFotos([]);
    setError('');
    setSuccess('');
  };

  // ---------- RENDER ----------
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />

      {/* MODAL DE VISTA PREVIA */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            {/* Encabezado */}
            <div className="sticky top-0 bg-gradient-to-r from-green-600 to-blue-600 text-white p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold">Vista Previa del Registro</h2>
                <button
                  onClick={() => setShowPreview(false)}
                  className="text-white hover:text-gray-200 p-1"
                >
                  <FiX className="w-6 h-6" />
                </button>
              </div>
              <p className="text-sm text-white text-opacity-90 mt-2">
                Revisa que todos los datos sean correctos antes de guardar
              </p>
            </div>

            {/* Contenido */}
            <div className="p-6 space-y-4">
              {/* Información de la empresa */}
              <div className="bg-blue-50 rounded-lg p-4">
                <h3 className="font-bold text-gray-800 mb-3 text-lg border-b pb-2">Información de la Empresa</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-gray-600 uppercase font-semibold">Institución/Empresa</p>
                    <p className="text-gray-900 font-medium">{form.institucion}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 uppercase font-semibold">Dirección</p>
                    <p className="text-gray-900 font-medium">{form.direccion}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 uppercase font-semibold">Destino</p>
                    <p className="text-gray-900 font-medium">{form.destino}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 uppercase font-semibold">Retirador</p>
                    <p className="text-gray-900 font-medium">{form.nombreRetirador}</p>
                  </div>
                </div>
              </div>

              {/* Fecha de traslado */}
              <div className="bg-green-50 rounded-lg p-4">
                <h3 className="font-bold text-gray-800 mb-3 text-lg border-b pb-2">Fecha de Traslado</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <p className="text-xs text-gray-600 uppercase font-semibold">Fecha Completa</p>
                    <p className="text-gray-900 font-medium">{formatearFecha(form.fechaTraslado)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 uppercase font-semibold">Día de la Semana</p>
                    <p className="text-gray-900 font-medium">{obtenerNombreDia(form.fechaTraslado)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 uppercase font-semibold">Semana del Mes</p>
                    <p className="text-gray-900 font-medium">Semana {obtenerSemanaDelMes(form.fechaTraslado)}</p>
                  </div>
                </div>
              </div>

              {/* Residuos */}
              <div className="bg-yellow-50 rounded-lg p-4">
                <h3 className="font-bold text-gray-800 mb-3 text-lg border-b pb-2">Residuos Registrados</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {TIPOS_RESIDUOS.map(r => {
                    const valor = parseFloat(form.residuos[r.key]) || 0;
                    if (valor > 0) {
                      return (
                        <div key={r.key} className="flex justify-between items-center bg-white rounded p-2">
                          <span className="text-sm font-medium text-gray-700">{r.label}:</span>
                          <span className="text-sm font-bold text-gray-900">{valor.toFixed(2)} kg</span>
                        </div>
                      );
                    }
                    return null;
                  })}

                  {/* Tetrapack */}
                  {parseFloat(form.tetrapack) > 0 && (
                    <div className="flex justify-between items-center bg-white rounded p-2">
                      <span className="text-sm font-medium text-gray-700">Tetrapack:</span>
                      <span className="text-sm font-bold text-gray-900">{parseFloat(form.tetrapack).toFixed(2)} kg</span>
                    </div>
                  )}

                  {/* Palets */}
                  {parseInt(form.cantidad_palets) > 0 && (
                    <div className="flex justify-between items-center bg-white rounded p-2">
                      <span className="text-sm font-medium text-gray-700">Palets:</span>
                      <span className="text-sm font-bold text-gray-900">
                        {form.cantidad_palets} unidades ({calcularPesoPalets().toFixed(2)} kg)
                      </span>
                    </div>
                  )}

                  {/* Carretes */}
                  {parseInt(form.cantidad_carretes) > 0 && (
                    <div className="flex justify-between items-center bg-white rounded p-2">
                      <span className="text-sm font-medium text-gray-700">Carretes:</span>
                      <span className="text-sm font-bold text-gray-900">
                        {form.cantidad_carretes} unidades ({calcularPesoCarretes().toFixed(2)} kg)
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Total */}
              <div className="bg-gradient-to-r from-green-500 to-blue-500 text-white rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-bold text-xl">TOTAL PESO:</h3>
                  <p className="text-3xl font-bold">{totalKg()} kg</p>
                </div>
              </div>

              {/* Fotos */}
              <div className="bg-purple-50 rounded-lg p-4">
                <h3 className="font-bold text-gray-800 mb-3 text-lg border-b pb-2">Fotos del Retiro</h3>
                {fotos.length > 0 ? (
                  <>
                    <p className="text-sm text-gray-600 mb-3">
                      {fotos.length} foto(s) incluida(s) en el certificado
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2">
                      {fotos.map((foto, i) => (
                        <div key={i} className="aspect-square rounded overflow-hidden border-2 border-gray-300">
                          <img
                            src={foto.preview}
                            alt={foto.nombre}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-gray-600 italic">No se han agregado fotos</p>
                )}
              </div>
            </div>

            {/* Botones de acción */}
            <div className="sticky bottom-0 bg-gray-100 p-6 rounded-b-2xl flex space-x-4">
              <button
                onClick={() => setShowPreview(false)}
                className="flex-1 py-3 bg-white border-2 border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-semibold transition"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setShowPreview(false);
                  guardarYGenerar();
                }}
                disabled={loading}
                className={`flex-1 py-3 rounded-lg text-white font-semibold transition ${
                  loading ? 'bg-gray-400' : 'bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700'
                }`}
              >
                {loading ? 'Guardando...' : 'Confirmar y Guardar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE CÁMARA - FIXED */}
      {showCamera && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black camera-modal">
          {/* Encabezado */}
          <div className="flex justify-between items-center p-4 bg-black bg-opacity-70">
            <h2 className="text-white text-xl font-bold">Cámara</h2>
            <button
              onClick={detenerCamara}
              className="text-white hover:text-gray-300 p-2"
            >
              <FiX className="w-6 h-6" />
            </button>
          </div>

          {/* Vista de cámara */}
          <div className="flex-1 flex items-center justify-center relative overflow-hidden">
            {cameraLoading ? (
              <div className="text-white text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                <p>Iniciando cámara...</p>
              </div>
            ) : cameraError ? (
              <div className="text-white text-center p-4">
                <FiAlertCircle className="w-12 h-12 mx-auto mb-4 text-red-400" />
                <p className="mb-4">{cameraError}</p>
                <button
                  onClick={iniciarCamara}
                  className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
                >
                  Reintentar
                </button>
              </div>
            ) : (
              <>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-contain"
                />
                <canvas ref={canvasRef} className="hidden" />
                
                {/* Overlay de guías de cámara */}
                <div className="absolute inset-0 pointer-events-none">
                  <div className="absolute top-1/4 left-1/4 right-1/4 bottom-1/4 border-2 border-white border-opacity-50 rounded-lg"></div>
              </div>
              </>
            )}
          </div>

          {/* Controles de cámara */}
          <div className="p-6 bg-black bg-opacity-70">
            {!cameraLoading && !cameraError && (
              <div className="flex flex-col items-center">
                <button
                  onClick={tomarFoto}
                  className="mb-4 p-2 bg-white rounded-full hover:bg-gray-200 transition transform hover:scale-105"
                  title="Tomar foto"
                >
                  <div className="w-20 h-20 bg-white rounded-full border-8 border-gray-800"></div>
                </button>
                
                <div className="flex justify-center space-x-6 w-full">
                  <button
                    onClick={cambiarCamara}
                    className="flex flex-col items-center text-white hover:text-gray-300"
                    title="Cambiar cámara"
                  >
                    <div className="w-12 h-12 bg-gray-800 rounded-full flex items-center justify-center mb-1">
                      <FiRefreshCw className="w-6 h-6" />
                    </div>
                    <span className="text-xs">Cambiar</span>
                  </button>
                  
                  <div className="text-white text-center">
                    <p className="text-sm mb-1">{facingMode === 'environment' ? 'Cámara trasera' : 'Cámara frontal'}</p>
                    <p className="text-xs opacity-75">Toque el círculo blanco para tomar foto</p>
                  </div>
                  
                  <button
                    onClick={detenerCamara}
                    className="flex flex-col items-center text-white hover:text-gray-300"
                    title="Cerrar cámara"
                  >
                    <div className="w-12 h-12 bg-red-600 rounded-full flex items-center justify-center mb-1">
                      <FiX className="w-6 h-6" />
                    </div>
                    <span className="text-xs">Salir</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="max-w-4xl mx-auto p-4">

        {/* BOTÓN ATRÁS + TÍTULO */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => window.history.back()}
            className="flex items-center space-x-2 text-gray-700 hover:text-gray-900 font-medium transition"
          >            
          </button>

          <h1 className="text-3xl font-bold text-gray-800 text-center flex-1">
            Certificado de Transporte y Trazabilidad de Residuos
          </h1>

          <div className="w-20"></div>
        </div>

        {/* MENSAJES */}
        {error && (
          <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-800 rounded flex items-center">
            <FiAlertCircle className="mr-2" /> {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-800 rounded flex items-center">
            <FiCheckCircle className="mr-2" /> {success}
          </div>
        )}

        {/* FORMULARIO */}
        <div className="bg-white rounded-xl shadow-lg p-6 space-y-5">

          {/* INSTITUCIÓN/EMPRESA */}
          <div>
            <label className="block font-medium mb-1">Institución/Empresa *</label>
            <select
              value={form.institucion}
              onChange={e => setForm(p => ({ ...p, institucion: e.target.value }))}
              className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={loadingEmpresas}
            >
              <option value="">
                {loadingEmpresas ? 'Cargando empresas...' : 'Seleccionar institución/empresa'}
              </option>
              {empresas.map(empresa => (
                <option key={empresa.id} value={empresa.nombre}>
                  {empresa.nombre}
                </option>
              ))}
            </select>
            {loadingEmpresas && (
              <p className="text-sm text-gray-500 mt-1">Cargando lista de empresas...</p>
            )}
          </div>

          {/* DIRECCIÓN */}
          <div>
            <label className="block font-medium mb-1">Dirección *</label>
            <input
              type="text"
              value={form.direccion}
              onChange={e => setForm(p => ({ ...p, direccion: e.target.value }))}
              placeholder="Ej: Av. Principal 123"
              className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* DESTINO */}
          <div>
            <label className="block font-medium mb-1">Destino *</label>
            <input
              type="text"
              value={form.destino}
              onChange={e => setForm(p => ({ ...p, destino: e.target.value }))}
              placeholder="Ej: Planta de Reciclaje Sur"
              className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* NOMBRE DEL RETIRADOR */}
          <div>
            <label className="block font-medium mb-1">Nombre del Retirador *</label>
            <input
              type="text"
              value={form.nombreRetirador}
              onChange={e => setForm(p => ({ ...p, nombreRetirador: e.target.value }))}
              placeholder="Ej: Juan Pérez"
              className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* FECHA DE TRASLADO */}
          <div>
            <label className="block font-medium mb-1">Fecha de Traslado *</label>
            <input
              type="date"
              value={form.fechaTraslado}
              onChange={e => setForm(p => ({ ...p, fechaTraslado: e.target.value }))}
              className="w-full p-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              * Se calculará automáticamente: mes, semana del mes (1-5) y día
            </p>
            {form.fechaTraslado && (
              <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                <p><strong>Fecha seleccionada:</strong> {form.fechaTraslado}</p>
                <p><strong>Día calculado:</strong> {obtenerNombreDia(form.fechaTraslado)}</p>
                <p><strong>Semana del mes:</strong> {obtenerSemanaDelMes(form.fechaTraslado)}</p>
              </div>
            )}
          </div>

          {/* RESIDUOS */}
          <div className="border-t pt-4">
            <label className="block font-medium mb-3">Residuos (kg) *</label>
            <div className="space-y-2">
              {TIPOS_RESIDUOS.map(r => (
                <div key={r.key} className="flex justify-between items-center">
                  <span className="text-sm">{r.label}:</span>
                  <div className="flex items-center space-x-2 w-40">
                    <input
                      type="number"
                      value={form.residuos[r.key]}
                      onChange={e => setForm(p => ({
                        ...p,
                        residuos: { ...p.residuos, [r.key]: e.target.value }
                      }))}
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      className="w-24 p-1 border rounded text-right text-sm focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                    <span className="text-xs text-gray-600">kg</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* TETRAPACK */}
          <div className="border-t pt-4">
            <label className="block font-medium mb-3">Tetrapack (kg)</label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                value={form.tetrapack}
                onChange={e => setForm(p => ({ ...p, tetrapack: e.target.value }))}
                min="0"
                step="0.01"
                placeholder="0.00"
                className="w-32 p-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <span className="text-sm text-gray-600">kg</span>
            </div>
          </div>

          {/* PALETS */}
          <div className="border-t pt-4">
            <label className="block font-medium mb-3">Palets</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Cantidad</label>
                <input
                  type="number"
                  value={form.cantidad_palets}
                  onChange={e => setForm(p => ({ ...p, cantidad_palets: e.target.value }))}
                  min="0"
                  placeholder="0"
                  className="w-full p-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Peso calculado</label>
                <div className="w-full p-2 border rounded bg-gray-50 text-gray-700 text-sm">
                  {calcularPesoPalets().toFixed(2)} kg
                </div>
                <p className="text-xs text-gray-500 mt-1">* 20 kg por palet</p>
              </div>
            </div>
          </div>

          {/* CARRETES */}
          <div>
            <label className="block font-medium mb-3">Carretes</label>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Cantidad</label>
                <input
                  type="number"
                  value={form.cantidad_carretes}
                  onChange={e => setForm(p => ({ ...p, cantidad_carretes: e.target.value }))}
                  min="0"
                  placeholder="0"
                  className="w-full p-2 border rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Peso calculado</label>
                <div className="w-full p-2 border rounded bg-gray-50 text-gray-700 text-sm">
                  {calcularPesoCarretes().toFixed(2)} kg
                </div>
                <p className="text-xs text-gray-500 mt-1">* 20 kg por carrete</p>
              </div>
            </div>
          </div>

          {/* TOTAL */}
          <div className="bg-blue-50 p-3 rounded">
            <p className="text-sm font-medium">
              Total estimado: <strong className="text-lg">{totalKg()} kg</strong>
            </p>
            <p className="text-xs text-gray-600 mt-1">
              * El total final será calculado por el sistema
            </p>
          </div>

          {/* FOTOS */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block font-medium">Fotos del retiro</label>
              <span className="text-sm text-gray-600">
                {fotos.length} foto(s) seleccionada(s)
              </span>
            </div>
            
            <div className="flex space-x-3 mb-4">
              <button
                type="button"
                onClick={() => setShowCamera(true)}
                disabled={cameraLoading}
                className="flex items-center justify-center px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:bg-gray-400 disabled:cursor-not-allowed"
              >
                <FiCamera className="w-5 h-5 mr-2" />
                {cameraLoading ? 'Iniciando cámara...' : 'Abrir Cámara'}
              </button>
              
              <label className="flex items-center justify-center px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition cursor-pointer">
                <FiUpload className="w-5 h-5 mr-2" />
                Subir Archivos
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFotosChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* VISUALIZACIÓN DE FOTOS */}
            {fotos.length > 0 && (
              <div className="mt-4">
                <h3 className="font-medium mb-3 text-gray-700">Vista previa de fotos:</h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {fotos.map((foto, i) => (
                    <div key={i} className="relative group border rounded-lg overflow-hidden bg-gray-50">
                      <div className="aspect-square overflow-hidden">
                        <img
                          src={foto.preview}
                          alt={foto.nombre}
                          className="w-full h-full object-cover hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <button
                        onClick={() => eliminarFoto(i)}
                        className="absolute top-2 right-2 bg-red-500 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        title="Eliminar foto"
                      >
                        <FiTrash2 className="w-3.5 h-3.5" />
                      </button>
                      <div className="p-2">
                        <p className="text-xs font-medium truncate" title={foto.nombre}>
                          {foto.nombre.length > 20 
                            ? `${foto.nombre.substring(0, 17)}...` 
                            : foto.nombre}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          {foto.fecha || 'Recién añadida'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* BOTONES: Limpiar + Guardar */}
          <div className="flex space-x-3 pt-4">
            <button
              onClick={limpiar}
              className="flex-1 py-2 border rounded text-gray-700 hover:bg-gray-50 font-medium"
            >
              Limpiar
            </button>

            <button
              onClick={mostrarVistaPrevia}
              disabled={loading || loadingEmpresas}
              className={`flex-1 py-2 rounded text-white font-semibold ${loading || loadingEmpresas ? 'bg-gray-400' : 'bg-green-600 hover:bg-green-700'
                }`}
            >
              {loading ? 'Guardando...' : 'Guardar Registro'}
            </button>
          </div>
        </div>

        {/* VISOR PDF - Ya no se usa, el PDF se genera solo al descargarlo desde /reRe */}
      </div>
    </div>
  );
}