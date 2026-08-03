import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { SPK, Project, SPKItem } from '../types';
import { 
  ClipboardList, 
  Plus, 
  Send, 
  CheckCircle, 
  Clock, 
  Printer, 
  ShieldAlert,
  ExternalLink,
  MessageSquare,
  X,
  Eye,
  FileCheck,
  DollarSign,
  Pencil,
  Trash2,
  Boxes,
  ZoomIn
} from 'lucide-react';
import { downloadSPKPDF, getSPKShareableUrl, generateSPKPDFDataUri } from '../utils/spkPdf';
import { ProjectClosingModal } from './ProjectClosingModal';
import { ImageZoomModal, ImageZoomItem } from './ImageZoomModal';
import { sendVendorSPKWA, getFonnteSettings } from '../utils/fonnte';

interface EditableSPKItem {
  selected: boolean;
  productName: string;
  qty: number;
  material: string;
  color?: string;
  furing?: boolean;
  sizes: { [sizeName: string]: number };
  sablonType: string;
  embroideryType: string;
  ratePerPcs: number;
  totalBudget: number;
  notes?: string;
}

export const SPKModule: React.FC = () => {
  const { 
    spks, 
    projects, 
    vendors, 
    bankAccounts,
    userRole, 
    currentUser,
    activeVendorId, 
    createSPK, 
    updateSPK,
    deleteSPK,
    updateSPKStatus,
    recordSPKPayment,
    getAccountBalance,
    companyProfile
  } = useERP();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSPK, setEditingSPK] = useState<SPK | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [deadline, setDeadline] = useState('');
  const [notes, setNotes] = useState('');
  const [previewingSPK, setPreviewingSPK] = useState<SPK | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'Pending' | 'In Progress' | 'Completed'>('all');
  const [adminVendorFilter, setAdminVendorFilter] = useState<string>('all');
  
  const [selectedItemsState, setSelectedItemsState] = useState<EditableSPKItem[]>([]);
  const [globalRateInput, setGlobalRateInput] = useState<number>(30000);
  const [closingTarget, setClosingTarget] = useState<{ projectId: string; spkId: string } | null>(null);

  // Image Zoom Modal State
  const [zoomImages, setZoomImages] = useState<ImageZoomItem[] | null>(null);
  const [zoomIndex, setZoomIndex] = useState<number>(0);

  // SPK Vendor Payment Modal State
  const [paymentModalSPK, setPaymentModalSPK] = useState<SPK | null>(null);
  const [payAmount, setPayAmount] = useState<number>(0);
  const [payAccount, setPayAccount] = useState<string>('Bank BCA Utama');
  const [payDate, setPayDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [payNotes, setPayNotes] = useState<string>('');
  const [payAttachmentUrl, setPayAttachmentUrl] = useState<string>('');

  const isAdmin = userRole === 'Owner' || userRole === 'Finance';

  const openPaymentModal = (spk: SPK) => {
    const unpaid = (spk.totalBudget || 0) - (spk.paidAmount || 0);
    setPaymentModalSPK(spk);
    setPayAmount(unpaid > 0 ? unpaid : 0);
    setPayAccount('Bank BCA Utama');
    setPayDate(new Date().toISOString().split('T')[0]);
    setPayNotes(`Pembayaran Upah Vendor SPK ${spk.spkNo} (${spk.vendorName})`);
    setPayAttachmentUrl('');
  };

  const handlePayFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) { // 1MB limit
      alert('Ukuran file bukti bayar / kwitansi vendor melebihi batas 1MB! Silakan pilih foto dengan ukuran lebih kecil.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setPayAttachmentUrl(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handlePaymentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalSPK || payAmount <= 0) {
      alert('Masukkan jumlah nominal pembayaran vendor yang valid!');
      return;
    }

    const currentBal = getAccountBalance(payAccount);
    if (currentBal < payAmount) {
      alert(`Saldo ${payAccount} tidak mencukupi untuk pembayaran vendor! Tersedia: ${formatIDR(currentBal)}, Dibutuhkan: ${formatIDR(payAmount)}`);
      return;
    }

    recordSPKPayment(paymentModalSPK.id, payAmount, payAccount, payDate, payNotes, payAttachmentUrl);
    setPaymentModalSPK(null);
    setPayAttachmentUrl('');
  };

  const formatIDR = (val: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(val);
  };

  // Find linked vendor object for currently logged in user
  const currentVendorObj = vendors.find(v => 
    (currentUser?.vendorId && v.id === currentUser.vendorId) ||
    (activeVendorId && v.id === activeVendorId) ||
    (currentUser?.name && v.name.toLowerCase().trim() === currentUser.name.toLowerCase().trim())
  );

  // Filter SPKs based on user role and multi-vendor privacy rules
  const visibleSPKs = isAdmin 
    ? (adminVendorFilter === 'all' ? spks : spks.filter(s => s.vendorId === adminVendorFilter))
    : spks.filter(s => {
        // Direct vendor ID match from user profile or active state
        if (currentUser?.vendorId && s.vendorId === currentUser.vendorId) return true;
        if (currentVendorObj && (s.vendorId === currentVendorObj.id || s.vendorName.toLowerCase().trim() === currentVendorObj.name.toLowerCase().trim())) return true;
        // Fallback match by vendor name or user name
        if (currentUser?.name) {
          const uName = currentUser.name.toLowerCase().trim();
          const vName = s.vendorName.toLowerCase().trim();
          if (vName === uName || vName.includes(uName) || uName.includes(vName)) return true;
        }
        return false;
      });

  const filteredSPKs = visibleSPKs.filter(s => {
    if (statusFilter === 'all') return true;
    return s.status === statusFilter;
  });

  const handleOpenCreateModal = () => {
    setEditingSPK(null);
    setSelectedProjectId('');
    setSelectedVendorId('');
    setDeadline('');
    setNotes('');
    setSelectedItemsState([]);
    setGlobalRateInput(30000);
    setIsModalOpen(true);
  };

  const handleEditSPK = (spk: SPK) => {
    setEditingSPK(spk);
    setSelectedProjectId(spk.projectId);
    setSelectedVendorId(spk.vendorId);
    setDeadline(spk.deadline);
    setNotes(spk.notes);

    const proj = projects.find(p => p.id === spk.projectId);
    if (proj) {
      const items: EditableSPKItem[] = proj.items.map(pItem => {
        const existing = spk.items.find(i => i.productName === pItem.productName);
        if (existing) {
          const rate = existing.ratePerPcs || spk.ratePerPcs || 30000;
          return {
            selected: true,
            productName: existing.productName,
            qty: existing.qty,
            material: existing.material,
            sizes: existing.sizes || pItem.sizes || {},
            sablonType: existing.sablonType || pItem.sablonType || '',
            embroideryType: existing.embroideryType || pItem.embroideryType || '',
            ratePerPcs: rate,
            totalBudget: existing.totalBudget || (existing.qty * rate),
          };
        } else {
          return {
            selected: false,
            productName: pItem.productName,
            qty: pItem.qty,
            material: pItem.material,
            color: pItem.color,
            furing: pItem.furing,
            sizes: pItem.sizes || {},
            sablonType: pItem.sablonType || '',
            embroideryType: pItem.embroideryType || '',
            ratePerPcs: 30000,
            totalBudget: pItem.qty * 30000,
            notes: pItem.notes
          };
        }
      });
      setSelectedItemsState(items);
    } else {
      setSelectedItemsState(spk.items.map(i => ({
        selected: true,
        productName: i.productName,
        qty: i.qty,
        material: i.material,
        color: i.color,
        furing: i.furing,
        sizes: i.sizes || {},
        sablonType: i.sablonType || '',
        embroideryType: i.embroideryType || '',
        ratePerPcs: i.ratePerPcs || spk.ratePerPcs || 30000,
        totalBudget: i.totalBudget || (i.qty * (i.ratePerPcs || spk.ratePerPcs || 30000)),
        notes: i.notes
      })));
    }
    setIsModalOpen(true);
  };

  const handleDeleteSPK = async (spk: SPK) => {
    if (window.confirm(`Apakah Anda yakin ingin menghapus dokumen SPK ${spk.spkNo} (${spk.vendorName})?`)) {
      await deleteSPK(spk.id);
    }
  };

  const handleSelectProject = (pId: string) => {
    setSelectedProjectId(pId);
    const proj = projects.find(p => p.id === pId);
    if (proj) {
      setDeadline(proj.deadline || '');
      const defaultRate = 30000;
      const items: EditableSPKItem[] = proj.items.map(item => ({
        selected: true,
        productName: item.productName,
        qty: item.qty,
        material: item.material,
        color: item.color,
        furing: item.furing,
        sizes: item.sizes || {},
        sablonType: item.sablonType || '',
        embroideryType: item.embroideryType || '',
        ratePerPcs: defaultRate,
        totalBudget: item.qty * defaultRate,
        notes: item.notes
      }));
      setSelectedItemsState(items);
    } else {
      setSelectedItemsState([]);
    }
  };

  const toggleItemSelection = (index: number) => {
    setSelectedItemsState(prev => prev.map((item, i) => {
      if (i === index) {
        return { ...item, selected: !item.selected };
      }
      return item;
    }));
  };

  const updateItemQty = (index: number, newQty: number) => {
    setSelectedItemsState(prev => prev.map((item, i) => {
      if (i === index) {
        const q = Math.max(0, newQty);
        return { ...item, qty: q, totalBudget: q * item.ratePerPcs };
      }
      return item;
    }));
  };

  const updateItemRate = (index: number, newRate: number) => {
    setSelectedItemsState(prev => prev.map((item, i) => {
      if (i === index) {
        const r = Math.max(0, newRate);
        return { ...item, ratePerPcs: r, totalBudget: item.qty * r };
      }
      return item;
    }));
  };

  const applyGlobalRate = (rate: number) => {
    setGlobalRateInput(rate);
    setSelectedItemsState(prev => prev.map(item => ({
      ...item,
      ratePerPcs: rate,
      totalBudget: item.qty * rate,
    })));
  };

  const handleSaveSPKSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const proj = projects.find(p => p.id === selectedProjectId);
    const vendor = vendors.find(v => v.id === selectedVendorId);

    if (!proj || !vendor) {
      alert('Pilih Project dan Vendor yang valid!');
      return;
    }

    const activeItems = selectedItemsState.filter(i => i.selected && i.qty > 0);
    if (activeItems.length === 0) {
      alert('Pilih minimal 1 item produk dengan Qty > 0 untuk dikerjakan oleh vendor ini!');
      return;
    }

    const totalBudget = activeItems.reduce((sum, item) => sum + item.totalBudget, 0);
    const totalQty = activeItems.reduce((sum, item) => sum + item.qty, 0);
    const avgRatePerPcs = totalQty > 0 ? Math.round(totalBudget / totalQty) : 0;

    const spkItems: SPKItem[] = activeItems.map(item => ({
      productName: item.productName,
      qty: item.qty,
      material: item.material,
      color: item.color,
      furing: item.furing,
      sizes: item.sizes,
      sablonType: item.sablonType,
      embroideryType: item.embroideryType,
      ratePerPcs: item.ratePerPcs,
      totalBudget: item.totalBudget,
      notes: item.notes
    }));

    if (editingSPK) {
      await updateSPK(editingSPK.id, {
        projectId: proj.id,
        projectName: proj.projectName,
        vendorId: vendor.id,
        vendorName: vendor.name,
        vendorType: vendor.type,
        deadline: deadline || proj.deadline,
        notes: notes || `Harap dikerjakan presisi sesuai spesifikasi project ${proj.projectName}.`,
        ratePerPcs: avgRatePerPcs,
        totalBudget: totalBudget,
        items: spkItems,
      });
    } else {
      const created = createSPK({
        projectId: proj.id,
        projectName: proj.projectName,
        vendorId: vendor.id,
        vendorName: vendor.name,
        vendorType: vendor.type,
        deadline: deadline || proj.deadline,
        notes: notes || `Harap dikerjakan presisi sesuai spesifikasi project ${proj.projectName}.`,
        status: 'In Progress',
        ratePerPcs: avgRatePerPcs,
        totalBudget: totalBudget,
        paidAmount: 0,
        paymentStatus: 'Belum Dibayar',
        items: spkItems,
        attachments: proj.attachments || [],
      });

      // AUTO SEND SPK VIA FONNTE TO VENDOR (Berdasarkan Konfigurasi Global & Toggle Per Vendor)
      const settings = getFonnteSettings();
      const isVendorAllowed = (vendor.autoNotificationEnabled !== false) && (settings.vendorAutoNotifyMap?.[vendor.id] !== false);

      if (settings.autoSendVendorSPK !== false && isVendorAllowed && vendor.phone) {
        sendVendorSPKWA(
          {
            spkNo: created.spkNo,
            projectName: created.projectName,
            vendorName: created.vendorName,
            vendorType: created.vendorType,
            deadline: created.deadline,
            notes: created.notes,
            pdfUrl: created.pdfUrl,
            items: created.items
          },
          vendor.phone,
          false // Background auto-trigger without popup
        ).then(res => {
          if (res.success) {
            console.log(`Auto SPK WA berhasil terkirim ke vendor ${vendor.name} (${vendor.phone})`);
          } else {
            console.warn(`Auto SPK WA ke vendor ${vendor.name} gagal: ${res.message}`);
          }
        }).catch(err => {
          console.error('Auto SPK WA error:', err);
        });
      }
    }

    setIsModalOpen(false);
    setEditingSPK(null);
    setSelectedProjectId('');
    setSelectedVendorId('');
    setNotes('');
  };

  // Manual trigger kirim SPK WA ke Vendor via Fonnte / WA Direct
  const handleSendVendorWA = async (spk: SPK) => {
    const vendor = vendors.find(v => v.id === spk.vendorId);
    const phone = vendor?.phone || '';
    if (!phone) {
      alert('Nomor HP vendor tidak terdaftar/kosong!');
      return;
    }

    const res = await sendVendorSPKWA(
      {
        spkNo: spk.spkNo,
        projectName: spk.projectName,
        vendorName: spk.vendorName,
        vendorType: spk.vendorType,
        deadline: spk.deadline,
        notes: spk.notes,
        pdfUrl: spk.pdfUrl,
        items: spk.items
      },
      phone,
      true // fallback ke wa.me jika token Fonnte tidak diisi
    );

    if (res.success) {
      alert(`Berhasil mengirim pesan WA SPK ke ${spk.vendorName} via Fonnte Gateway!`);
    }
  };

  // Generate WhatsApp Notification Link with SPK PDF Link
  const getWhatsAppLink = (spk: SPK) => {
    const vendor = vendors.find(v => v.id === spk.vendorId);
    const phone = vendor?.phone?.replace(/[^0-9]/g, '') || '6281234567890';
    const spkLink = spk.pdfUrl || getSPKShareableUrl(spk);

    const message = encodeURIComponent(
      `*NOTIFIKASI SPK BARU - SAVZ.OFC*\n\n` +
      `Halo *${spk.vendorName}*,\n` +
      `Anda menerima Surat Perintah Kerja (SPK) baru:\n\n` +
      `*No SPK:* ${spk.spkNo}\n` +
      `*Nama Project:* ${spk.projectName}\n` +
      `*Deadline:* ${spk.deadline}\n\n` +
      `*Catatan Instruksi:* ${spk.notes}\n\n` +
      `*Link Dokumen PDF SPK (Database):*\n${spkLink}\n\n` +
      `Silakan klik link di atas untuk langsung melihat & mengunduh PDF SPK lengkap. Terima kasih!`
    );

    return `https://wa.me/${phone}?text=${message}`;
  };

  // Print PDF SPK
  const generateSPKPDF = (spk: SPK) => {
    downloadSPKPDF(spk);
  };

  return (
    <div className="space-y-6">
      
      {/* Module Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-amber-400" />
            Surat Perintah Kerja (SPK Vendor)
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Instruksi kerja resmi untuk Vendor Jahit, Vendor Bordir, dan Workshop Sablon. <span className="text-amber-400 font-semibold">(Harga Customer Terproteksi)</span>.
          </p>
        </div>

        {(userRole === 'Owner' || userRole === 'Finance') && (
          <button
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm shadow-md"
          >
            <Plus className="w-4 h-4" />
            <span>Terbitkan SPK Baru</span>
          </button>
        )}
      </div>

      {/* Vendor Wallet / Financial Summary Banner */}
      {!isAdmin ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-900 border border-emerald-500/30 text-slate-300 text-xs shadow-lg flex items-center justify-between">
            <div>
              <span className="text-[11px] text-emerald-400 font-bold block mb-1 uppercase tracking-wider">
                Total Nilai Pekerjaan SPK
              </span>
              <span className="text-xl font-bold text-white">
                {formatIDR(visibleSPKs.reduce((sum, s) => sum + (s.totalBudget || 0), 0))}
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {visibleSPKs.length} dokumen SPK atas nama {currentVendorObj?.name || currentUser?.name}
              </p>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20">
              <DollarSign className="w-6 h-6" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-blue-500/30 text-slate-300 text-xs shadow-lg flex items-center justify-between">
            <div>
              <span className="text-[11px] text-blue-400 font-bold block mb-1 uppercase tracking-wider">
                Sudah Dibayar / Dicairkan
              </span>
              <span className="text-xl font-bold text-emerald-400">
                {formatIDR(visibleSPKs.reduce((sum, s) => sum + (s.paidAmount || 0), 0))}
              </span>
              <p className="text-[10px] text-slate-400 mt-0.5">
                Transfer masuk dari Keuangan Konveksi
              </p>
            </div>
            <div className="p-3 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20">
              <CheckCircle className="w-6 h-6" />
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-amber-500/30 text-slate-300 text-xs shadow-lg flex items-center justify-between">
            <div>
              <span className="text-[11px] text-amber-400 font-bold block mb-1 uppercase tracking-wider">
                Sisa Tagihan di Konveksi
              </span>
              <span className="text-xl font-bold text-amber-300">
                {formatIDR(
                  visibleSPKs.reduce((sum, s) => sum + (s.totalBudget || 0), 0) -
                  visibleSPKs.reduce((sum, s) => sum + (s.paidAmount || 0), 0)
                )}
              </span>
              <p className="text-[10px] text-amber-400/80 mt-0.5">
                🔒 Terproteksi & Rahasia (Hanya Akun Anda)
              </p>
            </div>
            <div className="p-3 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20">
              <ShieldAlert className="w-6 h-6" />
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-slate-300 text-xs flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <DollarSign className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-white text-sm block">
                Total Budget Ongkos Vendor SPK Disetujui: {formatIDR(visibleSPKs.reduce((sum, s) => sum + (s.totalBudget || 0), 0))}
              </span>
              <p className="text-[11px] text-slate-400">
                Terhubung otomatis ke perhitungan HPP & Laba Rugi Realtime (Biaya Tenaga Kerja / Vendor)
              </p>
            </div>
          </div>
          <span className="text-xs bg-slate-800 text-slate-300 px-3 py-1 rounded-full font-mono border border-slate-700">
            {visibleSPKs.length} SPK Active
          </span>
        </div>
      )}

      {/* SPK Table List */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        
        {/* Table Header, Vendor Filter (Owner View), & Status Filter Tabs */}
        <div className="p-4 border-b border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/60">
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="text-sm font-bold text-white flex items-center gap-2">
              <span>Daftar SPK Terbit ({filteredSPKs.length})</span>
            </div>

            {/* Owner/Finance Multi-Vendor Filter Dropdown */}
            {isAdmin && (
              <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800 text-xs">
                <span className="text-slate-400 font-semibold">Filter Vendor:</span>
                <select
                  value={adminVendorFilter}
                  onChange={(e) => setAdminVendorFilter(e.target.value)}
                  className="bg-slate-900 text-amber-300 font-bold px-2.5 py-1 rounded-lg border border-slate-700 focus:outline-none focus:border-amber-400 cursor-pointer"
                >
                  <option value="all">Semua Vendor ({spks.length} SPK Total)</option>
                  {vendors.map(v => {
                    const count = spks.filter(s => s.vendorId === v.id || s.vendorName.toLowerCase().trim() === v.name.toLowerCase().trim()).length;
                    return (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.type}) — {count} SPK
                      </option>
                    );
                  })}
                </select>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                statusFilter === 'all'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Semua ({visibleSPKs.length})
            </button>
            <button
              onClick={() => setStatusFilter('Pending')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                statusFilter === 'Pending'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Pending ({visibleSPKs.filter(s => s.status === 'Pending').length})
            </button>
            <button
              onClick={() => setStatusFilter('In Progress')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                statusFilter === 'In Progress'
                  ? 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              In Progress ({visibleSPKs.filter(s => s.status === 'In Progress').length})
            </button>
            <button
              onClick={() => setStatusFilter('Completed')}
              className={`px-3 py-1 rounded-lg font-semibold transition-all ${
                statusFilter === 'Completed'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Selesai ({visibleSPKs.filter(s => s.status === 'Completed').length})
            </button>
          </div>
        </div>

        {/* Mobile Card List View (Visible on Mobile Devices) */}
        <div className="block md:hidden divide-y divide-slate-800/80">
          {filteredSPKs.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-400">
              <ClipboardList className="w-8 h-8 text-slate-600 mx-auto mb-2" />
              <p className="font-semibold text-slate-300">
                {!isAdmin
                  ? `Belum ada dokumen SPK yang ditujukan untuk vendor "${currentVendorObj?.name || currentUser?.name || 'Anda'}".`
                  : `Tidak ditemukan dokumen SPK untuk kriteria filter ini.`}
              </p>
            </div>
          ) : (
            filteredSPKs.map((spk) => (
              <div key={spk.id} className="p-4 space-y-3 bg-slate-900/90 border-b border-slate-800">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-black text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-md">
                      {spk.spkNo}
                    </span>
                    <h3 className="font-extrabold text-white text-base mt-1.5 leading-snug">
                      {spk.projectName}
                    </h3>
                    <p className="text-xs text-slate-300 font-medium">
                      Vendor: <strong className="text-amber-300">{spk.vendorName}</strong> ({spk.vendorType})
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    {userRole === 'Owner' ? (
                      <select
                        value={spk.status}
                        onChange={(e) => {
                          const newStatus = e.target.value as any;
                          if (newStatus === 'Completed') {
                            setClosingTarget({ projectId: spk.projectId, spkId: spk.id });
                          } else {
                            updateSPKStatus(spk.id, newStatus);
                          }
                        }}
                        className={`text-xs font-bold px-2.5 py-1.5 rounded-full border cursor-pointer focus:outline-none ${
                          spk.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                          spk.status === 'In Progress' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                          'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        }`}
                      >
                        <option value="Pending" className="bg-slate-900 text-white">Pending</option>
                        <option value="In Progress" className="bg-slate-900 text-white">In Progress</option>
                        <option value="Completed" className="bg-slate-900 text-white">Selesai</option>
                      </select>
                    ) : (
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full border inline-block ${
                        spk.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                        spk.status === 'In Progress' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                        'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      }`}>
                        {spk.status}
                      </span>
                    )}
                  </div>
                </div>

                {/* Specs & Items */}
                <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs space-y-1">
                  <div className="text-slate-300 font-semibold">
                    {spk.items.map(i => `${i.productName} (${i.qty} pcs)`).join(', ')}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Material: {spk.items.map(i => i.material).join(', ')}
                  </div>
                </div>

                {/* Budget, Deadline, & Payment Status */}
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Budget SPK</span>
                    <div className="font-bold text-emerald-400 text-sm">{spk.totalBudget ? formatIDR(spk.totalBudget) : 'Rp 0'}</div>
                    {spk.ratePerPcs && <div className="text-[10px] text-slate-400 font-mono">@{formatIDR(spk.ratePerPcs)}/pcs</div>}
                  </div>

                  <div className="bg-slate-950/60 p-2 rounded-lg border border-slate-800">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold">Deadline & Status</span>
                    <div className="font-medium text-slate-200 mt-0.5">{spk.deadline}</div>
                    <div className="mt-1">
                      {spk.paymentStatus === 'Lunas' ? (
                        <span className="text-[10px] font-bold text-emerald-400">✓ Lunas</span>
                      ) : (spk.paidAmount || 0) > 0 ? (
                        <span className="text-[10px] font-bold text-blue-300">Sebagian ({formatIDR(spk.paidAmount || 0)})</span>
                      ) : (
                        <span className="text-[10px] font-bold text-rose-400">Belum Dibayar</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mobile Touch Action Buttons */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    onClick={() => setPreviewingSPK(spk)}
                    className="flex-1 min-h-[44px] py-2.5 px-3 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Lihat SPK</span>
                  </button>

                  <button
                    onClick={() => generateSPKPDF(spk)}
                    className="min-h-[44px] py-2.5 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Printer className="w-4 h-4" />
                    <span>PDF</span>
                  </button>

                  {isAdmin && (
                    <>
                      <button
                        onClick={() => handleEditSPK(spk)}
                        className="py-2 px-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit SPK</span>
                      </button>
                      <button
                        onClick={() => handleDeleteSPK(spk)}
                        className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Hapus</span>
                      </button>
                    </>
                  )}

                  {isAdmin && spk.paymentStatus !== 'Lunas' && (
                    <button
                      onClick={() => openPaymentModal(spk)}
                      className="w-full min-h-[44px] py-2.5 px-3 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors mt-1"
                    >
                      <DollarSign className="w-4 h-4" />
                      <span>Bayar Vendor / Input Bukti</span>
                    </button>
                  )}

                  {userRole === 'Owner' && (
                    <button
                      onClick={() => handleSendVendorWA(spk)}
                      className="min-h-[44px] py-2.5 px-3 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                      title="Kirim SPK via Fonnte / WhatsApp"
                    >
                      <MessageSquare className="w-4 h-4" />
                      <span>Kirim WA</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs text-slate-400 uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">No SPK</th>
                <th className="px-4 py-3">Nama Project</th>
                <th className="px-4 py-3">Penerima SPK (Vendor)</th>
                <th className="px-4 py-3 text-center">Spesifikasi & Qty</th>
                <th className="px-4 py-3 text-right">Ongkos / Budget</th>
                <th className="px-4 py-3 text-center">Status Pembayaran</th>
                <th className="px-4 py-3 text-center">Target Deadline</th>
                <th className="px-4 py-3 text-center">Status Pengerjaan</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredSPKs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-xs text-slate-400">
                    <ClipboardList className="w-8 h-8 text-slate-600 mx-auto mb-2" />
                    <p className="font-semibold text-slate-300">
                      {!isAdmin
                        ? `Belum ada dokumen SPK yang ditujukan untuk vendor "${currentVendorObj?.name || currentUser?.name || 'Anda'}".`
                        : `Tidak ditemukan dokumen SPK untuk kriteria filter ini.`}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1">
                      {!isAdmin 
                        ? 'Setiap SPK baru yang diterbitkan oleh Owner akan muncul secara otomatis di halaman ini.' 
                        : 'Pilih "Semua Vendor" atau terbitkan SPK baru dari tombol di atas.'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredSPKs.map((spk) => (
                  <tr key={spk.id} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-amber-400">
                      {spk.spkNo}
                    </td>
                    <td className="px-4 py-3 font-bold text-white truncate max-w-[200px]">
                      {spk.projectName}
                    </td>
                    <td className="px-4 py-3 text-slate-300">
                      <div className="font-semibold">{spk.vendorName}</div>
                      <div className="text-xs text-slate-400">Tipe: {spk.vendorType}</div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <div className="text-xs font-medium text-slate-200">
                        {spk.items.map(i => `${i.productName} (${i.qty} pcs)`).join(', ')}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {spk.items.map(i => i.material).join(', ')}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-bold text-emerald-400">
                        {spk.totalBudget ? formatIDR(spk.totalBudget) : 'Rp 0'}
                      </div>
                      {spk.ratePerPcs ? (
                        <div className="text-[10px] text-slate-400 font-mono">
                          @{formatIDR(spk.ratePerPcs)}/pcs
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {spk.paymentStatus === 'Lunas' ? (
                        <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                          <CheckCircle className="w-3 h-3" />
                          <span>Lunas ({formatIDR(spk.paidAmount || 0)})</span>
                        </span>
                      ) : (spk.paidAmount || 0) > 0 ? (
                        <div className="space-y-0.5">
                          <span className="bg-blue-500/20 text-blue-300 border border-blue-500/30 text-[11px] font-bold px-2.5 py-1 rounded-full inline-block">
                            Sebagian ({formatIDR(spk.paidAmount || 0)})
                          </span>
                          <div className="text-[10px] text-amber-400 font-mono font-semibold">
                            Sisa: {formatIDR((spk.totalBudget || 0) - (spk.paidAmount || 0))}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-0.5">
                          <span className="bg-rose-500/20 text-rose-300 border border-rose-500/30 text-[11px] font-bold px-2.5 py-1 rounded-full inline-block">
                            Belum Dibayar
                          </span>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Budget: {formatIDR(spk.totalBudget || 0)}
                          </div>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center font-mono text-xs font-medium text-slate-300">
                      {spk.deadline}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {userRole === 'Owner' ? (
                        <select
                          value={spk.status}
                          onChange={(e) => {
                            const newStatus = e.target.value as any;
                            if (newStatus === 'Completed') {
                              setClosingTarget({ projectId: spk.projectId, spkId: spk.id });
                            } else {
                              updateSPKStatus(spk.id, newStatus);
                            }
                          }}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-full border cursor-pointer focus:outline-none ${
                            spk.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                            spk.status === 'In Progress' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                            'bg-amber-500/20 text-amber-400 border-amber-500/30'
                          }`}
                        >
                          <option value="Pending" className="bg-slate-900 text-white">Pending</option>
                          <option value="In Progress" className="bg-slate-900 text-white">In Progress</option>
                          <option value="Completed" className="bg-slate-900 text-white">Selesai</option>
                        </select>
                      ) : (
                        <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border inline-block ${
                          spk.status === 'Completed' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                          spk.status === 'In Progress' ? 'bg-blue-500/20 text-blue-400 border-blue-500/30' :
                          'bg-amber-500/20 text-amber-400 border-amber-500/30'
                        }`}>
                          {spk.status}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5 whitespace-nowrap">
                      {isAdmin && (
                        <>
                          <button
                            onClick={() => handleEditSPK(spk)}
                            className="px-2.5 py-1 text-xs bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                            title="Edit Rincian SPK"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteSPK(spk)}
                            className="px-2.5 py-1 text-xs bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                            title="Hapus Dokumen SPK"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </>
                      )}

                      {isAdmin && spk.paymentStatus !== 'Lunas' && (
                        <button
                          onClick={() => openPaymentModal(spk)}
                          className="px-2.5 py-1 text-xs bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                          title="Catat Pembayaran / Cairkan Ongkos Vendor"
                        >
                          <DollarSign className="w-3.5 h-3.5" />
                          <span>Bayar Vendor</span>
                        </button>
                      )}
                      {userRole === 'Owner' && (
                        <button
                          onClick={() => setClosingTarget({ projectId: spk.projectId, spkId: spk.id })}
                          className="px-2.5 py-1 text-xs bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                          title="Rekonsiliasi Material & Closing Project"
                        >
                          <FileCheck className="w-3.5 h-3.5" />
                          <span>Cek Biaya & Material</span>
                        </button>
                      )}

                      <button
                        onClick={() => setPreviewingSPK(spk)}
                        className="px-2.5 py-1 text-xs bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                        title="Preview Document SPK Langsung"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>

                      {userRole === 'Owner' && (
                        <button
                          onClick={() => handleSendVendorWA(spk)}
                          className="px-2.5 py-1 text-xs bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                          title="Kirim SPK via Fonnte / Direct WA"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                          <span>WA Vendor</span>
                        </button>
                      )}

                      <button
                        onClick={() => generateSPKPDF(spk)}
                        className="px-2.5 py-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1 transition-colors"
                        title="Download PDF SPK"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit SPK Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden my-8">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-amber-400" />
                <span>{editingSPK ? `Edit SPK: ${editingSPK.spkNo}` : 'Terbitkan SPK ke Vendor'}</span>
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSPKSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Pilih Project SO</label>
                  <select
                    required
                    disabled={!!editingSPK}
                    value={selectedProjectId}
                    onChange={(e) => handleSelectProject(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 disabled:opacity-60"
                  >
                    <option value="">-- Pilih Project --</option>
                    {projects.map(p => {
                      const isDeal = p.salesOrderNo || p.status !== 'Quotation';
                      const dpStatus = p.paidDP > 0 ? 'DP 50%' : 'Tanpa DP (PT)';
                      return (
                        <option key={p.id} value={p.id}>
                          {isDeal ? '✓ [DEAL] ' : '[DRAFT] '} {p.projectName} - {p.customerName} ({dpStatus})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Pilih Vendor Penerima</label>
                  <select
                    required
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                  >
                    <option value="">-- Pilih Vendor --</option>
                    {vendors.map(v => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.type})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Target Deadline Pengerjaan</label>
                <input
                  type="date"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              {/* Rincian Produk & Item Order SPK (Split SPK Support) */}
              {selectedProjectId && selectedItemsState.length > 0 && (
                <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div>
                      <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                        <Boxes className="w-4 h-4 text-amber-400" />
                        Pilih Item Order yang Dikerjakan Vendor Ini
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        Pilih item produk & tentukan tarif khusus vendor ini (Bisa split multi SPK per vendor).
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-auto">
                      <span className="text-[11px] text-slate-400">Set Massal:</span>
                      <button
                        type="button"
                        onClick={() => applyGlobalRate(30000)}
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700"
                      >
                        30rb
                      </button>
                      <button
                        type="button"
                        onClick={() => applyGlobalRate(15000)}
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700"
                      >
                        15rb
                      </button>
                      <button
                        type="button"
                        onClick={() => applyGlobalRate(6000)}
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs rounded border border-slate-700"
                      >
                        6rb
                      </button>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-900 text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="p-2 text-center w-10">Pilih</th>
                          <th className="p-2">Rincian Produk Order</th>
                          <th className="p-2 text-center w-24">Qty (pcs)</th>
                          <th className="p-2 text-right w-36">Ongkos / Pcs (Rp)</th>
                          <th className="p-2 text-right w-36">Subtotal (Rp)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {selectedItemsState.map((item, idx) => (
                          <tr key={idx} className={item.selected ? 'bg-slate-900/60' : 'opacity-50 bg-slate-950'}>
                            <td className="p-2 text-center">
                              <input
                                type="checkbox"
                                checked={item.selected}
                                onChange={() => toggleItemSelection(idx)}
                                className="w-4 h-4 rounded border-slate-700 text-amber-500 focus:ring-amber-500 bg-slate-950 cursor-pointer"
                              />
                            </td>
                            <td className="p-2">
                              <div className="font-bold text-white">{item.productName}</div>
                              <div className="text-[11px] text-slate-400">{item.material}</div>
                            </td>
                            <td className="p-2 text-center">
                              <input
                                type="number"
                                min={0}
                                disabled={!item.selected}
                                value={item.qty}
                                onChange={(e) => updateItemQty(idx, Number(e.target.value))}
                                className="w-20 bg-slate-900 border border-slate-700 text-white rounded px-2 py-1 text-center font-semibold text-xs focus:outline-none focus:border-amber-500 disabled:opacity-40"
                              />
                            </td>
                            <td className="p-2 text-right">
                              <input
                                type="number"
                                min={0}
                                step={500}
                                disabled={!item.selected}
                                value={item.ratePerPcs}
                                onChange={(e) => updateItemRate(idx, Number(e.target.value))}
                                className="w-28 bg-slate-900 border border-slate-700 text-emerald-400 rounded px-2 py-1 text-right font-bold text-xs focus:outline-none focus:border-amber-500 disabled:opacity-40"
                              />
                            </td>
                            <td className="p-2 text-right font-bold text-emerald-400">
                              {formatIDR(item.totalBudget)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Summary Box */}
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 flex flex-wrap items-center justify-between text-xs gap-2">
                    <div className="text-slate-400">
                      Total Item Terpilih: <strong className="text-amber-400">{selectedItemsState.filter(i => i.selected).length} produk</strong>
                      <span className="mx-2">•</span>
                      Total Qty: <strong className="text-white">{selectedItemsState.filter(i => i.selected).reduce((sum, i) => sum + i.qty, 0)} pcs</strong>
                    </div>
                    <div className="text-right">
                      <span className="text-slate-400">Estimasi Total Budget SPK: </span>
                      <strong className="text-emerald-400 font-extrabold text-sm ml-1">
                        {formatIDR(selectedItemsState.filter(i => i.selected).reduce((sum, i) => sum + i.totalBudget, 0))}
                      </strong>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Instruksi & Catatan Khusus Pengerjaan</label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Sambungan reflektif 3M presisi 2 baris, jahit rantai distro."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-300 hover:bg-slate-800 text-sm font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm shadow-md"
                >
                  {editingSPK ? 'Simpan Perubahan SPK' : 'Terbitkan SPK'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SPK PDF Preview Modal */}
      {previewingSPK && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
            
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/80 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-400">
                  <ClipboardList className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white flex items-center gap-2">
                    Preview Document SPK: <span className="text-amber-400">{previewingSPK.spkNo}</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    Project: <strong className="text-white">{previewingSPK.projectName}</strong> | Vendor: <strong className="text-white">{previewingSPK.vendorName}</strong>
                  </p>
                </div>
              </div>

              <button 
                onClick={() => setPreviewingSPK(null)} 
                className="p-1.5 text-slate-400 hover:text-white rounded-lg bg-slate-800/60 hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Action Toolbar */}
            <div className="p-3 bg-slate-950/40 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-2 text-slate-400">
                <FileCheck className="w-4 h-4 text-emerald-400" />
                <span>Format Resmi SAVZ.OFC (Harga customer terproteksi)</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    const link = previewingSPK.pdfUrl || getSPKShareableUrl(previewingSPK);
                    navigator.clipboard.writeText(link);
                    setCopiedLink(true);
                    setTimeout(() => setCopiedLink(false), 2000);
                  }}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg inline-flex items-center gap-1.5 font-medium transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                  <span>{copiedLink ? 'Link Tersalin!' : 'Salin Link SPK'}</span>
                </button>

                <button
                  onClick={() => downloadSPKPDF(previewingSPK)}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg inline-flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Download PDF SPK</span>
                </button>
              </div>
            </div>

            {/* Interactive Document Paper Sheet (Anti-Chrome-Block) */}
            <div className="flex-1 bg-slate-950 p-4 overflow-y-auto min-h-[450px]">
              <div className="bg-white text-slate-900 rounded-xl p-6 sm:p-8 shadow-xl max-w-3xl mx-auto space-y-6 border border-slate-200">
                
                {/* Document Header */}
                <div className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                  <div className="flex items-center gap-3">
                    <img
                      src={companyProfile?.logoUrl || "/savz-logo.jpg"}
                      alt={companyProfile?.companyName || "savz.ofc"}
                      className="w-12 h-12 rounded-xl object-cover border border-slate-300 shrink-0"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <h1 className="text-xl font-black text-slate-950 tracking-wide uppercase">
                        {companyProfile?.companyName || "savz.ofc"} - SURAT PERINTAH KERJA
                      </h1>
                      <p className="text-xs text-amber-700 font-bold mt-0.5">
                        {companyProfile?.tagline || "Your Solution For Every Custom Need"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs font-bold font-mono text-slate-800 bg-slate-100 px-3 py-1 rounded-md border border-slate-300">
                      NO: {previewingSPK.spkNo}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      Tanggal: {previewingSPK.createdAt ? previewingSPK.createdAt.split('T')[0] : new Date().toISOString().split('T')[0]}
                    </div>
                  </div>
                </div>

                {/* Info Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg border border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500 font-semibold block uppercase text-[10px]">Nama Project</span>
                    <strong className="text-sm text-slate-900">{previewingSPK.projectName}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block uppercase text-[10px]">Penerima SPK (Vendor)</span>
                    <strong className="text-sm text-slate-900">{previewingSPK.vendorName} ({previewingSPK.vendorType})</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block uppercase text-[10px]">Target Deadline</span>
                    <strong className="text-amber-700 font-mono text-sm">{previewingSPK.deadline}</strong>
                  </div>
                  <div>
                    <span className="text-slate-500 font-semibold block uppercase text-[10px]">Status Pengerjaan</span>
                    <span className="inline-block bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded font-bold text-[11px]">
                      {previewingSPK.status}
                    </span>
                  </div>
                </div>

                {/* Instructions / Notes */}
                <div className="bg-amber-50 border-l-4 border-amber-500 p-3.5 rounded-r-lg text-xs">
                  <span className="font-bold text-amber-900 block mb-0.5">Instruksi & Catatan Khusus Pengerjaan:</span>
                  <p className="text-amber-950 font-medium leading-relaxed whitespace-pre-line">
                    {previewingSPK.notes || 'Kerjakan presisi sesuai toleransi standar SAVZ.OFC.'}
                  </p>
                </div>

                {/* Specification Table */}
                <div className="space-y-2">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                    Spesifikasi Produk & Material Order
                  </h3>
                  <div className="border border-slate-300 rounded-lg overflow-hidden">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-100 border-b border-slate-300 font-bold text-slate-800">
                        <tr>
                          <th className="p-2.5">Produk & Spesifikasi</th>
                          <th className="p-2.5 text-center">Qty</th>
                          <th className="p-2.5">Rincian Ukuran (Sizes)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {(previewingSPK.items || []).map((item, idx) => {
                          const sizeEntries = Object.entries(item.sizes || {}).filter(([_, q]) => Number(q) > 0);
                          const sizeStr = sizeEntries.length > 0
                            ? sizeEntries.map(([s, q]) => `${s}: ${q}`).join(' | ')
                            : (item.notes || 'Custom Size / Request');

                          return (
                            <tr key={idx} className="hover:bg-slate-50">
                              <td className="p-2.5">
                                <div className="font-bold text-slate-900">{item.productName}</div>
                                <div className="text-[11px] text-slate-600 mt-0.5">
                                  Bahan: <strong className="text-slate-800">{item.material}</strong>
                                  {item.color && <span> | Warna: <strong className="text-slate-800">{item.color}</strong></span>}
                                  <span className="ml-2 font-semibold text-amber-700">
                                    {item.furing ? '[Ada Furing]' : '[Tanpa Furing]'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  Sablon: {item.sablonType || '-'} | Bordir: {item.embroideryType || '-'}
                                </div>
                                {item.notes && (
                                  <div className="text-[11px] text-amber-800 italic mt-0.5">
                                    Catatan Item / Size Custom: {item.notes}
                                  </div>
                                )}
                              </td>
                              <td className="p-2.5 text-center font-bold text-slate-900 text-sm">
                                {item.qty} pcs
                              </td>
                              <td className="p-2.5 font-mono text-[11px] text-slate-700">
                                {sizeStr}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Attachments if available */}
                {previewingSPK.attachments && previewingSPK.attachments.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                        Lampiran Desain & Artwork
                      </h3>
                      <span className="text-[11px] text-amber-700 font-medium">🔍 Klik gambar untuk memperbesar</span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {previewingSPK.attachments.map((att, i) => (
                        <div 
                          key={i} 
                          onClick={() => {
                            if (att.fileUrl) {
                              setZoomImages(previewingSPK.attachments.map(a => ({
                                url: a.fileUrl,
                                title: `${previewingSPK.spkNo} - ${a.fileName}`
                              })));
                              setZoomIndex(i);
                            }
                          }}
                          className="group relative border border-slate-200 hover:border-amber-500 rounded-lg p-2 bg-slate-50 flex flex-col items-center cursor-pointer transition-all hover:shadow-md"
                        >
                          {att.fileUrl ? (
                            <div className="relative w-full flex justify-center">
                              <img src={att.fileUrl} alt={att.fileName} className="h-28 object-contain rounded mb-1" />
                              <div className="absolute inset-0 bg-slate-950/40 opacity-0 group-hover:opacity-100 rounded flex items-center justify-center transition-opacity text-white font-bold text-xs gap-1">
                                <ZoomIn className="w-4 h-4 text-amber-400" />
                                <span>Perbesar</span>
                              </div>
                            </div>
                          ) : (
                            <div className="h-28 w-full bg-slate-200 rounded flex items-center justify-center text-slate-500 text-xs">
                              Design File
                            </div>
                          )}
                          <span className="text-[10px] text-slate-600 font-medium truncate w-full text-center mt-1">
                            {att.fileName}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Signatures */}
                <div className="pt-6 border-t border-slate-300 grid grid-cols-2 gap-8 text-center text-xs">
                  <div>
                    <div className="text-slate-500 mb-2 font-medium">Pemberi Kerja ({companyProfile?.companyName || 'SAVZ.OFC'})</div>
                    {companyProfile?.signatureUrl ? (
                      <img src={companyProfile.signatureUrl} alt="TTD Digital" className="h-12 object-contain mx-auto my-1" />
                    ) : (
                      <div className="h-12"></div>
                    )}
                    <div className="font-bold text-slate-900 border-t border-slate-400 pt-1 w-48 mx-auto">
                      ( {companyProfile?.signatureName || 'Fakhri Sabilla Arby'} )
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {companyProfile?.signatureTitle || 'Owner savz.ofc'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 mb-2 font-medium">Penerima Kerja (Vendor)</div>
                    <div className="h-12"></div>
                    <div className="font-bold text-slate-900 border-t border-slate-400 pt-1 w-48 mx-auto">
                      ( {previewingSPK.vendorName} )
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Penanggung Jawab Vendor
                    </div>
                  </div>
                </div>

              </div>
            </div>

            {/* Footer */}
            <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-[11px] text-slate-500 shrink-0">
              SAVZ.OFC ERP System • SPK Confidential Production Document
            </div>

          </div>
        </div>
      )}

      {/* Project Closing & Material Reconciliation Modal */}
      {closingTarget && (
        <ProjectClosingModal
          projectId={closingTarget.projectId}
          spkId={closingTarget.spkId}
          isOpen={!!closingTarget}
          onClose={() => setClosingTarget(null)}
        />
      )}

      {/* Vendor Payment Modal */}
      {paymentModalSPK && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-400" />
                Catat Pembayaran Upah Vendor (SPK)
              </h2>
              <button onClick={() => setPaymentModalSPK(null)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="p-6 space-y-4">
              <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>No SPK:</span>
                  <strong className="text-amber-400 font-mono">{paymentModalSPK.spkNo}</strong>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Nama Project:</span>
                  <strong className="text-white">{paymentModalSPK.projectName}</strong>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Penerima (Vendor):</span>
                  <strong className="text-emerald-400">{paymentModalSPK.vendorName} ({paymentModalSPK.vendorType})</strong>
                </div>
                <div className="pt-2 border-t border-slate-800 flex justify-between text-sm">
                  <span className="text-slate-400">Total Budget SPK:</span>
                  <strong className="text-white font-bold">{formatIDR(paymentModalSPK.totalBudget || 0)}</strong>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Sudah Dibayar Sebelumnya:</span>
                  <span className="text-emerald-400 font-bold">{formatIDR(paymentModalSPK.paidAmount || 0)}</span>
                </div>
                <div className="flex justify-between text-xs">
                  <span className="text-slate-400">Sisa Tagihan Unpaid:</span>
                  <strong className="text-amber-400 font-bold">
                    {formatIDR((paymentModalSPK.totalBudget || 0) - (paymentModalSPK.paidAmount || 0))}
                  </strong>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-300">Nominal Transfer / Pencairan (Rp)</label>
                  <button
                    type="button"
                    onClick={() => setPayAmount(Math.max(0, (paymentModalSPK.totalBudget || 0) - (paymentModalSPK.paidAmount || 0)))}
                    className="text-[11px] text-amber-400 hover:underline font-semibold"
                  >
                    Set Lunas Sisa (Rp {formatIDR(Math.max(0, (paymentModalSPK.totalBudget || 0) - (paymentModalSPK.paidAmount || 0)))})
                  </button>
                </div>
                <input
                  type="number"
                  required
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-700 text-emerald-400 font-bold rounded-lg px-3 py-2 text-base focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Sumber Rekening / Kas</label>
                  <select
                    value={payAccount}
                    onChange={(e) => setPayAccount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                  >
                    {bankAccounts.map(b => (
                      <option key={b.id} value={b.name}>
                        {b.name} ({b.bankName})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-400 mb-1">Tanggal Transaksi</label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Catat Pengeluaran / Keterangan</label>
                <input
                  type="text"
                  required
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1">Upload Bukti Transfer / Kwitansi (Maks 1MB)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePayFileUpload}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-amber-400 hover:file:bg-slate-700 bg-slate-950 p-1.5 border border-slate-700 rounded-lg cursor-pointer"
                />
                {payAttachmentUrl && (
                  <div className="mt-2 flex items-center gap-2 p-2 bg-slate-950 border border-emerald-500/30 rounded-lg">
                    <img src={payAttachmentUrl} alt="Bukti Transfer Vendor" className="w-10 h-10 object-cover rounded" />
                    <span className="text-xs text-emerald-400 font-medium">Bukti terlampir (Siap disimpan)</span>
                  </div>
                )}
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-[11px] text-amber-300">
                ⚡ Pembayaran ini akan <strong>otomatis tercatat di Keuangan / Kas</strong> sebagai pengeluaran upah vendor dan langsung memotong saldo rekening serta memperbarui kalkulasi HPP secara realtime.
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentModalSPK(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-colors"
                >
                  Simpan & Catat Pembayaran
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Detail Zoom Viewer Modal */}
      {zoomImages && (
        <ImageZoomModal
          images={zoomImages}
          initialIndex={zoomIndex}
          isOpen={!!zoomImages}
          onClose={() => setZoomImages(null)}
        />
      )}

    </div>
  );
};
