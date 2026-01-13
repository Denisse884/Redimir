// src/pages/GestionCertificadosEco.jsx
import { useState, useEffect, useRef } from 'react';
import Navbar from '../components/Navbar';
import {
  FiArrowLeft,
  FiEye,
  FiTrash2,
  FiSearch,
  FiBriefcase,
  FiX,
  FiPlus,
  FiCalendar,
  FiMail,
} from 'react-icons/fi';
import { generarPDFBlob } from '../utils/pdfUtils';
import PDFViewerEco from '../components/PDFViewerEco';

import { calcularImpactoReciclaje, formatearNumero } from '../utils/calculadoraEco';

const MESES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export default function GestionCertificadosEco({ setIsAuthenticated }) {
  const [certificados, setCertificados] = useState([]);
  const [empresas, setEmpresas] = useState([]);
  const [filtroEmpresaId, setFiltroEmpresaId] = useState('');
  const [filtroEmpresaTexto, setFiltroEmpresaTexto] = useState('');
  const [filtroMes, setFiltroMes] = useState('');
  const [filtroAño, setFiltroAño] = useState(new Date().getFullYear());
  const [cargando, setCargando] = useState(true);
  const [eliminandoId, setEliminandoId] = useState(null);
  const [mostrarDropdown, setMostrarDropdown] = useState(false);

  // BUSCADOR GLOBAL
  const [busqueda, setBusqueda] = useState('');

  // Estado de generación
  const [generando, setGenerando] = useState(false);

  // Visor PDF
  const [mostrarViewer, setMostrarViewer] = useState(false);
  const [datosPDF, setDatosPDF] = useState(null);

  // Envío por correo
  const [modalEmail, setModalEmail] = useState(false);
  const [emailDestino, setEmailDestino] = useState('');
  const [enviandoEmail, setEnviandoEmail] = useState(false);
  const [certificadoParaEnviar, setCertificadoParaEnviar] = useState(null);

  const dropdownRef = useRef(null);
  const inputRef = useRef(null);

  const url = 'http://localhost:8000';

  // Cerrar dropdown al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) && inputRef.current && !inputRef.current.contains(event.target)) {
        setMostrarDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    cargarCertificados();
    cargarEmpresas();
  }, []);

  const cargarEmpresas = async () => {
    try {
      const res = await fetch(`${url}/empresa/`);
      if (!res.ok) throw new Error('Error al cargar empresas');
      const data = await res.json();
      setEmpresas(data.sort((a, b) => a.nombre.localeCompare(b.nombre)));
    } catch (e) {
      console.error(e);
      alert('No se pudieron cargar las empresas');
    }
  };

  const cargarCertificados = async () => {
    setCargando(true);
    try {
      const res = await fetch(`${url}/pdf/listar/`);
      if (!res.ok) throw new Error('Error al cargar certificados');
      const data = await res.json();

      const soloEco = data
        .filter(c => c.tipo === 'eco-equivalencia')
        .map(c => {
          const fecha = new Date(c.fecha_generacion);
          return {
            id: c.id,
            cliente: c.cliente.trim(),
            mes: MESES[fecha.getMonth()],
            año: fecha.getFullYear(),
            url: c.url || `${url}${c.ruta}`,
            fechaGeneracion: c.fecha_generacion
          };
        })
        .sort((a, b) => b.id - a.id);

      setCertificados(soloEco);
    } catch (e) {
      console.error(e);
      alert('Error al cargar certificados');
    } finally {
      setCargando(false);
    }
  };

  const eliminar = async (id, cliente, mes, año) => {
    if (!window.confirm(`¿Eliminar permanentemente el certificado de\n${cliente} - ${mes} ${año}?`)) return;

    setEliminandoId(id);

    try {
      const res = await fetch(`${url}/pdf/${id}/`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Error al eliminar');

      setCertificados(prev => prev.filter(c => c.id !== id));
      alert('Certificado eliminado correctamente');
    } catch (e) {
      console.error(e);
      alert('Error al eliminar el certificado');
    } finally {
      setEliminandoId(null);
    }
  };

  // ==================== GENERACIÓN DIRECTA DEL CERTIFICADO ====================
  const generarCertificadoDirecto = async () => {
    // Validar que se hayan seleccionado empresa, mes y año
    if (!filtroEmpresaId) {
      alert('Por favor selecciona una empresa');
      return;
    }
    if (!filtroMes) {
      alert('Por favor selecciona un mes');
      return;
    }
    if (!filtroAño) {
      alert('Por favor ingresa un año');
      return;
    }

    const empresaSeleccionada = empresas.find(e => e.id === Number(filtroEmpresaId));
    if (!empresaSeleccionada) {
      alert('Empresa no encontrada');
      return;
    }

    setGenerando(true);

    try {
      const response = await fetch(
        `${url}/reciclados/?empresa=${encodeURIComponent(empresaSeleccionada.nombre)}&año=${filtroAño}`
      );
      if (!response.ok) throw new Error('Error al obtener datos de reciclaje');

      const reciclados = await response.json();
      const datosDelMes = reciclados.filter(r => r.mes === filtroMes && r.año === filtroAño);

      if (datosDelMes.length === 0) {
        if (!window.confirm(
          `No hay registros para ${empresaSeleccionada.nombre} en ${filtroMes} ${filtroAño}.\n\n¿Generar certificado con 0 kg?`
        )) {
          setGenerando(false);
          return;
        }
      }

      // Totales por material
      const totales = datosDelMes.reduce((acc, item) => {
        acc.plastico += item.plastico || 0;
        acc.vidrio += item.vidrio || 0;
        acc.carton += item.carton || 0;
        acc.papel += item.papel || 0;
        acc.aluminio += item.aluminio || 0;
        acc.conservas += item.conservas || 0;
        acc.tetrapack += item.tetrapack || 0;
        acc.pallets += item.pallets || 0;
        acc.granTotal += item.total || 0;
        return acc;
      }, { plastico: 0, vidrio: 0, carton: 0, papel: 0, aluminio: 0, conservas: 0, tetrapack: 0, pallets: 0, granTotal: 0 });

      // CÁLCULO CIENTÍFICO DEL IMPACTO AMBIENTAL
      const impacto = calcularImpactoReciclaje({
        kgPlastico: totales.plastico + totales.aluminio + totales.conservas + totales.tetrapack,
        kgPapel: totales.papel + totales.carton,
        kgVidrio: totales.vidrio,
        cantPallets: totales.pallets
      });

      const beneficios = {
        arboles: Math.round(impacto.total.arboles),
        co2: Math.round(impacto.total.co2),
        agua: Math.round(impacto.total.agua),
        energia: Math.round(impacto.total.energia),
        petroleo: Math.round(impacto.total.petroleo),
        kgMaderaAhorrada: Math.round(impacto.total.kgMadera)
      };

      const beneficiosFormateados = {
        arboles: formatearNumero(beneficios.arboles, 0),
        co2: formatearNumero(beneficios.co2, 0),
        agua: formatearNumero(beneficios.agua, 0),
        energia: formatearNumero(beneficios.energia, 0),
        petroleo: formatearNumero(beneficios.petroleo, 0),
      };

      // Datos para el PDF
      const datosParaPDF = {
        empresa: empresaSeleccionada.nombre,
        periodo: `${filtroMes} ${filtroAño}`,
        fechaGeneracion: new Date().toLocaleDateString('es-CL'),
        materiales: [
          { nombre: 'Plástico', kg: totales.plastico },
          { nombre: 'Vidrio', kg: totales.vidrio },
          { nombre: 'Cartón', kg: totales.carton },
          { nombre: 'Papel', kg: totales.papel },
          { nombre: 'Aluminio', kg: totales.aluminio },
          { nombre: 'Latas de conserva', kg: totales.conservas },
          { nombre: 'Tetrapack', kg: totales.tetrapack },
          { nombre: 'Pallets', kg: totales.pallets },
        ],
        totalKg: totales.granTotal,
        beneficios: beneficiosFormateados,
        beneficiosDetallados: beneficios,
      };

      // Generar y subir PDF
      const pdfBlob = await generarPDFBlob(datosParaPDF);
      const nombreArchivo = `EcoEquivalencia_${empresaSeleccionada.nombre.replace(/[^a-zA-Z0-9]/g, '_')}_${filtroMes}_${filtroAño}.pdf`;
      const pdfFile = new File([pdfBlob], nombreArchivo, { type: 'application/pdf' });
      const formData = new FormData();
      formData.append('file', pdfFile);

      const uploadRes = await fetch(
        `${url}/pdf/subir/?cliente=${encodeURIComponent(empresaSeleccionada.nombre)}&tipo=eco-equivalencia`,
        { method: 'POST', body: formData }
      );

      if (!uploadRes.ok) throw new Error('Error al guardar el PDF');

      setDatosPDF(datosParaPDF);
      setMostrarViewer(true);

      alert(
        totales.granTotal === 0
          ? 'Certificado generado (0 kg reciclados)'
          : `¡Certificado generado con éxito!\nTotal reciclado: ${totales.granTotal.toLocaleString()} kg`
      );

      cargarCertificados();
      setBusqueda('');

    } catch (error) {
      console.error('Error:', error);
      alert('Error al generar el certificado: ' + error.message);
    } finally {
      setGenerando(false);
    }
  };

  // ==================== ENVÍO POR CORREO ====================
  const enviarPorCorreo = (certificado) => {
    setEmailDestino('');
    setCertificadoParaEnviar(certificado);
    setModalEmail(true);
  };

  const confirmarEnvioEmail = async () => {
    if (!emailDestino || !emailDestino.includes('@')) {
      alert('Por favor ingresa un correo válido');
      return;
    }

    setEnviandoEmail(true);
    try {
      // Enviar certificado de ecoequivalencia por email usando el backend
      const envioResponse = await fetch(`${url}/certificado/enviar-eco`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          certificado_id: certificadoParaEnviar.id,
          email: emailDestino
        })
      });

      if (!envioResponse.ok) {
        const errorData = await envioResponse.json();
        throw new Error(errorData.detail || 'Error al enviar el certificado');
      }

      const result = await envioResponse.json();
      alert(`✓ Certificado enviado exitosamente a ${emailDestino}`);

      setModalEmail(false);
      setEmailDestino('');
      setCertificadoParaEnviar(null);
    } catch (error) {
      console.error(error);
      alert('Error al enviar el certificado: ' + error.message);
    } finally {
      setEnviandoEmail(false);
    }
  };

  const limpiarFiltroEmpresa = () => {
    setFiltroEmpresaId('');
    setFiltroEmpresaTexto('');
    setMostrarDropdown(false);
  };

  const seleccionarEmpresa = (emp) => {
    setFiltroEmpresaId(emp.id);
    setFiltroEmpresaTexto(emp.nombre);
    setMostrarDropdown(false);
  };

  const empresasFiltradas = empresas.filter(emp =>
    emp.nombre.toLowerCase().includes(filtroEmpresaTexto.toLowerCase())
  );

  const empresaSeleccionada = empresas.find(e => e.id === Number(filtroEmpresaId));

  // LISTA FILTRADA CON BUSCADOR GLOBAL
  const listaFiltrada = certificados.filter(c => {
    if (filtroEmpresaId) {
      const nombreEmpresa = empresas.find(e => e.id === Number(filtroEmpresaId))?.nombre || '';
      if (!c.cliente.toLowerCase().includes(nombreEmpresa.toLowerCase())) return false;
    }
    if (filtroMes && c.mes !== filtroMes) return false;
    if (filtroAño && c.año !== Number(filtroAño)) return false;
    if (busqueda.trim() && !c.cliente.toLowerCase().includes(busqueda.trim().toLowerCase())) return false;
    return true;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />

      <div className="max-w-7xl mx-auto p-6 pt-5">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-green-800">
            Gestión de Certificados Ecoequivalencia
          </h1>
        </div>

        {/* BUSCADOR GLOBAL */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="relative">
            <div className="flex items-center border-2 border-gray-300 rounded-lg overflow-hidden focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-100 transition">
              <div className="pl-4 text-green-600">
                <FiSearch size={26} />
              </div>
              <input
                type="text"
                placeholder="Buscar certificado por empresa..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="p-4 w-full outline-none text-lg font-medium"
              />
              {busqueda && (
                <button onClick={() => setBusqueda('')} className="pr-4 text-gray-500 hover:text-red-600">
                  <FiX size={24} />
                </button>
              )}
            </div>
            {busqueda && (
              <div className="mt-3 text-sm text-gray-600">
                {listaFiltrada.length} resultado{listaFiltrada.length !== 1 ? 's' : ''} encontrado{listaFiltrada.length !== 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>

        {/* Filtros */}
        <div className="bg-white rounded-xl shadow p-5 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-green-600">
                <div className="pl-3 text-green-600"><FiBriefcase size={20} /></div>
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Filtrar por empresa..."
                  value={filtroEmpresaTexto}
                  onChange={e => { setFiltroEmpresaTexto(e.target.value); setFiltroEmpresaId(''); setMostrarDropdown(true); }}
                  onFocus={() => setMostrarDropdown(true)}
                  className="p-3 w-full outline-none"
                />
                {empresaSeleccionada && (
                  <button onClick={limpiarFiltroEmpresa} className="pr-3 text-gray-500 hover:text-red-600">
                    <FiX size={18} />
                  </button>
                )}
              </div>

              {mostrarDropdown && empresasFiltradas.length > 0 && (
                <div ref={dropdownRef} className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                  {empresasFiltradas.map(emp => (
                    <button key={emp.id} onClick={() => seleccionarEmpresa(emp)}
                      className="w-full text-left px-4 py-3 hover:bg-green-50 transition flex items-center gap-3 border-b last:border-b-0">
                      <FiBriefcase className="text-green-600" />
                      <span className="truncate">{emp.nombre}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <select value={filtroMes} onChange={e => setFiltroMes(e.target.value)}
              className="p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-600">
              <option value="">Todos los meses</option>
              {MESES.map(m => <option key={m} value={m}>{m}</option>)}
            </select>

            <input type="number" value={filtroAño} onChange={e => setFiltroAño(Number(e.target.value) || '')}
              className="p-3 border border-gray-300 rounded-lg text-center font-bold text-green-700 focus:ring-2 focus:ring-green-600"
              min="2020" placeholder="Año" />

            <button onClick={generarCertificadoDirecto}
              disabled={generando}
              className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-lg flex items-center justify-center gap-2 transition font-medium p-3">
              <FiPlus size={20} /> {generando ? 'Generando...' : 'Generar Certificado'}
            </button>
          </div>
        </div>

        {/* Tabla */}
        <div className="bg-white rounded-xl shadow overflow-hidden">
          <table className="w-full">
            <thead className="bg-gradient-to-r from-green-700 to-emerald-800 text-white">
              <tr>
                <th className="p-4 text-left">Empresa</th>
                <th className="p-4 text-center">Período</th>
                <th className="p-4 text-center">Generado</th>
                <th className="p-4 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando ? (
                <tr><td colSpan={4} className="text-center py-16 text-gray-500">Cargando...</td></tr>
              ) : listaFiltrada.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-16 text-gray-600 text-xl">
                    {certificados.length === 0 ? 'No hay certificados aún' : 'No se encontraron certificados'}
                  </td>
                </tr>
              ) : (
                listaFiltrada.map(c => (
                  <tr key={c.id} className="border-b hover:bg-gray-50">
                    <td className="p-4 font-medium">{c.cliente}</td>
                    <td className="p-4 text-center font-semibold text-green-700">{c.mes} {c.año}</td>
                    <td className="p-4 text-center text-sm text-gray-600">
                      {new Date(c.fechaGeneracion).toLocaleDateString('es-CL')}
                    </td>
                    <td className="p-4 text-center space-x-2">
                      <button onClick={() => window.open(c.url, '_blank')}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg inline-flex items-center gap-2">
                        <FiEye /> Ver
                      </button>
                      <button onClick={() => enviarPorCorreo(c)}
                        className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg inline-flex items-center gap-2">
                        <FiMail /> Enviar
                      </button>
                      <button onClick={() => eliminar(c.id, c.cliente, c.mes, c.año)}
                        disabled={eliminandoId === c.id}
                        className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg inline-flex items-center gap-2 disabled:opacity-70">
                        <FiTrash2 /> {eliminandoId === c.id ? 'Eliminando...' : 'Eliminar'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Fondo transparente - permite ver el contenido de abajo */}
        {modalEmail && (
          <div className="fixed inset-0 bg-green-500/15 z-40" onClick={() => setModalEmail(false)} />
        )}

        {/* Modal Enviar por Email */}
        {modalEmail && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4 pointer-events-none">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full pointer-events-auto" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold text-center mb-2">Enviar Certificado por Email</h3>
              <p className="text-sm text-gray-600 text-center mb-6">
                Ingresa el email de destino
              </p>
              <input
                type="email"
                value={emailDestino}
                onChange={e => setEmailDestino(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && confirmarEnvioEmail()}
                placeholder="correo@ejemplo.com"
                className="w-full px-4 py-3 border-2 rounded-xl focus:border-green-500 outline-none mb-6"
                autoFocus
              />
              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setModalEmail(false);
                    setEmailDestino('');
                    setCertificadoParaEnviar(null);
                  }}
                  className="flex-1 py-3 border-2 rounded-xl hover:bg-gray-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={confirmarEnvioEmail}
                  disabled={enviandoEmail}
                  className="flex-1 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {enviandoEmail ? 'Enviando...' : 'Enviar'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Visor PDF */}
        {mostrarViewer && datosPDF && (
          <PDFViewerEco
            data={datosPDF}
            onClose={() => {
              setMostrarViewer(false);
              setDatosPDF(null);
            }}
          />
        )}
      </div>
    </div>
  );
}