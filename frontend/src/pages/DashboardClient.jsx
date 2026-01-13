// src/pages/DashboardClient.jsx
import { useState, useEffect } from 'react';
import { FiCalendar, FiTrendingUp, FiDroplet, FiWind } from 'react-icons/fi';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell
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
  { key: 'pallets', label: 'Pallets', color: '#f97316' }
];

const COLORES = ['#facc15', '#22c55e', '#3b82f6', '#6366f1', '#94a3b8', '#78716c', '#a855f7', '#f97316'];

const formatearNumero = (num) => Number(num || 0).toLocaleString('es-CL');

export default function DashboardClient({ setIsAuthenticated }) {
  const currentDate = new Date();
  const [empresaNombre, setEmpresaNombre] = useState('');
  const [año, setAño] = useState(currentDate.getFullYear());
  const [reciclados, setReciclados] = useState([]);
  const [loading, setLoading] = useState(true);
  const [beneficiosMensuales, setBeneficiosMensuales] = useState({});

  // Obtener información de la empresa del cliente
  useEffect(() => {
    const cargarEmpresa = async () => {
      const empresaId = localStorage.getItem('user_empresa_id');
      if (!empresaId) {
        alert('No se encontró empresa asociada');
        return;
      }

      try {
        const response = await fetch(`http://localhost:8000/empresa/${empresaId}`);
        if (!response.ok) throw new Error('Error al cargar empresa');
        const empresa = await response.json();
        setEmpresaNombre(empresa.nombre);
      } catch (error) {
        console.error('Error al cargar empresa:', error);
        alert('Error al cargar información de la empresa');
      }
    };

    cargarEmpresa();
  }, []);

  // Cargar reciclados de la empresa
  useEffect(() => {
    if (!empresaNombre) return;

    const cargarReciclados = async () => {
      setLoading(true);
      try {
        const url = new URL('http://localhost:8000/reciclados/');
        url.searchParams.append('empresa', empresaNombre);
        url.searchParams.append('año', año);

        const response = await fetch(url);
        if (!response.ok) {
          setReciclados([]);
          return;
        }

        const data = await response.json();
        setReciclados(data);
        calcularBeneficios(data);
      } catch (error) {
        console.error('Error al cargar reciclados:', error);
        setReciclados([]);
      } finally {
        setLoading(false);
      }
    };

    cargarReciclados();
  }, [empresaNombre, año]);

  // Calcular beneficios ambientales por mes
  const calcularBeneficios = (data) => {
    const beneficiosPorMes = {};

    data.forEach(r => {
      const mes = r.mes;
      if (!beneficiosPorMes[mes]) {
        beneficiosPorMes[mes] = {
          plastico: 0,
          vidrio: 0,
          carton: 0,
          papel: 0,
          aluminio: 0,
          total: 0
        };
      }

      beneficiosPorMes[mes].plastico += r.plastico || 0;
      beneficiosPorMes[mes].vidrio += r.vidrio || 0;
      beneficiosPorMes[mes].carton += r.carton || 0;
      beneficiosPorMes[mes].papel += r.papel || 0;
      beneficiosPorMes[mes].aluminio += r.aluminio || 0;
      beneficiosPorMes[mes].total += r.total || 0;
    });

    // Calcular equivalencias ambientales (valores aproximados ajustados)
    Object.keys(beneficiosPorMes).forEach(mes => {
      const datos = beneficiosPorMes[mes];
      beneficiosPorMes[mes].agua = Math.round(datos.total * 15); // litros de agua ahorrados
      beneficiosPorMes[mes].co2 = Math.round(datos.total * 2.5); // kg de CO2 evitados
      beneficiosPorMes[mes].arboles = Math.round(datos.total / 100); // árboles salvados
      beneficiosPorMes[mes].energia = Math.round(datos.total * 2.5); // kW ahorrados
    });

    setBeneficiosMensuales(beneficiosPorMes);
  };

  // Datos para gráficos mensuales
  const datosMensuales = MESES.map(mes => {
    const registros = reciclados.filter(r => r.mes === mes);
    const total = registros.reduce((sum, r) => sum + (r.total || 0), 0);
    return { mes, total: Math.round(total) };
  }).filter(d => d.total > 0);

  // Datos para gráfico de pastel (distribución por material)
  const distribucionMaterial = MATERIALES.map(mat => ({
    name: mat.label,
    value: reciclados.reduce((sum, r) => sum + (r[mat.key] || 0), 0)
  })).filter(d => d.value > 0);

  // Calcular totales del año (con valores ajustados más realistas)
  const totalAño = reciclados.reduce((sum, r) => sum + (r.total || 0), 0);
  const totalBeneficiosAño = {
    agua: Math.round(totalAño * 15),
    co2: Math.round(totalAño * 2.5),
    arboles: Math.round(totalAño / 100),
    energia: Math.round(totalAño * 2.5),
    combustible: Math.round(totalAño * 0.5)
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />

      <div className="max-w-7xl mx-auto px-4 pt-6 pb-10">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <h1 className="text-3xl font-bold text-green-800 mb-2">{empresaNombre || 'Cargando...'}</h1>
          <p className="text-2xl font-semibold text-green-700">Impacto Ambiental</p>

          {/* Selector de año */}
          <div className="mt-4 flex items-center gap-2">
            <FiCalendar className="text-green-600" size={20} />
            <select
              value={año}
              onChange={e => setAño(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-green-600"
            >
              {[2025, 2024, 2023, 2022, 2021].map(y => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-gray-500">Cargando datos...</p>
          </div>
        ) : (
          <>
            {/* Cards de beneficios anuales */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
              <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg shadow-lg p-5 text-white">
                <div className="flex items-center justify-between mb-2">
                  <FiDroplet size={28} />
                  <span className="text-2xl font-bold">{formatearNumero(totalBeneficiosAño.agua)}L</span>
                </div>
                <p className="text-sm opacity-90">Agua ahorrada</p>
              </div>

              <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg shadow-lg p-5 text-white">
                <div className="flex items-center justify-between mb-2">
                  <FiWind size={28} />
                  <span className="text-2xl font-bold">{formatearNumero(totalBeneficiosAño.co2)} Kg</span>
                </div>
                <p className="text-sm opacity-90">CO₂ evitado</p>
              </div>

              <div className="bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-lg shadow-lg p-5 text-white">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-3xl">🌳</span>
                  <span className="text-2xl font-bold">{formatearNumero(totalBeneficiosAño.arboles)}</span>
                </div>
                <p className="text-sm opacity-90">Árboles salvados</p>
              </div>

              <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-lg shadow-lg p-5 text-white">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-3xl">⚡</span>
                  <span className="text-2xl font-bold">{formatearNumero(totalBeneficiosAño.energia)} kW</span>
                </div>
                <p className="text-sm opacity-90">Energía ahorrada</p>
              </div>

              <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg shadow-lg p-5 text-white">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-3xl">⛽</span>
                  <span className="text-2xl font-bold">{formatearNumero(totalBeneficiosAño.combustible)}L</span>
                </div>
                <p className="text-sm opacity-90">Combustible ahorrado</p>
              </div>
            </div>

            {/* Gráfico de reciclaje mensual */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FiTrendingUp className="text-green-600" />
                Reciclaje Mensual {año}
              </h2>
              {datosMensuales.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={datosMensuales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="mes" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="total" fill="#22c55e" name="Total kg" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-gray-500 py-10">No hay datos para mostrar</p>
              )}
            </div>

            {/* Gráfico de pastel - Distribución por Material */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <FiTrendingUp className="text-green-600" />
                Distribución por Material - Año {año}
              </h2>
              {distribucionMaterial.length > 0 ? (
                <ResponsiveContainer width="100%" height={400}>
                  <PieChart>
                    <Pie
                      data={distribucionMaterial}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={({ name, value }) => `${name}: ${formatearNumero(value)} kg`}
                      outerRadius={130}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {distribucionMaterial.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORES[index % COLORES.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v) => `${formatearNumero(v)} kg`} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-gray-500 py-10">No hay datos para mostrar</p>
              )}
            </div>

            {/* Gráfico de beneficios ambientales mensuales */}
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <h2 className="text-xl font-bold text-gray-800 mb-4">
                Impacto Ambiental Mensual
              </h2>
              {Object.keys(beneficiosMensuales).length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {MESES.filter(mes => beneficiosMensuales[mes]).map(mes => (
                    <div key={mes} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition">
                      <h3 className="font-bold text-green-800 mb-3">{mes}</h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <img src="/agua.png" alt="Agua" className="w-5 h-5" />
                            Agua
                          </span>
                          <span className="font-semibold">{formatearNumero(beneficiosMensuales[mes].agua)} L</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <img src="/co2.png" alt="CO2" className="w-5 h-5" />
                            CO₂
                          </span>
                          <span className="font-semibold">{formatearNumero(beneficiosMensuales[mes].co2)} Kg</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <img src="/arbol.png" alt="Árboles" className="w-5 h-5" />
                            Árboles
                          </span>
                          <span className="font-semibold">{formatearNumero(beneficiosMensuales[mes].arboles)}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-2">
                            <img src="/energia.png" alt="Energía" className="w-5 h-5" />
                            Energía
                          </span>
                          <span className="font-semibold">{formatearNumero(beneficiosMensuales[mes].energia)} kW</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-center text-gray-500 py-10">No hay datos para mostrar</p>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
