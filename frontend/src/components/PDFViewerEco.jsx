// src/components/PDFViewerEco.jsx
import { useState } from 'react';
import { PDFDownloadLink, PDFViewer } from '@react-pdf/renderer';
import CertificadoPDF from './CertificadoPDF';
import { FiDownload, FiEye, FiX } from 'react-icons/fi';

const PDFViewerEco = ({ data, onClose }) => {
  const [mode, setMode] = useState('preview'); // 'preview' | 'download'

  const fileName = `Certificado_EcoEquivalencia_${(data?.empresa || 'Empresa').replace(/[^a-zA-Z0-9]/g, '_')}_${data?.periodo || 'Mes_Año'}.pdf`;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-3xl w-full max-w-6xl h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center p-5 border-b bg-gradient-to-r from-green-700 to-emerald-800 text-white">
          <h2 className="text-2xl font-bold">Certificado de Eco-Equivalencia</h2>
          <div className="flex items-center gap-3">
            <button onClick={() => setMode('preview')} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition ${mode === 'preview' ? 'bg-white text-green-800' : 'bg-green-600 hover:bg-green-500'}`}>
              <FiEye /> Vista
            </button>
            <button onClick={() => setMode('download')} className={`px-4 py-2 rounded-lg flex items-center gap-2 transition ${mode === 'download' ? 'bg-white text-green-800' : 'bg-green-600 hover:bg-green-500'}`}>
              <FiDownload /> Descargar
            </button>
            <button onClick={onClose} className="p-2 hover:bg-red-600 rounded-lg transition">
              <FiX size={24} />
            </button>
          </div>
        </div>

        {/* Contenido */}
        <div className="flex-1 overflow-hidden">
          {mode === 'preview' ? (
            <PDFViewer width="100%" height="100%">
              <CertificadoPDF data={data} />
            </PDFViewer>
          ) : (
            <div className="h-full flex flex-col items-center justify-center bg-gradient-to-b from-gray-50 to-gray-100 p-10">
              <FiDownload className="text-8xl text-green-600 mb-6" />
              <h3 className="text-2xl font-bold text-gray-800 mb-4">¡Listo para descargar!</h3>
              <p className="text-gray-600 text-center max-w-md mb-8">
                Tu certificado ha sido generado correctamente y está guardado en el sistema.
              </p>
              <PDFDownloadLink document={<CertificadoPDF data={data} />} fileName={fileName}>
                {({ loading }) => (
                  <button className="px-8 py-4 bg-green-600 hover:bg-green-700 text-white text-lg font-bold rounded-xl shadow-lg transition flex items-center gap-3">
                    <FiDownload size={24} />
                    {loading ? 'Generando...' : 'Descargar Certificado PDF'}
                  </button>
                )}
              </PDFDownloadLink>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PDFViewerEco;