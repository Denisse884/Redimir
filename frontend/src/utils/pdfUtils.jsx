// src/utils/pdfUtils.js
import { pdf } from '@react-pdf/renderer';
import CertificadoPDF from '../components/CertificadoPDF';

export const generarPDFBlob = async (datos) => {
  const doc = <CertificadoPDF data={datos} />;
  const asPdf = pdf();
  asPdf.updateContainer(doc);
  const blob = await asPdf.toBlob();
  return blob;
};