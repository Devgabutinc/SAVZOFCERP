import { jsPDF } from 'jspdf';
import { Project, KanbanStage, Vendor } from '../types';
import { getCompanyProfile } from './companyProfile';

export const generateMasterSchedulePDFDoc = (
  projects: Project[],
  kanbanStages: KanbanStage[],
  vendors: Vendor[],
  filterVendorName?: string
) => {
  // Create Landscape A4 document: width 297mm, height 210mm
  const doc = new jsPDF('l', 'mm', 'a4');
  const profile = getCompanyProfile();

  const getVendorName = (vendorId?: string) => {
    if (!vendorId) return '-';
    return vendors.find(v => v.id === vendorId)?.name || '-';
  };

  const todayStr = new Date().toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });

  // Header Banner
  doc.setFillColor(15, 23, 42); // slate-900
  doc.rect(0, 0, 297, 32, 'F');

  // Logo
  if (profile.logoUrl) {
    try {
      const imgType = profile.logoUrl.includes('png') ? 'PNG' : 'JPEG';
      doc.addImage(profile.logoUrl, imgType, 10, 3, 26, 26);
    } catch (e) {
      console.warn('Logo render error in Master Schedule PDF:', e);
    }
  }

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(profile.companyName || 'savz.ofc', 40, 14);

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(profile.tagline || 'Your Solution For Every Custom Need', 40, 20);

  // Title
  doc.setFontSize(13);
  doc.setFont('helvetica', 'bold');
  doc.text('MASTER SCHEDULE PRODUKSI & SUB-DEADLINE', 287, 13, { align: 'right' });

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  const vendorInfo = filterVendorName && filterVendorName !== 'all' ? ` | Filter: ${filterVendorName}` : ' | All Vendors';
  doc.text(`Dicetak pada: ${todayStr}${vendorInfo}`, 287, 20, { align: 'right' });

  // Summary Bar
  doc.setFillColor(241, 245, 249);
  doc.rect(10, 36, 277, 8, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text(`Total Order Aktif: ${projects.length} Project`, 14, 41.5);
  doc.text(`Total Tahapan Workflow: ${kanbanStages.length} Process Stages`, 120, 41.5);

  // Table Setup
  // Table Start Y
  let y = 48;

  // Columns Width Allocation (Total available width: 277mm from x=10 to x=287)
  const fixedColWidths = {
    no: 10,
    orderProj: 55,
    vendor: 30,
    deadline: 22,
    currentStage: 28,
  };
  const fixedTotal = fixedColWidths.no + fixedColWidths.orderProj + fixedColWidths.vendor + fixedColWidths.deadline + fixedColWidths.currentStage; // 145mm
  const remainingWidth = 277 - fixedTotal; // 132mm
  const stageColWidth = Math.max(14, remainingWidth / Math.max(1, kanbanStages.length));

  const drawTableHeader = (startY: number) => {
    doc.setFillColor(30, 41, 59); // slate-800
    doc.rect(10, startY, 277, 9, 'F');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(255, 255, 255);

    let curX = 10;
    doc.text('NO', curX + 2, startY + 6);
    curX += fixedColWidths.no;

    doc.text('ORDER & PROJECT', curX + 2, startY + 6);
    curX += fixedColWidths.orderProj;

    doc.text('VENDOR JAHIT', curX + 2, startY + 6);
    curX += fixedColWidths.vendor;

    doc.text('DEADLINE', curX + 2, startY + 6);
    curX += fixedColWidths.deadline;

    doc.text('TAHAP SAAT INI', curX + 2, startY + 6);
    curX += fixedColWidths.currentStage;

    kanbanStages.forEach((stage) => {
      // Shorten stage name if necessary
      const shortName = stage.name.length > 12 ? stage.name.substring(0, 10) + '..' : stage.name;
      doc.text(shortName.toUpperCase(), curX + (stageColWidth / 2), startY + 6, { align: 'center' });
      curX += stageColWidth;
    });
  };

  drawTableHeader(y);
  y += 9;

  // Draw Data Rows
  projects.forEach((proj, index) => {
    if (y > 185) {
      doc.addPage();
      y = 15;
      drawTableHeader(y);
      y += 9;
    }

    const rowBgColor = index % 2 === 0 ? [255, 255, 255] : [248, 250, 252];
    doc.setFillColor(rowBgColor[0], rowBgColor[1], rowBgColor[2]);
    doc.rect(10, y, 277, 10, 'F');

    // Bottom border line
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.2);
    doc.line(10, y + 10, 287, y + 10);

    let curX = 10;

    // No
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`${index + 1}`, curX + 2, y + 6);
    curX += fixedColWidths.no;

    // Order & Project
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    const orderNo = proj.salesOrderNo || proj.quotationNo || proj.projectNo || '-';
    doc.text(`${orderNo}`, curX + 2, y + 4.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    const projName = proj.projectName.length > 32 ? proj.projectName.substring(0, 30) + '..' : proj.projectName;
    doc.text(`${projName} (${proj.customerName})`, curX + 2, y + 8.5);
    curX += fixedColWidths.orderProj;

    // Vendor
    doc.setFontSize(7.5);
    doc.setTextColor(51, 65, 85);
    const vName = getVendorName(proj.vendorJahitId);
    doc.text(vName.length > 16 ? vName.substring(0, 14) + '..' : vName, curX + 2, y + 6);
    curX += fixedColWidths.vendor;

    // Deadline
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 83, 9); // amber 700
    doc.text(proj.deadline || '-', curX + 2, y + 6);
    curX += fixedColWidths.deadline;

    // Current Stage
    const currentStageObj = kanbanStages.find(s => s.id === proj.kanbanStageId);
    const currentStageName = currentStageObj?.name || proj.kanbanStageId;
    doc.setFillColor(224, 231, 255); // soft indigo
    doc.roundedRect(curX + 1, y + 1.5, fixedColWidths.currentStage - 2, 7, 1.5, 1.5, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(30, 58, 138);
    const displayStage = currentStageName.length > 16 ? currentStageName.substring(0, 14) + '..' : currentStageName;
    doc.text(displayStage, curX + (fixedColWidths.currentStage / 2), y + 6, { align: 'center' });
    curX += fixedColWidths.currentStage;

    // Stage Sub-Deadlines
    kanbanStages.forEach((stage) => {
      const isCurrent = proj.kanbanStageId === stage.id;
      const targetDate = proj.stageDeadlines?.[stage.id];

      if (isCurrent) {
        doc.setFillColor(254, 243, 199); // soft amber highlight for current process cell
        doc.rect(curX, y, stageColWidth, 10, 'F');
      }

      doc.setFont('helvetica', isCurrent ? 'bold' : 'normal');
      doc.setFontSize(7);
      if (targetDate) {
        doc.setTextColor(isCurrent ? 180 : 71, isCurrent ? 83 : 85, isCurrent ? 9 : 105);
        doc.text(targetDate, curX + (stageColWidth / 2), y + 6, { align: 'center' });
      } else {
        doc.setTextColor(203, 213, 225);
        doc.text('-', curX + (stageColWidth / 2), y + 6, { align: 'center' });
      }

      // Vertical grid divider
      doc.setDrawColor(226, 232, 240);
      doc.setLineWidth(0.1);
      doc.line(curX, y, curX, y + 10);

      curX += stageColWidth;
    });

    y += 10;
  });

  // Footer on all pages
  const totalPages = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.3);
    doc.line(10, 198, 287, 198);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(
      `${profile.companyName} | Master Schedule Produksi & Monitoring Sub-Deadline`,
      10,
      203
    );
    doc.text(
      `Halaman ${i} dari ${totalPages}`,
      287,
      203,
      { align: 'right' }
    );
  }

  return doc;
};

export const downloadMasterSchedulePDF = (
  projects: Project[],
  kanbanStages: KanbanStage[],
  vendors: Vendor[],
  filterVendorName?: string
) => {
  const doc = generateMasterSchedulePDFDoc(projects, kanbanStages, vendors, filterVendorName);
  const dateStr = new Date().toISOString().split('T')[0];
  doc.save(`Master_Schedule_Produksi_${dateStr}.pdf`);
};
