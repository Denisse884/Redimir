// src/components/PDFViewer.jsx
import { FiX } from 'react-icons/fi';

const PDFViewerComponent = ({ data, onClose }) => {
  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header simplificado */}
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-2xl font-bold text-gray-800">
            Vista Previa del Certificado
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition"
            title="Cerrar"
          >
            <FiX size={24} />
          </button>
        </div>

        {/* Contenido - Solo el PDF existente */}
        <div className="flex-1 p-6">
          <div className="h-full border rounded-lg">
            <iframe
              src={data?.url}
              width="100%"
              height="100%"
              className="rounded-lg"
              title="Vista previa del certificado"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default PDFViewerComponent;