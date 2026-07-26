import React, { useState } from 'react';
import { useERP } from '../context/ERPContext';
import { 
  Users, 
  UserPlus, 
  ShieldCheck, 
  Trash2, 
  Check, 
  RotateCcw, 
  X, 
  Briefcase, 
  Phone, 
  Mail, 
  Database, 
  Key,
  Building,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  KeyRound,
  Copy,
  Edit3
} from 'lucide-react';
import { UserRole, UserAccount } from '../types';

export const MasterAccountsModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({ isOpen, onClose }) => {
  const { 
    users, 
    currentUser, 
    addUserAccount, 
    updateUserAccount, 
    deleteUserAccount, 
    resetFirebaseData,
    vendors,
    isFirebaseOnline
  } = useERP();

  const [isAdding, setIsAdding] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  // Form State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('123456');
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [role, setRole] = useState<UserRole>('Karyawan Jahit');
  const [vendorId, setVendorId] = useState('');
  const [phone, setPhone] = useState('');

  // Password Visibility & Edit State for List
  const [visiblePasswords, setVisiblePasswords] = useState<{ [userId: string]: boolean }>({});
  const [editingPasswordUserId, setEditingPasswordUserId] = useState<string | null>(null);
  const [tempNewPassword, setTempNewPassword] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const generateRandomPassword = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    let res = 'sz';
    for (let i = 0; i < 5; i++) {
      res += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setPassword(res);
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email) return;

    try {
      await addUserAccount({
        name,
        email,
        password: password || '123456',
        role,
        vendorId: role === 'Vendor' || role === 'Karyawan Jahit' || role === 'Karyawan Bordir' ? vendorId : undefined,
        phone,
        status: 'Active'
      });
      setName('');
      setEmail('');
      setPassword('123456');
      setPhone('');
      setVendorId('');
      setIsAdding(false);
    } catch (err) {
      console.error('Gagal menambah akun master:', err);
    }
  };

  const handleSaveNewPassword = async (userId: string) => {
    if (!tempNewPassword.trim()) return;
    try {
      await updateUserAccount(userId, { password: tempNewPassword.trim() });
      setEditingPasswordUserId(null);
      setTempNewPassword('');
    } catch (err) {
      console.error('Gagal memperbarui password:', err);
    }
  };

  const togglePasswordVisibility = (userId: string) => {
    setVisiblePasswords(prev => ({
      ...prev,
      [userId]: !prev[userId]
    }));
  };

  const copyPasswordToClipboard = (userId: string, passStr: string) => {
    navigator.clipboard.writeText(passStr);
    setCopiedId(userId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleResetData = async () => {
    if (!window.confirm('Apakah Anda yakin ingin mereset seluruh database Firebase Firestore dan menyisakan 1 Akun Owner saja? Semua data produksi, transaksi, dan akun tambahan akan dibersihkan.')) return;
    setIsResetting(true);
    setResetSuccess(false);
    try {
      await resetFirebaseData();
      setResetSuccess(true);
      setTimeout(() => setResetSuccess(false), 3000);
    } catch (err) {
      console.error('Error resetting database:', err);
    } finally {
      setIsResetting(false);
    }
  };

  const rolesList: { role: UserRole; label: string; badgeColor: string }[] = [
    { role: 'Owner', label: 'Owner / Super Admin', badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
    { role: 'Finance', label: 'Finance & Akuntansi', badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' },
    { role: 'Vendor', label: 'Manager / Owner Konveksi', badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' },
    { role: 'Karyawan Jahit', label: 'Penjahit Senior / Staff', badgeColor: 'bg-blue-500/20 text-blue-300 border-blue-500/40' },
    { role: 'Karyawan Sablon', label: 'Operator Sablon DTF/Manual', badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
    { role: 'Karyawan Bordir', label: 'Operator Bordir Komputer', badgeColor: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl text-slate-100 overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/10 text-amber-400 border border-amber-500/20 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                Master Akun & Hak Akses
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                  <Database className="w-3 h-3" />
                  Firebase Firestore Connected
                </span>
              </h2>
              <p className="text-xs text-slate-400">Kelola akun terdaftar untuk Vendor, Finance, dan Karyawan</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Area */}
        <div className="p-6 overflow-y-auto space-y-6">

          {/* Current Logged User */}
          <div className="p-4 bg-slate-950/60 border border-slate-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 flex items-center justify-center font-bold">
                {currentUser?.name?.charAt(0) || 'U'}
              </div>
              <div>
                <p className="text-xs text-slate-400">Akun Terhubung Saat Ini:</p>
                <p className="text-sm font-bold text-white flex items-center gap-2">
                  {currentUser?.name}
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                    {currentUser?.role}
                  </span>
                </p>
                <p className="text-xs font-mono text-slate-400">{currentUser?.email}</p>
              </div>
            </div>

            <button
              onClick={() => setIsAdding(!isAdding)}
              className="px-3.5 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl flex items-center gap-2 transition-colors shadow-md"
            >
              <UserPlus className="w-4 h-4" />
              <span>{isAdding ? 'Tutup Form' : 'Buat Akun Baru'}</span>
            </button>
          </div>

          {/* Add New Account Form */}
          {isAdding && (
            <form onSubmit={handleCreateAccount} className="p-4 bg-slate-800/60 border border-amber-500/30 rounded-xl space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                <UserPlus className="w-4 h-4" />
                Tambah Akun Vendor / Karyawan Baru
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pak Supri - Penjahit 2"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Email Login</label>
                  <input
                    type="email"
                    required
                    placeholder="supri.jahit@savz.ofc"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1 flex items-center justify-between">
                    <span>Password Login</span>
                    <button
                      type="button"
                      onClick={generateRandomPassword}
                      className="text-[10px] text-amber-400 hover:underline flex items-center gap-1 font-mono"
                    >
                      <RotateCcw className="w-3 h-3" /> Acak Password
                    </button>
                  </label>
                  <div className="relative">
                    <input
                      type={showAddPassword ? "text" : "password"}
                      required
                      placeholder="Masukkan password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono focus:border-amber-500 focus:outline-none pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAddPassword(!showAddPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showAddPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Peran / Role Akses</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as UserRole)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
                  >
                    {rolesList.map(r => (
                      <option key={r.role} value={r.role}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">No. Handphone / WA</label>
                  <input
                    type="text"
                    placeholder="0812xxxxxxxx"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                {(role === 'Vendor' || role === 'Karyawan Jahit' || role === 'Karyawan Bordir') && (
                  <div className="sm:col-span-2">
                    <label className="block text-slate-400 mb-1">Tautkan ke Konveksi / Vendor (Opsional)</label>
                    <select
                      value={vendorId}
                      onChange={(e) => setVendorId(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-white focus:border-amber-500 focus:outline-none"
                    >
                      <option value="">-- Pilih Vendor / Konveksi --</option>
                      {vendors.map(v => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.type})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-lg transition-colors"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          )}

          {/* Accounts List Table */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
              <span>Daftar Akun Terdaftar ({users.length})</span>
            </h3>

            <div className="space-y-2">
              {users.map((acc) => {
                const isCurrent = currentUser?.id === acc.id;
                const roleObj = rolesList.find(r => r.role === acc.role);
                const vendorObj = vendors.find(v => v.id === acc.vendorId);
                const isVisible = !!visiblePasswords[acc.id];
                const passStr = acc.password || '123456';

                return (
                  <div 
                    key={acc.id}
                    className={`p-3.5 rounded-xl border transition-all flex flex-col gap-3 ${
                      isCurrent 
                        ? 'bg-amber-500/10 border-amber-500/50 shadow-md' 
                        : 'bg-slate-950/40 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 ${
                          isCurrent ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                        }`}>
                          {acc.name.charAt(0)}
                        </div>

                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-white">{acc.name}</span>
                            <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border ${roleObj?.badgeColor || 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                              {acc.role}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400 pt-0.5">
                            <span className="flex items-center gap-1 font-mono text-[11px] bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                              <Mail className="w-3 h-3 text-slate-500" />
                              {acc.email}
                            </span>

                            {/* Password Badge & Controls */}
                            <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 px-2 py-0.5 rounded">
                              <KeyRound className="w-3 h-3 text-amber-400" />
                              <span className="font-mono text-[11px] font-bold text-amber-300 min-w-[60px]">
                                {isVisible ? passStr : '••••••••'}
                              </span>

                              <button
                                type="button"
                                onClick={() => togglePasswordVisibility(acc.id)}
                                title={isVisible ? "Sembunyikan Password" : "Lihat Password"}
                                className="p-0.5 text-slate-400 hover:text-white transition-colors"
                              >
                                {isVisible ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              </button>

                              <button
                                type="button"
                                onClick={() => copyPasswordToClipboard(acc.id, passStr)}
                                title="Salin Password"
                                className="p-0.5 text-slate-400 hover:text-emerald-400 transition-colors"
                              >
                                {copiedId === acc.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                              </button>
                            </div>

                            {acc.phone && (
                              <span className="flex items-center gap-1">
                                <Phone className="w-3 h-3 text-slate-500" />
                                {acc.phone}
                              </span>
                            )}

                            {vendorObj && (
                              <span className="flex items-center gap-1 text-amber-400 font-medium">
                                <Building className="w-3 h-3" />
                                {vendorObj.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                        {isCurrent && (
                          <span className="text-xs font-bold text-amber-400 flex items-center gap-1 bg-amber-500/20 px-2.5 py-1 rounded-lg border border-amber-500/30">
                            <Check className="w-3.5 h-3.5" />
                            Akun Anda
                          </span>
                        )}

                        <button
                          onClick={() => {
                            setEditingPasswordUserId(editingPasswordUserId === acc.id ? null : acc.id);
                            setTempNewPassword(passStr);
                          }}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-amber-400" />
                          <span>Ubah Pass</span>
                        </button>

                        {acc.id !== 'user-owner-1' && (
                          <button
                            onClick={() => deleteUserAccount(acc.id)}
                            title="Hapus Akun"
                            className="p-1.5 hover:bg-rose-500/20 text-slate-500 hover:text-rose-400 rounded-lg transition-colors flex items-center gap-1 text-xs"
                          >
                            <Trash2 className="w-4 h-4" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Edit Password Panel */}
                    {editingPasswordUserId === acc.id && (
                      <div className="pt-2 border-t border-slate-800 flex items-center gap-2 text-xs bg-slate-900/80 p-2.5 rounded-lg">
                        <KeyRound className="w-4 h-4 text-amber-400 shrink-0" />
                        <span className="text-slate-400 font-medium">Password Baru:</span>
                        <input
                          type="text"
                          value={tempNewPassword}
                          onChange={(e) => setTempNewPassword(e.target.value)}
                          placeholder="Ketik password baru..."
                          className="bg-slate-950 border border-slate-700 rounded px-2.5 py-1 text-white font-mono text-xs focus:border-amber-400 focus:outline-none flex-1 max-w-xs"
                        />
                        <button
                          onClick={() => handleSaveNewPassword(acc.id)}
                          className="px-3 py-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded text-xs transition-colors"
                        >
                          Simpan
                        </button>
                        <button
                          onClick={() => setEditingPasswordUserId(null)}
                          className="px-2 py-1 text-slate-400 hover:text-white text-xs"
                        >
                          Batal
                        </button>
                      </div>
                    )}

                  </div>
                );
              })}
            </div>
          </div>

          {/* Database Reset Option */}
          <div className="p-4 bg-rose-500/5 border border-rose-500/20 rounded-xl flex items-center justify-between gap-4">
            <div>
              <h4 className="text-xs font-bold text-rose-400 flex items-center gap-1.5">
                <RotateCcw className="w-4 h-4" />
                Bersihkan & Reset Data Firebase
              </h4>
              <p className="text-[11px] text-slate-400">
                Membersihkan seluruh data produksi, SPK, keuangan & menyisakan 1 Akun Owner.
              </p>
            </div>

            <button
              onClick={handleResetData}
              disabled={isResetting}
              className="px-3 py-2 bg-rose-600/20 hover:bg-rose-600 text-rose-300 hover:text-white font-bold text-xs rounded-xl border border-rose-500/40 transition-colors shrink-0 disabled:opacity-50"
            >
              {isResetting ? 'Mereset...' : 'Bersihkan Data Firebase'}
            </button>
          </div>

          {resetSuccess && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-xs text-emerald-400 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Database Firebase Firestore berhasil dibersihkan! Hanya tersisa 1 Akun Owner.</span>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors"
          >
            Tutup
          </button>
        </div>

      </div>
    </div>
  );
};
