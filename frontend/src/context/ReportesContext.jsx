// src/context/ReportesContext.jsx
import { createContext, useContext, useState, useEffect } from 'react';

const ReportesContext = createContext();

export const useReportes = () => {
  const context = useContext(ReportesContext);
  if (!context) {
    throw new Error('useReportes debe ser usado dentro de ReportesProvider');
  }
  return context;
};

export const ReportesProvider = ({ children }) => {
  const [reportes, setReportes] = useState([]);

  // Cargar reportes del localStorage al iniciar
  useEffect(() => {
    const reportesGuardados = localStorage.getItem('reportesEcoEquivalencia');
    if (reportesGuardados) {
      setReportes(JSON.parse(reportesGuardados));
    }
  }, []);

  // Guardar en localStorage cuando cambien los reportes
  useEffect(() => {
    localStorage.setItem('reportesEcoEquivalencia', JSON.stringify(reportes));
  }, [reportes]);

  const agregarReporte = (nuevoReporte) => {
    const reporteConId = {
      ...nuevoReporte,
      id: Date.now().toString(),
      fechaCreacion: new Date().toISOString()
    };
    
    setReportes(prev => [reporteConId, ...prev]);
    return reporteConId;
  };

  const eliminarReporte = (id) => {
    setReportes(prev => prev.filter(reporte => reporte.id !== id));
  };

  const obtenerReportePorId = (id) => {
    return reportes.find(reporte => reporte.id === id);
  };

  const value = {
    reportes,
    agregarReporte,
    eliminarReporte,
    obtenerReportePorId
  };

  return (
    <ReportesContext.Provider value={value}>
      {children}
    </ReportesContext.Provider>
  );
};