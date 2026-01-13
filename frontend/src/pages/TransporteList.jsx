// src/pages/TransporteList.jsx
import { useState, useEffect } from 'react';
import { url } from '../services/http';
import Navbar from '../components/Navbar';

export default function TransporteList({ setIsAuthenticated }) {
  const [transportes, setTransportes] = useState([]);
  const [loading, setLoading] = useState(true);

  // Cargar transportes
  useEffect(() => {
    const cargarTransportes = async () => {
      try {
        const response = await fetch(`${url}/transporte/`);
        if (response.ok) {
          const data = await response.json();
          setTransportes(data);
        }
      } catch (error) {
        console.error('Error cargando transportes:', error);
      } finally {
        setLoading(false);
      }
    };

    cargarTransportes();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar setIsAuthenticated={setIsAuthenticated} />
        <div className="p-4">
          <div className="text-center py-8">Cargando transportes...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar setIsAuthenticated={setIsAuthenticated} />
      
      <div className="p-4">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-6">Lista de Transportes</h1>
          
          {transportes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No hay transportes registrados
            </div>
          ) : (
            <div className="space-y-4">
              {transportes.map((transporte) => (
                <div key={transporte.id} className="bg-white p-4 border rounded shadow-sm">
                  <div className="flex justify-between items-start mb-2">
                    <h3 className="font-semibold text-lg">{transporte.empresa}</h3>
                    <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm">
                      {transporte.total_kg} kg
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 mb-2">
                    <div>{transporte.direccion}</div>
                    <div>Destino: {transporte.destino}</div>                  
                    <div>Fecha: {new Date(transporte.fecha).toLocaleDateString('es-ES')}</div>
                  </div>

                  <div className="border-t pt-2">
                    <div className="text-sm">
                      {transporte.plastico > 0 && <span>Plástico: {transporte.plastico} kg </span>}
                      {transporte.vidrio > 0 && <span>Vidrio: {transporte.vidrio} kg </span>}
                      {transporte.carton > 0 && <span>Cartón: {transporte.carton} kg </span>}
                      {transporte.papel > 0 && <span>Papel: {transporte.papel} kg </span>}
                      {transporte.latas_aluminio > 0 && <span>Aluminio: {transporte.latas_aluminio} kg </span>}
                      {transporte.latas_conserva > 0 && <span>Conserva: {transporte.latas_conserva} kg </span>}
                    </div>
                    
                    {(transporte.cantidad_palets > 0 || transporte.cantidad_carretes > 0) && (
                      <div className="text-sm mt-1">
                        {transporte.cantidad_palets > 0 && <span>Palets: {transporte.cantidad_palets} un. </span>}
                        {transporte.cantidad_carretes > 0 && <span>Carretes: {transporte.cantidad_carretes} un. </span>}
                      </div>
                    )}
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