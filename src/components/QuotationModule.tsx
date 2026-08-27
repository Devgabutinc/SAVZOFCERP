import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { Project, QuotationItem, DesignAttachment } from '../types';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Upload, 
  Printer, 
  CheckCircle, 
  ArrowRight, 
  X,
  Image as ImageIcon,
  Ruler,
  RefreshCw,
  Edit3,
  Eye,
  Check,
  Palette,
  Layers,
  Sliders,
  Scissors,
  Sparkles,
  Minus
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { getCompanyProfile } from '../utils/companyProfile';
import { renderPdfSignatureBlock } from '../utils/pdfSignature';

const STANDARD_SIZES = ['S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];

const createBlankItem = (): QuotationItem => ({
  id: 'item-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4),
  productName: '',
  material: '',
  color: '',
  furing: false,
  sizes: {},
  qty: 0,
  sablonType: 'Tanpa Sablon',
  embroideryType: 'Tanpa Bordir',
  unitPrice: 0,
  totalPrice: 0,
});

export const QuotationModule: React.FC<{ onNavigateToSO?: () => void }> = ({ onNavigateToSO }) => {
  const { 
    projects, 
    customers, 
    addProject, 
    updateProject,
    convertQuotationToSO, 
    uploadDriveFile,
    deleteProject,
    inventory,
    productsMaster
  } = useERP();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  // Form State
  const [projectName, setProjectName] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [address, setAddress] = useState('');
  const [npwp, setNpwp] = useState('');
  const [reference, setReference] = useState('WhatsApp Business');
  const [salesRep, setSalesRep] = useState('Admin SAVZ');
  const [deadline, setDeadline] = useState('');

  // Line items (default starting with clean blank item)
  const [items, setItems] = useState<QuotationItem[]>([createBlankItem()]);

  // Attachments
  const [attachments, setAttachments] = useState<DesignAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [customSizeInput, setCustomSizeInput] = useState<{ [itemId: string]: string }>({});

  const resetForm = () => {
    setEditingProjectId(null);
    setProjectName('');
    setDate(new Date().toISOString().split('T')[0]);
    setCustomerId('');
    setCustomerName('');
    setCompanyName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setAddress('');
    setNpwp('');
    setReference('WhatsApp Business');
    setSalesRep('Admin SAVZ');
    setDeadline('');
    setItems([createBlankItem()]);
    setAttachments([]);
  };

  const handleOpenCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (proj: Project) => {
    setEditingProjectId(proj.id);
    setProjectName(proj.projectName);
    setDate(proj.date || new Date().toISOString().split('T')[0]);
    setCustomerId(proj.customerId || '');
    setCustomerName(proj.customerName || '');
    setCompanyName(proj.companyName || '');
    setCustomerPhone(proj.customerPhone || '');
    setCustomerEmail(proj.customerEmail || '');
    setAddress(proj.address || '');
    setNpwp(proj.npwp || '');
    setReference(proj.reference || 'WhatsApp Business');
    setSalesRep(proj.salesRep || 'Admin SAVZ');
    setDeadline(proj.deadline || '');
    setItems(proj.items || [createBlankItem()]);
    setAttachments(proj.attachments || []);
    setIsModalOpen(true);
  };

  // Auto fill customer details
  const handleSelectCustomer = (id: string) => {
    setCustomerId(id);
    const found = customers.find(c => c.id === id);
    if (found) {
      setCustomerName(found.name);
      setCompanyName(found.company);
      setCustomerPhone(found.phone);
      setCustomerEmail(found.email || '');
      setAddress(found.address);
      setNpwp(found.npwp || '');
      setReference(found.reference);
    }
  };

  const handleAddItem = () => {
    setItems(prev => [...prev, createBlankItem()]);
  };

  const handleRemoveItem = (id: string) => {
    setItems(prev => prev.filter(i => i.id !== id));
  };

  const handleUpdateItem = (id: string, updates: Partial<QuotationItem>) => {
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        const updated = { ...item, ...updates };
        if (updates.qty !== undefined || updates.unitPrice !== undefined) {
          updated.totalPrice = updated.qty * updated.unitPrice;
        }
        return updated;
      }
      return item;
    }));
  };

  // Handle Quick Size Updates
  const handleSizeQtyChange = (itemId: string, sizeLabel: string, newQty: number) => {
    setItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;

      const updatedSizes = { ...item.sizes };
      if (newQty > 0) {
        updatedSizes[sizeLabel] = newQty;
      } else {
        delete updatedSizes[sizeLabel];
      }

      // Auto recalculate total quantity from all size breakdown
      const totalQty = Object.values(updatedSizes).reduce<number>((sum, val) => sum + Number(val || 0), 0);
      const finalQty = totalQty > 0 ? totalQty : item.qty;

      return {
        ...item,
        sizes: updatedSizes,
        qty: finalQty,
        totalPrice: finalQty * item.unitPrice
      };
    }));
  };

  const handleAddCustomSize = (itemId: string, customText?: string) => {
    const rawInput = (customText !== undefined ? customText : customSizeInput[itemId]) || '';
    if (!rawInput.trim()) return;

    const sizeTokens = rawInput
      .split(/[,;\n]+/)
      .map(s => s.trim().toUpperCase())
      .filter(Boolean);

    if (sizeTokens.length === 0) return;

    setItems(prev => prev.map(item => {
      if (item.id !== itemId) return item;

      const updatedSizes = { ...item.sizes };
      sizeTokens.forEach(sz => {
        if (updatedSizes[sz] === undefined || updatedSizes[sz] === 0) {
          updatedSizes[sz] = 10;
        }
      });

      const totalQty = Object.values(updatedSizes).reduce<number>((sum, val) => sum + Number(val || 0), 0);
      const finalQty = totalQty > 0 ? totalQty : item.qty;

      return {
        ...item,
        sizes: updatedSizes,
        qty: finalQty,
        totalPrice: finalQty * item.unitPrice
      };
    }));

    setCustomSizeInput(prev => ({ ...prev, [itemId]: '' }));
  };

  // Handle File Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'PNG_FINAL' | 'LOGO_SATUAN') => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result as string;
      const uploaded = await uploadDriveFile(file.name, base64Data, file.type);
      uploaded.type = type;
      setAttachments(prev => [...prev, uploaded]);
      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  // Handle Replace File
  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>, attachmentId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64Data = reader.result as string;
      const uploaded = await uploadDriveFile(file.name, base64Data, file.type);

      setAttachments(prev => prev.map(att => {
        if (att.id === attachmentId) {
          return {
            ...att,
            fileName: file.name,
            fileUrl: uploaded.fileUrl,
            driveFileId: uploaded.driveFileId,
            driveViewLink: uploaded.driveViewLink,
            uploadedAt: new Date().toISOString()
          };
        }
        return att;
      }));

      setIsUploading(false);
    };
    reader.readAsDataURL(file);
  };

  // Handle Remove Attachment
  const handleRemoveAttachment = (attachmentId: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus gambar ini?')) {
      setAttachments(prev => prev.filter(att => att.id !== attachmentId));
    }
  };

  const totalSellingPrice = items.reduce((sum, item) => sum + item.totalPrice, 0);

  const handleSaveQuotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectName.trim()) {
      alert('Nama Project wajib diisi!');
      return;
    }

    if (items.length === 0) {
      alert('Minimal harus ada 1 item produk!');
      return;
    }

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it.productName.trim()) {
        alert(`Nama Produk pada Item #${i + 1} masih kosong! Silakan isi nama produk terlebih dahulu.`);
        return;
      }
    }

    if (editingProjectId) {
      // Update existing
      updateProject(editingProjectId, {
        projectName,
        date,
        customerId,
        customerName: customerName || 'General Customer',
        companyName: companyName || '-',
        customerPhone,
        customerEmail,
        address,
        npwp,
        reference,
        salesRep,
        items,
        attachments,
        totalSellingPrice,
        deadline: deadline || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
      });
    } else {
      // Create new
      const quotationNo = 'QUO/' + new Date().getFullYear() + '/' + String(new Date().getMonth() + 1).padStart(2, '0') + '/' + String(Math.floor(100 + Math.random() * 900));

      addProject({
        projectName,
        quotationNo,
        date,
        customerId,
        customerName: customerName || 'General Customer',
        companyName: companyName || '-',
        customerPhone,
        customerEmail,
        address,
        npwp,
        reference,
        salesRep,
        status: 'Quotation',
        items,
        attachments,
        totalSellingPrice,
        paidDP: 0,
        paidFinal: 0,
        deadline: deadline || new Date(Date.now() + 14 * 86400000).toISOString().split('T')[0],
        kanbanStageId: 'stage-backlog',
      });
    }

    setIsModalOpen(false);
    resetForm();
  };

  const formatIDR = (val: number) => {
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(val || 0);
  };

  // Generate PDF document using jsPDF
  const generatePDF = (proj: Project) => {
    const doc = new jsPDF();
    const profile = getCompanyProfile();
    
    // Header Banner
    doc.setFillColor(15, 23, 42); // slate-900
    doc.rect(0, 0, 210, 38, 'F');

    // Draw Brand Logo Badge
    if (profile.logoUrl) {
      try {
        const format = profile.logoUrl.includes('png') ? 'PNG' : 'JPEG';
        doc.addImage(profile.logoUrl, format, 12, 4, 30, 30);
      } catch (e) {
        console.warn('Logo render error in Quotation PDF:', e);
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
    doc.text('QUOTATION / PENAWARAN', 120, 17);
    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`No: ${proj.quotationNo}`, 120, 23);

    // Project & Customer Info Box
    let currentY = 46;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    const projNameLines = doc.splitTextToSize(`Nama Project: ${proj.projectName}`, 180);
    doc.text(projNameLines, 15, currentY);
    currentY += (projNameLines.length * 5) + 2;

    // Calculate valid until date (14 days)
    const createdDate = proj.date ? new Date(proj.date) : new Date();
    const validUntilDate = new Date(createdDate.getTime() + 14 * 86400000).toISOString().split('T')[0];

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    
    // Row 1: Tanggal & Validitas
    doc.text(`Tanggal: ${proj.date || '-'}`, 15, currentY);
    doc.text(`Berlaku s/d: ${validUntilDate} (14 Hari)`, 115, currentY);
    currentY += 5.5;

    // Row 2: Customer & Telepon
    const custText = `Customer: ${proj.customerName || '-'}${proj.companyName && proj.companyName !== '-' ? ` (${proj.companyName})` : ''}`;
    const custLines = doc.splitTextToSize(custText, 95);
    doc.text(custLines, 15, currentY);
    doc.text(`Telepon: ${proj.customerPhone || '-'}`, 115, currentY);
    currentY += Math.max(custLines.length * 4.8, 5.5);

    // Row 3: Referensi & Sales Rep
    if (proj.reference || proj.salesRep) {
      doc.text(`Referensi: ${proj.reference || '-'}`, 15, currentY);
      if (proj.salesRep) {
        doc.text(`Sales Rep: ${proj.salesRep}`, 115, currentY);
      }
      currentY += 5.5;
    }

    // Row 4: Alamat (Clean full width text block, wrapped up to 180mm to avoid collision)
    if (proj.address && proj.address.trim() && proj.address !== '-') {
      const addrLines = doc.splitTextToSize(`Alamat: ${proj.address}`, 180);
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

    y += 13;
    proj.items.forEach((item) => {
      if (y > 245) {
        doc.addPage();
        y = 20;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(item.productName, 18, y);
      
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      const matStr = item.material || '-';
      const colorStr = item.color ? ` | Warna: ${item.color}` : '';
      const furingStr = item.furing ? ' | (Ada Furing)' : '';
      const sablonStr = item.sablonType || 'Tanpa Sablon';
      const bordirStr = item.embroideryType || 'Tanpa Bordir';
      const specText = `Bahan: ${matStr}${colorStr}${furingStr} | Sablon: ${sablonStr} | Bordir: ${bordirStr}`;
      const specLines = doc.splitTextToSize(specText, 92);
      doc.text(specLines, 18, y + 4.5);
      
      const sizeStr = Object.entries(item.sizes || {})
        .filter(([_, q]) => Number(q) > 0)
        .map(([s, q]) => `${s}:${q}`)
        .join(', ');
      const sizeLines = doc.splitTextToSize(`Ukuran: ${sizeStr || 'Free Size'}`, 92);
      const sizeOffsetY = 4.5 + (specLines.length * 4.2);
      doc.text(sizeLines, 18, y + sizeOffsetY);

      doc.setFontSize(9);
      doc.text(`${item.qty} pcs`, 115, y);
      doc.text(formatIDR(item.unitPrice), 135, y);
      doc.setFont('helvetica', 'bold');
      doc.text(formatIDR(item.totalPrice), 170, y);

      const totalItemHeight = Math.max(16, sizeOffsetY + (sizeLines.length * 4.2) + 3);
      y += totalItemHeight;
    });

    // Total Line
    if (y > 240) {
      doc.addPage();
      y = 20;
    }
    doc.setLineWidth(0.5);
    doc.line(15, y, 195, y);
    y += 7;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL HARGA PENAWARAN:', 80, y);
    doc.setTextColor(217, 119, 6); // amber
    doc.text(formatIDR(proj.totalSellingPrice), 145, y);
    doc.setTextColor(30, 41, 59);

    // Bank Account Info Box (Dynamic from DB)
    y += 10;
    const rawBankDetails = profile.bankDetails || '• BANK SMBC: 90130469806 a.n. FAKHRI SABILLA ARBY\n• DANA: 082111321173 a.n. FAKHRI SABILLA ARBY';
    const bankLines = rawBankDetails.split('\n').filter(l => l.trim().length > 0);
    const bankBoxHeight = 12 + (bankLines.length * 5.2);

    if (y + bankBoxHeight > 275) {
      doc.addPage();
      y = 20;
    }

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(15, y, 180, bankBoxHeight, 2, 2, 'FD');

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text('INFO DETAIL REKENING PEMBAYARAN:', 20, y + 6);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    bankLines.forEach((bLine, bIdx) => {
      doc.text(bLine.trim(), 20, y + 11.5 + (bIdx * 5.2));
    });

    y += bankBoxHeight + 6;

    // Terms & Conditions Box (Dynamic from DB / Settings)
    const rawTerms = profile.quotationTerms || `1. Quotation berlaku 14 hari dari tanggal diterbitkan.
2. DP minimal 50% setelah quotation disetujui untuk memulai proses produksi.
3. Mohon periksa jumlah & spesifikasi pesanan Anda sesuai dengan pembayaran.
4. Setelah pembayaran, harap konfirmasi ke admin untuk memproses pesanan. Terima kasih!`;

    const termInputLines = rawTerms.split('\n').filter(l => l.trim().length > 0);
    const wrappedTermLines: string[] = [];
    termInputLines.forEach(tLine => {
      const split = doc.splitTextToSize(tLine.trim(), 170);
      if (Array.isArray(split)) {
        wrappedTermLines.push(...split);
      } else {
        wrappedTermLines.push(split);
      }
    });

    const termsBoxHeight = 12 + (wrappedTermLines.length * 4.8);

    if (y + termsBoxHeight > 275) {
      doc.addPage();
      y = 20;
    }

    doc.setFillColor(254, 243, 199); // light amber
    doc.setDrawColor(251, 191, 36);
    doc.roundedRect(15, y, 180, termsBoxHeight, 2, 2, 'FD');

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(180, 83, 9);
    doc.text('SYARAT & KETENTUAN BERLAKU:', 20, y + 6);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 41, 59);
    wrappedTermLines.forEach((wLine, wIdx) => {
      doc.text(wLine, 20, y + 11.5 + (wIdx * 4.8));
    });

    y += termsBoxHeight + 8;

    // Render Digital Signature / TTD Block
    y = renderPdfSignatureBlock(doc, profile, y, { titleText: 'Hormat Kami,' });

    // Render Attachment Images in PDF (1 Lembar Muat Max 2 Gambar, Lebar 180mm & Margin 15mm)
    if (proj.attachments && proj.attachments.length > 0) {
      proj.attachments.forEach((att, idx) => {
        const slotOnPage = idx % 2;
        const pageNum = Math.floor(idx / 2) + 1;
        const totalPagesAtt = Math.ceil(proj.attachments.length / 2);

        // Always start attachments on a fresh new page for slot 0
        if (slotOnPage === 0) {
          doc.addPage();

          // Page Header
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

        // Slot Y calculations: 2 slots per sheet (slots 0 & 1)
        const slotY = 26 + (slotOnPage * 126);

        // File Label
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 41, 59);
        doc.text(`[${att.type || 'DESAIN'}] ${att.fileName}`, 15, slotY + 3);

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

    // Add Footer to All Pages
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

    // Save PDF
    const cleanFileName = proj.projectName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const cleanQuoNo = proj.quotationNo.replace(/[^a-zA-Z0-9_-]/g, '-');
    doc.save(`Quotation_${cleanFileName}_${cleanQuoNo}.pdf`);
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <FileText className="w-5 h-5 text-amber-400" />
            Modul Quotation (Penawaran Project)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Buat penawaran harga custom order dengan menu cepat ukuran (S - 5XL) & lampiran gambar.
          </p>
        </div>
        <button
          onClick={handleOpenCreateModal}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Buat Quotation Baru</span>
        </button>
      </div>

      {/* Quotations List Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 text-sm font-bold text-white">
          Daftar Quotation & Status Proposal
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">No Quotation</th>
                <th className="px-4 py-3">Nama Project (Utama)</th>
                <th className="px-4 py-3">Customer & Perusahaan</th>
                <th className="px-4 py-3 text-right">Total Nominal</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-center">Desain Lampiran</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {projects.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500 text-xs">
                    Belum ada data quotation. Klik "Buat Quotation Baru" untuk memulai.
                  </td>
                </tr>
              ) : (
                projects.map((proj) => (
                  <tr key={proj.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs text-amber-400 font-bold">
                      {proj.quotationNo}
                    </td>
                    <td className="px-4 py-3 font-bold text-white truncate max-w-[220px]">
                      {proj.projectName}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      <div>{proj.customerName}</div>
                      <div className="text-xs text-slate-400">{proj.companyName}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-white">
                      {formatIDR(proj.totalSellingPrice)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        proj.status === 'Quotation' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' :
                        proj.status === 'Deal' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                        'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      }`}>
                        {proj.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {proj.attachments && proj.attachments.length > 0 ? (
                        <div className="flex items-center justify-center gap-1">
                          <ImageIcon className="w-4 h-4 text-emerald-400" />
                          <span className="text-xs text-slate-300 font-medium">{proj.attachments.length} File</span>
                        </div>
                      ) : (
                        <span className="text-xs text-slate-500">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        onClick={() => handleOpenEditModal(proj)}
                        className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                        title="Edit Quotation / Ganti Gambar / Edit Ukuran"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>

                      <button
                        onClick={() => generatePDF(proj)}
                        className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                        title="Cetak/Download PDF Quotation"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>

                      {proj.status === 'Quotation' && (
                        <button
                          onClick={() => convertQuotationToSO(proj.id)}
                          className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          <span>Deal (SO)</span>
                        </button>
                      )}

                      <button
                        onClick={() => {
                          if (confirm(`Hapus quotation & project "${proj.projectName}"? Data terkait akan ikut dihapus.`)) {
                            deleteProject(proj.id);
                          }
                        }}
                        className="p-1.5 text-rose-400 hover:bg-rose-500/20 rounded-lg transition-colors inline-flex items-center"
                        title="Hapus Project"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit Quotation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl">
            
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <FileText className="w-5 h-5 text-amber-400" />
                {editingProjectId ? 'Edit Quotation & Lampiran Gambar' : 'Buat Quotation Baru'}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form Content */}
            <form onSubmit={handleSaveQuotation} className="p-6 overflow-y-auto space-y-6 flex-1">
              
              {/* Mandatory Project Name & General Info */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">
                    Nama Project (Identitas Utama Sistem) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: PT Astra - Wearpack Mekanik / Shopee - Kaos Komunitas"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-semibold"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Pilih Customer Terdaftar</label>
                    <select
                      value={customerId}
                      onChange={(e) => handleSelectCustomer(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    >
                      <option value="">-- Buat Customer Baru --</option>
                      {customers.map(c => (
                        <option key={c.id} value={c.id}>{c.name} ({c.company || '-'})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Nama Person / Customer</label>
                    <input
                      type="text"
                      placeholder="Siti Aminah / Budi"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Nama Perusahaan / Komunitas</label>
                    <input
                      type="text"
                      placeholder="PT Astra International"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Nomor HP / WhatsApp</label>
                    <input
                      type="text"
                      placeholder="08123456789"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Referensi Order</label>
                    <select
                      value={reference}
                      onChange={(e) => setReference(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    >
                      <option value="WhatsApp Business">WhatsApp Business</option>
                      <option value="Shopee">Shopee</option>
                      <option value="Tokopedia">Tokopedia</option>
                      <option value="Direct Client">Direct Client</option>
                      <option value="Instagram">Instagram</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-400 mb-1">Target Deadline</label>
                    <input
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Alamat Pengiriman</label>
                  <textarea
                    rows={2}
                    placeholder="Alamat lengkap penerima / workshop customer"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Items Table with Quick Size Presets S to 5XL */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Ruler className="w-4 h-4 text-amber-400" />
                      Item Produk & Menu Cepat Size (S s/d 5XL)
                    </h3>
                    <p className="text-xs text-slate-400">Pilih tombol cepat ukuran untuk memasukkan rincian pcs secara instan</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="text-xs bg-slate-800 hover:bg-slate-700 text-amber-400 font-semibold px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Tambah Produk
                  </button>
                </div>

                <div className="space-y-4">
                  {items.map((item, index) => {
                    const totalSizeQty = Object.values(item.sizes || {}).reduce<number>((a, b) => a + Number(b || 0), 0);
                    const customSizesInItem = Object.keys(item.sizes || {}).filter(sz => !STANDARD_SIZES.includes(sz));
                    const isSablonActive = item.sablonType && item.sablonType !== 'Tanpa Sablon';
                    const isBordirActive = item.embroideryType && item.embroideryType !== 'Tanpa Bordir';

                    return (
                      <div key={item.id} className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-4 relative">
                        {/* Header Item */}
                        <div className="flex items-center justify-between pb-2.5 border-b border-slate-800">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-md">
                              # Item Produk {index + 1}
                            </span>
                            {item.productName ? (
                              <span className="text-xs font-semibold text-white truncate max-w-[200px] sm:max-w-xs">
                                {item.productName}
                              </span>
                            ) : (
                              <span className="text-xs text-rose-400 font-medium italic animate-pulse">
                                *(Nama produk wajib diisi)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="text-slate-500 hover:text-rose-400 p-1 flex items-center gap-1 text-xs transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Hapus Item</span>
                          </button>
                        </div>

                        {/* 1. Nama Produk, Material, Warna, Furing Row */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                          {/* Nama Produk */}
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-amber-400 uppercase tracking-wider">
                              Nama Produk *
                            </label>
                            {productsMaster.length > 0 && (
                              <select
                                onChange={(e) => {
                                  if (e.target.value) {
                                    handleUpdateItem(item.id, { productName: e.target.value });
                                  }
                                }}
                                className="w-full bg-slate-900 border border-slate-700 text-slate-300 text-xs rounded px-2 py-1 mb-1 focus:outline-none focus:border-amber-500"
                              >
                                <option value="">-- Pilih dari Master Produk --</option>
                                {productsMaster.map(p => (
                                  <option key={p.id} value={p.name}>{p.name} ({p.category})</option>
                                ))}
                              </select>
                            )}
                            <input
                              type="text"
                              required
                              placeholder="Ketik Nama Produk (misal: Wearpack, Kaos Polo, Kemeja)"
                              value={item.productName}
                              onChange={(e) => handleUpdateItem(item.id, { productName: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500 font-semibold"
                            />
                          </div>

                          {/* Bahan / Material */}
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                              Spesifikasi Bahan / Material
                            </label>
                            {inventory.length > 0 && (
                              <select
                                onChange={(e) => {
                                  if (e.target.value) {
                                    handleUpdateItem(item.id, { material: e.target.value });
                                  }
                                }}
                                className="w-full bg-slate-900 border border-slate-700 text-slate-300 text-xs rounded px-2 py-1 mb-1 focus:outline-none focus:border-amber-500"
                              >
                                <option value="">-- Pilih dari Stok Bahan --</option>
                                {inventory.map(inv => (
                                  <option key={inv.id} value={inv.materialName}>
                                    {inv.materialName} (Stok: {inv.currentStock} {inv.unit})
                                  </option>
                                ))}
                              </select>
                            )}
                            <input
                              type="text"
                              placeholder="Ketik Spesifikasi Bahan (misal: American Drill 1919)"
                              value={item.material}
                              onChange={(e) => handleUpdateItem(item.id, { material: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          {/* Warna / Kode Warna */}
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                              <Palette className="w-3.5 h-3.5 text-amber-400" />
                              Warna / Kode Warna
                            </label>
                            <input
                              type="text"
                              placeholder="Warna (misal: Hitam Jetblack, Navy 08, Maroon)"
                              value={item.color || ''}
                              onChange={(e) => handleUpdateItem(item.id, { color: e.target.value })}
                              className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          {/* Toggle Furing (YES / NO) */}
                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1">
                              <Layers className="w-3.5 h-3.5 text-amber-400" />
                              Lapisan Furing / Inner
                            </label>
                            <div className="flex items-center gap-1 pt-0.5">
                              <button
                                type="button"
                                onClick={() => handleUpdateItem(item.id, { furing: false })}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all ${
                                  !item.furing
                                    ? 'bg-slate-800 text-slate-300 border-slate-600 shadow-sm'
                                    : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700'
                                }`}
                              >
                                Tanpa Furing
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateItem(item.id, { furing: true })}
                                className={`flex-1 py-1.5 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-1 ${
                                  item.furing
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-sm'
                                    : 'bg-slate-950 text-slate-500 border-slate-800 hover:border-slate-700'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                Ada Furing
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 2. FRIENDLY TOGGLES: JENIS SABLON & BORDIR */}
                        <div className="bg-slate-900/90 p-3 rounded-xl border border-slate-800 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                            <label className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                              <Scissors className="w-3.5 h-3.5" />
                              Pilihan Dekorasi (Sablon / Bordir Toggle):
                            </label>
                            {/* Preset Quick Combo Buttons */}
                            <div className="flex flex-wrap items-center gap-1 text-[10px]">
                              <span className="text-slate-500 font-semibold">Preset Cepat:</span>
                              <button
                                type="button"
                                onClick={() => handleUpdateItem(item.id, { sablonType: 'Sablon DTF Premium', embroideryType: 'Tanpa Bordir' })}
                                className="px-2 py-0.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded transition-colors"
                              >
                                ✨ Hanya Sablon
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateItem(item.id, { sablonType: 'Tanpa Sablon', embroideryType: 'Bordir Komputer Dada' })}
                                className="px-2 py-0.5 bg-blue-500/10 hover:bg-blue-500/20 text-blue-300 border border-blue-500/30 rounded transition-colors"
                              >
                                🧵 Hanya Bordir
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateItem(item.id, { sablonType: 'Sablon DTF Premium', embroideryType: 'Bordir Komputer Dada' })}
                                className="px-2 py-0.5 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded transition-colors"
                              >
                                ⚡ Sablon + Bordir
                              </button>
                              <button
                                type="button"
                                onClick={() => handleUpdateItem(item.id, { sablonType: 'Tanpa Sablon', embroideryType: 'Tanpa Bordir' })}
                                className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-400 border border-slate-700 rounded transition-colors"
                              >
                                🚫 Tanpa Dekorasi
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* TOGGLE SABLON */}
                            <div className={`p-2.5 rounded-xl border transition-all ${
                              isSablonActive ? 'bg-amber-500/10 border-amber-500/40' : 'bg-slate-950 border-slate-800'
                            }`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                  <span>✨ Sablon</span>
                                  {isSablonActive && <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-1.5 rounded-full">AKTIF</span>}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItem(item.id, {
                                    sablonType: isSablonActive ? 'Tanpa Sablon' : 'Sablon DTF Premium'
                                  })}
                                  className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${
                                    isSablonActive
                                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-sm'
                                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                                  }`}
                                >
                                  {isSablonActive ? 'ON' : 'OFF'}
                                </button>
                              </div>

                              {isSablonActive && (
                                <div className="space-y-2 pt-1 animate-fadeIn">
                                  <div className="flex flex-wrap gap-1 text-[10px]">
                                    {['Sablon DTF Premium', 'Plastisol', 'Rubber', 'Discharge', 'Sublim', 'Polyflex'].map((p) => (
                                      <button
                                        key={p}
                                        type="button"
                                        onClick={() => handleUpdateItem(item.id, { sablonType: p })}
                                        className={`px-2 py-0.5 rounded border transition-colors ${
                                          item.sablonType === p
                                            ? 'bg-amber-500 text-slate-950 font-bold border-amber-400'
                                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-500/50'
                                        }`}
                                      >
                                        {p}
                                      </button>
                                    ))}
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Detail Spesifikasi Sablon"
                                    value={item.sablonType}
                                    onChange={(e) => handleUpdateItem(item.id, { sablonType: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                                  />
                                </div>
                              )}
                            </div>

                            {/* TOGGLE BORDIR */}
                            <div className={`p-2.5 rounded-xl border transition-all ${
                              isBordirActive ? 'bg-blue-500/10 border-blue-500/40' : 'bg-slate-950 border-slate-800'
                            }`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                                  <span>🧵 Bordir Komputer</span>
                                  {isBordirActive && <span className="text-[10px] bg-blue-500 text-white font-black px-1.5 rounded-full">AKTIF</span>}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleUpdateItem(item.id, {
                                    embroideryType: isBordirActive ? 'Tanpa Bordir' : 'Bordir Komputer Dada'
                                  })}
                                  className={`px-3 py-1 text-xs font-bold rounded-lg border transition-all ${
                                    isBordirActive
                                      ? 'bg-blue-500 text-white border-blue-400 shadow-sm'
                                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                                  }`}
                                >
                                  {isBordirActive ? 'ON' : 'OFF'}
                                </button>
                              </div>

                              {isBordirActive && (
                                <div className="space-y-2 pt-1 animate-fadeIn">
                                  <div className="flex flex-wrap gap-1 text-[10px]">
                                    {['Bordir Komputer Dada', 'Bordir Komputer Lengan', 'Bordir Punggung', 'Bordir Bendera/Patch'].map((p) => (
                                      <button
                                        key={p}
                                        type="button"
                                        onClick={() => handleUpdateItem(item.id, { embroideryType: p })}
                                        className={`px-2 py-0.5 rounded border transition-colors ${
                                          item.embroideryType === p
                                            ? 'bg-blue-500 text-white font-bold border-blue-400'
                                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-blue-500/50'
                                        }`}
                                      >
                                        {p}
                                      </button>
                                    ))}
                                  </div>
                                  <input
                                    type="text"
                                    placeholder="Detail Spesifikasi Bordir"
                                    value={item.embroideryType}
                                    onChange={(e) => handleUpdateItem(item.id, { embroideryType: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 text-white text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* 3. MENU CEPAT SIZE S - 5XL (HIGHLY RESPONSIVE & EASY CLICKS) */}
                        <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-800 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                            <label className="text-[11px] font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                              <Ruler className="w-3.5 h-3.5" />
                              Rincian Ukuran Produk (S s/d 5XL):
                            </label>
                            <div className="flex items-center gap-3">
                              <span className="text-xs text-slate-300 font-mono">
                                Total Pcs dari Ukuran: <strong className="text-amber-300 font-bold text-sm">{totalSizeQty} Pcs</strong>
                              </span>
                            </div>
                          </div>

                          {/* Standard Size Cards (S to 5XL) */}
                          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                            {STANDARD_SIZES.map((sz) => {
                              const currentVal = item.sizes?.[sz] || 0;
                              const isActive = currentVal > 0;

                              return (
                                <div 
                                  key={sz} 
                                  className={`p-2 rounded-xl border transition-all flex flex-col justify-between ${
                                    isActive 
                                      ? 'bg-amber-500/10 border-amber-500/50 shadow-sm' 
                                      : 'bg-slate-950 border-slate-800'
                                  }`}
                                >
                                  <div className="flex items-center justify-between mb-1.5">
                                    <span className={`text-xs font-mono font-bold ${isActive ? 'text-amber-300' : 'text-slate-400'}`}>
                                      {sz}
                                    </span>
                                    {isActive && (
                                      <span className="bg-amber-500 text-slate-950 text-[10px] font-black px-1.5 rounded-full">
                                        {currentVal}
                                      </span>
                                    )}
                                  </div>

                                  {/* Quick Stepper (- / +) */}
                                  <div className="flex items-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleSizeQtyChange(item.id, sz, Math.max(0, currentVal - 1))}
                                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded flex items-center justify-center font-bold text-xs shrink-0"
                                      title={`Kurangi 1 ${sz}`}
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <input
                                      type="number"
                                      min={0}
                                      placeholder="0"
                                      value={item.sizes?.[sz] !== undefined && item.sizes[sz] > 0 ? item.sizes[sz] : ''}
                                      onChange={(e) => {
                                        const val = parseInt(e.target.value) || 0;
                                        handleSizeQtyChange(item.id, sz, val);
                                      }}
                                      className="w-full bg-slate-900 border border-slate-700 text-amber-300 text-xs font-mono font-bold text-center rounded py-1 focus:outline-none focus:border-amber-500"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleSizeQtyChange(item.id, sz, currentVal + 1)}
                                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded flex items-center justify-center font-bold text-xs shrink-0"
                                      title={`Tambah 1 ${sz}`}
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>

                                  {/* Quick Increment Pill */}
                                  <div className="flex items-center justify-center gap-1 mt-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSizeQtyChange(item.id, sz, currentVal + 5)}
                                      className="text-[9px] font-mono bg-slate-900 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 px-1 py-0.5 rounded border border-slate-800"
                                    >
                                      +5
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSizeQtyChange(item.id, sz, currentVal + 10)}
                                      className="text-[9px] font-mono bg-slate-900 hover:bg-amber-500/20 text-slate-400 hover:text-amber-300 px-1 py-0.5 rounded border border-slate-800"
                                    >
                                      +10
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Custom Sizes Active List */}
                          {customSizesInItem.length > 0 && (
                            <div className="pt-2 border-t border-slate-800/80 space-y-2">
                              <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1">
                                <Check className="w-3.5 h-3.5 text-amber-400" /> Ukuran Khusus Tambahan:
                              </span>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {customSizesInItem.map((sz) => (
                                  <div key={sz} className="bg-amber-500/10 border border-amber-500/30 p-2 rounded-xl flex items-center justify-between gap-2 shadow-sm">
                                    <div className="flex-1 min-w-0">
                                      <span className="block text-[11px] font-mono font-bold text-amber-300 truncate" title={sz}>
                                        {sz}
                                      </span>
                                      <div className="flex items-center gap-1 mt-1">
                                        <input
                                          type="number"
                                          min={0}
                                          placeholder="0"
                                          value={item.sizes?.[sz] !== undefined ? item.sizes[sz] : ''}
                                          onChange={(e) => {
                                            const val = parseInt(e.target.value) || 0;
                                            handleSizeQtyChange(item.id, sz, val);
                                          }}
                                          className="w-16 bg-slate-900 border border-amber-500/40 text-amber-300 text-xs font-mono font-bold text-center rounded py-0.5 focus:outline-none focus:border-amber-400"
                                        />
                                        <span className="text-[10px] text-slate-400 font-medium">pcs</span>
                                      </div>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setItems(prev => prev.map(it => {
                                          if (it.id !== item.id) return it;
                                          const newSizes = { ...it.sizes };
                                          delete newSizes[sz];
                                          const totalQty = Object.values(newSizes).reduce<number>((s, v) => s + Number(v || 0), 0);
                                          const finalQty = totalQty > 0 ? totalQty : it.qty;
                                          return {
                                            ...it,
                                            sizes: newSizes,
                                            qty: finalQty,
                                            totalPrice: finalQty * it.unitPrice
                                          };
                                        }));
                                      }}
                                      className="p-1 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                                      title={`Hapus ukuran khusus ${sz}`}
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Custom Size Input Row & Suggestions */}
                          <div className="pt-2 border-t border-slate-800/80 space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[11px] font-semibold text-slate-300 shrink-0">Tambah Ukuran Khusus:</span>
                              <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                                <input
                                  type="text"
                                  placeholder="Misal: 6XL, All Size, XXS, 7XL, Jumbo"
                                  value={customSizeInput[item.id] || ''}
                                  onChange={(e) => setCustomSizeInput(prev => ({ ...prev, [item.id]: e.target.value }))}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleAddCustomSize(item.id);
                                    }
                                  }}
                                  className="bg-slate-950 border border-slate-700 text-xs text-white rounded-lg px-2.5 py-1.5 w-full focus:outline-none focus:border-amber-500 font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAddCustomSize(item.id)}
                                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold rounded-lg transition-colors flex items-center gap-1 shrink-0"
                                >
                                  <Plus className="w-3.5 h-3.5" /> Tambah
                                </button>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                              <span className="text-slate-500 font-medium">Klik Cepat:</span>
                              {['6XL', '7XL', 'ALL SIZE', 'XXS', 'FREE SIZE', 'JUMBO', 'KIDS 2'].map((quickSz) => (
                                <button
                                  key={quickSz}
                                  type="button"
                                  onClick={() => handleAddCustomSize(item.id, quickSz)}
                                  className="px-2 py-0.5 bg-slate-950 hover:bg-amber-500/20 hover:text-amber-300 text-slate-400 border border-slate-800 rounded font-mono font-medium transition-colors"
                                >
                                  + {quickSz}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* 4. TOTAL QTY (PCS) & HARGA SATUAN (RP) */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900/60 p-3 rounded-xl border border-slate-800">
                          <div>
                            <label className="block text-[11px] font-bold text-amber-400 mb-1">
                              Total Qty Order (Pcs)
                            </label>
                            <input
                              type="number"
                              min={0}
                              placeholder="0"
                              value={item.qty > 0 ? item.qty : ''}
                              onChange={(e) => handleUpdateItem(item.id, { qty: Number(e.target.value) })}
                              className="w-full bg-slate-950 border border-slate-700 text-amber-300 font-bold text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                            />
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              *Otomatis terisi dari subtotal ukuran
                            </p>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-300 mb-1">
                              Harga Satuan (Rp)
                            </label>
                            <input
                              type="number"
                              min={0}
                              placeholder="0"
                              value={item.unitPrice > 0 ? item.unitPrice : ''}
                              onChange={(e) => handleUpdateItem(item.id, { unitPrice: Number(e.target.value) })}
                              className="w-full bg-slate-950 border border-slate-700 text-white font-bold text-xs rounded px-2.5 py-1.5 focus:outline-none focus:border-amber-500"
                            />
                            <p className="text-[10px] text-slate-400 mt-0.5">
                              Pcs × Harga Satuan
                            </p>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-slate-400 mb-1">
                              Subtotal Item Harga
                            </label>
                            <div className="w-full bg-slate-950 border border-slate-800 text-amber-400 font-black text-sm rounded px-2.5 py-1.5">
                              {formatIDR(item.totalPrice)}
                            </div>
                          </div>
                        </div>

                      </div>
                    );
                  })}
                </div>
              </div>

              {/* REVISI 2: ATTACHMENTS - GANTI & HAPUS GAMBAR */}
              <div className="space-y-3 bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-emerald-400" />
                      Attachment Desain (PNG Final & Logo)
                    </h3>
                    <p className="text-xs text-slate-400">Upload gambar desain. Jika salah upload, Anda dapat mengganti atau menghapusnya kapan saja.</p>
                  </div>
                  {isUploading && (
                    <span className="text-xs text-amber-400 animate-pulse font-medium">Mengunggah ke Storage...</span>
                  )}
                </div>

                <div className="flex flex-wrap gap-3">
                  <label className="cursor-pointer bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-2 transition-all active:scale-95">
                    <Upload className="w-4 h-4 text-emerald-400" />
                    <span>Upload PNG Design Final</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => handleFileUpload(e, 'PNG_FINAL')}
                      className="hidden"
                    />
                  </label>

                  <label className="cursor-pointer bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold px-3.5 py-2 rounded-xl flex items-center gap-2 transition-all active:scale-95">
                    <Upload className="w-4 h-4 text-blue-400" />
                    <span>Upload PNG Logo Satuan</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => handleFileUpload(e, 'LOGO_SATUAN')}
                      className="hidden"
                    />
                  </label>
                </div>

                {attachments.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                    {attachments.map(att => (
                      <div key={att.id} className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2 relative group">
                        
                        {/* Image Container with Hover Actions */}
                        <div className="relative h-32 w-full bg-slate-950 rounded-lg overflow-hidden border border-slate-800 flex items-center justify-center">
                          <img src={att.fileUrl} alt={att.fileName} className="h-full w-full object-contain" />
                          
                          <button
                            type="button"
                            onClick={() => setPreviewImage(att.fileUrl)}
                            className="absolute top-2 left-2 p-1.5 bg-slate-900/80 hover:bg-slate-900 text-white rounded-lg text-xs"
                            title="Lihat Gambar"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          <span className="absolute top-2 right-2 text-[10px] bg-amber-500/90 text-slate-950 font-black px-2 py-0.5 rounded shadow">
                            {att.type}
                          </span>
                        </div>

                        <div className="font-semibold text-white text-xs truncate" title={att.fileName}>
                          {att.fileName}
                        </div>

                        {/* Action Buttons: Ganti & Hapus */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                          <label className="cursor-pointer px-2.5 py-1 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 border border-blue-500/40 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors">
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Ganti File</span>
                            <input
                              type="file"
                              accept="image/png,image/jpeg"
                              onChange={(e) => handleReplaceFile(e, att.id)}
                              className="hidden"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => handleRemoveAttachment(att.id)}
                            className="px-2.5 py-1 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </div>

                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Total Summary */}
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 flex items-center justify-between">
                <div>
                  <div className="text-xs text-slate-400">Total Nominal Penawaran:</div>
                  <div className="text-2xl font-black text-amber-400">{formatIDR(totalSellingPrice)}</div>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-slate-300 hover:bg-slate-800 text-sm font-medium"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-lg transition-colors flex items-center gap-1.5"
                  >
                    <Check className="w-4 h-4" />
                    <span>{editingProjectId ? 'Simpan Perubahan' : 'Simpan Quotation'}</span>
                  </button>
                </div>
              </div>

            </form>

          </div>
        </div>
      )}

      {/* Image Preview Enlarge Modal */}
      {previewImage && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-4xl w-full bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col items-center">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-4 right-4 p-2 bg-slate-800 hover:bg-slate-700 text-white rounded-full"
            >
              <X className="w-5 h-5" />
            </button>
            <img src={previewImage} alt="Preview" className="max-h-[80vh] w-auto object-contain rounded-lg" />
          </div>
        </div>
      )}

    </div>
  );
};
