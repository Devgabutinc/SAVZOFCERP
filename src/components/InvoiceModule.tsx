import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { Project } from '../types';
import { Receipt, DollarSign, Printer, CheckCircle2, Clock } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getCompanyProfile } from '../utils/companyProfile';
import { renderPdfSignatureBlock } from '../utils/pdfSignature';

export const InvoiceModule: React.FC = () => {
  const { projects, recordDPPayment, recordFinalPayment } = useERP();

  const handlePrintInvoice = (p: Project, type: 'DP' | 'FINAL') => {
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
        console.warn('Logo render error in Invoice PDF:', e);
      }
    }

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(20);
    doc.text(profile.companyName || 'savz.ofc', 46, 17);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(profile.tagline || 'Your Solution For Every Custom Need', 46, 23);

    const invNo = type === 'DP' ? (p.dpInvoiceNo || 'INV-DP-PENDING') : (p.finalInvoiceNo || 'INV-FULL-PENDING');
    const invTitle = type === 'DP' ? 'INVOICE DOWN PAYMENT (50%)' : 'INVOICE PELUNASAN (100%)';

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(invTitle, 110, 17);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`No Invoice: ${invNo}`, 110, 23);

    // Bill To
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(`NAMA PROJECT: ${p.projectName}`, 15, 45);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Customer: ${p.customerName} (${p.companyName || '-'})`, 15, 52);
    doc.text(`Telepon: ${p.customerPhone}`, 15, 58);
    doc.text(`Alamat: ${p.address}`, 15, 64);

    // Amount Summary Box
    doc.setFillColor(241, 245, 249);
    doc.rect(15, 75, 180, 40, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Rincian Tagihan Invoice:', 20, 85);

    const totalSelling = p.totalSellingPrice;
    const amountToPay = type === 'DP' ? Math.round(totalSelling * 0.5) : (totalSelling - p.paidDP);

    doc.setFont('helvetica', 'normal');
    doc.text(`Total Penawaran Project: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(totalSelling)}`, 20, 93);
    doc.text(`DP 50% Sebelumnya: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(p.paidDP)}`, 20, 100);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(`TOTAL DIBAYAR: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(amountToPay)}`, 20, 108);

    // Bank Accounts
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Transfer Pembayaran Resmi ${profile.companyName}:`, 15, 130);
    doc.setFont('helvetica', 'normal');
    
    if (profile.bankDetails) {
      const bankLines = profile.bankDetails.split('\n');
      bankLines.forEach((line, idx) => {
        doc.text(line, 15, 137 + (idx * 7));
      });
    } else {
      doc.text('• Bank SMBC : 90130469806 a.n. FAKHRI SABILLA ARBY', 15, 137);
      doc.text('• DANA : 082111321173 a.n. FAKHRI SABILLA ARBY', 15, 144);
    }

    // Render Digital Signature / TTD Block
    renderPdfSignatureBlock(doc, profile, 130, { titleText: 'Hormat Kami,' });

    // Footer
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

    doc.save(`${invNo.replace(/\//g, '-')}_${p.projectName.replace(/\s+/g, '_')}.pdf`);
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <h1 className="text-xl font-bold text-white flex items-center gap-2">
          <Receipt className="w-5 h-5 text-emerald-400" />
          Modul Invoice DP & Invoice Pelunasan
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          Invoice dibuat otomatis dari data Quotation & Sales Order. Nomor invoice otomatis diterbitkan saat pembayaran dicatat.
        </p>
      </div>

      {/* Invoice List */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 text-sm font-bold text-white">
          Daftar Invoice Project
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Nama Project</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Harga Total</th>
                <th className="px-4 py-3 text-center">Invoice DP (50%)</th>
                <th className="px-4 py-3 text-center">Invoice Pelunasan</th>
                <th className="px-4 py-3 text-right">Aksi Cetak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {projects.map((p) => (
                <tr key={p.id} className="hover:bg-slate-800/50 transition-colors">
                  <td className="px-4 py-3 font-bold text-white truncate max-w-[200px]">
                    {p.projectName}
                  </td>
                  <td className="px-4 py-3 text-slate-300 truncate max-w-[150px]">
                    {p.customerName}
                  </td>
                  <td className="px-4 py-3 text-right font-bold text-white">
                    {formatIDR(p.totalSellingPrice)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {p.paidDP > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-mono font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {p.dpInvoiceNo || 'DP PAID'}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">Belum DP</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center">
                    {p.paidFinal > 0 ? (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-400 font-mono font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {p.finalInvoiceNo || 'FULL PAID'}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">Belum Pelunasan</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button
                      onClick={() => handlePrintInvoice(p, 'DP')}
                      className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-amber-400" />
                      <span>PDF DP</span>
                    </button>

                    <button
                      onClick={() => handlePrintInvoice(p, 'FINAL')}
                      className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                    >
                      <Printer className="w-3.5 h-3.5 text-emerald-400" />
                      <span>PDF Pelunasan</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
