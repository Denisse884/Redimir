// src/components/PDFViewerTrazabilidad.jsx
import { PDFDownloadLink } from '@react-pdf/renderer';
import { PDFTrazabilidad } from './PDFTrazabilidad';
import { FiDownload } from 'react-icons/fi';

const PDFViewerTrazabilidad = ({ data, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-green-700">
            Certificado de Trazabilidad
          </h2>
          <div className="flex space-x-3">
            <PDFDownloadLink
              document={<PDFTrazabilidad data={data} />}
              fileName={data.fileName}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              {({ loading }) => (
                <>
                  <FiDownload />
                  <span>{loading ? 'Preparando...' : 'Descargar PDF'}</span>
                </>
              )}
            </PDFDownloadLink>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
            >
              Cerrar
            </button>
          </div>
        </div>
        <div className="flex-1 p-6 overflow-auto bg-gray-50">
          <iframe
            src={data.blobUrl}
            className="w-full h-full border-0 rounded-lg"
            title="Certificado"
          />
        </div>
      </div>
    </div>
  );
};

export default PDFViewerTrazabilidad;