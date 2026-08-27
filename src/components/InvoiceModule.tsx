import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { Project } from '../types';
import { Receipt, DollarSign, Printer, CheckCircle2, Clock } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getCompanyProfile } from '../utils/companyProfile';
import { renderPdfSignatureBlock } from '../utils/pdfSignature';

export const InvoiceModule: React.FC = () => {
  const { projects, getProjectFinancialSummary } = useERP();

  const handlePrintInvoice = (p: Project, type: 'DP' | 'FINAL') => {
    const doc = new jsPDF();
    const profile = getCompanyProfile();
    const summary = getProjectFinancialSummary(p.id);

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
    const invTitle = type === 'DP' ? 'INVOICE DOWN PAYMENT (DP)' : 'INVOICE PELUNASAN (100%)';

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(invTitle, 110, 17);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`No Invoice: ${invNo}`, 110, 23);

    // Bill To
    let currentY = 46;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    const projNameLines = doc.splitTextToSize(`NAMA PROJECT: ${summary.projectName}`, 180);
    doc.text(projNameLines, 15, currentY);
    currentY += (projNameLines.length * 5) + 2;

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    const custText = `Customer: ${summary.customerName} (${p.companyName || '-'})`;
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

    // Amount Summary Box
    const totalSelling = summary.totalSellingPrice;
    const totalDPPaid = summary.totalDPPaid;
    const remainingBalance = summary.remainingBalance;

    // Dynamic height based on DP history count
    const dpList = summary.dpTransactions;
    const boxHeight = type === 'FINAL' && dpList.length > 1 ? 55 + (dpList.length * 5) : 45;
    const boxStartY = currentY + 3;

    doc.setFillColor(241, 245, 249);
    doc.rect(15, boxStartY, 180, boxHeight, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Rincian Tagihan Invoice:', 20, boxStartY + 9);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Total Penawaran Project: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(totalSelling)}`, 20, boxStartY + 17);

    let curY = boxStartY + 24;
    if (type === 'DP') {
      const amountToPay = totalDPPaid > 0 ? totalDPPaid : Math.round(totalSelling * 0.5);
      doc.text(`Target DP Pembayaran: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amountToPay)}`, 20, curY);
      curY += 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`TOTAL TAGIHAN DP: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amountToPay)}`, 20, curY);
      curY += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Status: ${totalDPPaid >= amountToPay ? 'SUDAH DITERIMA (LUNAS DP)' : 'MENUNGGU PEMBAYARAN'}`, 20, curY);
    } else {
      // Pelunasan
      doc.text(`Total DP Diterima: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(totalDPPaid)}`, 20, curY);
      curY += 6;

      if (dpList.length > 1) {
        doc.setFontSize(8.5);
        doc.setTextColor(100, 116, 139);
        dpList.forEach((dp, idx) => {
          doc.text(`  • DP ${idx + 1} (${dp.date}): ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(dp.amount)}`, 25, curY);
          curY += 5;
        });
        doc.setFontSize(10);
        doc.setTextColor(30, 41, 59);
      }

      curY += 2;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`SISA TAGIHAN PELUNASAN: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(remainingBalance)}`, 20, curY);
      curY += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      doc.text(`Status: ${summary.isLunas ? 'SUDAH LUNAS 100%' : (totalDPPaid > 0 ? 'SISA PELUNASAN TERTAGIH' : 'BELUM DIBAYAR')}`, 20, curY);
    }

    const bankStartY = boxStartY + boxHeight + 10;

    // Bank Accounts
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(`Transfer Pembayaran Resmi ${profile.companyName}:`, 15, bankStartY);
    doc.setFont('helvetica', 'normal');
    
    if (profile.bankDetails) {
      const bankLines = profile.bankDetails.split('\n');
      bankLines.forEach((line, idx) => {
        doc.text(line, 15, bankStartY + 7 + (idx * 7));
      });
    } else {
      doc.text('• Bank SMBC : 90130469806 a.n. FAKHRI SABILLA ARBY', 15, bankStartY + 7);
      doc.text('• DANA : 082111321173 a.n. FAKHRI SABILLA ARBY', 15, bankStartY + 14);
    }

    // Render Digital Signature / TTD Block
    renderPdfSignatureBlock(doc, profile, bankStartY + 5, { titleText: 'Hormat Kami,' });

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
          Invoice tersinkronisasi real-time dengan data riwayat transaksi & mutasi keuangan. Otomatis menghitung akumulasi DP, sisa pelunasan, dan status pembayaran.
        </p>
      </div>

      {/* Invoice List */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <span className="text-sm font-bold text-white">Daftar Invoice Project</span>
          <span className="text-xs text-slate-400">Total {projects.length} Project Aktif</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Nama Project</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3 text-right">Nilai Project</th>
                <th className="px-4 py-3 text-right">Total DP</th>
                <th className="px-4 py-3 text-right">Sisa Tagihan</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Aksi Cetak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {projects.map((p) => {
                const summary = getProjectFinancialSummary(p.id);
                return (
                  <tr key={p.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-bold text-white truncate max-w-[200px]">
                      {p.projectName}
                    </td>
                    <td className="px-4 py-3 text-slate-300 truncate max-w-[150px]">
                      {p.customerName}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-white">
                      {formatIDR(summary.totalSellingPrice)}
                    </td>
                    <td className="px-4 py-3 text-right text-emerald-400 font-mono">
                      {formatIDR(summary.totalDPPaid)}
                      {summary.dpTransactions.length > 1 && (
                        <div className="text-[10px] text-slate-400">
                          ({summary.dpTransactions.length}x pembayaran)
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-amber-400 font-mono font-bold">
                      {formatIDR(summary.remainingBalance)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {summary.isLunas ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          <CheckCircle2 className="w-3 h-3" /> Lunas
                        </span>
                      ) : summary.totalDPPaid > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          <Clock className="w-3 h-3" /> DP Masuk
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-400">
                          Belum Bayar
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        onClick={() => handlePrintInvoice(p, 'DP')}
                        className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                        title="Cetak Invoice DP"
                      >
                        <Printer className="w-3.5 h-3.5 text-amber-400" />
                        <span>PDF DP</span>
                      </button>

                      <button
                        onClick={() => handlePrintInvoice(p, 'FINAL')}
                        className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                        title="Cetak Invoice Pelunasan"
                      >
                        <Printer className="w-3.5 h-3.5 text-emerald-400" />
                        <span>PDF Pelunasan</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
