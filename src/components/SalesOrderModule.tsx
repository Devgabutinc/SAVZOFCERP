import React from 'react';
import { useERP } from '../context/ERPContext';
import { ShoppingBag, ArrowRight, Printer, CheckCircle, Clock, ClipboardList, AlertCircle } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getCompanyProfile } from '../utils/companyProfile';
import { renderPdfSignatureBlock } from '../utils/pdfSignature';

export const SalesOrderModule: React.FC<{ onNavigate: (tab: any) => void }> = ({ onNavigate }) => {
  const { projects, spks } = useERP();

  const dealProjects = projects.filter(p => p.salesOrderNo || p.status !== 'Quotation');

  const formatIDR = (val: number) => {
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(val || 0);
  };

  const handlePrintSOPDF = (p: any) => {
    const doc = new jsPDF();
    const profile = getCompanyProfile();

    // Header Banner
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 38, 'F');

    // Draw Brand Logo Badge
    if (profile.logoUrl) {
      try {
        const format = profile.logoUrl.includes('png') ? 'PNG' : 'JPEG';
        doc.addImage(profile.logoUrl, format, 12, 4, 30, 30);
      } catch (e) {
        console.warn('Logo render error in SO PDF:', e);
      }
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(profile.companyName || 'savz.ofc', 46, 17);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(profile.tagline || 'Your Solution For Every Custom Need', 46, 23);

    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('SALES ORDER (SO)', 125, 17);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`No SO: ${p.salesOrderNo || 'SO-PENDING'}`, 125, 23);

    // Bill To & Project Info
    let currentY = 46;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    const projNameLines = doc.splitTextToSize(`NAMA PROJECT: ${p.projectName}`, 180);
    doc.text(projNameLines, 15, currentY);
    currentY += (projNameLines.length * 5) + 2;

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Tanggal Deal: ${p.date || '-'}`, 15, currentY);
    currentY += 5.5;

    const custText = `Customer: ${p.customerName || '-'}${p.companyName && p.companyName !== '-' ? ` (${p.companyName})` : ''}`;
    const custLines = doc.splitTextToSize(custText, 180);
    doc.text(custLines, 15, currentY);
    currentY += (custLines.length * 4.8);

    if (p.customerPhone && p.customerPhone !== '-') {
      doc.text(`Telepon: ${p.customerPhone}`, 15, currentY);
      currentY += 5;
    }

    if (p.address && p.address.trim() && p.address !== '-') {
      const addrLines = doc.splitTextToSize(`Alamat: ${p.address}`, 180);
      doc.text(addrLines, 15, currentY);
      currentY += (addrLines.length * 4.8) + 2;
    } else {
      currentY += 2;
    }

    // Items Table Header
    let y = currentY + 3;
    doc.setFillColor(241, 245, 249);
    doc.rect(15, y, 180, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Produk & Spesifikasi', 18, y + 5.5);
    doc.text('Qty', 115, y + 5.5);
    doc.text('Harga Satuan', 135, y + 5.5);
    doc.text('Total', 170, y + 5.5);

    y += 14;
    (p.items || []).forEach((item: any) => {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(item.productName, 18, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Bahan: ${item.material} | Sablon: ${item.sablonType} | Bordir: ${item.embroideryType}`, 18, y + 5);

      const sizeStr = Object.entries(item.sizes || {})
        .filter(([_, q]) => Number(q) > 0)
        .map(([s, q]) => `${s}:${q}`)
        .join(', ');
      doc.text(`Ukuran: ${sizeStr || 'Free Size'}`, 18, y + 10);

      doc.text(`${item.qty} pcs`, 115, y);
      doc.text(formatIDR(item.unitPrice), 135, y);
      doc.setFont('helvetica', 'bold');
      doc.text(formatIDR(item.totalPrice), 170, y);

      y += 18;
    });

    doc.setLineWidth(0.5);
    doc.line(15, y, 195, y);
    y += 8;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL VALUE SALES ORDER:', 70, y);
    doc.setTextColor(37, 99, 235);
    doc.text(formatIDR(p.totalSellingPrice), 145, y);
    doc.setTextColor(30, 41, 59);

    // Status DP note
    y += 12;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'italic');
    if (p.paidDP > 0) {
      doc.text(`* Status Pembayaran: DP Rp ${new Intl.NumberFormat('id-ID').format(p.paidDP)} Terbayar.`, 15, y);
    } else {
      doc.text('* Status Pembayaran: Tanpa DP / Syarat Pembayaran Khusus (PT/Instansi). SPK siap terbit.', 15, y);
    }

    y += 15;

    // Render Digital Signature / TTD Block
    y = renderPdfSignatureBlock(doc, profile, y, { titleText: 'Hormat Kami,' });

    // Render Attachment Images in Sales Order PDF if present (1 Lembar Muat Max 2 Gambar)
    if (p.attachments && p.attachments.length > 0) {
      p.attachments.forEach((att: any, idx: number) => {
        const slotOnPage = idx % 2;
        const pageNum = Math.floor(idx / 2) + 1;
        const totalPagesAtt = Math.ceil(p.attachments.length / 2);

        if (slotOnPage === 0) {
          doc.addPage();

          doc.setFontSize(11);
          doc.setFont('helvetica', 'bold');
          doc.setTextColor(15, 23, 42);
          doc.text('LAMPIRAN DESAIN FINAL & LOGO:', 15, 18);

          doc.setFontSize(8.5);
          doc.setFont('helvetica', 'normal');
          doc.setTextColor(100, 116, 139);
          doc.text(`Halaman Lampiran ${pageNum} dari ${totalPagesAtt}`, 195, 18, { align: 'right' });

          doc.setDrawColor(226, 232, 240);
          doc.setLineWidth(0.4);
          doc.line(15, 22, 195, 22);
        }

        const slotY = 26 + (slotOnPage * 126);

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(`[${att.type || 'DESAIN'}] ${att.fileName}`, 15, slotY + 3);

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
              console.warn('Could not render image in PDF:', err);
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

    const cleanFileName = (p.projectName || 'SO').replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanSoNo = (p.salesOrderNo || 'SO').replace(/[^a-zA-Z0-9_-]/g, '-');
    doc.save(`SalesOrder_${cleanFileName}_${cleanSoNo}.pdf`);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-blue-400" />
            Sales Orders (Hub Transaksi & SPK Direct)
          </h1>
        </div>
        <p className="text-xs text-slate-400">
          Sales Order otomatis aktif saat Quotation berstatus <strong className="text-emerald-400">Deal</strong>. 
        </p>

        {/* Notice for PT / Non-DP Flow */}
        <div className="pt-2">
          <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl text-xs text-blue-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <strong className="text-white block font-semibold mb-0.5">Aturan Flow SPK Tanpa DP:</strong>
              Begitu Quotation berstatus Deal, Anda <strong className="text-amber-400">bisa langsung menerbitkan & mencetak SPK Vendor</strong> meskipun belum ada pembayarans DP (khususnya untuk klien PT / instansi resmi yang bayar belakangan).
            </div>
          </div>
        </div>
      </div>

      {/* SO List */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 text-sm font-bold text-white flex items-center justify-between">
          <span>Daftar Sales Orders Aktif ({dealProjects.length})</span>
          <span className="text-xs text-slate-400 font-normal">Klik "Cetak / Terbitkan SPK" untuk langsung buat instruksi kerja</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">No SO</th>
                <th className="px-4 py-3">Nama Project (Utama)</th>
                <th className="px-4 py-3">Customer & Perusahaan</th>
                <th className="px-4 py-3 text-right">Nilai Total SO</th>
                <th className="px-4 py-3 text-center">Status DP</th>
                <th className="px-4 py-3 text-center">Status SPK</th>
                <th className="px-4 py-3 text-right">Aksi Hub</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {dealProjects.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500 text-xs">
                    Belum ada Sales Order aktif. Ubah Quotation menjadi "Deal" untuk memunculkannya di sini.
                  </td>
                </tr>
              ) : (
                dealProjects.map((p) => {
                  const existingSPKs = spks.filter(s => s.projectId === p.id);
                  const hasSPK = existingSPKs.length > 0;

                  return (
                    <tr key={p.id} className="hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-blue-400">
                        {p.salesOrderNo || 'SO-PENDING'}
                      </td>
                      <td className="px-4 py-3 font-bold text-white truncate max-w-[200px]">
                        {p.projectName}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <div className="font-semibold">{p.customerName}</div>
                        <div className="text-xs text-slate-400">{p.companyName || '-'}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-white">
                        {formatIDR(p.totalSellingPrice)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {p.paidFinal >= p.totalSellingPrice ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            Lunas 100%
                          </span>
                        ) : p.paidDP > 0 ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            DP 50%
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-400 border border-blue-500/30" title="Bisa cetak SPK tanpa DP (PT/Perusahaan)">
                            Tanpa DP (PT)
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {hasSPK ? (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                            {existingSPKs.length} SPK Terbit
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                            Siap Cetak SPK
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <button
                          onClick={() => handlePrintSOPDF(p)}
                          className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                          title="Cetak PDF Sales Order"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>SO PDF</span>
                        </button>

                        <button
                          onClick={() => onNavigate('spk')}
                          className="px-2.5 py-1 text-xs bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg inline-flex items-center gap-1 transition-colors shadow-sm"
                          title="Terbitkan / Cetak Surat Perintah Kerja ke Vendor"
                        >
                          <ClipboardList className="w-3.5 h-3.5" />
                          <span>Buat SPK</span>
                        </button>

                        <button
                          onClick={() => onNavigate('invoices')}
                          className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                          title="Catat Pembayaran DP / Pelunasan"
                        >
                          <span>Invoice</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

