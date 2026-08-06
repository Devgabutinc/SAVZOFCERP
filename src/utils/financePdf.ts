import { jsPDF } from 'jspdf';
import { 
  FinanceTransaction, 
  BankAccount, 
  FixedAsset, 
  DebtItem, 
  Project, 
  SPK, 
  InventoryItem, 
  TransactionCategory,
  isIncomeTransaction 
} from '../types';
import { getCompanyProfile } from './companyProfile';

const formatIDR = (val: number) => {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
};

const getTodayStr = () => {
  return new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

// Helper to render uniform PDF header
const renderPdfHeader = (
  doc: jsPDF, 
  title: string, 
  subtitle: string, 
  pageWidth = 210
) => {
  const profile = getCompanyProfile();

  // Top Dark Bar
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, pageWidth, 32, 'F');

  // Company Logo
  if (profile.logoUrl) {
    try {
      const imgType = profile.logoUrl.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(profile.logoUrl, imgType, 10, 3, 26, 26);
    } catch (e) {
      console.warn('Logo render warning:', e);
    }
  }

  // Company Info
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text(profile.companyName || 'savz.ofc', 40, 14);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(profile.tagline || 'Your Solution For Every Custom Need', 40, 20);

  // Title & Subtitle Right-Aligned
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(title, pageWidth - 10, 13, { align: 'right' });

  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  doc.text(`${subtitle} | ${getTodayStr()}`, pageWidth - 10, 20, { align: 'right' });
};

// Helper to render uniform PDF footer
const renderPdfFooter = (doc: jsPDF, reportName: string) => {
  const profile = getCompanyProfile();
  const totalPages = (doc as any).internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(10, pageHeight - 12, pageWidth - 10, pageHeight - 12);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${profile.companyName || 'savz.ofc'} | ${reportName}`,
      10,
      pageHeight - 7
    );
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      pageWidth - 10,
      pageHeight - 7,
      { align: 'right' }
    );
  }
};

// Helper to render signatures at bottom
const renderPdfSignatures = (doc: jsPDF, startY: number, pageWidth = 210) => {
  const profile = getCompanyProfile();
  const leftX = pageWidth / 4;
  const rightX = (pageWidth * 3) / 4;

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(30, 41, 59);

  // Left Signature
  doc.text('Dibuat Oleh,', leftX, startY, { align: 'center' });
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('( Tim Finance / Admin )', leftX, startY + 16, { align: 'center' });

  // Right Signature
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  doc.text('Disetujui Oleh,', rightX, startY, { align: 'center' });

  if (profile.signatureUrl) {
    try {
      const imgType = profile.signatureUrl.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(profile.signatureUrl, imgType, rightX - 18, startY + 2, 36, 12);
    } catch (e) {
      console.warn('Signature image render warning:', e);
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(`( ${profile.signatureName || 'Fakhri Sabilla Arby'} )`, rightX, startY + 16, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(profile.signatureTitle || 'Owner savz.ofc', rightX, startY + 20, { align: 'center' });
};

// 1. LAPORAN ARUS KAS (CASH FLOW STATEMENT)
export const downloadCashFlowPDF = (
  transactions: FinanceTransaction[],
  bankAccounts: BankAccount[],
  periodLabel: string,
  categoriesList: TransactionCategory[] = []
) => {
  const doc = new jsPDF('p', 'mm', 'a4'); // Portrait A4
  const pageWidth = 210;

  renderPdfHeader(doc, 'LAPORAN ARUS KAS (CASH FLOW)', `Periode: ${periodLabel}`, pageWidth);

  // Summary Calculations
  const incomeTxs = transactions.filter(t => isIncomeTransaction(t, categoriesList));
  const expenseTxs = transactions.filter(t => !isIncomeTransaction(t, categoriesList) && t.type !== 'TRANSFER');
  const totalIncome = incomeTxs.reduce((sum, t) => sum + t.amount, 0);
  const totalExpense = expenseTxs.reduce((sum, t) => sum + t.amount, 0);
  const netCashflow = totalIncome - totalExpense;
  const totalLiquid = bankAccounts.reduce((sum, b) => sum + (b.initialBalance || 0), 0); // fallback / account balance

  // KPI Summary Boxes
  let y = 38;
  doc.setFillColor(248, 250, 252); // slate-50
  doc.rect(10, y, 190, 18, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(10, y, 190, 18, 'S');

  const colW = 190 / 3;
  // Box 1
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL PENERIMAAN (MASUK)', 10 + 4, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(16, 185, 129); // emerald 600
  doc.text(formatIDR(totalIncome), 10 + 4, y + 12);

  // Box 2
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL PENGELUARAN (KELUAR)', 10 + colW + 4, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(225, 29, 72); // rose 600
  doc.text(formatIDR(totalExpense), 10 + colW + 4, y + 12);

  // Box 3
  doc.setFontSize(7.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('ARUS KAS BERSIH (NET)', 10 + (colW * 2) + 4, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(netCashflow >= 0 ? 37 : 225, netCashflow >= 0 ? 99 : 29, netCashflow >= 0 ? 235 : 72);
  doc.text(formatIDR(netCashflow), 10 + (colW * 2) + 4, y + 12);

  y += 24;

  // Table Header
  const drawTableHeader = (startY: number) => {
    doc.setFillColor(30, 41, 59); // slate-800
    doc.rect(10, startY, 190, 8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);

    doc.text('NO', 13, startY + 5.5);
    doc.text('TANGGAL', 24, startY + 5.5);
    doc.text('KATEGORI TRANSAKSI', 52, startY + 5.5);
    doc.text('PROJECT / CATATAN', 105, startY + 5.5);
    doc.text('REKENING', 152, startY + 5.5);
    doc.text('NOMINAL (RP)', 197, startY + 5.5, { align: 'right' });
  };

  drawTableHeader(y);
  y += 8;

  transactions.forEach((tx, idx) => {
    if (y > 250) {
      doc.addPage();
      y = 15;
      drawTableHeader(y);
      y += 8;
    }

    const isInc = isIncomeTransaction(tx, categoriesList);
    const isTrans = tx.type === 'TRANSFER';
    const bg = idx % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(bg[0], bg[1], bg[2]);
    doc.rect(10, y, 190, 8.5, 'F');

    doc.setDrawColor(241, 245, 249);
    doc.setLineWidth(0.2);
    doc.line(10, y + 8.5, 200, y + 8.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${idx + 1}`, 13, y + 5.5);
    doc.text(tx.date, 24, y + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 41, 59);
    const catName = tx.category.length > 22 ? tx.category.substring(0, 20) + '..' : tx.category;
    doc.text(catName, 52, y + 5.5);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    const notesStr = (tx.projectName ? `[${tx.projectName}] ` : '') + (tx.notes || '');
    const cleanNotes = notesStr.length > 32 ? notesStr.substring(0, 30) + '..' : notesStr || '-';
    doc.text(cleanNotes, 105, y + 5.5);

    const accStr = isTrans ? `${tx.account} -> ${tx.toAccount}` : tx.account;
    const cleanAcc = accStr.length > 18 ? accStr.substring(0, 16) + '..' : accStr;
    doc.text(cleanAcc, 152, y + 5.5);

    doc.setFont('helvetica', 'bold');
    if (isInc) doc.setTextColor(16, 185, 129);
    else if (isTrans) doc.setTextColor(59, 130, 246);
    else doc.setTextColor(225, 29, 72);

    const prefix = isInc ? '+' : isTrans ? '⇄ ' : '-';
    doc.text(`${prefix}${formatIDR(tx.amount)}`, 197, y + 5.5, { align: 'right' });

    y += 8.5;
  });

  // Check room for signature
  if (y > 230) {
    doc.addPage();
    y = 20;
  } else {
    y += 10;
  }

  renderPdfSignatures(doc, y, pageWidth);
  renderPdfFooter(doc, 'Laporan Arus Kas (Cash Flow Statement)');

  const filenameDate = new Date().toISOString().split('T')[0];
  doc.save(`Laporan_Arus_Kas_${filenameDate}.pdf`);
};

// 2. LAPORAN EVALUASI BULANAN KATEGORI
export const downloadCategoryEvaluationPDF = (
  transactions: FinanceTransaction[],
  categoriesList: TransactionCategory[],
  periodLabel: string
) => {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = 210;

  renderPdfHeader(doc, 'EVALUASI KATEGORI TRANSAKSI', `Periode: ${periodLabel}`, pageWidth);

  const nonTransferTxs = transactions.filter(t => t.type !== 'TRANSFER');
  const totalIncome = nonTransferTxs
    .filter(t => isIncomeTransaction(t, categoriesList))
    .reduce((sum, t) => sum + t.amount, 0);

  const totalExpense = nonTransferTxs
    .filter(t => !isIncomeTransaction(t, categoriesList))
    .reduce((sum, t) => sum + t.amount, 0);

  const netResult = totalIncome - totalExpense;

  // Group Expenses by Category
  const expenseMap: Record<string, { total: number; count: number }> = {};
  nonTransferTxs.filter(t => !isIncomeTransaction(t, categoriesList)).forEach(t => {
    const name = t.category || 'Lainnya';
    if (!expenseMap[name]) expenseMap[name] = { total: 0, count: 0 };
    expenseMap[name].total += t.amount;
    expenseMap[name].count += 1;
  });

  const expenseItems = Object.entries(expenseMap).map(([name, data]) => ({
    name,
    total: data.total,
    count: data.count,
    pct: totalExpense > 0 ? (data.total / totalExpense) * 100 : 0
  })).sort((a, b) => b.total - a.total);

  // Group Incomes by Category
  const incomeMap: Record<string, { total: number; count: number }> = {};
  nonTransferTxs.filter(t => isIncomeTransaction(t, categoriesList)).forEach(t => {
    const name = t.category || 'Lainnya';
    if (!incomeMap[name]) incomeMap[name] = { total: 0, count: 0 };
    incomeMap[name].total += t.amount;
    incomeMap[name].count += 1;
  });

  const incomeItems = Object.entries(incomeMap).map(([name, data]) => ({
    name,
    total: data.total,
    count: data.count,
    pct: totalIncome > 0 ? (data.total / totalIncome) * 100 : 0
  })).sort((a, b) => b.total - a.total);

  // Top Cost Category
  const topExpense = expenseItems[0];

  let y = 38;

  // KPI Summary Boxes
  doc.setFillColor(248, 250, 252);
  doc.rect(10, y, 190, 18, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(10, y, 190, 18, 'S');

  const boxW = 190 / 4;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL PENGELUARAN', 10 + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(225, 29, 72);
  doc.text(formatIDR(totalExpense), 10 + 3, y + 12);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('TOTAL PEMASUKAN', 10 + boxW + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(16, 185, 129);
  doc.text(formatIDR(totalIncome), 10 + boxW + 3, y + 12);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('BEBAN TERBESAR', 10 + (boxW * 2) + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(217, 119, 6);
  doc.text(topExpense ? topExpense.name.substring(0, 18) : '-', 10 + (boxW * 2) + 3, y + 12);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('LABA KAS BERSIH', 10 + (boxW * 3) + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(netResult >= 0 ? 37 : 225, netResult >= 0 ? 99 : 29, netResult >= 0 ? 235 : 72);
  doc.text(formatIDR(netResult), 10 + (boxW * 3) + 3, y + 12);

  y += 24;

  // Render Expense Section Header
  doc.setFillColor(241, 245, 249);
  doc.rect(10, y, 190, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(225, 29, 72);
  doc.text('A. BREAKDOWN BEBAN & PENGELUARAN PER KATEGORI', 13, y + 5);
  y += 9;

  const drawCategoryHeader = (startY: number) => {
    doc.setFillColor(30, 41, 59);
    doc.rect(10, startY, 190, 7, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(255, 255, 255);
    doc.text('NAMA KATEGORI', 13, startY + 4.8);
    doc.text('JUMLAH TX', 90, startY + 4.8);
    doc.text('PORSI (%)', 125, startY + 4.8);
    doc.text('STATUS KONTROL', 152, startY + 4.8);
    doc.text('TOTAL NOMINAL (RP)', 197, startY + 4.8, { align: 'right' });
  };

  drawCategoryHeader(y);
  y += 7;

  if (expenseItems.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Tidak ada pengeluaran pada periode ini.', 13, y + 5);
    y += 8;
  } else {
    expenseItems.forEach((item, idx) => {
      if (y > 250) {
        doc.addPage();
        y = 15;
        drawCategoryHeader(y);
        y += 7;
      }

      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(10, y, 190, 8, 'F');
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.2);
      doc.line(10, y + 8, 200, y + 8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(item.name, 13, y + 5.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`${item.count} Transaksi`, 90, y + 5.2);
      doc.text(`${item.pct.toFixed(1)}%`, 125, y + 5.2);

      const statusStr = item.pct > 35 ? 'Dominan / Utama' : item.pct > 20 ? 'Kontrol Rutin' : 'Efisien';
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(item.pct > 35 ? 225 : item.pct > 20 ? 217 : 16, item.pct > 35 ? 29 : item.pct > 20 ? 119 : 185, item.pct > 35 ? 72 : item.pct > 20 ? 6 : 129);
      doc.text(statusStr, 152, y + 5.2);

      doc.setTextColor(225, 29, 72);
      doc.text(formatIDR(item.total), 197, y + 5.2, { align: 'right' });

      y += 8;
    });
  }

  y += 5;

  // Render Income Section Header
  if (y > 240) {
    doc.addPage();
    y = 15;
  }

  doc.setFillColor(241, 245, 249);
  doc.rect(10, y, 190, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(16, 185, 129);
  doc.text('B. BREAKDOWN PEMASUKAN PER KATEGORI', 13, y + 5);
  y += 9;

  drawCategoryHeader(y);
  y += 7;

  if (incomeItems.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Tidak ada pemasukan pada periode ini.', 13, y + 5);
    y += 8;
  } else {
    incomeItems.forEach((item, idx) => {
      if (y > 250) {
        doc.addPage();
        y = 15;
        drawCategoryHeader(y);
        y += 7;
      }

      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(10, y, 190, 8, 'F');
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.2);
      doc.line(10, y + 8, 200, y + 8);

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(30, 41, 59);
      doc.text(item.name, 13, y + 5.2);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`${item.count} Transaksi`, 90, y + 5.2);
      doc.text(`${item.pct.toFixed(1)}%`, 125, y + 5.2);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(16, 185, 129);
      doc.text(item.pct > 40 ? 'Sumber Utama' : 'Pendukung', 152, y + 5.2);
      doc.text(formatIDR(item.total), 197, y + 5.2, { align: 'right' });

      y += 8;
    });
  }

  if (y > 230) {
    doc.addPage();
    y = 20;
  } else {
    y += 10;
  }

  renderPdfSignatures(doc, y, pageWidth);
  renderPdfFooter(doc, 'Laporan Evaluasi Kategori Transaksi');

  const filenameDate = new Date().toISOString().split('T')[0];
  doc.save(`Laporan_Evaluasi_Kategori_${filenameDate}.pdf`);
};

// 3. LAPORAN POSISI KEUANGAN & NERACA (BALANCE SHEET)
export const downloadNeracaPDF = (
  bankAccounts: BankAccount[],
  fixedAssets: FixedAsset[],
  debts: DebtItem[],
  projects: Project[],
  spks: SPK[],
  inventory: InventoryItem[]
) => {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = 210;

  renderPdfHeader(doc, 'LAPORAN NERACA (BALANCE SHEET)', 'Posisi Keuangan & Aset', pageWidth);

  // Calculate Neraca Items
  const totalLiquidCash = bankAccounts.reduce((sum, b) => sum + (b.initialBalance || 0), 0);
  const totalInventoryVal = inventory.reduce((sum, item) => sum + (item.currentStock * item.avgUnitPrice), 0);
  const totalProjectReceivables = projects.reduce((sum, p) => sum + Math.max(0, (p.totalSellingPrice || 0) - (p.paidDP || 0) - (p.paidFinal || 0)), 0);
  const manualPiutang = debts
    .filter(d => (d.type === 'PIUTANG_CUSTOMER' || d.type === 'PIUTANG_LAINNYA') && d.status === 'Belum Lunas')
    .reduce((sum, d) => sum + d.remainingAmount, 0);

  const totalAsetLancar = totalLiquidCash + totalInventoryVal + totalProjectReceivables + manualPiutang;

  const totalFixedAssetsCost = fixedAssets
    .filter(f => f.status !== 'Dijual / Afkir')
    .reduce((sum, f) => sum + f.purchasePrice, 0);

  const totalAssets = totalAsetLancar + totalFixedAssetsCost;

  const totalOwnerLoans = debts
    .filter(d => d.type === 'HUTANG_PEMILIK' && d.status === 'Belum Lunas')
    .reduce((sum, d) => sum + d.remainingAmount, 0);

  const totalVendorSPKDebt = spks
    .filter(s => s.status !== 'Completed')
    .reduce((sum, s) => sum + Math.max(0, (s.totalBudget || 0) - (s.paidAmount || 0)), 0);

  const totalSupplierDebts = debts
    .filter(d => d.type !== 'HUTANG_PEMILIK' && !d.type.startsWith('PIUTANG') && d.status === 'Belum Lunas')
    .reduce((sum, d) => sum + d.remainingAmount, 0);

  const totalLiabilities = totalOwnerLoans + totalVendorSPKDebt + totalSupplierDebts;
  const netEquity = totalAssets - totalLiabilities;

  let y = 38;

  // KPI Boxes
  doc.setFillColor(248, 250, 252);
  doc.rect(10, y, 190, 18, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.rect(10, y, 190, 18, 'S');

  const colW = 190 / 4;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('1. TOTAL ASET LANCAR', 10 + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(16, 185, 129);
  doc.text(formatIDR(totalAsetLancar), 10 + 3, y + 12);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('2. ASET TETAP (MESIN)', 10 + colW + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(147, 51, 234);
  doc.text(formatIDR(totalFixedAssetsCost), 10 + colW + 3, y + 12);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('3. KEWAJIBAN (HUTANG)', 10 + (colW * 2) + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(225, 29, 72);
  doc.text(formatIDR(totalLiabilities), 10 + (colW * 2) + 3, y + 12);

  doc.setFontSize(7);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(100, 116, 139);
  doc.text('4. MODAL BERSIH (EKUITAS)', 10 + (colW * 3) + 3, y + 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(217, 119, 6);
  doc.text(formatIDR(netEquity), 10 + (colW * 3) + 3, y + 12);

  y += 24;

  // Render 2 Columns: AKTIVA vs PASIVA
  const leftX = 10;
  const rightX = 108;
  const panelW = 92;

  // AKTIVA
  doc.setFillColor(241, 245, 249);
  doc.rect(leftX, y, panelW, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(16, 185, 129);
  doc.text('AKTIVA / ASET PERUSAHAAN', leftX + 3, y + 5);

  // PASIVA
  doc.setFillColor(241, 245, 249);
  doc.rect(rightX, y, panelW, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(225, 29, 72);
  doc.text('PASIVA / KEWAJIBAN & MODAL', rightX + 3, y + 5);

  y += 9;

  // Aktiva Details
  const startAktivaY = y;
  let curLeftY = startAktivaY;

  const renderRow = (x: number, curY: number, title: string, amount: number, isSub = false, isBold = false) => {
    doc.setFont('helvetica', isBold ? 'bold' : 'normal');
    doc.setFontSize(isSub ? 7.5 : 8);
    doc.setTextColor(isBold ? 30 : 71, isBold ? 41 : 85, isBold ? 59 : 105);
    doc.text(title, x + (isSub ? 4 : 2), curY + 4);
    doc.text(formatIDR(amount), x + panelW - 2, curY + 4, { align: 'right' });
    return curY + 6;
  };

  curLeftY = renderRow(leftX, curLeftY, '1. Kas & Rekening Bank', totalLiquidCash, false, true);
  bankAccounts.forEach(b => {
    curLeftY = renderRow(leftX, curLeftY, `• ${b.name}`, b.initialBalance || 0, true, false);
  });

  curLeftY += 2;
  curLeftY = renderRow(leftX, curLeftY, '2. Nilai Stok Material & Bahan Gudang', totalInventoryVal, false, true);
  curLeftY = renderRow(leftX, curLeftY, '3. Piutang Customer (Sisa Tagihan PO)', totalProjectReceivables, false, true);
  if (manualPiutang > 0) {
    curLeftY = renderRow(leftX, curLeftY, '4. Piutang Pinjaman/Lainnya', manualPiutang, false, true);
  }

  curLeftY += 2;
  doc.setFillColor(224, 231, 255);
  doc.rect(leftX, curLeftY, panelW, 6, 'F');
  renderRow(leftX, curLeftY, 'TOTAL ASET LANCAR', totalAsetLancar, false, true);
  curLeftY += 8;

  curLeftY = renderRow(leftX, curLeftY, '5. Aset Tetap & Mesin Workshop', totalFixedAssetsCost, false, true);
  fixedAssets.filter(f => f.status !== 'Dijual / Afkir').forEach(f => {
    curLeftY = renderRow(leftX, curLeftY, `• ${f.name.substring(0, 24)}`, f.purchasePrice, true, false);
  });

  curLeftY += 3;
  doc.setFillColor(16, 185, 129);
  doc.rect(leftX, curLeftY, panelW, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL ASET (AKTIVA)', leftX + 3, curLeftY + 4.8);
  doc.text(formatIDR(totalAssets), leftX + panelW - 3, curLeftY + 4.8, { align: 'right' });

  // Pasiva Details
  let curRightY = startAktivaY;

  curRightY = renderRow(rightX, curRightY, '1. Pinjaman Pemilik (Owner Loan)', totalOwnerLoans, false, true);
  curRightY = renderRow(rightX, curRightY, '2. Sisa Tagihan Makloon Jahit Vendor', totalVendorSPKDebt, false, true);
  if (totalSupplierDebts > 0) {
    curRightY = renderRow(rightX, curRightY, '3. Hutang Supplier / Bank', totalSupplierDebts, false, true);
  }

  curRightY += 2;
  doc.setFillColor(254, 226, 226);
  doc.rect(rightX, curRightY, panelW, 6, 'F');
  renderRow(rightX, curRightY, 'TOTAL KEWAJIBAN / HUTANG', totalLiabilities, false, true);
  curRightY += 8;

  curRightY = renderRow(rightX, curRightY, '4. Ekuitas / Modal Bersih Workshop', netEquity, false, true);

  curRightY += 3;
  doc.setFillColor(225, 29, 72);
  doc.rect(rightX, curRightY, panelW, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(255, 255, 255);
  doc.text('TOTAL PASIVA (KEWAJIBAN + MODAL)', rightX + 3, curRightY + 4.8);
  doc.text(formatIDR(totalLiabilities + netEquity), rightX + panelW - 3, curRightY + 4.8, { align: 'right' });

  y = Math.max(curLeftY, curRightY) + 14;

  if (y > 230) {
    doc.addPage();
    y = 20;
  }

  renderPdfSignatures(doc, y, pageWidth);
  renderPdfFooter(doc, 'Laporan Neraca & Posisi Keuangan');

  const filenameDate = new Date().toISOString().split('T')[0];
  doc.save(`Laporan_Neraca_${filenameDate}.pdf`);
};

// 4. LAPORAN JURNAL TRANSAKSI KEUANGAN
export const downloadJournalPDF = (
  transactions: FinanceTransaction[],
  filterType: string,
  periodLabel: string,
  categoriesList: TransactionCategory[] = []
) => {
  const doc = new jsPDF('p', 'mm', 'a4');
  const pageWidth = 210;

  renderPdfHeader(doc, 'JURNAL TRANSAKSI KEUANGAN', `Filter: ${filterType.toUpperCase()} | ${periodLabel}`, pageWidth);

  let y = 38;

  const drawJournalHeader = (startY: number) => {
    doc.setFillColor(30, 41, 59);
    doc.rect(10, startY, 190, 8, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);

    doc.text('NO', 13, startY + 5.5);
    doc.text('TANGGAL', 24, startY + 5.5);
    doc.text('KATEGORI', 50, startY + 5.5);
    doc.text('PROJECT / KETERANGAN', 95, startY + 5.5);
    doc.text('REKENING', 148, startY + 5.5);
    doc.text('NOMINAL (RP)', 197, startY + 5.5, { align: 'right' });
  };

  drawJournalHeader(y);
  y += 8;

  if (transactions.length === 0) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('Tidak ada transaksi jurnal pada periode ini.', 13, y + 6);
    y += 10;
  } else {
    transactions.forEach((tx, idx) => {
      if (y > 250) {
        doc.addPage();
        y = 15;
        drawJournalHeader(y);
        y += 8;
      }

      const isInc = isIncomeTransaction(tx, categoriesList);
      const isTrans = tx.type === 'TRANSFER';

      doc.setFillColor(idx % 2 === 0 ? 255 : 248, idx % 2 === 0 ? 255 : 250, idx % 2 === 0 ? 255 : 252);
      doc.rect(10, y, 190, 8.5, 'F');
      doc.setDrawColor(241, 245, 249);
      doc.setLineWidth(0.2);
      doc.line(10, y + 8.5, 200, y + 8.5);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.5);
      doc.setTextColor(71, 85, 105);
      doc.text(`${idx + 1}`, 13, y + 5.5);
      doc.text(tx.date, 24, y + 5.5);

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 41, 59);
      const catName = tx.category.length > 20 ? tx.category.substring(0, 18) + '..' : tx.category;
      doc.text(catName, 50, y + 5.5);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      const notesStr = (tx.projectName ? `[${tx.projectName}] ` : '') + (tx.notes || '');
      const cleanNotes = notesStr.length > 30 ? notesStr.substring(0, 28) + '..' : notesStr || '-';
      doc.text(cleanNotes, 95, y + 5.5);

      const accStr = isTrans ? `${tx.account} -> ${tx.toAccount}` : tx.account;
      const cleanAcc = accStr.length > 18 ? accStr.substring(0, 16) + '..' : accStr;
      doc.text(cleanAcc, 148, y + 5.5);

      doc.setFont('helvetica', 'bold');
      if (isInc) doc.setTextColor(16, 185, 129);
      else if (isTrans) doc.setTextColor(59, 130, 246);
      else doc.setTextColor(225, 29, 72);

      const prefix = isInc ? '+' : isTrans ? '⇄ ' : '-';
      doc.text(`${prefix}${formatIDR(tx.amount)}`, 197, y + 5.5, { align: 'right' });

      y += 8.5;
    });
  }

  if (y > 230) {
    doc.addPage();
    y = 20;
  } else {
    y += 10;
  }

  renderPdfSignatures(doc, y, pageWidth);
  renderPdfFooter(doc, 'Laporan Jurnal Transaksi Keuangan');

  const filenameDate = new Date().toISOString().split('T')[0];
  doc.save(`Laporan_Jurnal_Keuangan_${filenameDate}.pdf`);
};
