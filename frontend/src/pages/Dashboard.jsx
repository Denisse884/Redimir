// src/pages/Dashboard.jsx

import React, { useState, useEffect, useMemo } from 'react';
import { FiBriefcase, FiCalendar, FiTrendingUp } from 'react-icons/fi';
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import Navbar from '../components/Navbar';

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

const MATERIALES = [
  { key: 'plastico', label: 'Plástico', color: '#facc15' },
  { key: 'vidrio', label: 'Vidrio', color: '#22c55e' },
  { key: 'carton', label: 'Cartón', color: '#3b82f6' },
  { key: 'papel', label: 'Papel', color: '#6366f1' },
  { key: 'aluminio', label: 'Aluminio', color: '#94a3b8' },
  { key: 'conservas', label: 'Conservas', color: '#78716c' },
  { key: 'tetrapack', label: 'Tetrapack', color: '#a855f7' },
  { key: 'pallets', label: 'Pallets (unid.)', color: '#f97316' }
];

const COLORES = ['#facc15', '#22c55e', '#3b82f6', '#6366f1', '#94a3b8', '#78716c', '#a855f7', '#f97316'];

const formatearNumero = (num) => Number(num || 0).toLocaleString('es-CL');

export default function Dashboard({ setIsAuthenticated }) {
  const currentDate = new Date();
  const mesActual = MESES[currentDate.getMonth()];
  const [empresas, setEmpresas] = useState([]);
  const [empresaIdActual, setEmpresaIdActual] = useState(null); // Solo ID
  const [año, setAño] = useState(currentDate.getFullYear());
  const [mesSeleccionado, setMesSeleccionado] = useState(mesActual);

  // ← Empresa actual siempre fresca
  const empresaActual = empresas.find(e => e.id === empresaIdActual);

  // Inicializar datos vacíos por mes
  function inicializarDatosVacios() {
    const init = {};
    MESES.forEach(m => init[m] = []);
    return init;
  }

  // Cargar empresas
  useEffect(() => {
    const fetchEmpresas = async () => {
      try {
        const response = await fetch("http://localhost:8000/empresa/");
        if (!response.ok) throw new Error('Error al cargar empresas');
        const data = await response.json();

        const empresasNormalizadas = data.map(emp => ({
          id: emp.id,
          nombre: emp.nombre.trim(),
          datos: inicializarDatosVacios()
        }));

        setEmpresas(empresasNormalizadas);
        if (empresasNormalizadas.length > 0) {
          setEmpresaIdActual(empresasNormalizadas[0].id);
        }
      } catch (error) {
        console.error("Error al obtener empresas:", error);
        alert("Error al cargar las sucursales");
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
            emp.id === empresaIdActual ? { ...emp, datos: inicializarDatosVacios() } : emp
          ));
          return;
        }

        const reciclados = await response.json();
        const nuevosDatos = inicializarDatosVacios();

        reciclados.forEach(r => {
          let mesNombre = '';
          if (typeof r.mes === 'string' && !isNaN(r.mes)) {
            mesNombre = MESES[parseInt(r.mes) - 1];
          } else if (typeof r.mes === 'number') {
            mesNombre = MESES[r.mes - 1];
          } else {
            mesNombre = r.mes;
          }

          if (!MESES.includes(mesNombre)) return;

          const mesNumero = String(MESES.indexOf(mesNombre) + 1).padStart(2, '0');
          const diaStr = String(r.dia).padStart(2, '0');

          nuevosDatos[mesNombre] = nuevosDatos[mesNombre] || [];

          nuevosDatos[mesNombre].push({
            id: r.id,
            fechaISO: `${r.año}-${mesNumero}-${diaStr}`,
            plastico: r.plastico || 0,
            vidrio: r.vidrio || 0,
            carton: r.carton || 0,
            papel: r.papel || 0,
            aluminio: r.aluminio || 0,
            conservas: r.conservas || 0,
            tetrapack: r.tetrapack || 0,
            pallets: r.pallets || 0
          });
        });

        setEmpresas(prev => prev.map(emp =>
          emp.id === empresaIdActual ? { ...emp, datos: nuevosDatos } : emp
        ));

      } catch (error) {
        console.error("Error cargando reciclados:", error);
      }
    };

    cargarReciclados();
  }, [empresaIdActual, año, empresas.length]);

  // Cambiar empresa
  const cambiarEmpresa = (id) => {
    setEmpresaIdActual(id);
    setMesSeleccionado(mesActual);
  };

  // Cálculos con useMemo
  const datosEmpresa = empresaActual?.datos || {};

  const datosAnuales = useMemo(() => {
    return MESES.map(mes => {
      const registros = datosEmpresa[mes] || [];
      const totalMes = registros.reduce((sum, r) =>
        sum + r.plastico + r.vidrio + r.carton + r.papel +
        r.aluminio + r.conservas + r.tetrapack + r.pallets,  // AÑADÍ + r.pallets AQUÍ
        0);

      const porMaterial = {};
      MATERIALES.forEach(mat => {
        porMaterial[mat.key] = registros.reduce((s, r) => s + Number(r[mat.key] || 0), 0);
      });

      return { mes, total: totalMes, ...porMaterial };
    });
  }, [datosEmpresa]);

  const datosMesSeleccionado = useMemo(() => {
    const registros = datosEmpresa[mesSeleccionado] || [];
    return MATERIALES.map(mat => ({
      name: mat.label,
      value: registros.reduce((s, r) => s + Number(r[mat.key] || 0), 0)
    })).filter(d => d.value > 0);
  }, [datosEmpresa, mesSeleccionado]);

  const distribucionAnual = useMemo(() => {
    return MATERIALES.map(mat => ({
      name: mat.label,
      value: datosAnuales.reduce((sum, m) => sum + (m[mat.key] || 0), 0)
    })).filter(d => d.value > 0);
  }, [datosAnuales]);

  const totalMes = datosMesSeleccionado.reduce((s, d) => s + d.value, 0);
  const totalAño = datosAnuales.reduce((s, d) => s + d.total, 0);
  const promedioMensual = totalAño > 0 ? Math.round(totalAño / 12) : 0;

  if (!empresaActual || empresas.length === 0) {
    return (
      <>
        <Navbar setIsAuthenticated={setIsAuthenticated} />
        <div className="min-h-screen bg-gray-100 flex items-center justify-center pt-20">
          <div className="bg-white p-12 rounded-2xl shadow-2xl text-center max-w-md">
            <FiTrendingUp size={80} className="mx-auto text-green-600 mb-6" />
            <h1 className="text-4xl font-bold text-green-800 mb-4">Dashboard REDIMIR</h1>
            <p className="text-gray-600 text-lg">No hay sucursales registradas aún.</p>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />

      <div className="pt-5 pb-10 max-w-7xl mx-auto px-4">

        {/* Header con selectores */}
        <div className="bg-white rounded-xl shadow-sm mb-8 p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6">
              <h1 className="text-3xl font-bold text-green-700">Dashboard</h1>
              <div className="flex items-center gap-3">
                <FiBriefcase className="text-green-600" />
                <select
                  value={empresaIdActual || ''}
                  onChange={(e) => cambiarEmpresa(Number(e.target.value))}
                  className="px-4 py-2 border rounded-lg font-medium focus:border-green-500 outline-none"
                >
                  {empresas.map(e => (
                    <option key={e.id} value={e.id}>{e.nombre}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <select
                value={mesSeleccionado}
                onChange={(e) => setMesSeleccionado(e.target.value)}
                className="px-4 py-2 border rounded-lg"
              >
                {MESES.map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>

              <input
                type="number"
                value={año}
                onChange={(e) => setAño(Number(e.target.value))}
                className="w-24 text-center font-bold text-green-700 border-b-4 border-green-600 outline-none"
              />
            </div>
          </div>
        </div>

        {/* Tarjetas resumen */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-5">
          <div className="bg-gradient-to-br from-emerald-500 to-green-600 text-white p-8 rounded-2xl shadow-2xl">
            <h3 className="text-xl font-medium opacity-90">Total {mesSeleccionado}</h3>
            <p className="text-5xl font-bold mt-4">{formatearNumero(totalMes)} kg</p>
          </div>
          <div className="bg-gradient-to-br from-blue-600 to-indigo-700 text-white p-8 rounded-2xl shadow-2xl">
            <h3 className="text-xl font-medium opacity-90">Total Año {año}</h3>
            <p className="text-5xl font-bold mt-4">{formatearNumero(totalAño)} kg</p>
          </div>
          <div className="bg-gradient-to-br from-orange-500 to-red-600 text-white p-8 rounded-2xl shadow-2xl">
            <h3 className="text-xl font-medium opacity-90">Promedio Mensual</h3>
            <p className="text-5xl font-bold mt-4">{formatearNumero(promedioMensual)} kg</p>
          </div>
        </div>

        {/* Gráficas */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-10 mb-10">

          {/* Barras: Mes seleccionado */}
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-6 text-center">
              Retiros en {mesSeleccionado} {año}
            </h3>
            {datosMesSeleccionado.length > 0 ? (
              <ResponsiveContainer width="100%" height={380}>
                <BarChart data={datosMesSeleccionado}>
                  <CartesianGrid strokeDasharray="4 4" />
                  <XAxis dataKey="name" angle={-20} textAnchor="end" height={80} />
                  <YAxis />
                  <Tooltip formatter={(v) => `${formatearNumero(v)} kg`} />
                  <Bar dataKey="value" fill="#16a34a" radius={[10, 10, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-96 flex items-center justify-center text-gray-400">Sin registros este mes</div>
            )}
          </div>

          {/* Línea: Evolución anual */}
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            <h3 className="text-2xl font-bold text-gray-800 mb-6 text-center">
              Evolución Mensual {año}
            </h3>
            <ResponsiveContainer width="100%" height={380}>
              <LineChart data={datosAnuales}>
                <CartesianGrid strokeDasharray="4 4" />
                <XAxis dataKey="mes" />
                <YAxis />
                <Tooltip formatter={(v) => `${formatearNumero(v)} kg`} />
                <Legend />
                <Line type="monotone" dataKey="total" stroke="#16a34a" strokeWidth={5} dot={{ r: 6 }} name="Total kg" />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Torta: Distribución anual */}
          <div className="bg-white rounded-2xl shadow-2xl p-8 xl:col-span-2">
            <h3 className="text-2xl font-bold text-gray-800 mb-6 text-center">
              Distribución por Material - Año {año}
            </h3>
            {distribucionAnual.length > 0 ? (
              <ResponsiveContainer width="100%" height={420}>
                <PieChart>
                  <Pie
                    data={distribucionAnual}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, value }) => `${name}: ${formatearNumero(value)} kg`}
                    outerRadius={140}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {distribucionAnual.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORES[index % COLORES.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => `${formatearNumero(v)} kg`} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-96 flex items-center justify-center text-gray-400">
                Sin datos para mostrar
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}