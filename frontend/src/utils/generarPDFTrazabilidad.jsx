// src/utils/generarPDFTrazabilidad.js
import { pdf } from '@react-pdf/renderer';
import { PDFTrazabilidad } from '../components/PDFTrazabilidad';

export const generarPDFTrazabilidad = async (data) => {
  const blob = await pdf(<PDFTrazabilidad data={data} />).toBlob();
  return blob;
};