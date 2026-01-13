// src/pages/registerResiduos.jsx

import React, { useState, useEffect } from 'react';
import { FiTrash2, FiPlus, FiX, FiBriefcase, FiDownload, FiMail } from 'react-icons/fi';
import Navbar from '../components/Navbar';
import { generarPDFTrazabilidad } from '../utils/generarPDFTrazabilidad';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const MATERIALES = [
  { key: 'plastico', label: 'Plástico', color: 'bg-yellow-50' },
  { key: 'vidrio', label: 'Vidrio', color: 'bg-green-50' },
  { key: 'carton', label: 'Cartón', color: 'bg-blue-50' },
  { key: 'papel', label: 'Papel', color: 'bg-indigo-50' },
  { key: 'aluminio', label: 'Aluminio', color: 'bg-gray-100' },
  { key: 'conservas', label: 'Conservas', color: 'bg-gray-50' },
  { key: 'tetrapack', label: 'Tetrapack', color: 'bg-purple-50' },
  { key: 'pallets', label: 'Pallets (unid.)', color: 'bg-orange-50' }
];

const formatearNumero = (num) => Number(num || 0).toLocaleString('es-CL');

// Calcula la semana del año (máximo 5 como en tu backend)
const calcularSemanaDelAño = (fechaStr) => {
  const date = new Date(fechaStr);
  const yearStart = new Date(date.getFullYear(), 0, 1);
  const dayOfYear = ((date - yearStart) / 86400000) + 1;
  const weekNum = Math.ceil((dayOfYear + yearStart.getDay()) / 7);
  return Math.min(weekNum, 5);
};

export default function RegisterResiduos({ setIsAuthenticated }) {
  const currentDate = new Date();
  const [año, setAño] = useState(currentDate.getFullYear());
  const [empresas, setEmpresas] = useState([]);
  const [empresaIdActual, setEmpresaIdActual] = useState(null); // ← Solo el ID
  const mesActual = MESES[currentDate.getMonth()];
  const [mesFiltro, setMesFiltro] = useState(mesActual);

  const [modalNuevaEmpresa, setModalNuevaEmpresa] = useState(false);
  const [modalRegistro, setModalRegistro] = useState(false);
  const [modalEmail, setModalEmail] = useState(false);

  const [nuevaEmpresaNombre, setNuevaEmpresaNombre] = useState('');
  const [nuevaEmpresaEmail, setNuevaEmpresaEmail] = useState('');
  const [fechaSeleccionada, setFechaSeleccionada] = useState('');
  const [nuevoRegistro, setNuevoRegistro] = useState({
    plastico: '', vidrio: '', carton: '', papel: '',
    aluminio: '', conservas: '', tetrapack: '', pallets: ''
  });

  const [registroParaEnviar, setRegistroParaEnviar] = useState(null);
  const [emailDestino, setEmailDestino] = useState('');
  const [enviandoEmail, setEnviandoEmail] = useState(false);

  const [creandoEmpresa, setCreandoEmpresa] = useState(false);
  const [guardandoRegistro, setGuardandoRegistro] = useState(false);

  // ← Siempre empresaActual es fresca y actualizada
  const empresaActual = empresas.find(e => e.id === empresaIdActual);

  function inicializarDatosVacios() {
    const init = {};
    MESES.forEach(m => init[m] = []);
    return init;
  }

  const ordenarPorDiaAsc = (registros = []) => [...registros].sort((a, b) => {
    const diaA = parseInt(a.fechaISO?.split('-')[2] || '0');
    const diaB = parseInt(b.fechaISO?.split('-')[2] || '0');
    return diaA - diaB;
  });

  // Cargar empresas al iniciar
  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        const response = await fetch("http://localhost:8000/empresa/");
        if (!response.ok) throw new Error('Error al cargar empresas');
        const data = await response.json();

        const empresasNormalizadas = data.map(emp => ({
          id: emp.id,
          nombre: emp.nombre.trim(),
          email: emp.email,
          datos: inicializarDatosVacios()
        }));

        setEmpresas(empresasNormalizadas);
        if (empresasNormalizadas.length > 0) {
          setEmpresaIdActual(empresasNormalizadas[0].id);
        }
      } catch (error) {
        console.error("Error al obtener empresas:", error);
        alert("Error al cargar las empresas");
      }
    };

    fetchEmpresas();
  }, []);

  // Cargar reciclados cuando cambie empresa o año
  useEffect(() => {
    if (!empresaIdActual || empresas.length === 0) return;

    const empresa = empresas.find(e => e.id === empresaIdActual);
    if (!empresa) return;

    const cargarReciclados = async () => {
      try {
        const url = new URL("http://localhost:8000/reciclados/");
        url.searchParams.append("empresa", empresa.nombre);
        url.searchParams.append("año", año);

        const response = await fetch(url);
        if (!response.ok) {
          setEmpresas(prev => prev.map(emp =>
            emp.id === empresaIdActual
              ? { ...emp, datos: inicializarDatosVacios() }
              : emp
          ));
          return;
        }

        const reciclados = await response.json();
        const nuevosDatos = inicializarDatosVacios();

        reciclados.forEach((r) => {
          let mesNombre;
          if (typeof r.mes === 'string' && !isNaN(r.mes)) {
            const num = parseInt(r.mes);
            mesNombre = MESES[num - 1];
          } else if (typeof r.mes === 'number') {
            mesNombre = MESES[r.mes - 1];
          } else {
            mesNombre = r.mes;
          }

          if (!MESES.includes(mesNombre)) return;

          const mesNumero = String(MESES.indexOf(mesNombre) + 1).padStart(2, '0');
          const diaStr = String(r.dia).padStart(2, '0');

          nuevosDatos[mesNombre] = nuevosDatos[mesNombre] || [];

          const registroNormalizado = {
            id: r.id,
            fecha: `${r.dia}/${mesNumero}`,
            fechaISO: `${r.año}-${mesNumero}-${diaStr}`,
            plastico: r.plastico || 0,
            vidrio: r.vidrio || 0,
            carton: r.carton || 0,
            papel: r.papel || 0,
            aluminio: r.aluminio || 0,
            conservas: r.conservas || 0,
            tetrapack: r.tetrapack || 0,
            pallets: r.pallets || 0
          };

          nuevosDatos[mesNombre].push(registroNormalizado);
        });

        setEmpresas(prev => prev.map(emp =>
          emp.id === empresaIdActual
            ? { ...emp, datos: nuevosDatos }
            : emp
        ));

      } catch (error) {
        console.error("Error en cargarReciclados:", error);
      }
    };

    cargarReciclados();
  }, [empresaIdActual, año, empresas.length]); // ← dependencias correctas

  const seleccionarEmpresa = (nombre) => {
    const emp = empresas.find(e => e.nombre === nombre);
    if (emp) {
      setEmpresaIdActual(emp.id);
      setMesFiltro(mesActual);
    }
  };

  const crearNuevaEmpresa = async () => {
    const nombre = nuevaEmpresaNombre.trim();
    if (!nombre) return alert('Ingresa un nombre');
    if (empresas.some(e => e.nombre.toLowerCase() === nombre.toLowerCase()))
      return alert('Ya existe una sucursal con ese nombre');

    setCreandoEmpresa(true);
    try {
      const response = await fetch("http://localhost:8000/empresa/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          email: nuevaEmpresaEmail.trim() || null
        })
      });

      if (!response.ok) throw new Error("Error al crear sucursal");

      const nueva = await response.json();
      const empresaFormateada = {
        id: nueva.id,
        nombre: nueva.nombre,
        email: nueva.email,
        datos: inicializarDatosVacios()
      };

      setEmpresas(prev => [...prev, empresaFormateada]);
      setEmpresaIdActual(empresaFormateada.id);
      setModalNuevaEmpresa(false);
      setNuevaEmpresaNombre('');
      setNuevaEmpresaEmail('');
    } catch (error) {
      alert("Error al crear la sucursal", error);
    } finally {
      setCreandoEmpresa(false);
    }
  };

  const guardarRegistro = async () => {
    if (!fechaSeleccionada) return alert('Selecciona una fecha');
    if (!empresaActual) return alert('Selecciona una sucursal');

    const [y, m, d] = fechaSeleccionada.split('-');
    const dia = parseInt(d);
    const mesNumero = parseInt(m);
    const mesNombre = MESES[mesNumero - 1];
    const semana = calcularSemanaDelAño(fechaSeleccionada);

    setGuardandoRegistro(true);

    try {
      const response = await fetch("http://localhost:8000/reciclados/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          empresa: empresaActual.nombre,
          mes: mesNombre,
          año: parseInt(y),
          semana,
          dia,
          plastico: Number(nuevoRegistro.plastico) || 0,
          vidrio: Number(nuevoRegistro.vidrio) || 0,
          carton: Number(nuevoRegistro.carton) || 0,
          papel: Number(nuevoRegistro.papel) || 0,
          aluminio: Number(nuevoRegistro.aluminio) || 0,
          conservas: Number(nuevoRegistro.conservas) || 0,
          tetrapack: Number(nuevoRegistro.tetrapack) || 0,
          pallets: Number(nuevoRegistro.pallets) || 0
        })
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(err || "Error al guardar");
      }

      const creado = await response.json();

      const registroLocal = {
        id: creado.id,
        fecha: `${dia}/${m.padStart(2, '0')}`,
        fechaISO: fechaSeleccionada,
        plastico: creado.plastico,
        vidrio: creado.vidrio,
        carton: creado.carton,
        papel: creado.papel,
        aluminio: creado.aluminio,
        conservas: creado.conservas,
        tetrapack: creado.tetrapack,
        pallets: creado.pallets
      };

      setEmpresas(prev => prev.map(emp => {
        if (emp.id === empresaIdActual) {
          const datos = { ...emp.datos };
          datos[mesNombre] = [...(datos[mesNombre] || []), registroLocal];
          return { ...emp, datos };
        }
        return emp;
      }));

      setModalRegistro(false);
      setFechaSeleccionada('');
      setNuevoRegistro({
        plastico: '', vidrio: '', carton: '', papel: '',
        aluminio: '', conservas: '', tetrapack: '', pallets: ''
      });

    } catch (error) {
      console.error(error);
      alert("Error al guardar el registro: " + error.message);
    } finally {
      setGuardandoRegistro(false);
    }
  };

  const eliminarRegistro = async (mes, registro) => {
    if (!window.confirm('¿Eliminar este registro permanentemente?')) return;

    try {
      await fetch(`http://localhost:8000/reciclados/${registro.id}`, {
        method: "DELETE"
      });

      setEmpresas(prev => prev.map(emp => {
        if (emp.id === empresaIdActual) {
          const datos = { ...emp.datos };
          datos[mes] = datos[mes].filter(r => r.id !== registro.id);
          return { ...emp, datos };
        }
        return emp;
      }));
    } catch (error) {
      alert("Error al eliminar", error);
    }
  };

  const descargarCertificado = async (mes, registro) => {
    try {
      console.log('Registro para certificado:', registro); // Debug

      // PRIMERO: Intentar descargar el PDF guardado en el backend
      try {
        const pdfResponse = await fetch(`http://localhost:8000/pdf/por-reciclado/${registro.id}`);

        if (pdfResponse.ok) {
          const pdfData = await pdfResponse.json();
          console.log('PDF encontrado en el backend:', pdfData);

          // Descargar el PDF guardado (con fotos)
          const downloadResponse = await fetch(`http://localhost:8000${pdfData.ruta}`);
          const blob = await downloadResponse.blob();

          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `Certificado_Trazabilidad_${empresaActual.nombre}_${registro.fecha.replace(/\//g, '-')}.pdf`;
          document.body.appendChild(a);
          a.click();
          window.URL.revokeObjectURL(url);
          document.body.removeChild(a);
          return; // Salir de la función si se descargó exitosamente
        }
      } catch (fetchError) {
        console.log('No se encontró PDF guardado, generando uno nuevo sin fotos...', fetchError);
      }

      // SEGUNDO: Si no existe PDF guardado, generar uno nuevo (sin fotos)
      const residuosConKg = [];

      const plastico = parseFloat(registro.plastico) || 0;
      const vidrio = parseFloat(registro.vidrio) || 0;
      const carton = parseFloat(registro.carton) || 0;
      const papel = parseFloat(registro.papel) || 0;
      const aluminio = parseFloat(registro.aluminio) || 0;
      const conservas = parseFloat(registro.conservas) || 0;
      const tetrapack = parseFloat(registro.tetrapack) || 0;
      const pallets = parseInt(registro.pallets) || 0;
      const total = parseFloat(registro.total) || 0;

      if (plastico > 0) residuosConKg.push({ nombre: 'Plástico', cantidad: `${plastico.toFixed(2)} kg` });
      if (vidrio > 0) residuosConKg.push({ nombre: 'Vidrio', cantidad: `${vidrio.toFixed(2)} kg` });
      if (carton > 0) residuosConKg.push({ nombre: 'Cartón', cantidad: `${carton.toFixed(2)} kg` });
      if (papel > 0) residuosConKg.push({ nombre: 'Papel', cantidad: `${papel.toFixed(2)} kg` });
      if (aluminio > 0) residuosConKg.push({ nombre: 'Latas de Aluminio', cantidad: `${aluminio.toFixed(2)} kg` });
      if (conservas > 0) residuosConKg.push({ nombre: 'Latas de Conserva', cantidad: `${conservas.toFixed(2)} kg` });
      if (tetrapack > 0) residuosConKg.push({ nombre: 'Tetrapack', cantidad: `${tetrapack.toFixed(2)} kg` });
      if (pallets > 0) {
        const pesoPallets = pallets * 20;
        residuosConKg.push({ nombre: 'Pallets', cantidad: `${pallets} unidades - ${pesoPallets.toFixed(2)} kg` });
      }

      const datosPDF = {
        fechaGeneracion: new Date().toLocaleString('es-ES'),
        fechaTraslado: registro.fecha_traslado || registro.fecha,
        institucion: empresaActual.nombre,
        direccion: 'No especificada',
        destino: 'Planta de Reciclaje',
        nombreRetirador: 'Redimir SpA',
        residuos: residuosConKg,
        total: `${total.toFixed(2)} kg`,
        fotos: []
      };

      const blob = await generarPDFTrazabilidad(datosPDF);

      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Certificado_Trazabilidad_${empresaActual.nombre}_${registro.fecha.replace(/\//g, '-')}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error completo:', error);
      alert("Error al generar el certificado: " + error.message);
    }
  };

  const enviarPorCorreo = (mes, registro) => {
    // Pre-llenar con el email de la empresa si existe
    setEmailDestino(empresaActual?.email || '');
    setRegistroParaEnviar(registro);
    setModalEmail(true);
  };

  const confirmarEnvioEmail = async () => {
    if (!emailDestino || !emailDestino.includes('@')) {
      alert('Ingresa un correo válido');
      return;
    }

    setEnviandoEmail(true);
    try {
      const registro = registroParaEnviar;

      // Enviar certificado por email usando el backend
      const envioResponse = await fetch('http://localhost:8000/certificado/enviar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          registro_id: registro.id,
          email: emailDestino,
          tipo: 'reciclado'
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
      setRegistroParaEnviar(null);

    } catch (error) {
      console.error(error);
      alert("Error al enviar el certificado: " + error.message);
    } finally {
      setEnviandoEmail(false);
    }
  };

  const calcularTotalesMensuales = (datos) => {
    const totales = {};
    MESES.forEach(mes => {
      totales[mes] = (datos[mes] || []).reduce((sum, r) =>
        sum + r.plastico + r.vidrio + r.carton + r.papel +
        r.aluminio + r.conservas + r.tetrapack, 0
      );
    });
    return totales;
  };

  if (!empresaActual) {
    return (
      <>
        <Navbar setIsAuthenticated={setIsAuthenticated} />
        <div className="min-h-screen bg-gray-100 flex items-center justify-center pt-20">
          <div className="bg-white p-10 rounded-2xl shadow-xl text-center max-w-md">
            <h1 className="text-4xl font-bold text-green-800 mb-6">REDIMIR</h1>
            <p className="text-gray-600 mb-8">No hay sucursales registradas</p>
            <button
              onClick={() => setModalNuevaEmpresa(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-3 mx-auto shadow-lg"
            >
              <FiPlus size={20} /> Crear primera sucursal
            </button>
          </div>
        </div>

        {/* Fondo oscuro modal */}
        {modalNuevaEmpresa && (
          <div className="fixed inset-0 bg-black/30 z-40" onClick={() => setModalNuevaEmpresa(false)} />
        )}

        {/* Modal Nueva Empresa */}
        {modalNuevaEmpresa && (
          <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full" onClick={e => e.stopPropagation()}>
              <h3 className="text-lg font-bold text-center mb-6">Nueva Sucursal</h3>
              <input
                value={nuevaEmpresaNombre}
                onChange={e => setNuevaEmpresaNombre(e.target.value)}
                placeholder="Nombre sucursal"
                className="w-full px-4 py-3 border-2 rounded-xl focus:border-green-500 outline-none mb-4"
                autoFocus
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
              />
              <input
                type="email"
                value={nuevaEmpresaEmail}
                onChange={e => setNuevaEmpresaEmail(e.target.value)}
                onKeyPress={e => e.key === 'Enter' && crearNuevaEmpresa()}
                placeholder="Email (opcional)"
                className="w-full px-4 py-3 border-2 rounded-xl focus:border-green-500 outline-none mb-6"
              />
              <div className="flex gap-4">
                <button onClick={() => setModalNuevaEmpresa(false)} className="flex-1 py-3 border-2 rounded-xl hover:bg-gray-50">
                  Cancelar
                </button>
                <button
                  onClick={crearNuevaEmpresa}
                  disabled={creandoEmpresa}
                  className="flex-1 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {creandoEmpresa ? 'Creando...' : 'Crear sucursal'}
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const datos = empresaActual.datos;
  const totalesMensuales = calcularTotalesMensuales(datos);
  const mesesAMostrar = mesFiltro === 'Todos'
    ? [mesActual, ...MESES.filter(m => m !== mesActual)]
    : [mesFiltro];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />

      <div className="pt-5 max-w-7xl mx-auto px-4">

        {/* Header */}
        <div className="bg-white rounded-xl shadow-sm mb-6">
          <div className="p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <h1 className="text-3xl font-bold text-green-700">REDIMIR</h1>
              <div className="flex items-center gap-2">
                <FiBriefcase className="text-green-600" />
                <span className="font-bold">{empresaActual.nombre}</span>
              </div>
            </div>
            <button
              onClick={() => setModalNuevaEmpresa(true)}
              className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <FiPlus /> Nueva empresa
            </button>
          </div>

          <div className="px-4 pb-4 flex flex-wrap gap-3">
            <select
              value={empresaActual.nombre}
              onChange={(e) => seleccionarEmpresa(e.target.value)}
              className="px-4 py-2 border rounded-lg focus:border-green-500 outline-none"
            >
              {empresas.map(e => <option key={e.id} value={e.nombre}>{e.nombre}</option>)}
            </select>

            <select
              value={mesFiltro}
              onChange={e => setMesFiltro(e.target.value)}
              className="px-4 py-2 border rounded-lg focus:border-green-500 outline-none"
            >
              <option value="Todos">Todos los meses</option>
              <option value={mesActual}>→ {mesActual} (actual)</option>
              {MESES.filter(m => m !== mesActual).map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>

            <input
              type="number"
              value={año}
              onChange={e => setAño(Number(e.target.value))}
              className="w-20 text-center font-bold text-green-700 border-b-4 border-green-600 outline-none"
            />
          </div>
        </div>

        <div className="text-center mb-8">
          <button
            onClick={() => setModalRegistro(true)}
            className="bg-green-600 hover:bg-green-700 text-white px-8 py-4 rounded-xl font-bold text-lg shadow-lg flex items-center gap-3 mx-auto"
          >
            <FiPlus size={24} /> Añadir registro de residuos
          </button>
        </div>

        {/* Tablas por mes */}
        <div className="space-y-8 pb-20">
          {mesesAMostrar.map(mes => {
            const registros = ordenarPorDiaAsc(datos[mes] || []);

            return (
              <div key={mes} className="bg-white rounded-2xl shadow-lg overflow-hidden">
                <div className={`px-6 py-4 text-white font-bold flex justify-between items-center ${mes === mesActual ? 'bg-gradient-to-r from-emerald-600 to-green-700' : 'bg-gradient-to-r from-green-600 to-green-700'}`}>
                  <span className="text-lg">{mes} {año} {mes === mesActual && '← Mes actual'}</span>
                  <span className="text-2xl">{formatearNumero(totalesMensuales[mes])} kg</span>
                </div>

                {registros.length === 0 ? (
                  <div className="p-12 text-center text-gray-400">Sin registros este mes</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 text-xs font-medium text-gray-700">
                        <tr>
                          <th className="text-left p-4">Material</th>
                          {registros.map(r => (
                            <th key={r.id} className="text-center p-3 min-w-24 relative group">
                              <div className="font-bold text-green-700">{r.fecha}</div>
                              <div className="absolute top-8 left-1/2 -translate-x-1/2 bg-white rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition p-2 z-10 flex gap-1">
                                <button
                                  className="text-blue-600 hover:bg-blue-50 p-2 rounded"
                                  onClick={() => descargarCertificado(mes, r)}
                                  title="Descargar certificado"
                                >
                                  <FiDownload size={16} />
                                </button>
                                <button
                                  className="text-green-600 hover:bg-green-50 p-2 rounded"
                                  onClick={() => enviarPorCorreo(mes, r)}
                                  title="Enviar por correo"
                                >
                                  <FiMail size={16} />
                                </button>
                                <button
                                  className="text-red-600 hover:bg-red-50 p-2 rounded"
                                  onClick={() => eliminarRegistro(mes, r)}
                                  title="Eliminar registro"
                                >
                                  <FiTrash2 size={16} />
                                </button>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {MATERIALES.map(mat => (
                          <tr key={mat.key} className={`border-b ${mat.color}`}>
                            <td className="p-4 font-medium">{mat.label}</td>
                            {registros.map(r => (
                              <td key={r.id} className="text-center p-3 font-medium">
                                {formatearNumero(r[mat.key])}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Fondo transparente - permite ver el contenido de abajo */}
      {(modalNuevaEmpresa || modalRegistro || modalEmail) && (
        <div className="fixed inset-0 bg-green-500/15 z-40" onClick={() => {
          setModalNuevaEmpresa(false);
          setModalRegistro(false);
          setModalEmail(false);
        }} />
      )}

      {/* Modal Nueva Empresa */}
      {modalNuevaEmpresa && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-center mb-6">Nueva Sucursal</h3>
            <input
              value={nuevaEmpresaNombre}
              onChange={e => setNuevaEmpresaNombre(e.target.value)}
              placeholder="Nombre sucursal"
              className="w-full px-4 py-3 border-2 rounded-xl focus:border-green-500 outline-none mb-4"
              autoFocus
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
            />
            <input
              type="email"
              value={nuevaEmpresaEmail}
              onChange={e => setNuevaEmpresaEmail(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && crearNuevaEmpresa()}
              placeholder="Email (opcional)"
              className="w-full px-4 py-3 border-2 rounded-xl focus:border-green-500 outline-none mb-6"
            />
            <div className="flex gap-4">
              <button onClick={() => setModalNuevaEmpresa(false)} className="flex-1 py-3 border-2 rounded-xl hover:bg-gray-50">
                Cancelar
              </button>
              <button
                onClick={crearNuevaEmpresa}
                disabled={creandoEmpresa}
                className="flex-1 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {creandoEmpresa ? 'Creando...' : 'Crear sucursal'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Nuevo Registro */}
      {/* Modal Nuevo Registro - VERSIÓN COMPACTA Y BONITA */}
      {modalRegistro && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-screen overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            {/* Header verde */}
            <div className="bg-gradient-to-r from-green-600 to-emerald-700 text-white px-6 py-4 rounded-t-2xl flex justify-between items-center">
              <h3 className="text-lg font-bold">Nuevo Registro de Residuos</h3>
              <button onClick={() => setModalRegistro(false)} className="hover:bg-white/20 rounded-full p-1">
                <FiX size={24} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Fecha */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Fecha del traslado</label>
                <input
                  type="date"
                  value={fechaSeleccionada}
                  onChange={e => setFechaSeleccionada(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:border-green-500 focus:ring-2 focus:ring-green-200 outline-none transition"
                  required
                />
              </div>

              {/* Grid de materiales - 2 columnas */}
              <div className="grid grid-cols-2 gap-3">
                {MATERIALES.map(mat => (
                  <div key={mat.key}>
                    <label className="text-xs font-medium text-gray-600 block mb-1">
                      {mat.label}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0"
                        value={nuevoRegistro[mat.key]}
                        onChange={e => setNuevoRegistro(prev => ({ ...prev, [mat.key]: e.target.value }))}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:border-green-500 focus:ring-1 focus:ring-green-300 outline-none"
                      />
                      <span className="text-xs text-gray-500 whitespace-nowrap">
                        {mat.key === 'pallets' ? 'unid.' : 'kg'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Botones */}
              <div className="flex gap-3 pt-3">
                <button
                  onClick={() => setModalRegistro(false)}
                  className="flex-1 py-3 border-2 border-gray-300 rounded-xl hover:bg-gray-50 font-medium transition"
                >
                  Cancelar
                </button>
                <button
                  onClick={guardarRegistro}
                  disabled={guardandoRegistro}
                  className="flex-1 py-3 bg-green-600 text-white rounded-xl hover:bg-green-700 disabled:opacity-50 font-medium transition flex items-center justify-center gap-2"
                >
                  {guardandoRegistro ? 'Guardando...' : 'Guardar registro'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal Enviar por Email */}
      {modalEmail && (
        <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full" onClick={e => e.stopPropagation()}>
            <h3 className="text-lg font-bold text-center mb-2">Enviar Certificado por Email</h3>
            <p className="text-sm text-gray-600 text-center mb-6">
              {empresaActual?.email ? 'Email pre-cargado de la sucursal' : 'Ingresa el email de destino'}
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
                  setRegistroParaEnviar(null);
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

    </div>
  );
}