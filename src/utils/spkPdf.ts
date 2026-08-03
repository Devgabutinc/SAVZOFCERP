import { jsPDF } from 'jspdf';
import { SPK } from '../types';
import { getCompanyProfile } from './companyProfile';
import { renderPdfSignatureBlock } from './pdfSignature';

export const generateSPKPDFDoc = (spk: SPK) => {
  const doc = new jsPDF();
  const profile = getCompanyProfile();

  // Header Banner
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 38, 'F');

  // Draw Brand Logo Badge
  if (profile.logoUrl) {
    try {
      const imgType = profile.logoUrl.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(profile.logoUrl, imgType, 12, 4, 30, 30);
    } catch (e) {
      console.warn('Logo render error in SPK PDF:', e);
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(profile.companyName || 'savz.ofc', 46, 17);
  doc.setFontSize(9.5);
  doc.setFont('helvetica', 'normal');
  doc.text(profile.tagline || 'Your Solution For Every Custom Need', 46, 23);

  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('SURAT PERINTAH KERJA (SPK)', 120, 17);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  const dateStr = spk.createdAt ? spk.createdAt.split('T')[0] : new Date().toISOString().split('T')[0];
  doc.text(`No: ${spk.spkNo} | Tanggal: ${dateStr}`, 120, 23);

  // Vendor & Project Info Box
  doc.setTextColor(30, 41, 59);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`NAMA PROJECT: ${spk.projectName}`, 15, 45);
  doc.text(`MITRA VENDOR: ${spk.vendorName} (${spk.vendorType})`, 15, 52);
  doc.text(`TARGET DEADLINE: ${spk.deadline}`, 15, 59);

  // Instructions
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text('Instruksi Pengerjaan:', 15, 68);
  doc.setFont('helvetica', 'normal');
  doc.text(spk.notes || 'Kerjakan sesuai spesifikasi dan toleransi ukuran standar SAVZ.OFC.', 15, 74, { maxWidth: 180 });

  // Specification Table Header (NO CUSTOMER PRICES!)
  let y = 88;
  doc.setFillColor(241, 245, 249);
  doc.rect(15, y, 180, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Produk & Spesifikasi Material', 18, y + 5.5);
  doc.text('Jumlah (Qty)', 120, y + 5.5);
  doc.text('Rincian Ukuran', 150, y + 5.5);

  y += 14;
  (spk.items || []).forEach((item) => {
    if (y > 230) {
      doc.addPage();
      y = 20;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(item.productName, 18, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    const colorStr = item.color ? ` | Warna: ${item.color}` : '';
    const furingStr = item.furing ? ' [Ada Furing]' : ' [Tanpa Furing]';
    doc.text(`Bahan: ${item.material}${colorStr}${furingStr}`, 18, y + 4.5);
    doc.text(`Sablon: ${item.sablonType || '-'} | Bordir: ${item.embroideryType || '-'}`, 18, y + 9);
    
    if (item.notes) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8);
      doc.text(`Catatan: ${item.notes}`, 18, y + 13.5, { maxWidth: 100 });
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text(`${item.qty} pcs`, 120, y);

    const sizeEntries = Object.entries(item.sizes || {}).filter(([_, q]) => Number(q) > 0);
    const sizeStr = sizeEntries.length > 0
      ? sizeEntries.map(([s, q]) => `${s}:${q}`).join(' | ')
      : (item.notes || 'Free Size / Custom');
      
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(sizeStr, 150, y, { maxWidth: 45 });

    y += item.notes ? 22 : 18;
  });

  y += 10;

  // Render Digital Signature / TTD Block
  y = renderPdfSignatureBlock(doc, profile, y, { titleText: 'Diterbitkan Oleh (Produksi),' });

  // Render Attachment Images if present (1 Lembar Muat Max 2 Gambar, Lebar 180mm & Margin 15mm)
  if (spk.attachments && spk.attachments.length > 0) {
    spk.attachments.forEach((att, idx) => {
      const slotOnPage = idx % 2;
      const pageNum = Math.floor(idx / 2) + 1;
      const totalPagesAtt = Math.ceil(spk.attachments.length / 2);

      if (slotOnPage === 0) {
        doc.addPage();

        // Page Header
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(15, 23, 42);
        doc.text('LAMPIRAN DESAIN & LOGO UNTUK PRODUCTION:', 15, 18);

        doc.setFontSize(8.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 116, 139);
        doc.text(`Halaman Lampiran ${pageNum} dari ${totalPagesAtt}`, 195, 18, { align: 'right' });

        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(0.4);
        doc.line(15, 22, 195, 22);
      }

      // Slot Y calculations: 2 slots per sheet (slots 0 & 1)
      const slotY = 26 + (slotOnPage * 126);

      // File Label
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      doc.text(`[${att.type || 'PRODUCTION'}] ${att.fileName}`, 15, slotY + 3);

      // Full-width Image Frame (Width: 180mm, Height: 115mm)
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.4);
      doc.setFillColor(248, 250, 252);
      doc.rect(15, slotY + 5, 180, 115, 'FD');

      if (att.fileUrl && (att.fileUrl.startsWith('data:image') || att.fileUrl.startsWith('http'))) {
        try {
          const props = doc.getImageProperties(att.fileUrl);
          const imgW = props.width || 100;
          const imgH = props.height || 100;
          const imgRatio = imgW / imgH;
          const innerW = 177;
          const innerH = 112;
          const frameRatio = innerW / innerH;

          let drawW = innerW;
          let drawH = innerH;

          if (imgRatio > frameRatio) {
            drawW = innerW;
            drawH = innerW / imgRatio;
          } else {
            drawH = innerH;
            drawW = innerH * imgRatio;
          }

          const drawX = 16.5 + (innerW - drawW) / 2;
          const drawY = (slotY + 6.5) + (innerH - drawH) / 2;
          const format = props.fileType || (att.fileUrl.includes('png') ? 'PNG' : 'JPEG');

          doc.addImage(att.fileUrl, format, drawX, drawY, drawW, drawH);
        } catch (e) {
          try {
            doc.addImage(att.fileUrl, 'JPEG', 16.5, slotY + 6.5, 177, 112);
          } catch (err) {
            console.warn('Image render warning:', err);
            doc.setFontSize(8);
            doc.setTextColor(148, 163, 184);
            doc.text('(Gagal memuat preview gambar)', 20, slotY + 60);
          }
        }
      } else {
        doc.setFontSize(8);
        doc.setTextColor(148, 163, 184);
        doc.text('(File bukan gambar / link tidak valid)', 20, slotY + 60);
      }
    });
  }

  // Confidentiality Notice
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(225, 29, 72); // rose red
  doc.text(`RAHASIA & HANYA UNTUK VENDOR RESMI ${profile.companyName.toUpperCase()}. HARAP JAGA KERAHASIAAN DESAIN KLIEN.`, 15, 276);

  // Footer on all pages
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(15, 282, 195, 282);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(100, 116, 139);
    doc.text(
      profile.pdfFooterText || `${profile.companyName} | ${profile.tagline}`,
      105,
      287,
      { align: 'center' }
    );
  }

  return doc;
};

export const generateSPKPDFDataUri = (spk: SPK): string => {
  const doc = generateSPKPDFDoc(spk);
  return doc.output('datauristring');
};

export const downloadSPKPDF = (spk: SPK) => {
  const doc = generateSPKPDFDoc(spk);
  const cleanSpkNo = spk.spkNo.replace(/[^a-zA-Z0-9_-]/g, '-');
  const cleanProjName = spk.projectName.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`SPK_${cleanSpkNo}_${cleanProjName}.pdf`);
};

export const getSPKShareableUrl = (spk: SPK): string => {
  const cleanSpkNo = encodeURIComponent(spk.spkNo);
  return `${window.location.origin}${window.location.pathname}?spk=${cleanSpkNo}`;
};
