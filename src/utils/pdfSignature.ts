import { jsPDF } from 'jspdf';
import { CompanyProfile } from '../types';

export const renderPdfSignatureBlock = (
  doc: jsPDF, 
  profile: CompanyProfile, 
  yPos: number, 
  options?: {
    rightX?: number;
    titleText?: string;
  }
) => {
  const rightX = options?.rightX ?? 135;
  const titleText = options?.titleText ?? 'Hormat Kami,';

  let y = yPos;
  if (y > 225) {
    doc.addPage();
    y = 25;
  }

  // Date
  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);
  
  doc.text(`${profile.companyName || 'savz.ofc'}, ${todayStr}`, rightX, y);
  y += 5;
  doc.text(titleText, rightX, y);
  y += 4;

  // Digital Signature Image if present
  if (profile.signatureUrl && profile.signatureUrl.trim().length > 0) {
    try {
      const format = profile.signatureUrl.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(profile.signatureUrl, format, rightX, y, 38, 18);
      y += 20;
    } catch (e) {
      console.warn('Signature image render error in PDF:', e);
      y += 18;
    }
  } else {
    y += 18;
  }

  // Signature Name
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  const sigName = profile.signatureName || 'Fakhri Sabilla Arby';
  doc.text(`( ${sigName} )`, rightX, y);
  y += 4.5;

  // Title / Jabatan
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  const sigTitle = profile.signatureTitle || 'Owner savz.ofc';
  doc.text(sigTitle, rightX, y);

  return y + 10;
};
