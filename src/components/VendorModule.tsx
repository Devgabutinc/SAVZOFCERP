import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { Vendor } from '../types';
import { 
  Truck, 
  Plus, 
  Phone, 
  MapPin, 
  ClipboardList, 
  X, 
  Edit3, 
  Trash2, 
  Search, 
  ExternalLink,
  MessageSquare
} from 'lucide-react';

export const VendorModule: React.FC = () => {
  const { vendors, spks, addVendor, updateVendor, deleteVendor } = useERP();

  // Modal State for Add/Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [type, setType] = useState<Vendor['type']>('Jahit');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  // Filter & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<string>('all');

  const openAddModal = () => {
    setEditingVendorId(null);
    setName('');
    setType('Jahit');
    setPhone('');
    setAddress('');
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (v: Vendor) => {
    setEditingVendorId(v.id);
    setName(v.name);
    setType(v.type);
    setPhone(v.phone || '');
    setAddress(v.address || '');
    setNotes(v.notes || '');
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    if (editingVendorId) {
      await updateVendor(editingVendorId, {
        name,
        type,
        phone,
        address,
        notes,
      });
    } else {
      addVendor({
        name,
        type,
        phone,
        address,
        notes,
      });
    }

    setIsModalOpen(false);
    setEditingVendorId(null);
    setName('');
    setPhone('');
    setAddress('');
    setNotes('');
  };

  const handleDeleteVendor = async (v: Vendor) => {
    const assignedCount = spks.filter(s => s.vendorId === v.id).length;
    let confirmMsg = `Hapus data mitra vendor "${v.name}"?`;
    if (assignedCount > 0) {
      confirmMsg += `\n⚠️ PERHATIAN: Vendor ini memiliki ${assignedCount} SPK aktif yang ditugaskan. Apakah Anda benar-benar yakin ingin menghapus vendor ini?`;
    }

    if (window.confirm(confirmMsg)) {
      await deleteVendor(v.id);
    }
  };

  // Filter vendors
  const filteredVendors = vendors.filter(v => {
    const matchesSearch = 
      v.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.phone.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.notes.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = selectedTypeFilter === 'all' || v.type === selectedTypeFilter;

    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 p-5 rounded-2xl border border-slate-800">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Truck className="w-5 h-5 text-blue-400" />
            Vendor & Mitra Maklon Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Kelola data mitra vendor outsourcing Jahit, Bordir Komputer, Sablon, dan Finishing.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Mitra Vendor</span>
        </button>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-900/60 p-3 rounded-2xl border border-slate-800">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            placeholder="Cari vendor, nomor HP, alamat..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 text-white text-xs rounded-xl pl-9 pr-3 py-2 focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs w-full sm:w-auto overflow-x-auto">
          {['all', 'Jahit', 'Bordir', 'Sablon', 'Lainnya'].map((t) => (
            <button
              key={t}
              onClick={() => setSelectedTypeFilter(t)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all whitespace-nowrap ${
                selectedTypeFilter === t
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {t === 'all' ? 'Semua Category' : t}
            </button>
          ))}
        </div>
      </div>

      {/* Vendors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredVendors.length === 0 ? (
          <div className="col-span-full py-12 text-center bg-slate-900/40 border border-slate-800/80 rounded-2xl space-y-2">
            <Truck className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-slate-400 text-sm font-medium">Belum ada vendor/mitra yang terdaftar sesuai kriteria.</p>
            <button
              onClick={openAddModal}
              className="text-xs text-amber-400 hover:underline font-bold"
            >
              + Tambah Mitra Vendor Sekarang
            </button>
          </div>
        ) : (
          filteredVendors.map((v) => {
            const assignedSPKs = spks.filter(s => s.vendorId === v.id);
            const cleanPhone = v.phone ? v.phone.replace(/[^0-9]/g, '') : '';
            const waUrl = cleanPhone ? `https://wa.me/${cleanPhone.startsWith('0') ? '62' + cleanPhone.slice(1) : cleanPhone}` : null;

            return (
              <div 
                key={v.id} 
                className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3 shadow-sm hover:border-slate-700 transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-white text-base leading-snug">{v.name}</h3>
                      <span className="inline-block px-2 py-0.5 mt-1 text-[10px] font-bold uppercase rounded-lg bg-slate-800 text-amber-400 border border-slate-700/80">
                        Kategori: {v.type}
                      </span>
                    </div>

                    {/* Action Buttons: Edit & Delete */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => openEditModal(v)}
                        className="p-1.5 text-slate-400 hover:text-amber-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Edit Data Vendor"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteVendor(v)}
                        className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors"
                        title="Hapus Vendor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="font-mono">{v.phone || '-'}</span>
                      </div>
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 hover:text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-md border border-emerald-500/20"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>Chat WA</span>
                        </a>
                      )}
                    </div>

                    <div className="flex items-start gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{v.address || 'Alamat tidak diisi'}</span>
                    </div>
                  </div>

                  {v.notes && (
                    <div className="p-2.5 bg-slate-950 rounded-xl text-xs text-slate-400 italic border border-slate-800/60">
                      "{v.notes}"
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
                  <span className="text-slate-400 flex items-center gap-1.5">
                    <ClipboardList className="w-3.5 h-3.5 text-amber-400" />
                    SPK Ditugaskan:
                  </span>
                  <span className="font-bold text-white bg-slate-950 px-2.5 py-1 rounded-lg border border-slate-800">
                    {assignedSPKs.length} SPK
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Vendor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">
                {editingVendorId ? 'Edit Data Mitra Vendor' : 'Tambah Mitra Vendor Baru'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nama Vendor / Penjahit *</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Vendor Jahit Pak Joko"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Kategori Spesialis *</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-semibold"
                  >
                    <option value="Jahit">Vendor Jahit</option>
                    <option value="Bordir">Vendor Bordir</option>
                    <option value="Sablon">Internal / Sablon</option>
                    <option value="Lainnya">Lainnya / Finishing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nomor HP / WA *</label>
                  <input
                    type="text"
                    required
                    placeholder="08123456789"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Alamat Workshop / Rumah Vendor</label>
                <textarea
                  rows={2}
                  placeholder="Alamat lengkap vendor"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Catatan Kapasitas & Keahlian</label>
                <input
                  type="text"
                  placeholder="Contoh: Kapasitas 1000 pcs/minggu. Spesialis wearpack & kemeja"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-amber-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs font-semibold"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  {editingVendorId ? 'Simpan Perubahan' : 'Simpan Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
