// src/pages/ResiduosList.jsx
import { useState, useEffect } from 'react';
//import { url } from '../services/http';
import Navbar from '../components/Navbar';

export default function ResiduosList({ setIsAuthenticated }) {
  const [residuos, setResiduos] = useState([]);
  const [loading, setLoading] = useState(true);

  const url = 'http://localhost:8000';
  

  // Cargar residuos
  useEffect(() => {
    const cargarResiduos = async () => {
      try {
        const response = await fetch(`${url}/reciclados/`);
        if (response.ok) {
          const data = await response.json();
          setResiduos(data);
        }
      } catch (error) {
        console.error('Error cargando residuos:', error);
      } finally {
        setLoading(false);
      }
    };

    cargarResiduos();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar setIsAuthenticated={setIsAuthenticated} />
        <div className="p-4">
          <div className="text-center py-8">Cargando residuos...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />
      
      <div className="p-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold mb-6">Lista de Residuos Reciclados</h1>
          
          {residuos.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No hay residuos registrados
            </div>
          ) : (
            <div className="space-y-4">
              {residuos.map((residuo) => (
                <div key={residuo.id} className="bg-white p-4 border rounded shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-lg">{residuo.empresa}</h3>
                    <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-sm">
                      {residuo.total} kg
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 mb-2">
                    <div>Mes: {residuo.mes} {residuo.año}</div>
                    <div>Semana: {residuo.semana} - Día: {residuo.dia}</div>
                    <div>Fecha de Traslado: {new Date(residuo.fecha_traslado).toLocaleDateString('es-ES')}</div>
                  </div>

                  <div className="border-t pt-2">
                    <div className="text-sm">
                      {residuo.plastico > 0 && <span>Plástico: {residuo.plastico} kg </span>}
                      {residuo.vidrio > 0 && <span>Vidrio: {residuo.vidrio} kg </span>}
                      {residuo.carton > 0 && <span>Cartón: {residuo.carton} kg </span>}
                      {residuo.papel > 0 && <span>Papel: {residuo.papel} kg </span>}
                      {residuo.aluminio > 0 && <span>Aluminio: {residuo.aluminio} kg </span>}
                      {residuo.conservas > 0 && <span>Conserva: {residuo.conservas} kg </span>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}