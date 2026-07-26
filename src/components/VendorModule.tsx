import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { Vendor } from '../types';
import { Truck, Plus, Phone, MapPin, ClipboardList, X } from 'lucide-react';

export const VendorModule: React.FC = () => {
  const { vendors, spks, addVendor } = useERP();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<Vendor['type']>('Jahit');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    addVendor({
      name,
      type,
      phone,
      address,
      notes,
    });

    setIsModalOpen(false);
    setName('');
    setPhone('');
    setAddress('');
    setNotes('');
  };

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
            Kelola data vendor outsourcing Jahit, Bordir Komputer, dan Sablon.
          </p>
        </div>

        <button
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2.5 rounded-xl transition-colors text-sm shadow-md"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Mitra Vendor</span>
        </button>
      </div>

      {/* Vendors Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {vendors.map((v) => {
          const assignedSPKs = spks.filter(s => s.vendorId === v.id);

          return (
            <div key={v.id} className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3 shadow-sm hover:border-slate-700 transition-colors">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold text-white text-base">{v.name}</h3>
                  <span className="inline-block px-2 py-0.5 mt-1 text-[10px] font-bold uppercase rounded bg-slate-800 text-amber-400 border border-slate-700">
                    Kategori: {v.type}
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-300 pt-1 border-t border-slate-800/80">
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{v.phone}</span>
                </div>
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{v.address}</span>
                </div>
              </div>

              <div className="p-2 bg-slate-950 rounded-lg text-xs text-slate-400 italic">
                "{v.notes}"
              </div>

              <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1">
                  <ClipboardList className="w-3.5 h-3.5 text-amber-400" />
                  Total SPK Ditugaskan:
                </span>
                <span className="font-bold text-white">{assignedSPKs.length} SPK</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Vendor Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-bold text-white text-base">Tambah Mitra Vendor Baru</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="space-y-3">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Nama Vendor / Penjahit</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Vendor Jahit Pak Joko"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Kategori Spesialis</label>
                  <select
                    value={type}
                    onChange={(e) => setType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                  >
                    <option value="Jahit">Vendor Jahit</option>
                    <option value="Bordir">Vendor Bordir</option>
                    <option value="Sablon">Internal / Sablon</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-slate-400 mb-1">Nomor HP / WA Vendor</label>
                  <input
                    type="text"
                    required
                    placeholder="08123456789"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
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
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Catatan Kapasitas & Keahlian</label>
                <input
                  type="text"
                  placeholder="Kapasitas 1000 pcs/minggu. Spesialis wearpack"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-slate-400 hover:text-white text-xs"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-md"
                >
                  Simpan Vendor
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
